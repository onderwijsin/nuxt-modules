---
"@onderwijsin/nuxt-storage-admin": patch
---

Storage Admin can be registered without Nuxt UI while it is disabled or used for the API only.
Keep Vue `^3.5.0` installed. For API-only use, add `ui: { enabled: false }` to your existing
`storageAdmin` options. Keep your existing mount and authentication settings.

If you use the development page, keep `storageAdmin.enabled` and `storageAdmin.ui.enabled` set
to `true`. This also applies when you enable the module inline in the Nuxt modules list. Add
`@nuxt/ui` if the app does not already declare a compatible version:

```sh
pnpm add '@nuxt/ui@^4.0.0'
```

Run `pnpm exec nuxt prepare`, `pnpm exec nuxt typecheck`, and `pnpm exec nuxt build`. In
development, check the storage API or open the browser page at `/_storage` or its configured path.
