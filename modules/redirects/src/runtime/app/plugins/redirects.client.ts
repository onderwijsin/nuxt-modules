import { defineNuxtPlugin } from "#app";

import { setupClientRedirects } from "../utils/setup-client-redirects";

export default defineNuxtPlugin(() => setupClientRedirects());
