# @onderwijsin/nuxt-directus-sitemaps

Generate [@nuxtjs/sitemap](https://nuxtseo.com/docs/sitemap) URLs from Directus. Collection
configuration defines what to fetch and maps each record to an application URL, without assuming a
Directus schema, slug field, or SEO structure.

## Requirements

| Package                             | What the application supplies                                                        |
| ----------------------------------- | ------------------------------------------------------------------------------------ |
| `@onderwijsin/nuxt-directus-client` | Required peer `>=0.4.0 <1.0.0` for the server-side Directus client.                  |
| `@nuxtjs/sitemap`                   | Sitemap 8.x or 9.x from 9.2.0, required for XML.                                     |
| `@onderwijsin/nuxt-directus-config` | Optional module for shared `directus.config.ts` with executable mappers or fetchers. |

## Installation

```sh
pnpm add @onderwijsin/nuxt-directus-sitemaps '@onderwijsin/nuxt-directus-client@>=0.4.0 <1.0.0' '@nuxtjs/sitemap@^9.2.0'
```

Install both required peers directly in the Nuxt application. Sitemaps registers them through Nuxt.
Keep existing module entries if you configure the integrations explicitly.

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ["@onderwijsin/nuxt-directus-sitemaps"]
});
```

When you use shared `directus.config.ts`, install `@onderwijsin/nuxt-directus-config` and add it
before Sitemaps in `modules`. Declarative `directusSitemaps` options need only the two required
peers.

## Configuration

The sitemap module works standalone. Its direct `directusSitemaps` options are data-only and support
`collections`, `static`, `cache`, and the other delivery settings. The optional
`@onderwijsin/nuxt-directus-config` module adds executable shared configuration.

### Standalone field mapping

```ts
export default defineNuxtConfig({
  directusSitemaps: {
    collections: [
      {
        collection: "articles",
        sitemap: {
          fields: ["slug", "updated_at"],
          fieldmap: { loc: "slug", lastmod: "updated_at" }
        },
        prerender: false
      }
    ]
  }
});
```

`fieldmap` maps sitemap properties to properties on each Directus record. `loc` is required. If no
fieldmap or mapper is configured, the fetched record is passed directly to sitemap-entry validation.

### Shared configuration

Create `directus.config.ts` in the Nuxt root. This is the recommended place for sitemap collections:
the source is server-only, so it preserves `mapper` and `fetcher` functions without serializing them
into client or runtime configuration.

With shared configuration enabled, the sitemap runtime imports and executes `directus.config.ts` in
the production Nitro server as well as during Nuxt module setup. Module-scope code, imported
dependencies, and their side effects must be safe for your deployment runtime, including Cloudflare
Workers when targeted. Avoid module-scope build tooling, local filesystem assumptions, and browser
globals. Keep build-only work outside the config and defer request-specific work to mappers or
fetchers.

```ts
// directus.config.ts
import { defineDirectusConfig } from "@onderwijsin/nuxt-directus-config/config";

export default defineDirectusConfig({
  instance: { baseUrl: "https://cms.example.com" },
  collections: [
    {
      collection: "articles",
      sitemap: {
        _sitemap: "articles",
        fields: ["slug", "updated_at"],
        filter: { status: { _eq: "published" } },
        mapper: (item) => {
          if (
            !item ||
            typeof item !== "object" ||
            !("slug" in item) ||
            typeof item.slug !== "string"
          ) {
            return null;
          }

          return {
            loc: `/articles/${item.slug}`,
            lastmod:
              "updated_at" in item && typeof item.updated_at === "string"
                ? item.updated_at
                : undefined,
            priority: 0.8
          };
        }
      },
      prerender: false
    }
  ],
  sitemaps: {
    static: [{ loc: "/about" }],
    apiEndpoint: "/api/_directus-sitemaps/urls",
    cache: { maxAge: 300, staleMaxAge: 0, swr: true },
    prerenderSitemaps: false
  }
});
```

### Collection configuration

`collections` is shared with related Directus modules. A collection uses sitemap generation when
`sitemap` is an object; set it to `false` to exclude it.

| Option             | Required | Description                                                                                      |
| ------------------ | -------- | ------------------------------------------------------------------------------------------------ |
| `collection`       | Yes      | Directus collection name.                                                                        |
| `sitemap`          | Yes      | `false`, or the sitemap configuration below.                                                     |
| `sitemap._sitemap` | No       | Named `@nuxtjs/sitemap` sitemap that receives this collection’s mapped URLs.                     |
| `sitemap.fields`   | No       | Directus fields passed to the default fetcher. Defaults to `['*']`.                              |
| `sitemap.filter`   | No       | Directus filter passed to the default fetcher. Defaults to `{}`.                                 |
| `sitemap.fetcher`  | No       | Async replacement fetcher. It receives `{ collection, fields, filter }` and resolves to records. |
| `sitemap.fieldmap` | No       | Maps sitemap properties to Directus record properties; `loc` is required.                        |
| `sitemap.mapper`   | No       | Executable mapper from shared `directus.config.ts`; maps each fetched record.                    |
| `prerender`        | Yes      | Reserved shared setting; use `false` until the Directus prerender module is available.           |

The default fetcher reads the configured collection with its `fields` and `filter`. Runtime mapping
uses this precedence: custom shared `fetcher`, executable shared `mapper`, declarative `fieldmap`,
then identity mapping. Direct module options cannot contain executable functions.

`mapper(item)` returns one entry, `null`, or `undefined`:

| Property       | Type                        | Description                                 |
| -------------- | --------------------------- | ------------------------------------------- |
| `loc`          | `string`                    | Required URL or path for the sitemap entry. |
| `lastmod`      | `string` or `Date`          | Optional last-modified value.               |
| `changefreq`   | sitemap frequency           | Optional change frequency.                  |
| `images`       | image entries               | Optional image sitemap metadata.            |
| `videos`       | video entries               | Optional video sitemap metadata.            |
| `news`         | Google News entry           | Optional Google News metadata.              |
| `alternatives` | alternate links             | Optional hreflang alternatives.             |
| `noIndex`      | `boolean`                   | When `true`, the entry is omitted.          |
| `priority`     | `0`–`1` in `0.1` increments | Optional sitemap priority.                  |

Set `sitemap._sitemap` to route a collection’s entries to a named sitemap. The module registers the
corresponding child source with `@nuxtjs/sitemap`; multiple collections may use the same name. Named
XML routes use the sitemap module’s `sitemapsPathPrefix` (by default, `/__sitemap__/<name>.xml`) and
`/sitemap` redirects to `/sitemap_index.xml`.

## Sitemap delivery options

Configure delivery independently of collection selection under `sitemaps`:

| Option               | Default                                      | Description                                                                         |
| -------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------- |
| `static`             | `[]`                                         | Static sitemap entries. Each needs `loc`; other sitemap entry fields are preserved. |
| `apiEndpoint`        | `/api/_directus-sitemaps/urls`               | Dynamic source endpoint registered with `@nuxtjs/sitemap`.                          |
| `sitemapsPathPrefix` | `/__sitemap__/`                              | Path prefix for named sitemap XML routes.                                           |
| `enablePrettyUrls`   | `true`                                       | Redirects `/sitemap` to the sitemap XML or sitemap index.                           |
| `cache`              | `{ maxAge: 300, staleMaxAge: 0, swr: true }` | Nitro cache policy for the source endpoint, or `false`.                             |
| `prerenderSitemaps`  | `false`                                      | Prerenders the source endpoint and sitemap XML, including named sitemap routes.     |
| `queryLimit`         | `100`                                        | Maximum number of records requested per built-in Directus page.                     |
| `failureMode`        | `"best-effort"`                              | Omits a collection after a failed page, or aborts generation with `"hard-failure"`. |

`directusSitemaps` accepts `collections` and the delivery settings directly, plus `enabled`:

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  directusSitemaps: {
    enabled: true,
    cache: false,
    prerenderSitemaps: true
  }
});
```

Direct module settings take precedence over matching shared collection settings by collection name.
Nested sitemap settings are merged. Executable shared `mapper` and `fetcher` functions are
preserved; direct module options cannot define or replace them.

## Source endpoint

The module registers `sitemaps.apiEndpoint` as an `@nuxtjs/sitemap` source. It returns a JSON array
of sitemap URL entries and accepts these optional query parameters:

| Parameter       | Type             | Description                                                |
| --------------- | ---------------- | ---------------------------------------------------------- |
| `collection`    | non-empty string | Limits dynamic URLs to one configured Directus collection. |
| `includeStatic` | boolean string   | Includes static entries; defaults to `true`.               |

Invalid query values receive a `400` response. This endpoint is intended for `@nuxtjs/sitemap`; it
does not expose Directus credentials or collection configuration.

## Caching, prerendering, and failures

`cache` affects only the public source response. Every cache revalidation fetches Directus again;
the module does not cache Directus data itself. With `prerenderSitemaps: true`, Directus must be
reachable during the build.

Collections run independently. A failed collection fetch or invalid mapper result is logged and
omitted by default, while successful collections and static URLs remain in the response. Set
`failureMode` to `"hard-failure"` to propagate collection-fetch failures. Built-in Directus fetches
use bounded offset pagination with `queryLimit`; custom fetchers receive their existing context
unchanged and remain responsible for pagination.

## Public API and compatibility

This package is a Nuxt module and does not expose runtime composables or client aliases. Configure
it through `directusSitemaps`, `directus.config.ts`, and the sitemap source endpoint described
above.

Requires Nuxt `^4.6.2`, Node.js 24+, `@onderwijsin/nuxt-directus-client` `>=0.4.0 <1.0.0`, and
`@nuxtjs/sitemap` `^8.0.0 || ^9.2.0`. On Node.js 24, Sitemap 9 requires Node.js 24.15.0 or later.
With Sitemap 9, use Robots 7 if the app uses Nuxt Robots and Zod `^4.6.5` if the app supplies Zod as
a Sitemap peer. The module supports Node and edge-style Nitro deployments.
