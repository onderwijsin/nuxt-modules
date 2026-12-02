import { attempt } from "@onderwijsin/nuxt-module-utils/shared";
import { createError, defineEventHandler, readBody, sendNoContent } from "h3";
import { useRuntimeConfig } from "#imports";
import { ofetch } from "ofetch";
import { joinURL } from "ufo";
import { z } from "zod";

import { assertDirectusEventSameOrigin } from "../../../core/same-origin";
import { createDirectusAuthenticationError } from "../authentication-error";

const acceptInviteSchema = z.object({
  inviteToken: z.string().min(1).max(1024),
  password: z.string().min(1).max(512)
});

export default defineEventHandler(async (event) => {
  assertDirectusEventSameOrigin(event);
  const input = acceptInviteSchema.safeParse(await readBody(event));
  if (!input.success) {
    throw createError({
      statusCode: 400,
      statusMessage: "Validation Error",
      data: { issues: input.error.issues }
    });
  }
  const { inviteToken, password } = input.data;
  const config = useRuntimeConfig(event);
  const { data: response, error } = await attempt(() =>
    ofetch.raw(joinURL(config.directusClient.baseUrl, "users/invite/accept"), {
      method: "POST",
      body: { token: inviteToken, password },
      redirect: "manual",
      retry: 0
    })
  );
  if (error !== null) throw createDirectusAuthenticationError(error, "accept-invite") ?? error;
  if (response?.status !== 204) {
    throw createError({
      statusCode: 502,
      statusMessage: "Unexpected Directus invitation response"
    });
  }
  return sendNoContent(event);
});
