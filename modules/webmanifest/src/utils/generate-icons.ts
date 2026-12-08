import { joinURL, withQuery } from "ufo";

import type { WebManifestIcon } from "../config/options.schema";

type Size = 16 | 32 | 48 | 72 | 96 | 144 | 192 | 512;
type Format = "webp" | "png" | "ico" | "svg";

export type IconProviderConfig =
  | { provider?: "ipx" }
  | { provider: "cloudinary" | "directus"; baseURL: string };

export type IconConfig = IconProviderConfig & {
  favicon?: string;
  appIcon: string;
  maskableAppIcon?: string;
};

interface GenerationOptions {
  sizes: Size[];
  formats: Format[];
  config: IconConfig;
}

const getSizes = (size: Size) => `${size}x${size}`;

function getSource(config: IconConfig, source: string, size: Size, format: Format): string {
  if (config.provider === "directus") {
    return withQuery(joinURL(config.baseURL, source), {
      width: size,
      height: size,
      format,
      fit: "cover"
    });
  }

  if (config.provider === "cloudinary") {
    const cloudinaryFilename = source.replace(/^\/+/, "");
    return `${config.baseURL.replace(/\/$/, "")}/f_${format},w_${size},h_${size},c_scale/${cloudinaryFilename}`;
  }

  const path = source.startsWith("/") ? source : `/${source}`;
  return `/_ipx/f_${format},w_${size},h_${size},c_scale${path}`;
}

function getImageType(format: Format): string {
  return `image/${format}`;
}

/**
 * Generate manifest icon entries with the configured Nuxt Image provider.
 * @param root0 - Icon sizes, formats, and provider configuration.
 * @param root0.sizes - Icon sizes to generate.
 * @param root0.formats - Output image formats.
 * @param root0.config - Provider and source icon configuration.
 * @returns Generated manifest icon entries.
 */
export function generatePwaIcons({ sizes, formats, config }: GenerationOptions): WebManifestIcon[] {
  const icons: WebManifestIcon[] = [];
  for (const size of sizes) {
    for (const format of formats) {
      icons.push({
        src: getSource(config, config.appIcon, size, format),
        sizes: getSizes(size),
        type: getImageType(format),
        purpose: "any"
      });
      if (config.maskableAppIcon) {
        icons.push({
          src: getSource(config, config.maskableAppIcon, size, format),
          sizes: getSizes(size),
          type: getImageType(format),
          purpose: "maskable"
        });
      }
    }
  }
  return icons;
}

/**
 * Generate favicon link entries for consumers that reuse the icon configuration.
 * @param root0 - Icon sizes, formats, and provider configuration.
 * @param root0.sizes - Icon sizes to generate.
 * @param root0.formats - Output image formats.
 * @param root0.config - Provider and source icon configuration.
 * @returns Generated favicon link entries.
 */
export function generateFavicons({ sizes, formats, config }: GenerationOptions) {
  return sizes.flatMap((size) =>
    formats.map((format) => ({
      rel: "icon",
      type: `image/${format}`,
      sizes: getSizes(size),
      href: getSource(config, config.favicon ?? config.appIcon, size, format)
    }))
  );
}
