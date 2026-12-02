# Markdown renderer architecture

This is a maintainer map of the module's build-time and runtime paths. The public API and usage
examples live in [README.md](README.md).

## Rendering path

`src/module.ts` validates options, registers Comark and Nuxt UI, and connects the build-time and
runtime pieces. During Nuxt's `components:extend` hook, `src/config/components.ts` selects direct
children of the renderer directories, gives consumer components precedence over built-ins, and
generates a lazy manifest. `src/runtime/app/utils/component-manifest.ts` resolves Comark node names
against that manifest and optional component sets. `MarkdownRenderer.vue` uses the resolver to
render content. `src/runtime/app/utils/resolve-reference-path.ts` is only the default fallback for
the `MarkdownReference` component; an application can replace it through the module option.

Vue, Nuxt UI, and the Comark Nuxt/Vue/core packages are application-owned peers. Development uses
the exact catalog pins, but packed consumers supply compatible versions. Comark resolves globally
registered Prose components through Vue's current rendering instance; a separate Vue runtime can
lose that instance during SSR and emit raw HTML while the client renders Prose components. Keep
Comark package versions aligned and validate the packed consumer with a different Vue patch.

When `videoBaseUrl` is configured, `MarkdownRenderer.vue` dynamically imports the video-source
plugin during async setup and appends it to caller plugins. Keep that import conditional and avoid
static imports of the same plugin. The plugin captures the app-config base URL at creation and
rewrites relative string sources in its Comark `post` hook. Vue's compiled top-level await preserves
the setup context; Nuxt supplies the async rendering boundary.

`MarkdownRelatedItemList` accepts ordered CMS selections and delegates presentation to the built-in
`MarkdownItemList`. The renderer uses component filenames as node names by default, so
`MarkdownItemList` is exposed under its own name. `resolveRendererNodeName` maps
`MarkdownRelatedItemList` and `MarkdownReference` to the CMS-owned names `RelatedItemList` and
`Reference`. `runtime/shared/types.ts` owns the plain `RelatedItem` interface;
`map-related-items.ts` applies consumer callbacks without reordering or runtime validation. As with
references, consumers own validation at their CMS/content ingestion boundary. The `referenceConfig`
and `relatedItemListConfig` options are strict objects of optional callback paths. Both use
`linkResolver`; the related-list object also accepts `mapItem`. Module setup resolves each path
through Nuxt Kit and aliases it to its default-exported callback, with built-in fallbacks for
omitted paths. Callbacks may return values or promises. `use-markdown-callback-data.ts` uses Nuxt
async data to await results in SSR and islands, hydrate from those results, and refresh after prop
changes in client previews. The related-item mapper contributes only fields used to render the row
to the hydration payload. Nuxt deduplicates overlapping resolutions by keeping the latest result.
The renderers keep labels and leave links unset while results are pending or when their callbacks
fail. The old flat `resolveReferencePath` and `relatedItemList` options are rejected. Like
`Reference`, this CMS-owned node bypasses component sets and is excluded from editor metadata. The
metadata source bundle includes shared types so imported `MarkdownItemList` prop types still resolve
when parsing packaged sources.

## Editor metadata path

`src/schema/editor-component-schema.ts` owns the Zod contracts and all derived types for the
author-written macro input, its normalized enrichment, and the endpoint output. The app-side
`defineEditorComponentSchema` function is intentionally inert: its argument type comes from that
contract, while `nuxt-component-meta` extracts its call at build time.

`src/config/component-meta.ts` validates the extracted macro input and converts editor conveniences
such as `input` and `deprecated` to namespaced tags. Invalid macro input is reported through a build
warning with Zod's nested field path, then its overrides are omitted. The generated
`nuxt-component-meta` registry also contains Vue prop types, nested schemas, defaults, and JSDoc. On
module builds, the build copies every direct Vue file in the built-in renderer directory and
`src/config/built-in-component-meta.ts` points metadata parsing at those packaged typed sources,
while runtime registration uses their compiled Vue components. This keeps props, defaults, slots,
and macro tags available from a published package. On the server,
`src/runtime/server/utils/metadata.ts` recursively merges that inferred structure with the
namespaced enrichment and validates the resulting editor schema. The merge keeps inferred property
names as identifiers and includes explicitly supplied display labels. It accepts array item schemas
as arrays or numeric-keyed maps, both of which occur in generated component metadata. Partial
namespaced metadata from `extendComponentMeta` remains supported. The special input definitions
specify both their names and supported inferred property types, plus any required per-input
configuration. The server checks these before applying a type override. Configured inputs are
carried through the `specialInputType` tag's `config` field in the endpoint output.
`defineSpecialInput` derives the endpoint and macro object schemas from each control's strict config
schema, and the transformer forwards those validated fields without a per-input mapping. String
shorthand is allowed when the config schema accepts an empty object. The checklist at the top of the
schema file covers adding a control. `component-metadata-handler.ts` handles CORS, component-set
selection, and the HTTP response. The endpoint returns an array of editor components; `Reference`
and `RelatedItemList` are omitted because the CMS owns those editor nodes.

Inference and merge precedence belong in `metadata.ts`, not in the Zod schemas: TypeScript supplies
the prop structure, and the macro only overrides editor-specific fields. The schemas validate each
stage and provide its TypeScript types. Keep app imports of this contract type-only so the editor
schema validator stays out of the client bundle. The build emits this shared contract to
`dist/schema/` so the published app declarations and server utilities resolve the same schema.

By default, the `component-meta:extend` hook limits parser components to direct children of the
built-in and configured consumer renderer directories. After typed-source replacement, checker
inputs are the retained source files, so broad registered directories and nested non-renderer files
are not checker roots. `scopeComponentMeta: false` skips both restrictions and keeps typed-source
replacement for built-ins. No package exclusion list is applied by the renderer.
