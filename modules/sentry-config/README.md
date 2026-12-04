# @onderwijsin/nuxt-sentry-config

Configure Sentry server monitoring once and switch between Node and Cloudflare Nitro runtimes
without rewriting the initialization options.

## Installation

```sh
pnpm add @onderwijsin/nuxt-sentry-config '@sentry/nuxt@^11.14.0' @nuxt/ui vue
```

The application supplies `@sentry/nuxt`, `@nuxt/ui`, and `vue` as peer dependencies so module
runtime code and initialization types use the application's SDK. `@sentry/nuxt` is required,
including when diagnostic tools are disabled. Nuxt module registration remains automatic. `@nuxt/ui`
is optional when the diagnostics page is disabled. Applications on SDK 10 can install
`@sentry/nuxt@^10.69.0`.

```ts
export default defineNuxtConfig({
  modules: ["@sentry/nuxt/module", "@onderwijsin/nuxt-sentry-config"],
  // Sentry's build-time module configuration remains separate from server initialization.
  sentry: {
    org: process.env.SENTRY_ORG,
    project: process.env.SENTRY_PROJECT,
    authToken: process.env.SENTRY_AUTH_TOKEN,
    sourcemaps: {
      disable: process.env.SENTRY_UPLOAD_SOURCE_MAPS !== "true"
    }
  },
  sentryConfig: {
    dsn: process.env.SENTRY_DSN,
    configFile: "sentry.config.ts"
  }
});
```

The module defaults to `node-server`. When `nitro.preset` or `NITRO_PRESET` is `cloudflare_module`,
it automatically uses Sentry's Cloudflare Nitro plugin instead. You can explicitly set
`sentryConfig.runtime` when runtime selection is managed outside those values.

`sentryConfig` does not replace the `sentry` option from `@sentry/nuxt/module`. Configure that
option separately for build-time concerns such as organisation, project, authentication, and
source-map uploads. The `sentryConfig` option only controls this module's runtime-portable server
initialization.

## One server config

The optional config file default-exports either the actual Sentry initialization object or a
resolver function:

```ts
// sentry.config.ts
import { defineSentryServerConfig, isCloudflare } from "@onderwijsin/nuxt-sentry-config/runtime";

export default defineSentryServerConfig(({ runtime, runtimeConfig }) => ({
  dsn: runtimeConfig.public.sentry.dsn,
  environment: isCloudflare(runtime) ? "production-edge" : "production-server",
  tracesSampleRate: isCloudflare(runtime) ? 0.05 : 0.1
}));
```

The file is imported into the server build instead of serialized through Nuxt runtime config. This
preserves the complete Sentry option surface, including functions, integrations, transports, and
event hooks. Keep the object to options supported by both runtimes when the deployment should be
interchangeable; runtime-specific Sentry options remain available when needed.

Resolver functions receive `{ runtime, runtimeConfig }` when Sentry starts. `runtime` is either
`"node-server"` or `"cloudflare_module"`; `runtimeConfig` is Nitro's resolved runtime config with
matching `NUXT_*` environment variables applied at startup. For example,
`NUXT_PUBLIC_SENTRY_DSN=https://…` overrides `runtimeConfig.public.sentry.dsn` without rebuilding
the application. This lets one build and config file select guarded, runtime-specific options while
still accepting deployment-specific values.

The module writes `runtimeConfig.public.sentry.dsn` and `runtimeConfig.public.sentry.runtime` for
consumer-owned client and server config files. The DSN is public by design; never put the Sentry
auth token in runtime config.

The module sets `enabled: true`, `sampleRate: 1`, and `tracesSampleRate: 0.1` on both SDK majors.
SDK 10 also gets `sendDefaultPii: false` and `enableLogs: true`. SDK 11 gets the restrictive
`dataCollection` settings from `defaultSentryConfigV11`, which limit user and request data.

The module shallow-merges the consumer config over these defaults. Spread
`defaultSentryConfigV11.dataCollection` when overriding individual categories to retain the other
restrictions. Set `enabled: false` in your server config to disable event delivery.

On SDK 10, integrations can still attach request data such as cookies and authorization headers. Use
Sentry data scrubbing or a consumer-owned `beforeSend` hook for required redaction. SDK 10 accepts
`enableLogs: false`. SDK 11 captures logs when you call a Sentry logging API or add a logging
integration.

## Diagnostic test tools

By default, the module provides a small diagnostic page at `/_sentry` and a deliberate-error
endpoint at `/api/_sentry/trigger-error`. The page sends a client exception, starts a frontend
trace, and calls the server endpoint. It also displays the active Node or Cloudflare runtime. Use it
only in an environment where controlled errors are acceptable; the endpoint intentionally creates a
Sentry event.

The endpoint has a per-IP limit of five requests per minute through
`@onderwijsin/nuxt-simple-rate-limiter`. This is best-effort abuse control, not an authentication or
security boundary. Restrict access at your proxy or deployment platform when the route is available
outside a test environment.

Configure the routes or opt out of one or both tools with `testTools`:

```ts
export default defineNuxtConfig({
  sentryConfig: {
    testTools: {
      page: { path: "/internal/sentry" },
      endpoint: { path: "/api/internal/sentry/trigger-error" }
    }
  }
});
```

Set `testTools: false` to omit both tools, `testTools: { page: false }` to omit the Nuxt UI page, or
`testTools: { endpoint: false }` to omit the server endpoint. The page remains useful for testing
client capture if the endpoint is disabled. The module registers `@nuxt/ui` only when the page is
enabled, and `@onderwijsin/nuxt-simple-rate-limiter` only when the endpoint is enabled.

## Node runtime

### Automatic startup (default)

With `autoInjectServerConfig: true`, SDK 10 uses an import of the generated preload at the start of
Nitro's entrypoint. SDK 11 uses Sentry's bundled Nitro startup, which also captures errors thrown by
Nitro routes. Both start with the ordinary Nitro command:

```sh
node .output/server/index.mjs
```

Keep initialization options in `sentry.config.ts` and leave `sentry.configDir` unset for managed
startup. Sentry checks application and layer files named `sentry.server.config.*` first. Move the
options from any such file into the shared config when switching to managed startup. Remove
`sentry.autoInjectServerSentry` and any existing Node `--import` flag when adopting SDK 11 bundled
startup.

### Explicit Node preload

Set `autoInjectServerConfig: false` when you own the production command and deliberately preload
Sentry yourself:

```ts
export default defineNuxtConfig({
  sentryConfig: { autoInjectServerConfig: false }
});
```

Start the built server from the Nuxt project root:

```sh
node --import ./.output/server/sentry.server.config.mjs .output/server/index.mjs
```

For process managers that only expose environment-variable configuration, the equivalent is:

```sh
NODE_OPTIONS="--import ./.output/server/sentry.server.config.mjs" node .output/server/index.mjs
```

Both SDK majors emit a real initializer in explicit preload mode. Keep the application’s
initialization options in `sentry.config.ts` and leave `sentry.autoInjectServerSentry` unset. On SDK
11, this mode uses the standalone SDK startup. Use automatic startup for Nitro’s error and request
instrumentation.

## Cloudflare runtime

Set Nitro's Cloudflare module preset and runtime selection happens automatically:

```ts
export default defineNuxtConfig({
  nitro: { preset: "cloudflare_module" }
});
```

Alternatively, set `sentryConfig.runtime: "cloudflare_module"` when the preset is supplied outside
the Nuxt config. The module generates a Nitro server plugin that calls `sentryCloudflareNitroPlugin`
with the same resolved server options used by Node. It also enables Nitro's Cloudflare Node
compatibility setting, which Sentry needs for request isolation.

There is no Node process or `--import` flag on Cloudflare. Deploy the regular Cloudflare Nitro
output; the generated Nitro plugin initializes Sentry in the Worker. Resolver functions still
receive `runtime: "cloudflare_module"`, so one config file can guard options that only work in Node:

```ts
import { defineSentryServerConfig, isNode } from "@onderwijsin/nuxt-sentry-config/runtime";

export default defineSentryServerConfig(({ runtime }) => ({
  integrations: isNode(runtime) ? [nodeOnlyIntegration()] : []
}));
```

Keep shared options portable, and use these guards for runtime-specific integrations, transports, or
SDK settings. `SENTRY_ORG`, `SENTRY_PROJECT`, and `SENTRY_AUTH_TOKEN` are build-time source-map
upload credentials, not Worker runtime configuration. For a deployment-specific public DSN, use
Nuxt's `NUXT_PUBLIC_SENTRY_DSN` runtime-config override rather than exposing an auth token.

## Client defaults

Client config generation is intentionally outside this module. A reusable default object is exported
for a consumer-owned `sentry.client.config.ts`. Use `defaultSentryClientConfig` with SDK 10 and
`defaultSentryConfigV11` with SDK 11.

```ts
import * as Sentry from "@sentry/nuxt";
import { defaultSentryConfigV11 } from "@onderwijsin/nuxt-sentry-config/runtime";

Sentry.init({
  ...defaultSentryConfigV11,
  dsn: "https://public-key@example.ingest.sentry.io/project-id"
});
```

### Directus preview redaction with SDK 11

Import the preview helpers from `@onderwijsin/nuxt-sentry-config/runtime`. They extend SDK 11 data
collection defaults to redact the preview query parameter, `x-directus-preview-token`, and
`Referer`. The browser hooks also remove the token from the error request URL and the Vue Router
`query.<tokenKey>` span attribute.

```ts
// sentry.client.config.ts
import * as Sentry from "@sentry/nuxt";
import { useRuntimeConfig } from "#app";
import {
  defaultSentryConfigV11,
  getSentryPreviewOptions
} from "@onderwijsin/nuxt-sentry-config/runtime";

const config = useRuntimeConfig().public;
const { hasPreviewToken, ...previewOptions } = getSentryPreviewOptions(
  window.location.search,
  config.directusClient
);

Sentry.init({
  ...defaultSentryConfigV11,
  ...previewOptions,
  dsn: config.sentry.dsn,
  integrations: hasPreviewToken ? [] : [Sentry.replayIntegration()],
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1
});
```

`hasPreviewToken` is true when Directus preview is enabled, the initial URL has a `true` preview
flag, and the token has a value. Omit Session Replay on those loads because it records the initial
URL separately. Keep the error and trace settings and any other integrations you use. Pass an
optional `shouldIgnoreEvent` callback as the third argument to retain application-specific error
filtering. Returning `true` drops that event.

```ts
// sentry.config.ts
import {
  defineSentryServerConfig,
  getSentryPreviewDataCollection
} from "@onderwijsin/nuxt-sentry-config/runtime";

export default defineSentryServerConfig({
  dataCollection: getSentryPreviewDataCollection("token")
});
```

If the app customizes `client.preview.queryKeys.token`, pass that key to the server helper. The
browser helper reads the custom keys from the supplied public Directus config.

## Source-map upload guard

`@sentry/nuxt` can register Sentry upload plugins for both Vite and the final Nitro Rollup build.
The extra Nitro pass can duplicate artifact work and significantly increase build memory, so this
module removes the Nitro upload and staging plugins by default. Set
`disableNitroSourceMapUpload: false` to retain them.

## Options

| Option                        | Default                      | Purpose                                                         |
| ----------------------------- | ---------------------------- | --------------------------------------------------------------- |
| `enabled`                     | `true`                       | Enables all module wiring.                                      |
| `dsn`                         | omitted                      | Public Sentry DSN exposed as `runtimeConfig.public.sentry.dsn`. |
| `runtime`                     | inferred                     | Overrides `node-server` or `cloudflare_module` detection.       |
| `configFile`                  | omitted                      | Consumer config file, resolved from the Nuxt root.              |
| `autoInjectServerConfig`      | `true`                       | Starts Sentry automatically on Node.                            |
| `disableNitroSourceMapUpload` | `true`                       | Removes the duplicate Nitro Sentry upload pass.                 |
| `testTools`                   | enabled                      | Optional diagnostic page and controlled-error endpoint.         |
| `testTools.page`              | `/_sentry`                   | Browser diagnostic page; set to `false` to omit it.             |
| `testTools.endpoint`          | `/api/_sentry/trigger-error` | Rate-limited deliberate-error route; set to `false` to omit it. |

## Compatibility

Requires Nuxt `^4.6.2`. Continuous validation uses Node.js 24 and the workspace's pinned Nuxt
version. The required Sentry peer range is `^10.69.0 || ^11.14.0`. Keep any other Sentry SDK
packages on the same version. The module requires Node.js 24 or newer for builds and Node
deployments.

When upgrading to SDK 11, migrate consumer-owned `sendDefaultPii` settings to `dataCollection`,
remove `enableLogs`, and use the SDK 11 client defaults shown above. See
[Sentry's SDK 11 migration guide](https://docs.sentry.io/platforms/javascript/guides/nuxt/migration/v10-to-v11/).
