import { isArray } from "@onderwijsin/nuxt-module-utils/shared";
import { parseQuery } from "ufo";

import type { DirectusPreviewOptions } from "./preview/context";

/**
 * Detects a Directus preview flag before route state is available.
 * @param search - URL query string, such as `window.location.search`.
 * @param previewOptions - Public Directus client preview options.
 * @returns Whether preview is enabled and at least one configured preview flag equals `true`.
 */
export function isDirectusPreviewUrl(
  search: string,
  previewOptions?: DirectusPreviewOptions
): boolean {
  if (!previewOptions?.enabled) return false;

  const flag = parseQuery(search)[previewOptions.queryKeys.preview];
  return isArray(flag) ? flag.includes("true") : flag === "true";
}
