import { defineNuxtPlugin } from "#app";
import { usePinia } from "#imports";

import { useRedirectsStore } from "../stores/redirects";
import { setupClientRedirects } from "../utils/setup-client-redirects";

export default defineNuxtPlugin(() => setupClientRedirects(() => useRedirectsStore(usePinia())));
