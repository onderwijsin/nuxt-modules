import { hasKey, isArray, isNonEmptyString, isRecord } from "@onderwijsin/nuxt-module-utils/shared";
import type { ErrorEvent, init } from "@sentry/nuxt";
import { defu } from "defu";
import type { NitroRuntimeConfig } from "nitropack/types";
import { filterQuery, parseQuery } from "ufo";

export type SentryInitConfig = Parameters<typeof init>[0];
type SentrySpan = Parameters<NonNullable<SentryInitConfig["beforeSendSpan"]>>[0];

/** Context passed to a server-config resolver when Sentry starts. */
export interface SentryServerConfigContext {
  /** Runtime selected by the module for the current Nitro deployment. */
  runtime: "node-server" | "cloudflare_module";
  /** Resolved Nitro runtime configuration, including environment overrides. */
  runtimeConfig: NitroRuntimeConfig;
}

/** A runtime-aware factory for Sentry server initialization options. */
export type SentryServerConfigResolver = (context: SentryServerConfigContext) => SentryInitConfig;

/** A static Sentry config object or a runtime-aware config resolver. */
export type SentryServerConfigInput = SentryInitConfig | SentryServerConfigResolver;

/**
 * Returns whether the selected Sentry runtime is the Nitro Node server runtime.
 *
 * @param runtime - Runtime selected by the Sentry config module.
 * @returns Whether the runtime is the Node server runtime.
 */
export function isNode(runtime: SentryServerConfigContext["runtime"]): runtime is "node-server" {
  return runtime === "node-server";
}

/**
 * Returns whether the selected Sentry runtime is the Nitro Cloudflare module runtime.
 *
 * @param runtime - Runtime selected by the Sentry config module.
 * @returns Whether the runtime is the Cloudflare module runtime.
 */
export function isCloudflare(
  runtime: SentryServerConfigContext["runtime"]
): runtime is "cloudflare_module" {
  return runtime === "cloudflare_module";
}

const commonDefaults = {
  enabled: true,
  sampleRate: 1,
  tracesSampleRate: 0.1
} satisfies SentryInitConfig;

const legacyDefaults = {
  ...commonDefaults,
  enableLogs: true,
  sendDefaultPii: false
} satisfies SentryInitConfig & { enableLogs: boolean; sendDefaultPii: boolean };

/** Conservative server defaults for SDK 10. */
export const defaultSentryServerConfig = { ...legacyDefaults };

/** Defaults for an application-owned SDK 10 client config. */
export const defaultSentryClientConfig = { ...legacyDefaults };

const piiFieldNames = ["forwarded", "-ip", "remote-", "via", "-user"];
const restrictiveDataCollection = {
  userInfo: false,
  cookies: false,
  httpHeaders: {
    request: { deny: piiFieldNames },
    response: { deny: piiFieldNames }
  },
  httpBodies: [],
  urlQueryParams: { deny: piiFieldNames },
  databaseQueryData: false,
  genAI: { inputs: false, outputs: false },
  graphQL: { document: false, variables: false },
  queues: false,
  frameContextLines: 7
} satisfies NonNullable<SentryInitConfig["dataCollection"]> & { queues: boolean };

/** Restrictive SDK 11 defaults for both server and client initialization. */
export const defaultSentryConfigV11 = {
  ...commonDefaults,
  dataCollection: restrictiveDataCollection
} satisfies SentryInitConfig;

/**
 * Extends the SDK 11 defaults to redact Directus preview credentials from request metadata.
 * @param previewTokenKey - Query parameter that carries the preview token.
 * @returns Data collection settings for browser and server initialization.
 */
export function getSentryPreviewDataCollection(previewTokenKey: string) {
  return defu(
    {
      urlQueryParams: { deny: [previewTokenKey] },
      httpHeaders: { request: { deny: ["x-directus-preview-token", "referer"] } }
    },
    defaultSentryConfigV11.dataCollection
  );
}

interface SentryPreviewOptions {
  hasPreviewToken: boolean;
  dataCollection: ReturnType<typeof getSentryPreviewDataCollection>;
  beforeSend(event: ErrorEvent): ErrorEvent | null;
  beforeSendSpan(span: SentrySpan): SentrySpan;
}

/**
 * Prepares SDK 11 browser redaction and identifies initial URLs that should skip Replay.
 * @param search - Query string from the initial page URL.
 * @param directusClient - Optional public Directus client configuration.
 * @param shouldIgnoreEvent - Optional filter for application-specific errors.
 * @returns Browser redaction options and whether the initial URL carries a preview token.
 */
export function getSentryPreviewOptions(
  search: string,
  directusClient: unknown,
  shouldIgnoreEvent?: (event: ErrorEvent) => boolean
): SentryPreviewOptions {
  const preview =
    isRecord(directusClient) && isRecord(directusClient.preview)
      ? directusClient.preview
      : undefined;
  const queryKeys = isRecord(preview?.queryKeys) ? preview.queryKeys : undefined;
  const tokenKey = isNonEmptyString(queryKeys?.token) ? queryKeys.token : "token";
  const previewKey = isNonEmptyString(queryKeys?.preview) ? queryKeys.preview : "preview";
  const tokenAttribute = `query.${tokenKey}`;
  const query = parseQuery(search);
  const flag = query[previewKey];
  const token = query[tokenKey];
  const isPreview = isArray(flag) ? flag.includes("true") : flag === "true";
  const hasToken = isArray(token) ? token.some(isNonEmptyString) : isNonEmptyString(token);

  return {
    hasPreviewToken: preview?.enabled === true && isPreview && hasToken,
    dataCollection: getSentryPreviewDataCollection(tokenKey),
    beforeSend(event: ErrorEvent) {
      if (shouldIgnoreEvent?.(event)) return null;
      if (event.request?.url) {
        event.request.url = filterQuery(event.request.url, (key) => key !== tokenKey);
      }
      return event;
    },
    beforeSendSpan(span: SentrySpan) {
      // SDK 11 exposes router query values in attributes. The workspace also builds against SDK 10.
      if (hasKey(span, "attributes") && isRecord(span.attributes)) {
        delete span.attributes[tokenAttribute];
      }
      return span;
    }
  };
}

/**
 * Provides type checking without transforming a consumer-owned Sentry config object or resolver.
 *
 * @param config - Complete Sentry options or a resolver that receives runtime details.
 * @returns The same config object or resolver.
 */
export function defineSentryServerConfig(config: SentryInitConfig): SentryInitConfig;
export function defineSentryServerConfig(
  config: SentryServerConfigResolver
): SentryServerConfigResolver;
export function defineSentryServerConfig(config: SentryServerConfigInput): SentryServerConfigInput {
  return config;
}
