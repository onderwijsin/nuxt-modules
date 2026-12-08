import { defineNuxtPlugin } from "#app";

type Session = { readonly userId: string; readonly requiresTfaSetup: boolean };

// Exact type comparison also rejects an inferred `any` payload.
type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.hook("directus:auth:login", (session) => {
    void (true satisfies Equal<typeof session, Session>);
  });
  nuxtApp.hook("directus:auth:refresh", (session) => {
    void (true satisfies Equal<typeof session, Session>);
  });
  nuxtApp.hook("directus:auth:logout", (userId) => {
    void (true satisfies Equal<typeof userId, string | null>);
  });
  nuxtApp.hook("directus:auth:invalidated", (userId) => {
    void (true satisfies Equal<typeof userId, string | null>);
  });
});
