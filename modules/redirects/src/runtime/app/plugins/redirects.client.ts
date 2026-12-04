import type { Redirect } from "../../types/redirect";

import {
  addRouteMiddleware,
  defineNuxtPlugin,
  navigateTo,
  onNuxtReady,
  type Plugin,
  useRuntimeConfig
} from "#app";
import { $fetch } from "ofetch";

import { createRedirectExclusionMatcher, isRedirectExcluded } from "../../utils/exclusions";
import { isExternalRedirectDestination, toRedirectDestination } from "../../utils/destination";
import { isRedirectSelfRedirect } from "../../utils/path";

interface RedirectLookupResponse {
  data: Redirect | null;
}

interface RedirectStore {
  find(origin: string): Redirect | null;
  refresh(force?: boolean): Promise<void>;
}

function runWhenIdle(callback: () => void): void {
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(callback);
    return;
  }
  globalThis.setTimeout(callback, 0);
}

/**
 * Creates a client redirect plugin with an optional application store.
 *
 * @param useStore - Resolves the store in builds with Pinia enabled.
 * @returns The client plugin for the selected lookup mode.
 */
export function defineRedirectsPlugin(useStore?: () => RedirectStore): Plugin {
  return defineNuxtPlugin(() => {
    const config = useRuntimeConfig().public.redirects;

    if (!config) return;
    const exclusions = createRedirectExclusionMatcher(config);

    const store = config.store ? useStore?.() : undefined;
    if (store) {
      onNuxtReady(() => {
        runWhenIdle(() => void store.refresh(true));
        window.setInterval(
          () => runWhenIdle(() => void store.refresh()),
          config.storeRefreshInterval * 1000
        );
      });
    }
    if (!config.routeMiddleware) return;

    addRouteMiddleware(
      "redirects",
      async (to, from) => {
        if (to.fullPath === from.fullPath || isRedirectExcluded(to.path, exclusions)) return;

        const redirect = store
          ? store.find(to.fullPath)
          : (
              await $fetch<RedirectLookupResponse>(
                `/api/_redirects/${encodeURIComponent(to.fullPath)}`
              )
            ).data;
        if (!redirect) return;

        const destination = toRedirectDestination(redirect.to);
        if (
          !isExternalRedirectDestination(destination) &&
          isRedirectSelfRedirect(to.fullPath, destination)
        ) {
          console.warn(
            `[redirects] Ignoring self-redirect from ${JSON.stringify(to.fullPath)} to ${JSON.stringify(destination)}.`
          );
          return;
        }
        return navigateTo(destination, {
          external: isExternalRedirectDestination(destination),
          redirectCode: redirect.statusCode ?? 302
        });
      },
      { global: true }
    );
  });
}

export default defineRedirectsPlugin();
