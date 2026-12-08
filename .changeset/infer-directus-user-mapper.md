---
"@onderwijsin/nuxt-directus-config": minor
"@onderwijsin/nuxt-directus-client": minor
---

Upgrade Directus Config and Directus Client together to infer current-user mapper inputs from the
generated user schema and `client.auth.user.fields`. Nested selections expose the requested fields,
including on custom user relations. Keep optional access for omitted or nullable values.
`useDirectusUser()` still infers the mapper's return type. Standalone config and apps with schema
generation disabled retain the SDK fallback. Run `nuxt prepare` and `nuxt typecheck` after upgrading.
