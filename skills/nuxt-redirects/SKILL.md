---
name: nuxt-redirects
description:
  Use when configuring @onderwijsin/nuxt-redirects, writing redirect sources, scheduling refreshes,
  or integrating redirect webhooks.
---

Use `@onderwijsin/nuxt-redirects` for provider-agnostic redirects indexed in Nitro storage. Do not
perform provider I/O from request middleware: sources run only when a consumer refreshes the index.

## Installation

Requires Nuxt `^4.1.0` and Node.js 24 or newer.

```sh
pnpm add @onderwijsin/nuxt-redirects @pinia/nuxt pinia pinia-plugin-persistedstate vue
```

The application supplies Vue and the Pinia packages as peers. Install Pinia for the default client
store. With `store: false`, the Pinia peers are optional and client route middleware fetches
redirects from the application's lookup endpoint. Nuxt registers the store integrations when
enabled.

The module adds the application’s Pinia package to Nuxt’s transpilation list so its Vue feature
flags are compiled for SSR.

## Setup

```ts
export default defineNuxtConfig({
  modules: ["@onderwijsin/nuxt-redirects"],
  redirects: {
    serverMiddleware: true,
    store: true,
    routeMiddleware: true,
    storageMount: "redirects"
  }
});
```

Define default-exported sources under `server/redirects/**`. This complete example enables pattern
matching and keeps the source provider-agnostic:

```ts
// server/redirects/legacy.ts
import { defineRedirectSource } from "@onderwijsin/nuxt-redirects/runtime/source";

export default defineRedirectSource(async () => [
  { from: "/old?q=one", to: "/new?source=redirect", statusCode: 301 },
  {
    from: "/legacy/:section/:slug",
    to: "/docs/:section/:slug",
    statusCode: 301,
    match: "pattern"
  },
  { from: "/files/*", to: "/downloads/*", match: "pattern" }
]);
```

Enable the module option in `nuxt.config.ts` for the pattern records to be active:

```ts
export default defineNuxtConfig({
  modules: ["@onderwijsin/nuxt-redirects"],
  redirects: {
    dynamicMatching: true
  }
});
```

## Public API reference

### Module options

`redirects` accepts:

- `enabled: boolean` — defaults to `true`.
- `serverMiddleware: boolean` — defaults to `true`; enables O(1) storage lookup on server requests.
- `store: boolean` — defaults to `true`; registers the Pinia redirect index store.
- `routeMiddleware: boolean` — defaults to `true`; evaluates client navigation redirects.
- `dynamicMatching: boolean` — defaults to `false`; enables pattern rules when individual records
  use `match: "pattern"`.
- `storageMount: string` — defaults to `"redirects"`; names the Nitro storage mount.
- `storeRefreshInterval: number` — defaults to `3600` seconds; client store refresh interval.
- `excludedNamespaces: string[]` — defaults to `['/api', '/_nuxt', '/_payload', '/__']`.
- `excludedRoutes: string[]` — defaults to `['/']`.
- `cache.index` and `cache.lookup` — each accepts `{ maxAge, staleMaxAge, swr }`; defaults are
  `{ maxAge: 60, staleMaxAge: 300, swr: true }`.

### Runtime exports

Import from `@onderwijsin/nuxt-redirects/runtime`:

- `upsertRedirect(redirect)` normalizes and writes one record, updating the manifest; returns the
  normalized redirect.
- `removeRedirect(origin)` normalizes and removes one record, updating the manifest.
- `Redirect` supports optional `activeFrom` and `activeUntil` bounds in addition to `from`, `to`,
  `statusCode`, and `match`.
- `isRedirectActive(redirect, now)` applies `activeFrom <= now < activeUntil`; missing bounds are
  unbounded. Bounds are normalized when records enter storage and checked during existing server,
  dynamic, and Pinia lookups.
- `ResolvedRedirect` is a `Redirect` with a required `statusCode`; `RedirectIndex` maps normalized
  origins to `ResolvedRedirect` values.
- `RedirectSource` is `(event?: H3Event) => Redirect[] | Promise<Redirect[]>`.

Import `defineRedirectSource(source)` from `@onderwijsin/nuxt-redirects/runtime/source`; it returns
the typed source unchanged. `source(event?)` returns `Redirect[] | Promise<Redirect[]>`.

The runtime also exports `refreshRedirects(event?)` to fetch every source concurrently and replace
the merged index. Sources are registered once during Nitro startup.

### Dynamic Pattern Matching

For the complete pattern syntax, interpolation rules, precedence model, query behavior, and
limitations, read [references/pattern-matching.md](references/pattern-matching.md).

Dynamic matching requires two opt-ins:

1. Set `redirects.dynamicMatching` to `true`.
2. Set `match: "pattern"` on each redirect that should use pattern matching.

```ts
export default defineNuxtConfig({
  redirects: { dynamicMatching: true }
});
```

Redirects without `match`, or with `match: "exact"`, remain exact. A pattern redirect has this
shape:

```ts
{
  from: "/legacy/:section/:slug",
  to: "/docs/:section/:slug",
  statusCode: 301,
  match: "pattern"
}
```

Pattern matching uses `regexparam`; see the reference for supported forms and examples. Pattern
rules match after exact path-and-query and exact path-only lookup. They match pathname only, and
incoming query parameters are never appended to dynamic destinations.

Install the task in the consuming application:

```ts
// server/tasks/redirects/refresh.ts
export { default } from "@onderwijsin/nuxt-redirects/runtime/refresh-task";
```

Use the task result for the refreshed count and the runtime logs to diagnose scheduled refresh
failures.

### Client store

When `store` is enabled, import `useRedirectsStore` from
`@onderwijsin/nuxt-redirects/runtime/store`. It exposes persisted `records`, `refresh()`, and
`find(origin)`. The store persists its normalized-origin record index and last-fetch timestamp in
browser `localStorage` and derives a `Map` from the index for direct lookup; it does not use
cookies.

### HTTP API

- `GET /api/_redirects` returns `{ data: RedirectIndex }`; when `dynamicMatching` is enabled it also
  includes a serializable `dynamic` pattern-rule collection.
- `GET /api/_redirects/:path` returns `{ data: Redirect | null }`, where `:path` is an encoded path
  plus optional query string.

Both endpoints use `defineCachedEventHandler` with the configured cache options. `upsertRedirect()`,
`removeRedirect()`, and complete source refreshes invalidate affected public entries; upserts also
prime the exact lookup entry. Pattern mutations rebuild the ordered pattern manifest from registered
sources, preserving provider precedence; exact mutations remain incremental. Path-only mutations and
complete source refreshes clear all lookup entries because they affect query fallbacks. For
webhook-driven updates, prefer a short `cache.index` TTL for fast store convergence and a longer
`cache.lookup` TTL for efficient route navigation. Lookup keys include the complete normalized
origin, including query parameters, so distinct paths and query variants cannot share a cached
response.

Update the provider before invoking a pattern mutation. The module refetches registered sources for
pattern create, update, and delete operations so source order remains canonical.

The client does not revalidate cached single-lookup responses before navigation. A response may be
stale for a short period after its timing window changes; this is an intentional performance
trade-off.

## Precedence and query semantics

Source files are recursively discovered in lexicographic path order. The first normalized origin
wins across all sources and within a source; duplicate later entries are logged and ignored.

Origins normalize non-root trailing slashes and sort query key/value pairs. A query-bearing origin
requires the same normalized query. A path-only redirect remains a fallback for requests that have
query parameters. Internal destinations equivalent to the request after trailing-slash normalization
are ignored with a warning by both server and client middleware. Destination query strings are
preserved and incoming request query parameters are never merged into destinations. Protocol-less
domains such as `sub.example.com/new` are treated as external HTTPS destinations; explicit URLs and
internal paths are otherwise used unchanged. Destinations must be an internal path,
protocol-relative URL, absolute HTTP(S) URL, or bare domain; control characters and non-HTTP schemes
are rejected during ingestion.

## Storage drivers

Redirect data, cached endpoint responses, and cache invalidation all use the configured Nitro mount.
Nitro supplies the default mount. To share them between instances, configure a driver at the
configured mount name:

```ts
export default defineNuxtConfig({
  nitro: {
    storage: {
      redirects: { driver: "redis" }
    }
  }
});
```

For another mount name, configure both `redirects.storageMount` and `nitro.storage` with the same
key. Use webhook routes for provider-specific change notifications and call `upsertRedirect` or
`removeRedirect` only after validating the provider request.

Discovered server sources support Nitro virtual imports such as `#imports` in development and
production, including when refreshing through a consumer task.
