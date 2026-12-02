---
"@onderwijsin/nuxt-directus-client": minor
---

Guest invitation pages can call `await useDirectusAuth().acceptInvite(token, password)` to accept a
Directus invitation and set the invitee's initial password. Applications can replace their custom
same-origin invitation handler with this method and keep their own sign-in and navigation flow.
Read expected rejections with `useDirectusError`. Existing consumers need no migration.

Typecheck and build the application, then verify invitation acceptance and rejection as a guest.
