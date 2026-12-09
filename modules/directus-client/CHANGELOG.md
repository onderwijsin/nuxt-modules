# Changelog

## 0.16.0

### Minor Changes

- 5f12a65: Upgrade Directus Config and Directus Client together to infer current-user mapper inputs from the
  generated user schema and `client.auth.user.fields`. Nested selections expose the requested fields,
  including on custom user relations. Keep optional access for omitted or nullable values.
  `useDirectusUser()` still infers the mapper's return type. Standalone config and apps with schema
  generation disabled retain the SDK fallback. Run `nuxt prepare` and `nuxt typecheck` after upgrading.

### Patch Changes

- 5f12a65: Nuxt apps infer the existing payloads for all four Directus authentication hooks, including when
  `client.typegen.enabled` is `false`. If you added your own `RuntimeNuxtHooks` augmentation for
  these hooks, remove it after upgrading and run `nuxt typecheck`.
- Updated dependencies [5f12a65]
  - @onderwijsin/nuxt-directus-config@0.12.0

## 0.15.0

### Minor Changes

- 5368aee: Add opt-in public user registration and email verification to `useDirectusAuth()`. To enable the
  flow, set `client.auth.enabled` and `client.auth.enableUserRegistration` to `true`, supply a local
  `client.auth.verificationPath`, and set `NUXT_PUBLIC_SITE_URL` to the public application base URL.

  In Directus, enable Public Registration and Email Verification, configure the registration role,
  and allow the full callback URL in `USER_REGISTER_URL_ALLOW_LIST`. Submit the registration form
  with `registerUser({ email, password, first_name?, last_name? })`, then read the emailed `token`
  query parameter on your callback page and call `verifyRegisteredUser(token)` from the browser.
  When using Turnstile, send the registration widget token for the `registerUser` action.

  The feature defaults to disabled. After enabling it, run `nuxt prepare`, typecheck and build your
  application, then test registration, email verification, and sign-in using a fresh account.

### Patch Changes

- Updated dependencies [5368aee]
  - @onderwijsin/nuxt-directus-config@0.11.0

## 0.14.0

### Minor Changes

- 7289c63: **Breaking compatibility change:** these releases require Nuxt 4.1 or later within Nuxt 4.
  Use the highest minimum among the modules you are upgrading. Keep your existing Nuxt version
  if it meets that minimum.

  | Minimum | Modules                                                                                                        | Command if your app is below the minimum |
  | ------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
  | 4.6.3   | Markdown Renderer, covered in its Comark migration note                                                        | `pnpm add 'nuxt@^4.6.3'`                 |
  | 4.6.2   | Directus Client, Directus Sitemaps, Newsletter Signup, Sentry Config, Theme Customizer, Turnstile, Webmanifest | `pnpm add 'nuxt@^4.6.2'`                 |
  | 4.1.0   | All other upgraded modules                                                                                     | `pnpm add 'nuxt@^4.1.0'`                 |

  Use Node.js 24 or newer and check the requirements of your selected Nuxt version. Nuxt 4.6.2
  and 4.6.3 require Node.js 24.15 or newer on the Node 24 line.

  This Nuxt upgrade requires only a compatible Nuxt installation. Other notes for your module
  cover any changed peers and feature-specific steps. Run `pnpm exec nuxt prepare`,
  `pnpm exec nuxt typecheck`, and `pnpm exec nuxt build`, then exercise the module features
  your app uses.

### Patch Changes

- Updated dependencies [7289c63]
  - @onderwijsin/nuxt-directus-config@0.10.0
  - @onderwijsin/nuxt-turnstile@0.4.0

## 0.13.0

### Minor Changes

- 1a73f28: Guest invitation pages can call `await useDirectusAuth().acceptInvite(token, password)` to accept a
  Directus invitation and set the invitee's initial password. Applications can replace their custom
  same-origin invitation handler with this method and keep their own sign-in and navigation flow.
  Read expected rejections with `useDirectusError`. Existing consumers need no migration.

  Typecheck and build the application, then verify invitation acceptance and rejection as a guest.

- 1a73f28: Import `isDirectusPreviewUrl` from `@onderwijsin/nuxt-directus-client/runtime` to detect the preview
  flag before route state is available in app code or Nitro. Pass the URL query string and public
  Directus client preview options. The check respects custom preview keys and returns `true` when
  preview is enabled and at least one flag value is `true`.

  Existing applications need no migration. To adopt the helper, typecheck and build the application,
  then verify the caller on an ordinary URL and a URL with the configured preview flag.

## 0.12.6

### Patch Changes

- 6f09e76: Preserve expected password-login and magic-link authentication error codes in production HTTP responses, including OTP challenges, while excluding private upstream error details.

## 0.12.5

### Patch Changes

- 2511e6f: Preserve upstream magic-link redemption errors so consumers can detect INVALID_OTP and retry the same unconsumed token with an authenticator code.

## 0.12.4

### Patch Changes

- b1ab5dd: Remove the captured preview token from the browser URL after mounting using router replacement,
  preserving other query parameters and the hash. Client navigation retains the in-memory credential;
  reloading the cleaned URL requires reopening the original preview link to restore the credential.
- b1ab5dd: Refresh prerendered Nuxt data after each preview page finishes loading. Retain the initial preview
  credential across client navigation and carry it to the same-origin REST proxy in a stripped header,
  preserving authenticated-session precedence.

## 0.12.3

### Patch Changes

- 2baaa95: Compile generated server entrypoints and their dependencies through Nitro in development and production so virtual runtime imports resolve correctly.

  Migration: no application code or configuration changes are required. Upgrade the affected modules
  you use, restart the Nuxt development server, and rebuild and redeploy production applications.
  Existing redirect sources, healthcheck components, metadata routes, and Directus user mappers keep
  their current APIs and configuration.

  If you replaced a Directus-backed redirect source with manual REST requests to avoid
  `ERR_PACKAGE_IMPORT_NOT_DEFINED` for `#imports`, you may switch back to the documented
  `@onderwijsin/nuxt-directus-client/runtime/server` entrypoint after upgrading
  `@onderwijsin/nuxt-redirects`. Keeping the REST source is also supported; removing that workaround
  is optional.

## 0.12.2

### Patch Changes

- a1ccda0: Preserve selected fields and expanded nested relation types in application and server item-by-path lookups, including version previews.

## 0.12.1

### Patch Changes

- 0381721: Use application-owned vue peer dependencies to preserve shared runtime identity. Keep exact catalog-pinned development installations and automatic Nuxt module registration.
- Updated dependencies [0381721]
  - @onderwijsin/nuxt-turnstile@0.3.4

## 0.12.0

### Minor Changes

- 0910b57: Separate stable authentication facts from mutable current-user data. The auth snapshot contains
  only `userId` and `requiresTfaSetup`; configure `client.auth.user.fields` for profile data and use
  `useDirectusUser()` to fetch it, optionally map it server-side, and refresh it after profile
  mutations. The browser and SSR use the same current-user route, including SSR session-cookie
  rotation.

### Patch Changes

- 0910b57: Refactor module setup into focused configuration and capability registration helpers.
- 0910b57: Respect raw Nuxt configuration overrides when resolving the optional Turnstile module dependency.
- 0910b57: Generate the current-user response type from its selected fields or executable mapper, including
  custom `directus_users` fields when schema type generation is enabled. Preserve the generated type
  through the composable declaration, and type standard mapper input fields from the Directus SDK.
- Updated dependencies [0910b57]
- Updated dependencies [0910b57]
  - @onderwijsin/nuxt-directus-config@0.9.0

## 0.11.1

### Patch Changes

- 1d5281e: Restore the Nuxt/Nitro authentication runtime boundary for SSR session hydration.

## 0.11.0

### Minor Changes

- a369c8a: Allow configuring a custom upstream base URL for Directus asset proxy requests.
- 1673d1c: Add opt-in pruning for stale Directus asset-cache entries, with throttled request cleanup and an exported consumer-owned Nitro task.
- 1f5e6f5: Disable Directus preview query handling by default; applications must explicitly enable the preview option.
- e09f2ae: Remove the project-specific `CandidateStatuse` type-name override and the unused `applyTypeNameOverrides` configuration option from Directus type generation.
- a369c8a: Rename the shared Directus instance credential from `staticToken` to `proxyToken` and document its delegated public-proxy permissions.

### Patch Changes

- e09f2ae: Own the lazy Directus asset cache handler in the Nitro application lifecycle.
- 20ada0c: Use process-local or atomic Redis refresh coordination with explicit, short-lived result expiry.
- 1f5e6f5: Keep SSR authentication hydration available during transient Directus refresh outages by falling
  back to the trusted local session snapshot.
- 1f5e6f5: Prefer authenticated session credentials over preview tokens for Directus requests while keeping preview version selection request-scoped.
- a369c8a: Use ephemeral cryptographic session secrets during CI and prepare instead of the development fallback.
- a369c8a: Use the configured proxy credential for event-less server Directus requests.
- a369c8a: Make Directus refresh requests single-attempt and preserve sessions during transient refresh failures.
- a369c8a: Reject overlapping Directus proxy namespaces and enforce canonical upstream path boundaries.
- a369c8a: Harden the REST proxy's request and response header policies and preserve upstream HTTP errors.
- e09f2ae: Mark session-backed Directus asset responses as private and non-cacheable for downstream clients.
- e09f2ae: Split cached and uncached Directus asset handlers and restore streaming proxy delivery when caching is disabled.
- Updated dependencies [a369c8a]
- Updated dependencies [1673d1c]
- Updated dependencies [1f5e6f5]
- Updated dependencies [a369c8a]
- Updated dependencies [e09f2ae]
- Updated dependencies [a369c8a]
  - @onderwijsin/nuxt-directus-config@0.8.0

## 0.10.0

### Minor Changes

- 4a319e4: Remove the direct Nitro SSR auth bridge, restore Nuxt request-aware auth transport, and preserve
  automatic SSR session refresh through the Nitro request context boundary.

## 0.9.1

### Patch Changes

- 4393d44: Normalize Directus asset proxy `Vary` headers to the `Accept` representation used by the optional asset cache.
- 4393d44: Restore runtime-safe Nitro storage loading for Directus authentication refresh coordination and asset caching.

## 0.9.0

### Minor Changes

- 693e00e: Add optional `ocache`-backed caching for public anonymous Directus assets using an application-provided Nitro storage mount.

### Patch Changes

- Updated dependencies [693e00e]
  - @onderwijsin/nuxt-directus-config@0.7.0

## 0.8.1

### Patch Changes

- d1f5a9a: Preserve refreshable Directus sessions when access tokens expire, and refresh authentication state during SSR and session snapshot reads.

## 0.8.0

### Minor Changes

- 40b3122: Allow Directus refresh timing and attempts to be configured, retry transient refresh failures with ofetch, and continue refreshing expired access tokens while Directus accepts the refresh token.

## 0.7.0

### Minor Changes

- 8927938: Add a dedicated Directus assets proxy with anonymous-first, session-escalating authentication and configurable public-only behavior.

### Patch Changes

- Updated dependencies [8927938]
- Updated dependencies [8927938]
  - @onderwijsin/nuxt-directus-config@0.6.0
  - @onderwijsin/nuxt-turnstile@0.3.3

## 0.6.5

### Patch Changes

- 0346bec: Catch magic request errors and throw nuxt error
- Updated dependencies [0346bec]
  - @onderwijsin/nuxt-turnstile@0.3.1

## 0.6.4

### Patch Changes

- Updated dependencies [4a5384a]
  - @onderwijsin/nuxt-turnstile@0.3.0

## 0.6.3

### Patch Changes

- 07db095: Catch magic link redemption error so failed requests are not hanging indefinitely
- Updated dependencies [07db095]
  - @onderwijsin/nuxt-turnstile@0.2.10

## 0.6.2

### Patch Changes

- af7c80c: Fix SSR authentication from asynchronous Nuxt page middleware by resolving server runtime
  configuration through the current Nitro request event instead of relying on ambient Nuxt composable
  context. Consumers no longer need to wrap `useDirectusAuth()` calls in `runWithContext()`.
- af7c80c: Fix a server-runtime startup failure by resolving Directus configuration from the current H3 event
  instead of importing Nitro's runtime barrel. This prevents generated Nitro virtual dependencies from
  being loaded into application runtime code while keeping SSR authentication independent of ambient
  Nuxt composable context.

## 0.6.1

### Patch Changes

- 99835ec: Fix SSR authentication from asynchronous Nuxt page middleware by resolving server runtime
  configuration through the current Nitro request event instead of relying on ambient Nuxt composable
  context. Consumers no longer need to wrap `useDirectusAuth()` calls in `runWithContext()`.

## 0.6.0

### Minor Changes

- 6d438f7: Add complete SSR support to `useDirectusAuth()` authentication operations.

  - Login, refresh, logout, password reset, password-reset requests, magic-link requests, and
    magic-link redemption now execute directly against the request-bound server utilities during SSR.
  - Browser calls continue to use the same-origin `/_directus/auth` proxy handlers.
  - Public authentication handlers continue to enforce CSRF and Turnstile validation, while trusted
    SSR calls avoid the internal HTTP hop and browser-only security metadata requirements.
  - Shared server utilities keep SSR and HTTP-handler Directus payloads and session behavior aligned.

  This is a minor release because authentication operations that previously failed during SSR, most
  notably magic-link redemption from initial page middleware, are now supported.

### Patch Changes

- 6d438f7: Remove the temporary `client.nuxtBaseUrl` option from the Directus client and shared Directus
  configuration schemas.

  Authentication no longer needs an application base URL because SSR operations execute through the
  request-bound server bridge, while browser operations continue to use relative same-origin proxy
  paths. Consumers should remove `client.nuxtBaseUrl` from their configuration.

- Updated dependencies [6d438f7]
  - @onderwijsin/nuxt-directus-config@0.5.2

## 0.5.2

### Patch Changes

- d225f8f: Use an absolute Nuxt application URL for server-side Directus authentication proxy requests while preserving relative same-origin browser requests.
- Updated dependencies [d225f8f]
- Updated dependencies [70baa65]
  - @onderwijsin/nuxt-directus-config@0.5.1

## 0.5.1

### Patch Changes

- e4e25d3: Add `useDirectusServerAuth` for reading the current token-free Directus session in Nitro handlers.

## 0.5.0

### Minor Changes

- de57301: Add conditional magic-link request and redemption Nitro routes. Redemption always uses Directus
  `mode: "json"` and stores the resulting authentication in the existing sealed session. Add a
  dedicated `magicLinkRequest` Turnstile action.
- de57301: Add the client authentication facade for Directus magic links, including `requestMagicLink` and
  `redeemMagicLink`, plus `magicLinksEnabled` and `requiresTfaSetup` state. Invalid local magic-link
  tokens now normalize to `INVALID_MAGIC_LINK_TOKEN_INPUT` and `isInvalidMagicLinkTokenInput`.
- de57301: Refactor authentication session construction so login and refresh share the same validated session
  path, and expose the server-derived `requiresTfaSetup` flag in the token-free session snapshot.

  This changes nullable identity fields in `DirectusSessionSnapshot` from optional properties to
  explicit `null` values when Directus does not return them. The TFA flag is informational only;
  consuming applications remain responsible for TFA setup UX and navigation.

### Patch Changes

- 451c582: Raise the supported and validated Node.js baseline to Node.js 24.
- Updated dependencies [de57301]
- Updated dependencies [1e30fbb]
- Updated dependencies [451c582]
  - @onderwijsin/nuxt-directus-config@0.5.0
  - @onderwijsin/nuxt-module-utils@0.5.1
  - @onderwijsin/nuxt-turnstile@0.2.9

## 0.4.1

### Patch Changes

- 979e8f3: Share the typed Directus REST client factory across Directus modules and isolate best-effort
  prerender failures to the collection page that failed.
- Updated dependencies [979e8f3]
- Updated dependencies [979e8f3]
- Updated dependencies [979e8f3]
- Updated dependencies [979e8f3]
  - @onderwijsin/nuxt-directus-config@0.4.0
  - @onderwijsin/nuxt-module-utils@0.5.0
  - @onderwijsin/nuxt-turnstile@0.2.8

## 0.4.0

### Minor Changes

- 300d504: Seal Directus authentication session cookies with H3 authenticated encryption, add active/previous
  session-secret rotation, and add a local sealed-session playground inspection page.

### Patch Changes

- 300d504: Harden Directus sessions by enforcing payload expiry, masking playground diagnostics by default,
  isolating the inspection route to development, and sealing refresh results stored in Nitro storage.
- c8350e1: Bound Directus authentication request fields and expose structured, field-specific errors for local validation failures before forwarding values upstream.
- Updated dependencies [d4460bc]
- Updated dependencies [300d504]
  - @onderwijsin/nuxt-directus-config@0.3.0

## 0.3.0

### Minor Changes

- 6826e72: Rename the Directus client module and package from `@onderwijsin/nuxt-directus` to `@onderwijsin/nuxt-directus-client`. This new package replaces the old package; update the Nuxt module/config key to `directusClient` and install the new package name.
- 44945f6: Align Directus module options with the shared `instance` and `client` configuration shape.

### Patch Changes

- c5b960c: Resolve conditional Directus module dependencies from executable shared configuration during Nuxt dependency discovery.
- f78b723: Co-locate public module option types with their Zod schemas and preserve runtime domain types in published runtime-owned locations.
- 1fbac08: Expose the server Directus composables through a published runtime subpath for reusable Nitro code.
- Updated dependencies [44945f6]
- Updated dependencies [44945f6]
- Updated dependencies [91ebdd2]
- Updated dependencies [b7a6f6f]
- Updated dependencies [b7a6f6f]
- Updated dependencies [c5b960c]
- Updated dependencies [b1cd828]
- Updated dependencies [f78b723]
- Updated dependencies [b7a6f6f]
- Updated dependencies [91ebdd2]
  - @onderwijsin/nuxt-directus-config@0.2.0
  - @onderwijsin/nuxt-turnstile@0.2.7
  - @onderwijsin/nuxt-module-utils@0.4.0

## 0.2.0

### Minor Changes

- f96d521: Harden Directus proxy and error handling, make type generation explicitly configurable, and improve module validation coverage.
- 402843c: Add opt-in Turnstile protection for Directus login and password-reset requests.
- 3e13ec3: Scaffold the server-safe Directus module, validate its proxy and command boundaries, and add deterministic Directus schema generation with opt-in normalization.
- 743f501: Implement the Directus REST proxy, request-scoped server client, browser proxy client, and typed
  `useDirectus`/`useDirectusServer` command helpers with server-only credential selection.
- 572bfa8: Add preview-aware `readItems` item-by-path helpers and stable Directus error normalization.
- e4467b8: Add optional cookie-backed Directus session authentication with safe user snapshots, refresh
  coordination, and the useDirectusAuth facade.
- f1efb3c: Enable all Directus type-generation augmentations by default.

### Patch Changes

- 3de1936: Reject cross-origin and headerless authentication mutations before they can change a cookie-backed
  Directus session.
- 9466e21: Clarify Directus configuration, composables, version previews, authentication, type generation, and proxy behavior in the consumer documentation.
- e4467b8: Align recognized Directus error codes with the documented core codes, add common UI error
  shortcuts, and add a playground for common error scenarios.
- c50f1f4: Require `baseUrl` for enabled configurations, ignore session cookies when auth is disabled, and
  reject cross-origin credentialed proxy mutations.
- 5d5e665: Fix the type-generation optional-field transform's complex-type detection regex.
- Updated dependencies [743f501]
- Updated dependencies [93f1b2f]
  - @onderwijsin/nuxt-module-utils@0.3.1
  - @onderwijsin/nuxt-turnstile@0.2.6

## 0.1.0

- Scaffold the server-safe Directus Nuxt module and validate its initial configuration surface.
