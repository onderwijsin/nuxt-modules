import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const addPlugin = vi.fn();
const addServerHandler = vi.fn();
const addServerPlugin = vi.fn();
const addServerScanDir = vi.fn();
const addServerTemplate = vi.fn();
const addTypeTemplate = vi.fn();
const logger = { start: vi.fn(), success: vi.fn(), info: vi.fn(), error: vi.fn() };
const temporaryDirectories: string[] = [];

vi.mock("@nuxt/kit", () => ({
  addPlugin,
  addServerHandler,
  addServerPlugin,
  addServerScanDir,
  addServerTemplate,
  addTypeTemplate,
  createResolver: () => ({ resolve: (...segments: string[]) => segments.join("/") }),
  defineNuxtModule: (definition: unknown) => definition,
  useLogger: () => logger
}));

vi.mock("@onderwijsin/nuxt-module-utils/build", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@onderwijsin/nuxt-module-utils/build")>()),
  transpileRuntime: (nuxt: { options: { build: { transpile: string[] } } }, runtimeDir: string) =>
    nuxt.options.build.transpile.push(runtimeDir),
  validateModuleOptions: (options: Record<string, unknown>) => ({
    enabled: true,
    serverMiddleware: true,
    store: true,
    routeMiddleware: true,
    storageMount: "redirects",
    storeRefreshInterval: 3600,
    excludedNamespaces: ["/api"],
    excludedRoutes: ["/"],
    cache: {
      index: { maxAge: 60, staleMaxAge: 300, swr: true },
      lookup: { maxAge: 60, staleMaxAge: 300, swr: true }
    },
    ...options
  }),
  moduleSetup: (_name: string, options: { enabled?: boolean }) => ({
    start: vi.fn(),
    end: vi.fn(),
    isEnabled: () => options.enabled !== false
  }),
  resolveLoggerScope: () => "redirects",
  resolveModuleName: () => "@onderwijsin/nuxt-redirects"
}));

function createNuxt() {
  return {
    options: {
      rootDir: "/project",
      buildDir: "/project/.nuxt",
      serverDir: "/project/server",
      runtimeConfig: {
        redirects: { consumerValue: "preserved" },
        public: { redirects: { consumerValue: "preserved" } }
      },
      build: { transpile: [] as string[] },
      routeRules: {}
    }
  };
}

function setupModule(module: object, options: Record<string, unknown>, nuxt: object): void {
  Reflect.get(module, "setup")(options, nuxt);
}

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe("redirects module setup", () => {
  beforeEach(() => {
    vi.resetModules();
    [
      addPlugin,
      addServerHandler,
      addServerPlugin,
      addServerScanDir,
      addServerTemplate,
      addTypeTemplate
    ].forEach((mock) => mock.mockReset());
    addServerTemplate.mockReturnValue({ filename: "/project/.nuxt/redirects-source-registry.mjs" });
  });

  it("registers storage-backed server and client runtime when enabled", async () => {
    const module = (await import("../src/module")).default;
    const nuxt = createNuxt();

    setupModule(module, { storageMount: "redisRedirects" }, nuxt);

    expect(Reflect.get(nuxt.options.runtimeConfig, "redirects")).toMatchObject({
      consumerValue: "preserved",
      storageMount: "redisRedirects"
    });
    expect(Reflect.get(nuxt.options.runtimeConfig.public, "redirects")).toMatchObject({
      consumerValue: "preserved",
      store: true,
      routeMiddleware: true
    });
    expect(addServerScanDir).toHaveBeenCalledTimes(1);
    expect(addServerHandler).toHaveBeenCalledWith(expect.objectContaining({ middleware: true }));
    expect(addPlugin).toHaveBeenCalledExactlyOnceWith(
      "./runtime/app/plugins/redirects-store.client",
      { append: true }
    );
    expect(nuxt.options.build.transpile).toContain("pinia");
    expect(addServerPlugin).toHaveBeenCalledWith("/project/.nuxt/redirects-source-registry.mjs");
    expect(addServerTemplate).toHaveBeenCalledWith(
      expect.objectContaining({ filename: "/project/.nuxt/redirects-source-registry.mjs" })
    );
    expect(Reflect.get(nuxt.options.routeRules, "/api/_redirects/**")).toEqual({
      prerender: false
    });
  });

  it("discovers redirect sources from a custom server directory", async () => {
    const module = (await import("../src/module")).default;
    const serverDirectory = mkdtempSync(join(tmpdir(), "nuxt-redirects-server-"));
    temporaryDirectories.push(serverDirectory);
    const redirectsDirectory = join(serverDirectory, "redirects");
    mkdirSync(redirectsDirectory);
    const sourcePath = join(redirectsDirectory, "example.ts");
    writeFileSync(sourcePath, "export default () => []");
    const nuxt = createNuxt();
    nuxt.options.serverDir = serverDirectory;

    setupModule(module, {}, nuxt);

    const template = addServerTemplate.mock.calls[0]?.[0];
    expect(template.getContents()).toContain(`import source0 from ${JSON.stringify(sourcePath)};`);
  });

  it("keeps route middleware available without registering a Pinia store", async () => {
    const module = (await import("../src/module")).default;
    const nuxt = createNuxt();

    setupModule(module, { store: false, routeMiddleware: true, serverMiddleware: false }, nuxt);

    expect(addPlugin).toHaveBeenCalledExactlyOnceWith("./runtime/app/plugins/redirects.client", {
      append: true
    });
    expect(nuxt.options.build.transpile).not.toContain("pinia");
    expect(addServerHandler).not.toHaveBeenCalled();
  });

  it("keeps server-only redirects independent of Pinia transpilation", async () => {
    const module = (await import("../src/module")).default;
    const nuxt = createNuxt();

    setupModule(module, { store: false, routeMiddleware: false }, nuxt);

    expect(nuxt.options.build.transpile).not.toContain("pinia");
    expect(addPlugin).not.toHaveBeenCalled();
    expect(addServerHandler).toHaveBeenCalled();
  });

  it("does not register runtime behavior when disabled", async () => {
    const module = (await import("../src/module")).default;
    const nuxt = createNuxt();

    expect(
      Reflect.get(module, "moduleDependencies")({ options: { redirects: { enabled: false } } })
    ).toEqual({});
    setupModule(module, { enabled: false }, nuxt);

    expect(addServerScanDir).not.toHaveBeenCalled();
    expect(addServerHandler).not.toHaveBeenCalled();
    expect(addPlugin).not.toHaveBeenCalled();
    expect(addServerPlugin).not.toHaveBeenCalled();
    expect(addTypeTemplate).toHaveBeenCalledTimes(1);
  });
});
