# Changelog

## 0.4.0

### Minor Changes

- ed0425d: Add an optional `server` prop for static newsletter previews inside Nuxt component islands. Enable
  `experimental.componentIslands`, load the campaign and recipient variables in a host `.server.vue`
  component, and pass them to `<LoopsRenderer server>`. The body is validated and rendered on the
  server with support for application-defined color callbacks and no browser hydration.

## 0.3.0

### Minor Changes

- d6b7f79: Add the auto-imported createLoopsColorMapper utility with role-specific exact matching and opt-in
  nearest-source matching through colorMapping.approximation. Approximation uses a bounded OKLab
  distance and preserves exact matches, CSS-token targets and unmatched colors. Select strategies at
  build time so disabled approximation code and unused mapper utilities are absent from app bundles.
- d6b7f79: Support consumer-provided runtime color mapping after source style validation, with authored and
  target theme metadata, color roles, node colors and nested background context. Consumers can map
  exact colors to their own light/dark palette or CSS variables without changing the stored AST.

## 0.2.11

### Patch Changes

- 0381721: Use application-owned @nuxt/ui peer dependencies to preserve shared runtime identity. Keep exact catalog-pinned development installations and automatic Nuxt module registration.

## 0.2.10

### Patch Changes

- 451c582: Raise the supported and validated Node.js baseline to Node.js 24.
- Updated dependencies [1e30fbb]
- Updated dependencies [451c582]
  - @onderwijsin/nuxt-module-utils@0.5.1

## 0.2.9

### Patch Changes

- Updated dependencies [979e8f3]
- Updated dependencies [979e8f3]
- Updated dependencies [979e8f3]
  - @onderwijsin/nuxt-module-utils@0.5.0

## 0.2.8

### Patch Changes

- f78b723: Co-locate public module option types with their Zod schemas and preserve runtime domain types in published runtime-owned locations.
- Updated dependencies [91ebdd2]
  - @onderwijsin/nuxt-module-utils@0.4.0

## 0.2.7

### Patch Changes

- 71fa936: Import module setup utilities from the build subpath of module-utils
- Updated dependencies [8613ce0]
- Updated dependencies [71fa936]
  - @onderwijsin/nuxt-module-utils@0.3.0

## 0.2.6

### Patch Changes

- 7e46f91: Synchronize module documentation and consumer skills with the current implementation.
- Updated dependencies [7cb45c8]
  - @onderwijsin/nuxt-module-utils@0.2.1

## 0.2.5

### Patch Changes

- 132746b: Centralize conditional module dependency registration and apply the shared enablement contract
  consistently across the affected modules.
- Updated dependencies [438e854]
- Updated dependencies [132746b]
  - @onderwijsin/nuxt-module-utils@0.2.0

## 0.2.4

### Patch Changes

- 33bc382: Update module utility imports to the published `@onderwijsin/nuxt-module-utils` package.
- Updated dependencies [33bc382]
  - @onderwijsin/nuxt-module-utils@0.1.0

## 0.2.3

### Patch Changes

- ae69b48: Avoid registering renderer dependencies when the module is disabled.

## 0.2.2

### Patch Changes

- 70ff6f1: Refactor module option validation to parse complete module-owned Zod schemas directly, with uniform validation error logging and typed validated options.
- ec29c96: Update module utils import to runtime dependent namespace
- 8bb6cd7: Added shared module utilities for runtime transpilation, typed object entry conversion, and consistent option validation. Updated consuming modules to use the shared helpers, preserve arbitrary option keys, and remove duplicated setup/validation logic. No public consumer API changes.

## 0.2.1

### Patch Changes

- c39e4bc: Finetune prepare and packaging scripts

## 0.2.0

### Minor Changes

- 0220084: Add the Nuxt presentation layer for rendering parsed Loops LMX ASTs with the `LoopsRenderer` component, safe variable and URL resolution, conditional sections, inline styles, media, layouts, and development diagnostics.

## Unreleased

- Update rendering for the expanded Loops LMX AST, including raw text, Quote,
  Strike, Text, and Br nodes.
- Propagate renderer configuration through recursive node components.
- Resolve dynamic image sources and lazy-load rendered images.
- Add `simple-icons` as a runtime dependency.

## 0.1.0

- Add the initial Loops LMX renderer module boilerplate.
