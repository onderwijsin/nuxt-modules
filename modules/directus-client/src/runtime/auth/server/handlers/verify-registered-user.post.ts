import { attempt } from "@onderwijsin/nuxt-module-utils/shared";
import { createError, defineEventHandler, readBody, sendNoContent } from "h3";
import { useRuntimeConfig } from "#imports";
import { ofetch } from "ofetch";
import { joinURL } from "ufo";
import { z } from "zod";

import { assertDirectusEventSameOrigin } from "../../../core/same-origin";
import { createDirectusAuthenticationError } from "../authentication-error";

const verifyRegisteredUserSchema = z.object({ registrationToken: z.string().min(1).max(1024) });

export default defineEventHandler(async (event) => {
  assertDirectusEventSameOrigin(event);
  const input = verifyRegisteredUserSchema.safeParse(await readBody(event));
  if (!input.success) {
    throw createError({
      statusCode: 400,
      statusMessage: "Validation Error",
      data: { issues: input.error.issues }
    });
  }

  const config = useRuntimeConfig(event);
  const { data: response, error } = await attempt(() =>
    ofetch.raw(joinURL(config.directusClient.baseUrl, "users/register/verify-email"), {
      method: "GET",
      query: { token: input.data.registrationToken },
      redirect: "manual",
      retry: 0
    })
  );
  if (error !== null) throw createDirectusAuthenticationError(error, "registration") ?? error;

  // Directus redirects to the activated user on success and to login for malformed input.
  const verified =
    response?.status === 302 &&
    /^\/admin\/users\/[^/?#]+$/.test(response.headers.get("location") ?? "");
  if (response?.status !== 204 && !verified) {
    throw createError({
      statusCode: 502,
      statusMessage: "Unexpected Directus verification response"
    });
  }
  return sendNoContent(event);
});
