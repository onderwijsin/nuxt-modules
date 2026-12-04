# Module package anatomy

Read this article when creating a publishable module or changing package layout, metadata, exports,
runtime subpaths, or external-consumer coverage. Use the [cookbook index](index.md) to select the
other articles triggered by the change.

The cookbook is the authoritative repository contract for publishable Nuxt modules. Use it together
with nearby module implementations; patterns not listed here may still be established elsewhere in
the repository.

## Publishable modules

Each publishable module lives in `modules/<module-name>`. The following is the settled package
layout across the repository. Directories marked optional are added only when the module needs that
kind of code; do not create empty directories to match the example.

```text
modules/<module-name>/
├── __tests__/                         # package-owned unit and integration tests
│   ├── fixtures/                      # minimal Nuxt apps for end-to-end tests (optional)
│   │   └── basic/
│   │       ├── app.vue
│   │       ├── nuxt.config.ts
│   │       └── package.json
│   ├── helpers/                       # test-only helpers (optional)
│   └── <name>.test.ts                 # domain specific test files
├── playground/                        # manual development and integration app
│   ├── app/                           # pages, components, assets, and app shell (optional)
│   ├── server/                        # playground-only routes and handlers (optional)
│   ├── .env.schema                    # validated environment contract (optional)
│   ├── nuxt.config.ts
│   ├── package.json
│   └── tsconfig.json
├── src/
│   ├── config/                        # module option schema and code generation (optional)
│   │   └── options.schema.ts
│   ├── runtime/                       # code installed into the consuming Nuxt app (optional)
│   │   ├── app/                       # components, composables, plugins, client utilities
│   │   ├── server/                    # API routes, handlers, server composables and utilities
│   │   ├── shared/                    # runtime code used by both app and server
│   │   ├── types/                     # generated or runtime-specific declarations
│   │   ├── assets/                    # CSS or other runtime assets
│   │   └── index.ts                   # public runtime subpath entrypoint (optional)
│   ├── templates/                     # files generated into the consuming app (optional)
│   ├── types/                         # module options and other build-time types (optional)
│   │   └── options.ts
│   ├── utils/                         # module build-time utilities (optional)
│   └── module.ts                       # Nuxt module entrypoint
├── build.config.ts (only when custom unbuild configuration is required)
├── CHANGELOG.md
├── README.md
├── package.json
└── tsconfig.json
```

Tests belong to the package they exercise. Use the public naming convention
`@onderwijsin/nuxt-<module-name>`. Published packages need repository metadata, an author, a README,
changelog, Node.js `>=24`, and exports for the generated module and declarations. Use
[dependency management](dependency-management.md) to classify runtime imports, tooling, and
application-owned integrations. Use `workspace:*` for private workspace dependencies.

The package's generated entrypoints normally follow this shape:

```json
{
  "files": ["dist"],
  "type": "module",
  "main": "./dist/module.mjs",
  "types": "./dist/types.d.mts",
  "exports": {
    ".": {
      "types": "./dist/types.d.mts",
      "import": "./dist/module.mjs"
    }
  },
  "publishConfig": { "access": "public" }
}
```

The packed tarball, rather than a workspace symlink, is the release source of truth: it must not
retain private workspace imports. Publish a CSS `style` export when the module exposes runtime
Tailwind classes; see [module entrypoint](module-entrypoint.md#runtime-css).

Every publishable module must also be represented in the external consumer fixture at
`integration/external-consumer/fixture/consumer-layers/<module-name>`. The layer is part of the
module's consumer contract and must contain:

- `nuxt.config.ts` with safe dummy module options;
- a layer-owned API sanity endpoint under `server/api/sanity/<module-name>.get.ts`; and
- a layer-owned page under `app/pages/sanity/<module-name>.vue` that calls the endpoint and renders
  `<p :data-sanity="layerName">{{ data }}</p>`.

The runner discovers module names from `modules/`, but it cannot infer safe options or behavior
checks. Therefore adding or updating a module requires adding or updating its layer too. Keep
service credentials synthetic and ensure the assertion cannot call an external service. Run
`pnpm pack:packages` followed by `pnpm validate:external-consumer` to verify the packed module in a
clean application.

### Runtime subpath exports

When a module exposes a consumer-facing server or runtime helper in addition to its Nuxt module
entrypoint, publish it through an explicit package subpath. Keep the helper under `src/runtime/` so
the module builder emits it alongside the other runtime files, and point the export at the emitted
`.js` and `.d.ts` files:

```json
{
  "exports": {
    ".": {
      "types": "./dist/types.d.mts",
      "import": "./dist/module.mjs"
    },
    "./runtime": {
      "types": "./dist/runtime/index.d.ts",
      "import": "./dist/runtime/index.js"
    }
  }
}
```

Consumers can then import the runtime-only API without loading the Nuxt module entrypoint:

```ts
import { defineExampleComponent } from "@onderwijsin/nuxt-example/runtime";
```

Do not use a `#build` alias from published server runtime files. If runtime code needs generated
consumer imports, generate the complete server handler or plugin and register its generated file
with Nuxt Kit from the module entrypoint.

If the package exposes a runtime subpath, playground preparation must happen after a full module
build so that the emitted runtime `.js` and `.d.ts` files exist. A clean bootstrap can use:

```text
nuxt-module-build build --stub
nuxt-module-build prepare
nuxt-module-build build
nuxt prepare playground
```

The stub build is important when the module `tsconfig.json` extends `./.nuxt/tsconfig.json`; a full
build before preparation fails on a clean checkout because that generated file does not exist yet.

## Local modules

Local modules inside a consuming Nuxt application do not need package metadata, module-builder
configuration, a changelog, or a publishable playground:

```text
modules/<module-name>/
├── index.ts
├── runtime/
└── README.md
```

Register `./modules/<module-name>` in the consuming app's `nuxt.config.ts`. Local modules still use
`defineNuxtModule`, `createResolver`, and Nuxt Kit utilities. Document options and runtime exports,
but do not turn them into installable packages unless requested.

## Further Reading

- [Cookbook task router](index.md)
- [Documentation and consumer skills](documentation-and-skills.md)
- [Migrating local modules](migrating-local-modules.md)
- [Module entrypoint and runtime registration](module-entrypoint.md)
- [Module utilities](module-utils.md)
- [Official Nuxt documentation routing](official-nuxt-documentation.md)
- [Playground conventions](playground.md)
- [Patterns, conventions, and gotchas](patterns-and-conventions.md)
- [Testing modules](testing.md)
