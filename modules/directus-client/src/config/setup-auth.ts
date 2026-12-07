import {
  addImports,
  addPlugin,
  addServerHandler,
  addServerPlugin,
  addServerTemplate
} from "@nuxt/kit";
import { defu } from "defu";

import type { DirectusSetupContext } from "./setup-context";

/**
 * Registers authentication and its optional magic-link, registration, and current-user routes.
 *
 * @param context Resolved module setup context.
 */
export function setupDirectusAuth(context: DirectusSetupContext): void {
  const {
    directusConfigFile,
    nuxt,
    options,
    rawUserConfig,
    resolver,
    runtimeDir,
    sharedUserConfig
  } = context;
  if (!options.client.auth.enabled) return;
  addServerPlugin(resolver.resolve(runtimeDir, "auth/server/nitro-plugin"));
  addImports({
    name: "useDirectusAuth",
    from: resolver.resolve(runtimeDir, "auth/app/use-directus-auth")
  });
  for (const [name, method] of [
    ["login", "post"],
    ["refresh", "post"],
    ["logout", "post"],
    ["session", "get"],
    ["password-request", "post"],
    ["password-reset", "post"],
    ["accept-invite", "post"]
  ] as const) {
    addServerHandler({
      route: `/_directus/auth/${name}`,
      method,
      handler: resolver.resolve(runtimeDir, `auth/server/handlers/${name}.${method}`)
    });
  }
  if (options.client.auth.magicLinks.enabled) {
    for (const [name, method] of [
      ["magic-links/request", "post"],
      ["magic-links/redeem", "post"]
    ] as const) {
      addServerHandler({
        route: `/_directus/auth/${name}`,
        method,
        handler: resolver.resolve(runtimeDir, `auth/server/handlers/${name}.${method}`)
      });
    }
  }
  if (options.client.auth.enableUserRegistration) {
    for (const name of ["register-user", "verify-registered-user"]) {
      addServerHandler({
        route: `/_directus/auth/${name}`,
        method: "post",
        handler: resolver.resolve(runtimeDir, `auth/server/handlers/${name}.post`)
      });
    }
  }
  if (!options.client.auth.user.enabled) return;
  addImports({
    name: "useDirectusUser",
    from: resolver.resolve(runtimeDir, "user/app/use-directus-user")
  });
  const userHandler = addServerTemplate({
    filename: "#directus-client/user-handler",
    getContents: () => {
      const handler = resolver.resolve(runtimeDir, "user/server/create-handler");
      if (
        rawUserConfig !== undefined ||
        !directusConfigFile ||
        sharedUserConfig?.enabled !== true ||
        !sharedUserConfig.mapper
      ) {
        return `import { createDirectusUserHandler } from ${JSON.stringify(handler)};\nexport default createDirectusUserHandler();\n`;
      }
      return `import directusConfig from ${JSON.stringify(directusConfigFile)};\nimport { createDirectusUserHandler } from ${JSON.stringify(handler)};\nconst userConfig = directusConfig.client?.auth?.user;\nexport default createDirectusUserHandler(userConfig?.enabled ? userConfig.mapper : undefined);\n`;
    }
  });
  addServerHandler({ route: "/_directus/auth/user", method: "get", handler: userHandler.filename });
  nuxt.options.routeRules = defu(nuxt.options.routeRules, {});
  nuxt.options.routeRules["/_directus/auth/user"] = defu(
    { cache: false, prerender: false },
    nuxt.options.routeRules["/_directus/auth/user"]
  );
  addPlugin({ src: resolver.resolve(runtimeDir, "user/app/plugin.client"), mode: "client" });
}
