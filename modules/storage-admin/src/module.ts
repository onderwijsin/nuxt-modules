import {
  addServerScanDir,
  addTypeTemplate,
  createResolver,
  defineNuxtModule,
  extendPages,
  useLogger
} from "@nuxt/kit";
import { defu } from "defu";
import type { ModuleDependencies } from "@nuxt/schema";
import {
  moduleSetup,
  resolveLoggerScope,
  resolveModuleName,
  transpileRuntime,
  validateModuleOptions
} from "@onderwijsin/nuxt-module-utils/build";
import { isArray, isRecord } from "@onderwijsin/nuxt-module-utils/shared";
import { version } from "../package.json";
import { storageAdminOptionsSchema } from "./config/options.schema";
import type { ModuleOptions } from "./config/options.schema";

const MODULE_KEY = "storageAdmin";
const MODULE_NAME = resolveModuleName(MODULE_KEY);

/** Registers protected CRUD endpoints for configured Nitro storage mounts. */
const storageAdminModule = defineNuxtModule<ModuleOptions>({
  meta: {
    name: MODULE_NAME,
    configKey: MODULE_KEY,
    version,
    compatibility: { nuxt: "^4.1.0" }
  },
  moduleDependencies: (nuxt): ModuleDependencies => {
    const configured = nuxt.options.storageAdmin;
    if (!nuxt.options.dev || configured === false) return {};

    // Nuxt discovers module dependencies before merging inline module options.
    const inline = nuxt.options.modules.find(
      (entry) => isArray(entry) && (entry[0] === MODULE_NAME || entry[0] === storageAdminModule)
    );
    const options =
      isArray(inline) && isRecord(inline[1]) ? defu(inline[1], configured) : configured;
    if (!isRecord(options) || options.enabled !== true) return {};
    if (isRecord(options.ui) && options.ui.enabled === false) return {};
    return { "@nuxt/ui": { version: "^4.0.0" } };
  },
  defaults: {
    enabled: false,
    internalKeyPrefixes: ["__cache_meta:"],
    internalKeySuffixes: ["$"],
    mounts: {},
    ui: { enabled: true, path: "/_storage" },
    adminHeaderName: "x-admin-token",
    devAuthBypass: false,
    defaultLimit: 100,
    maxLimit: 500,
    maxListedKeys: 10_000
  },
  setup(rawOptions, nuxt) {
    const resolver = createResolver(import.meta.url);
    const runtimeDir = resolver.resolve("./runtime");

    addTypeTemplate({
      filename: "types/storage-admin-config.d.ts",
      src: resolver.resolve(runtimeDir, "types/config.d.ts")
    });

    const log = useLogger(resolveLoggerScope(MODULE_KEY));
    const { start, end, isEnabled } = moduleSetup(MODULE_NAME, rawOptions, log);
    start();

    const options = validateModuleOptions(rawOptions, storageAdminOptionsSchema, log);
    if (!isEnabled()) return;

    nuxt.options.runtimeConfig.storageAdmin = defu(
      {
        enabled: options.enabled,
        adminToken: options.adminToken,
        adminHeaderName: options.adminHeaderName,
        devAuthBypass: options.devAuthBypass,
        internalKeyPrefixes: options.internalKeyPrefixes,
        internalKeySuffixes: options.internalKeySuffixes,
        mounts: options.mounts,
        ui: options.ui,
        defaultLimit: options.defaultLimit,
        maxLimit: options.maxLimit,
        maxListedKeys: options.maxListedKeys
      },
      nuxt.options.runtimeConfig.storageAdmin
    );
    if (nuxt.options.dev && options.devAuthBypass) {
      log.warn(
        "Development authentication bypass is enabled. Storage administration is unauthenticated."
      );
    }
    transpileRuntime(nuxt, runtimeDir);
    addServerScanDir(resolver.resolve(runtimeDir, "server"));

    if (nuxt.options.dev && options.ui.enabled) {
      extendPages((pages) => {
        pages.push({
          name: "storage-admin",
          path: options.ui.path,
          file: resolver.resolve(runtimeDir, "app/pages/storage-admin.vue"),
          meta: { robots: "noindex", sitemap: false }
        });
      });
    }

    nuxt.options.routeRules = defu(nuxt.options.routeRules, {});
    nuxt.options.routeRules["/api/_storage/**"] = defu(
      { cache: false, prerender: false },
      nuxt.options.routeRules["/api/_storage/**"]
    );
    if (nuxt.options.dev && options.ui.enabled) {
      nuxt.options.routeRules[options.ui.path] = defu(
        { cache: false, prerender: false },
        nuxt.options.routeRules[options.ui.path]
      );
    }

    end();
  }
});

export default storageAdminModule;
