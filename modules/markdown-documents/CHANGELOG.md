# Changelog

## 0.4.1

### Patch Changes

- 0ab1aaf: Keep pages covered by AI Ready's named sitemap sections out of the `llms.txt` fallback when `dedupeAiReadyLlmsSitemapEntries` is enabled. The fallback still lists sitemap pages without a named section or curated document entry, including pages that share a route prefix with a named section.

  Existing configuration works as-is. After upgrading, check `/llms.txt` and the linked section files for duplicate pages.

## 0.4.0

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

## 0.3.0

### Minor Changes

- b071a4e: Deduplicate the sitemap entries AI Ready adds to runtime `/llms.txt` when curated Markdown listings
  already cover the same URLs. Opt in with AI Ready 3.6.1 or a later 3.6 patch.

  ```ts
  export default defineNuxtConfig({
    markdownDocuments: {
      dedupeAiReadyLlmsSitemapEntries: {
        title: "Overige pagina's",
        description: "Andere openbare pagina's op deze website.",
      },
    },
  });
  ```

  The adapter replaces AI Ready's automatic `Pages` list and respects `aiReady.llmsTxt.sitemaps`.
  Remove any `aiReady.llmsTxt.pages: false` setting you added for deduplication. Leave the option
  unset to keep the existing discovery behavior. For runtime updates, serve `/llms.txt` from Nitro.
  After building the app, confirm that a curated document appears with its Markdown link and a page
  outside the curated sections appears once under the configured heading.

## 0.2.0

### Minor Changes

- 47a3b82: Integrate opted-in Markdown document definitions with Nuxt LLMS sections and full document output, using validated listings and Markdown URLs.
- 98b04dc: Add an experimental nuxt-ai-ready 2.5.3 integration that includes opted-in document sections in llms.txt at request time.
- 98b04dc: Supply original Markdown documents and arbitrary frontmatter to AI Ready's source and conversion hooks instead of relying on HTML conversion.

### Patch Changes

- 47a3b82: Derive the module options type from its validation schema to keep configuration types synchronized.

## 0.1.0

### Minor Changes

- f30f065: Add the contentType option with plain and markdown formats, defaulting to plain. Serve the configured MIME type with UTF-8 and unchanged document bytes. Request headers do not override it.
- f30f065: Add typed server document definitions, validated configuration including an optional nullable rawPrefix with no prefix by default, deterministic server-only discovery, route validation and development registry reloads.
- f30f065: Add scoped plain-text Markdown delivery with YAML 1.2 frontmatter, recursive JSON validation,
  method guards. Preserve canonical HTML and unrelated routes.
- f30f065: Remove the inert module and document prerender options. Unsupported options now fail validation instead of silently doing nothing. Configure prerender routes in the consuming Nuxt application; built-in prerender orchestration is deferred.
- f30f065: Add the Markdown Documents development scaffold, Nuxt registration, and documentation.
- f30f065: Add server-only structured document resolution, independent typed metadata listing, and Markdown URL derivation using the application base URL and optional raw prefix. Validate canonical paths and callback results, preserve null for unavailable documents, and sanitize consumer callback failures.

### Patch Changes

- f30f065: Separate YAML frontmatter from the Markdown body with exactly one blank line. Normalize leading
  blank body lines only when metadata is present; preserve bodies with empty frontmatter unchanged.
- f30f065: Include the changelog in the published package alongside the built module, declarations, README and license.
- f30f065: Register document delivery as scoped runtime middleware instead of a global document scanner. Remove build-time inspection and collision checks for application pages and server routes. Consumers are responsible for keeping document-owned Markdown URLs distinct from other application routes, assets and modules.

Release notes are managed with Changesets.
