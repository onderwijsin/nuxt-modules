# Nuxt module dependency audit

This audit covers the publishable modules, shared packages, package-owned playgrounds, and packed
consumer used by [issue #420](https://github.com/onderwijsin/nuxt-modules/issues/420). It compares
source, generated code, stylesheet references, and emitted declarations with each package's manifest
and tarball. Use the [dependency management guide](module-cookbook/dependency-management.md) when
revisiting these decisions.

## Nuxt compatibility

The minimum Nuxt version across the modules is 4.1.0, which introduced `moduleDependencies`. Modules
that resolve integrations from their own installation require 4.6.2, which added lookup from the
declaring module. Sitemaps shares the 4.6.2 floor of the coordinated Directus Client release.
Markdown Renderer requires 4.6.3 for Comark. Continuous validation uses the single Nuxt version
pinned in the workspace catalog. Lower bounds express the APIs and resolution behavior a module
needs. [Nuxt 4.1.0](https://github.com/nuxt/nuxt/releases/tag/v4.1.0) ·
[Nuxt 4.6.2](https://github.com/nuxt/nuxt/releases/tag/v4.6.2) ·
[Compatibility testing policy](decisions/compatibility-testing.md)

## Publishable modules

| Module               | Nuxt range | Dependency ownership and evidence                                                                                                                                                                                                      |
| -------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cache                | `^4.1.0`   | Owns cache-driver utilities, H3, and the Unstorage types it exports. Its server handlers use the host Nitro storage mount.                                                                                                             |
| Device               | `^4.1.0`   | Vue is an app peer. Crawler data is a module dependency used to generate the runtime regex.                                                                                                                                            |
| Directus Client      | `^4.6.2`   | Vue is an app peer. The module owns its SDK client, type generation, and the Turnstile integration it activates for protected auth.                                                                                                    |
| Directus Config      | `^4.1.0`   | Jiti loads configuration and SDK types describe its public contract. Generated config imports refer to the module's own published subpaths.                                                                                            |
| Directus Prerenderer | `^4.1.0`   | Owns a build-time SDK client. When the app registers Directus Config, Nuxt orders it before the prerenderer.                                                                                                                           |
| Directus Sitemaps    | `^4.6.2`   | The application supplies Directus Client `>=0.4.0 <1.0.0` for the shared server runtime and Sitemap `^8.0.0` for XML. Executable shared configuration is optional.                                                                     |
| Healthcheck          | `^4.1.0`   | Generated endpoints and handler types use the declared H3 package. Probe helpers are module-owned.                                                                                                                                     |
| Loops Renderer       | `^4.1.0`   | Nuxt UI and Vue are app peers. Loops Core, typography, and the CSS build inputs are module dependencies.                                                                                                                               |
| Markdown Documents   | `^4.1.0`   | Owns H3 and YAML. Its generated registry imports the module's own server export. Optional indexing consumes the app's registered integration.                                                                                          |
| Markdown Renderer    | `^4.6.3`   | Shares Comark Vue, Comark, Nuxt UI, and Vue with the app. Component Meta is a module dependency. Shiki examples and fixtures use development or playground dependencies.                                                               |
| Newsletter Signup    | `^4.6.2`   | Nuxt UI is an app peer. The module registers its bundled rate limiter and owns its HTTP and validation helpers.                                                                                                                        |
| Redirects            | `^4.1.0`   | Vue is an app peer. The Pinia integrations are optional and the fetch-only client entrypoint uses the declared fetch client.                                                                                                           |
| Sentry Config        | `^4.6.2`   | The SDK and Vue are app peers. Nuxt UI is optional for the diagnostics page. H3 backs the diagnostic handler and the rate limiter is registered from the module's dependencies.                                                        |
| Simple Rate Limiter  | `^4.1.0`   | Owns its validation and H3 dependencies. Rate limiting uses the host's configured Nitro storage.                                                                                                                                       |
| Static Text          | `^4.1.0`   | Uses public self-references in emitted types and imports the host's Nuxt app APIs through `#app`. The app supplies the build-time text dictionary.                                                                                     |
| Storage Admin        | `^4.1.0`   | Vue is an app peer. Nuxt UI is only needed for the enabled development page. H3, fetch, and storage declarations match the package manifest.                                                                                           |
| Tailwind Breakpoint  | `^4.1.0`   | Vue, Nuxt UI, and VueUse Core are app peers. Its published declarations import the Nuxt schema package.                                                                                                                                |
| Theme Customizer     | `^4.6.2`   | Shares the application's Vue, Nuxt UI, and Pinia integrations. Owns the rate limiter and isolated VueUse Core helpers. VueUse Nuxt registration remains with the app ([#388](https://github.com/onderwijsin/nuxt-modules/issues/388)). |
| Turnstile            | `^4.6.2`   | Nuxt UI and Vue are app peers. The wrapper supplies and registers its upstream Turnstile implementation.                                                                                                                               |
| UI Form Extensions   | `^4.1.0`   | Nuxt UI and Vue are app peers. The emitted form composable types refer to Vue's reactive types.                                                                                                                                        |
| Webmanifest          | `^4.6.2`   | Keeps Nuxt Image, Site Config, and Schema.org as module dependencies to provide the documented automatic registration.                                                                                                                 |

## Shared packages and playgrounds

- **Module Utils** publishes Nuxt schema and H3 types and uses Zod as a peer because consumers can
  pass their Zod schemas into its build helpers. Directus SDK remains a package dependency. The
  build bundles the small Scule utility where it is used.
- **Playground Layer** is private. It owns Nuxt UI, the Lucide icon collection, and the Tailwind
  package imported by its stylesheet. The individual playgrounds declare their own direct imports.
- **Test Utils** is private. Its Nuxt test utilities, H3, and Vue mocks are local development
  dependencies. Published packages resolve their own runtime imports and do not package Test Utils.
- The exact catalog selections, frozen installs, and existing release-age settings apply to the
  workspace. The Vue override intentionally aligns workspace SSR runtimes. The Zod override fixes
  the workspace validation baseline. Packed applications resolve the published peers themselves.

## Follow-up boundaries

### Nitro runtime ownership

Cache, Directus Client, Healthcheck, Redirects, Sentry Config, Simple Rate Limiter, Storage Admin,
and Theme Customizer retain the Nitro 2 runtime imports they ship today. Nuxt's server build maps
those imports to its Nitro runtime. Moving to a different Nitro generation or requiring applications
to install Nitro as a direct peer needs a coordinated server API and host-app upgrade. Track that
migration separately from declaration fixes.

### Conditional dependency options

Nuxt evaluates `moduleDependencies` before module setup and does not pass resolved inline options to
the callback. Storage Admin handles its inline diagnostic UI switch explicitly. Additional changes
to option-dependent registration across modules should be coordinated around the host's supported
configuration forms. [Nuxt issue #36804](https://github.com/nuxt/nuxt/issues/36804)

## Validation

The repository's [packed consumer](workspace.md#external-consumer-validation) exercises the
installed artifacts with Nuxt 4.6.3. Check optional features both in an enabled configuration and in
a focused app without their optional packages. Use targeted reproductions for version-specific
compatibility reports.
