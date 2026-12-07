---
"@onderwijsin/nuxt-directus-client": minor
"@onderwijsin/nuxt-directus-config": minor
---

Add opt-in public user registration and email verification to `useDirectusAuth()`. To enable the
flow, set `client.auth.enabled` and `client.auth.enableUserRegistration` to `true`, supply a local
`client.auth.verificationPath`, and set `NUXT_PUBLIC_SITE_URL` to the public application base URL.

In Directus, enable Public Registration and Email Verification, configure the registration role,
and allow the full callback URL in `USER_REGISTER_URL_ALLOW_LIST`. Submit the registration form
with `registerUser({ email, password, first_name?, last_name? })`, then read the emailed `token`
query parameter on your callback page and call `verifyRegisteredUser(token)` from the browser.
When using Turnstile, send the registration widget token for the `registerUser` action.

The feature defaults to disabled. After enabling it, run `nuxt prepare`, typecheck and build your
application, then test registration, email verification, and sign-in using a fresh account.
