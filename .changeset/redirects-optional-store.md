---
"@onderwijsin/nuxt-redirects": patch
---

Redirects can run client route middleware without Pinia. To use the lookup endpoint for
client navigation, set `redirects: { store: false, routeMiddleware: true }` in `nuxt.config.ts`.
Keep Vue `^3.5.0` in the app. You can skip the three Pinia packages if your app and its other
modules have no use for them.

The client store stays enabled by default. Keep your compatible Pinia packages if you use it.
If any are missing, install the ones you need:

```sh
pnpm add '@pinia/nuxt@^1.0.1' 'pinia@^4.0.2' 'pinia-plugin-persistedstate@^4.7.1'
```

Run `pnpm exec nuxt prepare`, `pnpm exec nuxt typecheck`, and `pnpm exec nuxt build`. Navigate
to an active redirect from within the app. With the store disabled, the lookup goes through
`/api/_redirects/`.
