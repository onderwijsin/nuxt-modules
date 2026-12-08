# External consumer

This fixture validates the packed Nuxt modules from outside the workspace. The runner installs the
tarballs in the supplied package manifest and rejects incomplete internal workspace dependency
closures instead of silently taking another `@onderwijsin/nuxt-*` package from the npm registry.
Third-party dependencies are resolved normally by pnpm.

Each module discovered under `modules/` needs a matching `fixture/consumer-layers/<module-name>/`
layer with a Nuxt config, API sanity endpoint, and page sanity check. The focused profile checks
every active layer through both API and rendered HTML. A full profile adds release-level checks such
as health, redirects, and webmanifest behavior.

Run the contract tests with `pnpm exec vitest run integration/external-consumer/__tests__`. To run
the packed consumer locally, first build and pack the workspace, then use
`pnpm validate:external-consumer --packages-dir=/path/to/artifacts`.

When Directus Client is packed, the runner typechecks a Nuxt app plugin against the installed
package. The plugin checks the inferred payload for each authentication hook with schema generation
disabled in the shared Directus config.

For Sentry compatibility checks, include the Sentry config module and its internal dependency
closure in the artifact set. The normal run installs its catalog-pinned SDK peer. Repeat with
`--sentry-sdk-version=11.14.0` to exercise SDK 11 against the same artifacts. The Sentry layer uses
a local transport to verify initialization, capture, the selected SDK's defaults, and consumer-owned
redaction. SDK 11 also checks that Nitro captures a thrown route error exactly once and that the
preview data collection helper redacts a synthetic query credential and preview request headers.
Consumer configuration is typechecked against the installed SDK.

Theme customizer runs without a VueUse Nuxt integration by default. Repeat its focused packed
consumer with `--vueuse-nuxt-version=14.4.0` and `--vueuse-nuxt-version=15.0.0` to check
application-owned integrations. These runs prepare and typecheck the published picker/editor
runtime, build the application, and serve the editor and picker fixture. The module keeps
`@vueuse/core` as an isolated utility dependency; it does not register the application's
`@vueuse/nuxt`.

The theme profile uses the workspace's Vue Router version for Nuxt's generated Volar plugin.

When Module Utils is packed, the runner typechecks and executes its package-owned consumer fixture
against the application's Zod and Nuxt Kit logger. This checks inferred transformed/defaulted
options, composition with the exported `enabled` schema, and existing lifecycle, disabled, and error
behavior. The normal profile installs the catalog-pinned Zod peer. Repeat a focused Module Utils
artifact set with `--module-utils-compatibility` to check Nuxt / Nuxt Kit 4.6.2 and Zod 4.6.7
without applying the workspace's dependency overrides.
