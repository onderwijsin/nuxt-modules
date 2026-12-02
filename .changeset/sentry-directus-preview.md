---
"@onderwijsin/nuxt-sentry-config": minor
---

SDK 11 applications can import `getSentryPreviewOptions` and `getSentryPreviewDataCollection` from
`@onderwijsin/nuxt-sentry-config/runtime` to redact Directus preview credentials. Spread the
browser options into `Sentry.init()` and use `hasPreviewToken` to omit Session Replay on tokenized
preview loads while continuing to capture errors and traces. Use the data collection helper in
`sentry.config.ts` with the app's preview token query key.

Existing configurations require no migration. Typecheck and build the application, then verify a
preview with a synthetic credential and a regular page load against a local Sentry transport.
