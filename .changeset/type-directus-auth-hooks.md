---
"@onderwijsin/nuxt-directus-client": patch
---

Nuxt apps infer the existing payloads for all four Directus authentication hooks, including when
`client.typegen.enabled` is `false`. If you added your own `RuntimeNuxtHooks` augmentation for
these hooks, remove it after upgrading and run `nuxt typecheck`.
