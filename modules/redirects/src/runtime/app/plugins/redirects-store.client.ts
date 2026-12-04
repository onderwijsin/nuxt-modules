import { usePinia } from "#imports";
import { defineRedirectsPlugin } from "./redirects.client";
import { useRedirectsStore } from "../stores/redirects";

export default defineRedirectsPlugin(() => useRedirectsStore(usePinia()));
