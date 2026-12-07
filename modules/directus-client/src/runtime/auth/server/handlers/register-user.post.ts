import { attempt, isString } from "@onderwijsin/nuxt-module-utils/shared";
import { createError, defineEventHandler, readBody, sendNoContent } from "h3";
import { useRuntimeConfig } from "#imports";
import { ofetch } from "ofetch";
import { joinURL } from "ufo";
import { z } from "zod";

import { assertDirectusEventSameOrigin } from "../../../core/same-origin";
import { createDirectusAuthenticationError } from "../authentication-error";
import { assertDirectusTurnstile } from "../turnstile";

const registerUserSchema = z.object({
  email: z.email().max(1024),
  password: z.string().min(1).max(512),
  first_name: z.string().min(1).max(255).optional(),
  last_name: z.string().min(1).max(255).optional()
});

export default defineEventHandler(async (event) => {
  assertDirectusEventSameOrigin(event);
  await assertDirectusTurnstile(event, "registerUser");
  const input = registerUserSchema.safeParse(await readBody(event));
  if (!input.success) {
    throw createError({
      statusCode: 400,
      statusMessage: "Validation Error",
      data: { issues: input.error.issues }
    });
  }

  const config = useRuntimeConfig(event);
  const { siteUrl } = config.public;
  const { verificationPath } = config.directusClient.auth;
  const verificationUrl = isString(siteUrl) ? URL.parse(siteUrl) : null;
  if (
    !verificationUrl ||
    (verificationUrl.protocol !== "http:" && verificationUrl.protocol !== "https:") ||
    verificationUrl.username ||
    verificationUrl.password ||
    verificationUrl.search ||
    verificationUrl.hash
  ) {
    throw createError({
      statusCode: 500,
      statusMessage: "NUXT_PUBLIC_SITE_URL must be an HTTP(S) base URL for Directus registration"
    });
  }
  if (!verificationPath) {
    throw createError({ statusCode: 500, statusMessage: "Directus verificationPath is required" });
  }
  verificationUrl.pathname = joinURL(verificationUrl.pathname, verificationPath);

  const { error } = await attempt(() =>
    ofetch(joinURL(config.directusClient.baseUrl, "users/register"), {
      method: "POST",
      body: { ...input.data, verification_url: verificationUrl.toString() },
      redirect: "error",
      retry: 0
    })
  );
  if (error !== null) throw createDirectusAuthenticationError(error, "registration") ?? error;
  return sendNoContent(event);
});
