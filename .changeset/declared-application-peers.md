---
"@onderwijsin/nuxt-loops-renderer": patch
"@onderwijsin/nuxt-ui-form-extensions": patch
---

Loops Renderer and UI Form Extensions now declare the application's Vue installation as a
`^3.5.0` peer. Keep Vue if the app already declares a compatible version. If you previously
relied on Nuxt to supply Vue transitively, install it in the application:

```sh
pnpm add 'vue@^3.5.0'
```

Both modules still require the application's `@nuxt/ui@^4.0.0` peer. Keep the existing Nuxt
module registrations. Run `pnpm exec nuxt prepare`, `pnpm exec nuxt typecheck`, and
`pnpm exec nuxt build`, then render a Loops email or exercise a draft form.
