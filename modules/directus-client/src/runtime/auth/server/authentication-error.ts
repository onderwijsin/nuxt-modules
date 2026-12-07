import { createError, type H3Error } from "h3";
import { z } from "zod";

const authenticationCodeSchema = z.enum([
  "INVALID_OTP",
  "INVALID_CREDENTIALS",
  "INVALID_TOKEN",
  "TOKEN_EXPIRED",
  "FORBIDDEN",
  "REQUESTS_EXCEEDED"
]);
const inviteAcceptanceCodeSchema = z.enum([
  ...authenticationCodeSchema.options,
  "INVALID_INVITE",
  "INVALID_PAYLOAD",
  "FAILED_VALIDATION"
]);
const registrationCodeSchema = z.enum([
  ...authenticationCodeSchema.options,
  "INVALID_PAYLOAD",
  "FAILED_VALIDATION"
]);
const authenticationMessages: Record<z.infer<typeof inviteAcceptanceCodeSchema>, string> = {
  INVALID_OTP: "Invalid user OTP",
  INVALID_CREDENTIALS: "Invalid user credentials",
  INVALID_TOKEN: "Invalid token",
  TOKEN_EXPIRED: "Token expired",
  FORBIDDEN: "Forbidden",
  REQUESTS_EXCEEDED: "Too many requests",
  INVALID_INVITE: "Invalid invitation",
  INVALID_PAYLOAD: "Invalid invitation request",
  FAILED_VALIDATION: "Password did not meet Directus validation requirements"
};

function createAuthenticationErrorSchema<Code extends string>(code: z.ZodType<Code>) {
  return z.object({
    statusCode: z.number().int().min(400).max(499),
    data: z.object({ errors: z.array(z.object({ extensions: z.object({ code }) })).min(1) })
  });
}

const authenticationErrorSchema = createAuthenticationErrorSchema(authenticationCodeSchema);
const inviteAcceptanceErrorSchema = createAuthenticationErrorSchema(inviteAcceptanceCodeSchema);
const registrationErrorSchema = createAuthenticationErrorSchema(registrationCodeSchema);
const authenticationErrorSchemas = {
  session: authenticationErrorSchema,
  "accept-invite": inviteAcceptanceErrorSchema,
  registration: registrationErrorSchema
};

/**
 * Maps expected upstream authentication failures to a controlled production HTTP response.
 *
 * Only recognized 4xx codes cross this boundary. Upstream messages, extensions and fetch details
 * are excluded; unexpected failures remain unhandled so production error redaction still applies.
 *
 * @param error - Untrusted failure from an upstream authentication request.
 * @param operation - Authentication operation whose upstream codes can be exposed.
 * @returns A handled H3 error, or undefined when the failure must remain private.
 */
export function createDirectusAuthenticationError(
  error: unknown,
  operation: "session" | "accept-invite" | "registration" = "session"
): H3Error | undefined {
  const result = authenticationErrorSchemas[operation].safeParse(error);
  if (!result.success) return undefined;
  return createError({
    statusCode: result.data.statusCode,
    statusMessage: "Authentication failed",
    data: {
      errors: result.data.data.errors.map(({ extensions: { code } }) => ({
        message:
          code === "INVALID_PAYLOAD" && operation === "registration"
            ? "Invalid registration request"
            : authenticationMessages[code],
        extensions: { code }
      }))
    }
  });
}
