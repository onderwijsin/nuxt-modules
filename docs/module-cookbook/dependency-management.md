# Dependency management for Nuxt modules

Choose the manifest field based on who owns the installation and what the consuming app must
resolve. The workspace version used for development, the supported consumer range, and the version
an app resolves can differ.

## Choose the manifest field

| Field              | When to use it                                                                                               | Examples                                                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `devDependencies`  | Only workspace development, builds, tests, or playground tooling need the package.                           | Nuxt for module development, the Nuxt module builder, Vitest, TypeScript.                                                       |
| `dependencies`     | The published module needs a package and can use its own installation.                                       | `@nuxt/kit` imported by the module entrypoint, an isolated SDK client, `ufo`, or Zod for internal validation of plain data.     |
| `peerDependencies` | The module needs the application's installation or its public contract depends on the application's version. | Shared Vue, Vue Router, or Unhead integrations, app-owned Nuxt integrations such as Sentry, or Zod when callers supply schemas. |

Include generated code and published declarations when tracing consumer imports. A type-only import
can stay in `devDependencies` if it disappears from the published output. If consumers must resolve
it, classify it as a dependency or peer. Declare it in the package that uses it so it resolves
independently of hoisting and other packages' manifests.

### How peers resolve

A peer asks the consuming app to supply a compatible installation. For example, an app with Zod
4.6.7 satisfies a module's `^4.4.3` peer range. A regular dependency pinned to 4.4.3 can coexist
with the app's 4.6.7. Multiple copies can still exist in a graph that uses peers. Treat an
incompatible version as a peer conflict and review the declared support range.

With pnpm's default `autoInstallPeers` setting, pnpm can resolve a missing required peer even if the
app's manifest omits it. Apps should explicitly declare the dependencies they use or configure. Use
`peerDependenciesMeta` with `optional: true` only when the module supports running with the feature
disabled and its package absent. pnpm skips auto-installing optional peers. Gate the feature's
imports and registration, document how to enable it, and test with and without the peer.

## Pin development versions and publish compatible ranges

- Keep development tools and playgrounds on exact catalog pins. Use `catalog:` in package manifests,
  commit the lockfile with dependency changes, and use frozen installs in CI. See
  [workspace requirements](../workspace.md#requirements).
- With this workspace's exact pins, a `catalog:` reference in published `dependencies` becomes an
  exact version in the packed manifest. Use an exact version when the module owns the dependency and
  needs a controlled upgrade or specific behavior. Use a range only when varied consumer resolutions
  are intentional, and document the exception to the
  [workspace catalog policy](../workspace.md#primary-checkout-safety).
- Give application-owned peers a supported semver range and add an exact catalog-backed development
  dependency where needed. Choose the lowest version with the required APIs and an upper bound
  justified by compatibility. For example, `^4.3.0` accepts stable releases in `>=4.3.0 <5.0.0`. Use
  a narrower range if support ends earlier. Use disjoint ranges only when each range is supported.
- Workspace overrides apply to workspace resolution. Verify the packed manifest and consumer
  lockfile for the versions an application actually receives. Document why a temporary override is
  needed and when to remove it. Follow the
  [release-age policy](../workspace.md#dependency-release-age-protection) for third-party cooldowns
  and the internal-package exception.

## Declare Nuxt compatibility and registration

1. **Keep Nuxt app-owned.** Put the module's development Nuxt version in `devDependencies` and pin
   the playground's own Nuxt installation through the catalog. Declare `@nuxt/kit` in `dependencies`
   when the published entrypoint imports it. Use public Kit APIs available at the supported Nuxt
   floor. Classify any direct Nitro, Vue Router, or Unhead imports using the same ownership rules,
   and use public APIs for app-owned integrations.
2. **Set `meta.compatibility.nuxt` in `src/module.ts`.** Nuxt checks the host version against this
   range. If the package also declares a `nuxt` peer for install-time validation, use the same
   range. For example, `>=4.3.0 <4.8.0` expresses support for Nuxt 4.3 through 4.7. Choose the range
   for the individual module and use the catalog pin as the workspace test baseline.
3. **Use `moduleDependencies` to register and check Nuxt integrations.** Declare each integration in
   the package manifest as well. For an app-owned integration, align its peer and
   `moduleDependencies` ranges and document what the app installs. For a module-owned integration,
   declare a regular dependency and verify its registration. The manifest controls package
   resolution. Nuxt registers modules through `moduleDependencies` or the app's `modules` list. See
   [module entrypoint and runtime registration](module-entrypoint.md).

## Verify the published contract

Inspect the packed manifest and run
[package validation and the external consumer](../workspace.md#external-consumer-validation) with
the workspace's pinned Nuxt version. Check for duplicate installations when shared identity or
bundle size matters. Reproduce a reported version mismatch on the affected version when needed.
Assess the rest of the compatibility range from the APIs used and known consumer behavior. Follow
the [compatibility testing policy](../decisions/compatibility-testing.md) for the single continuous
validation baseline.

When a published dependency or compatibility contract changes, update the declaration, consumer
installation docs and skill, and [Changeset](../publishing.md#changesets-as-consumer-upgrade-guides)
together.

## References

- [Issue #419](https://github.com/onderwijsin/nuxt-modules/issues/419)
- [Nuxt module dependencies](https://nuxt.com/docs/4.x/guide/modules/module-dependencies)
- [Nuxt Kit compatibility checks](https://nuxt.com/docs/4.x/api/kit/compatibility)
- [pnpm catalogs](https://pnpm.io/catalogs)
- [pnpm peer resolution](https://pnpm.io/how-peers-are-resolved)
