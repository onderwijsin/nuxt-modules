import { describe, expect, it } from "vitest";

import { generateFavicons, generatePwaIcons } from "../src/utils/generate-icons";
import { generateWebManifest, resolveIconConfig } from "../src/utils";

const baseOptions = {
  enabled: true,
  icons: { favicon: "/icons/favicon", appIcon: "/icons/app", maskableAppIcon: "/icons/maskable" },
  manifest: {}
};
const directusImage = {
  provider: "directus",
  directus: { baseURL: "https://cms.example/project/assets//" }
};
const directusOptions = {
  ...baseOptions,
  icons: {
    favicon: "15db4fe3-9eb3-4fdb-ba25-f7fe39ab9caf",
    appIcon: "/38b428c5-dbf6-49b6-9aa4-e877be09d290",
    maskableAppIcon: "264fb4f1-0526-4efb-8709-ccff5c8c0bb8"
  }
};
const nuxt = (overrides: Record<string, unknown> = {}) => ({
  options: {
    schemaOrg: {
      identity: {
        name: "Schema app",
        alternateName: "SA",
        description: "A schema app",
        keywords: ["education"]
      }
    },
    site: {
      url: "https://site.example",
      name: "Site app",
      description: "A site",
      currentLocale: "en"
    },
    image: { provider: "ipx" },
    runtimeConfig: { public: { siteUrl: "https://runtime.example" } },
    app: { head: { htmlAttrs: { lang: "en" } } },
    ...overrides
  }
});

describe("webmanifest utilities", () => {
  it("uses useful Site Config and Schema.org identity fields", () => {
    const manifest = generateWebManifest(baseOptions, nuxt() as never);
    expect(manifest.name).toBe("Schema app");
    expect(manifest.short_name).toBe("SA");
    expect(manifest.description).toBe("A schema app");
    expect(manifest.categories).toEqual(["education"]);
    expect(manifest.start_url).toBe("https://site.example?source=pwa");
    expect(manifest.lang).toBe("en");
  });

  it("scopes manifest defaults to Nuxt's application base URL", () => {
    const manifest = generateWebManifest(
      baseOptions,
      nuxt({ app: { baseURL: "/portal/", head: { htmlAttrs: { lang: "en" } } } }) as never
    );

    expect(manifest.scope).toBe("https://site.example/portal/");
    expect(manifest.start_url).toBe("https://site.example/portal/?source=pwa");
  });

  it("keeps subpath manifest values relative when no public origin is configured", () => {
    const manifest = generateWebManifest(
      baseOptions,
      nuxt({
        site: undefined,
        runtimeConfig: { public: {} },
        app: { baseURL: "/portal/", head: { htmlAttrs: { lang: "en" } } }
      }) as never
    );

    expect(manifest.scope).toBe("/portal/");
    expect(manifest.start_url).toBe("/portal/?source=pwa");
  });

  it("generates IPX icons when Nuxt Image uses the IPX provider", () => {
    const manifest = generateWebManifest(baseOptions, nuxt() as never);
    expect(manifest.icons?.[0]).toMatchObject({
      src: "/_ipx/f_png,w_16,h_16,c_scale/icons/app",
      type: "image/png"
    });
  });

  it("uses Nuxt Image Cloudinary baseURL", () => {
    const value = nuxt({
      image: {
        provider: "cloudinary",
        cloudinary: { baseURL: "https://res.cloudinary.com/demo/image/upload/" }
      }
    });
    expect(generateWebManifest(baseOptions, value as never).icons?.[0]?.src).toContain(
      "https://res.cloudinary.com/demo/image/upload/f_png,w_16,h_16,c_scale/icons/app"
    );
  });

  it("generates square PNG app, maskable, and shortcut icons from Directus assets", () => {
    const manifest = generateWebManifest(
      { ...directusOptions, manifest: { shortcuts: [{ name: "News", url: "/news" }] } },
      nuxt({ image: directusImage }) as never
    );

    expect(manifest.icons).toHaveLength(14);
    expect(manifest.icons).toContainEqual({
      src: "https://cms.example/project/assets/38b428c5-dbf6-49b6-9aa4-e877be09d290?width=512&height=512&format=png&fit=cover",
      sizes: "512x512",
      type: "image/png",
      purpose: "any"
    });
    expect(manifest.icons).toContainEqual({
      src: "https://cms.example/project/assets/264fb4f1-0526-4efb-8709-ccff5c8c0bb8?width=512&height=512&format=png&fit=cover",
      sizes: "512x512",
      type: "image/png",
      purpose: "maskable"
    });
    expect(manifest.shortcuts?.[0]?.icons).toContainEqual({
      src: "https://cms.example/project/assets/38b428c5-dbf6-49b6-9aa4-e877be09d290?width=96&height=96&format=png&fit=cover",
      sizes: "96x96",
      type: "image/png",
      purpose: "any"
    });
  });

  it("uses the Directus favicon source for generated favicon links", () => {
    const { config, warnings } = resolveIconConfig(
      directusOptions,
      nuxt({ image: directusImage }) as never
    );
    expect(warnings).toEqual([]);
    expect(config && generateFavicons({ sizes: [32], formats: ["png"], config })).toEqual([
      {
        rel: "icon",
        href: "https://cms.example/project/assets/15db4fe3-9eb3-4fdb-ba25-f7fe39ab9caf?width=32&height=32&format=png&fit=cover",
        sizes: "32x32",
        type: "image/png"
      }
    ]);
  });

  it.each([undefined, { baseURL: "/assets" }])(
    "skips Directus generation when the asset base URL is missing or invalid (%j)",
    (directus) => {
      const { config, warnings } = resolveIconConfig(
        directusOptions,
        nuxt({ image: { provider: "directus", directus } }) as never
      );

      expect(config).toBeUndefined();
      expect(warnings).toEqual([expect.stringContaining("image.directus.baseURL")]);
    }
  );

  it("warns about a local path and uses the configured Directus favicon as the app icon", () => {
    const { config, warnings } = resolveIconConfig(
      { ...directusOptions, icons: { ...directusOptions.icons, appIcon: "/app-icon.png" } },
      nuxt({ image: directusImage }) as never
    );

    expect(warnings).toContainEqual(expect.stringContaining("webmanifest.icons.appIcon"));
    expect(config?.appIcon).toBe(directusOptions.icons.favicon);
  });

  it("uses explicitly supplied icons without generating replacements", () => {
    const icons = [{ src: "/brand.png", sizes: "512x512", type: "image/png" }];
    const manifest = generateWebManifest({ enabled: true, manifest: { icons } }, nuxt() as never);
    expect(manifest.icons).toEqual(icons);
  });

  it("falls back between favicon, appIcon, and maskableAppIcon", () => {
    const appFallback = resolveIconConfig(
      { enabled: true, icons: { appIcon: "/app" }, manifest: {} },
      nuxt() as never
    );
    expect(appFallback.config?.appIcon).toBe("/app");
    expect(appFallback.warnings[0]).toContain("favicon");

    const maskableFallback = resolveIconConfig(
      { enabled: true, icons: { maskableAppIcon: "/maskable" }, manifest: {} },
      nuxt() as never
    );
    expect(maskableFallback.config?.appIcon).toBe("/maskable");
    expect(maskableFallback.config?.maskableAppIcon).toBe("/maskable");
  });

  it("omits maskable entries when maskableAppIcon is missing", () => {
    const manifest = generateWebManifest(
      { enabled: true, icons: { appIcon: "/app" }, manifest: {} },
      nuxt() as never
    );
    expect(manifest.icons?.every((icon) => icon.purpose === "any")).toBe(true);
  });

  it("skips generation for unsupported providers", () => {
    const resolution = resolveIconConfig(
      baseOptions,
      nuxt({ image: { provider: "foo" } }) as never
    );
    expect(resolution.config).toBeUndefined();
    expect(resolution.warnings[0]).toContain("supported provider");
    expect(
      generateWebManifest(baseOptions, nuxt({ image: { provider: "foo" } }) as never).icons
    ).toEqual([]);
  });

  it("adds generated shortcut icons only when a shortcut has none", () => {
    const manifest = generateWebManifest(
      {
        ...baseOptions,
        manifest: {
          shortcuts: [
            { name: "News", url: "/news" },
            { name: "Custom", url: "/custom", icons: [{ src: "/custom.png" }] }
          ]
        }
      },
      nuxt() as never
    );
    expect(manifest.shortcuts?.[0]?.icons).toHaveLength(2);
    expect(manifest.shortcuts?.[1]?.icons).toEqual([{ src: "/custom.png" }]);
  });

  it("creates valid icon entries directly", () => {
    const icons = generatePwaIcons({
      sizes: [192],
      formats: ["png"],
      config: { provider: "ipx", appIcon: "/app", maskableAppIcon: "/maskable" }
    });
    expect(icons).toHaveLength(2);
    expect(icons[1]?.purpose).toBe("maskable");
  });

  it("requests the requested output format even for sources with extensions", () => {
    const icons = generatePwaIcons({
      sizes: [192],
      formats: ["png"],
      config: { provider: "ipx", appIcon: "/icons/logo.svg" }
    });

    expect(icons[0]).toMatchObject({
      src: "/_ipx/f_png,w_192,h_192,c_scale/icons/logo.svg",
      type: "image/png"
    });
  });
});
