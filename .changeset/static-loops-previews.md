---
"@onderwijsin/nuxt-loops-renderer": minor
---

Add an optional `server` prop for static newsletter previews inside Nuxt component islands. Enable
`experimental.componentIslands`, load the campaign and recipient variables in a host `.server.vue`
component, and pass them to `<LoopsRenderer server>`. The body is validated and rendered on the
server with support for application-defined color callbacks and no browser hydration.
