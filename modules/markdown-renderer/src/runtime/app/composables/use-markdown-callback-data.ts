import { useAsyncData, useRoute } from "#app";
import { useId, watch } from "vue";

/**
 * Resolves one rendered node's callbacks and reuses their result during hydration.
 * @param resolve - Collects the node's display data.
 * @param source - Props that invalidate the result in client previews.
 * @returns Resolved data when available, or undefined while loading.
 */
export function useMarkdownCallbackData<T>(resolve: () => Promise<T>, source: () => unknown) {
  // Vue IDs distinguish nodes within a page; the route separates Nuxt's shared prerender data.
  const key = `markdown-renderer:${useRoute().path}:${useId()}`;
  const { data, clear, refresh } = useAsyncData(key, resolve, { lazy: true });
  watch(
    source,
    () => {
      clear();
      void refresh();
    },
    { deep: true }
  );
  return data;
}
