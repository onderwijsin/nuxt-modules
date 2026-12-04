---
name: nuxt-healthcheck
description:
  Use when integrating @onderwijsin/nuxt-healthcheck, configuring built-in dependency probes, or
  adding server-side custom healthcheck components to a Nuxt 4 application.
---

Requires Nuxt `^4.1.0` and Node.js 24 or newer.

Use `@onderwijsin/nuxt-healthcheck` for `/api/system/ping` and `/api/system/health`.

```sh
pnpm add @onderwijsin/nuxt-healthcheck
```

```ts
export default defineNuxtConfig({
  modules: ["@onderwijsin/nuxt-healthcheck"],
  healthcheck: {
    cache: { enabled: true },
    cloudinary: {
      enabled: true,
      cloudName: "demo",
      apiKey: "...",
      apiSecret: "..."
    },
    directus: {
      enabled: true,
      baseUrl: "https://directus.example.com"
    }
  }
});
```

Cache is enabled by default. Cloudinary and Directus are disabled by default. `baseUrl` must be an
absolute URL, strings must be non-empty, and threshold values are non-negative milliseconds with
`error >= warn`.

Add application-specific probes under `server/healthcheck/`:

```ts
import { defineHealthcheckComponent } from "@onderwijsin/nuxt-healthcheck/runtime";

export default defineHealthcheckComponent({
  threshold: { warn: 100, error: 500 },
  handler: async () => {
    // Perform a safe, read-only application-specific check.
    return { details: { checked: "database" } };
  }
});
```

The filename becomes the component name. Components should default-export
`defineHealthcheckComponent({ handler })`, which is a typed convenience helper. Runtime validation
requires the default export to be an object with a callable `handler`; `threshold` and `timeoutMs`
are optional validated fields. Every check has a 5000ms timeout by default and handlers receive an
`AbortSignal` for abortable downstream work. The built-in Cloudinary and Directus probes also cancel
their HTTP request at that configured timeout.

`warn` produces HTTP `200`, while overall `error` produces HTTP `503`. Disabled built-ins are not
included in the response. Never return credentials or other secrets in component details.

Custom server health components support Nitro virtual imports in development and production.
