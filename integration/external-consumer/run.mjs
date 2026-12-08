/**
 * Installs the selected packed workspace packages into a clean Nuxt application.
 * The artifact manifest is the profile source of truth; internal workspace dependencies cannot
 * fall back to the registry.
 */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync
} from "node:fs";
import { join, resolve } from "node:path";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { isDeepStrictEqual } from "node:util";
import { consumerModules, getLayerName } from "./layer-registry.mjs";
import { discoverWorkspacePackages } from "../../scripts/package-validation.mjs";
import {
  findMissingWorkspaceDependencies,
  resolvePackedDependencies,
  resolveProfile
} from "./profile.mjs";

const root = resolve(import.meta.dirname, "../..");
const packagesDirectory = resolve(
  process.argv.find((a) => a.startsWith("--packages-dir="))?.split("=")[1] ??
    join(root, ".artifacts", "packages")
);
const keepConsumer = process.argv.includes("--keep");
const moduleUtilsCompatibility = process.argv.includes("--module-utils-compatibility");
const sharedRuntimeRegression = process.argv.includes("--shared-runtime-regression");
const vueuseNuxtVersion = process.argv
  .find((argument) => argument.startsWith("--vueuse-nuxt-version="))
  ?.slice("--vueuse-nuxt-version=".length);
const sentrySdkVersion = process.argv
  .find((argument) => argument.startsWith("--sentry-sdk-version="))
  ?.slice("--sentry-sdk-version=".length);
const markdownRuntimeRegression = process.argv.includes("--markdown-runtime-regression");
const markdownDocumentsPrefix = process.argv.includes("--markdown-documents-prefix");
const directusDisabled = process.argv.includes("--directus-disabled");
const directusImageAssets = process.argv
  .find((argument) => argument.startsWith("--directus-image-assets="))
  ?.slice("--directus-image-assets=".length);
const customDirectusAssets = directusImageAssets === "custom";
const directusAssetPath = customDirectusAssets ? "/media/directus" : "/_directus/assets";
const upstreamAssetPath = customDirectusAssets ? "/private-assets" : "/assets";
const fixtureDirectory = join(import.meta.dirname, "fixture");
const consumerEnvironment = {
  ...process.env,
  ...(directusDisabled ? { DIRECTUS_EXTERNAL_DISABLED: "true" } : {})
};

/**
 * Runs a command inside the temporary consumer and forwards its output.
 *
 * @param {string} command - Executable to invoke.
 * @param {string[]} arguments_ - Arguments passed to the executable.
 * @param {string} cwd - Working directory for the child process.
 * @returns {void}
 */
function run(command, arguments_, cwd) {
  const result = spawnSync(command, arguments_, {
    cwd,
    env: consumerEnvironment,
    stdio: "inherit"
  });
  if (result.status !== 0) {
    const reason = result.signal ? `signal ${result.signal}` : `exit code ${result.status}`;
    throw new Error(`${command} ${arguments_.join(" ")} failed with ${reason}.`);
  }
}

/**
 * Reads the artifact manifest produced by the package packer.
 *
 * @returns {{artifacts: Array<{name: string, filename: string}>}} Packed artifact manifest.
 */
function readManifest() {
  const manifestPath = join(packagesDirectory, "manifest.json");
  if (!existsSync(manifestPath))
    throw new Error(`Missing package manifest in ${packagesDirectory}`);
  return JSON.parse(readFileSync(manifestPath, "utf8"));
}

/**
 * Selects the consumer layers backed by the local artifact set.
 *
 * @param {{artifacts: Array<{name: string}>}} manifest - Packed artifact manifest.
 * @returns {{packageNames: string[], modules: string[], full: boolean}} Consumer profile.
 */
function getProfile(manifest) {
  return resolveProfile(manifest, consumerModules);
}

/**
 * Converts manifest entries to exact local tarball dependencies.
 *
 * @param {{artifacts: Array<{name: string, filename: string}>}} manifest - Packed artifacts.
 * @returns {Record<string, string>} Package names mapped to local file dependencies.
 */
function getPackedDependencies(manifest) {
  return resolvePackedDependencies(manifest, packagesDirectory, join);
}

/**
 * Verifies that packed workspace dependencies cannot silently come from npm.
 *
 * Third-party dependencies resolve with the generated consumer's pnpm settings. Internal
 * `@onderwijsin/nuxt-*` dependencies must be represented by matching local artifacts so
 * the consumer validates one coherent release set.
 *
 * @param {{artifacts: Array<{name: string, filename: string}>}} manifest - Packed artifacts.
 * @returns {Array<{name: string, peerDependencies?: Record<string, string>}>} Packed manifests.
 */
function validateWorkspaceDependencies(manifest) {
  const packageManifests = manifest.artifacts.map((artifact) => {
    const archive = join(packagesDirectory, artifact.filename);
    if (!existsSync(archive)) throw new Error(`Missing packed artifact: ${archive}`);
    try {
      const packageManifest = JSON.parse(
        execFileSync("tar", ["-xOf", archive, "package/package.json"], { encoding: "utf8" })
      );
      if (packageManifest.name !== artifact.name)
        throw new Error(
          `Manifest entry ${artifact.name} contains package metadata for ${packageManifest.name}.`
        );
      return packageManifest;
    } catch (error) {
      throw new Error(`Could not read package metadata from ${archive}.`, { cause: error });
    }
  });
  const missing = findMissingWorkspaceDependencies(manifest, packageManifests);
  if (missing.length)
    throw new Error(`Packed artifact set is missing internal dependencies:\n${missing.join("\n")}`);
  return packageManifests;
}

/**
 * Resolves and then freezes the temporary consumer dependency graph.
 *
 * @param {string} consumerDirectory - Temporary consumer directory.
 * @returns {void}
 */
function installConsumerDependencies(consumerDirectory) {
  run(
    "pnpm",
    ["install", "--lockfile-only", "--ignore-scripts", "--prefer-offline"],
    consumerDirectory
  );
  run("pnpm", ["install", "--frozen-lockfile", "--ignore-scripts"], consumerDirectory);
}

/**
 * Polls an HTTP endpoint while the Nitro server starts.
 *
 * @param {string} url - URL to request.
 * @param {RequestInit} [options] - Fetch options.
 * @param {number} [expectedStatus] - Required response status; defaults to 200.
 * @returns {Promise<Response>} Ready response.
 */
async function waitForResponse(url, options = {}, expectedStatus = 200) {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { ...options, signal: AbortSignal.timeout(2_000) });
      if (response.status === expectedStatus) return response;
    } catch {}
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

/**
 * Starts the local Directus double used by authenticated external-consumer checks.
 * @returns The mock state, URL, and close function.
 */
async function startDirectusMock() {
  const state = { userRequests: 0 };
  const server = createServer((request, response) => {
    if (request.url === "/items/preview-regression?version=draft") {
      response.writeHead(200, { "content-type": "application/json" });
      response.end(
        JSON.stringify({
          data: {
            preview: request.headers.authorization === "Bearer external-preview",
            session: request.headers.authorization === "Bearer external-access",
            leaked: request.headers["x-directus-preview-token"] !== undefined
          }
        })
      );
      return;
    }
    if (request.url?.startsWith("/auth/login")) {
      response.writeHead(200, { "content-type": "application/json" });
      response.end(
        JSON.stringify({
          data: {
            access_token: "external-access",
            refresh_token: "external-refresh",
            expires: 60_000
          }
        })
      );
      return;
    }
    if (request.url?.startsWith("/users/me")) {
      state.userRequests += 1;
      response.writeHead(200, { "content-type": "application/json" });
      response.end(
        JSON.stringify({
          data: {
            id: "external-user",
            email: "external@example.test",
            avatar: "external-avatar",
            role: { id: "external-role", name: "Editor" }
          }
        })
      );
      return;
    }
    if (request.url === `${upstreamAssetPath}/external-avatar`) {
      if (request.headers.authorization === "Bearer external-access") {
        response.writeHead(200, { "content-type": "image/svg+xml" });
        response.end('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>');
      } else {
        response.writeHead(403).end();
      }
      return;
    }
    if (request.url?.startsWith("/auth/logout")) {
      response.writeHead(200, { "content-type": "application/json" });
      response.end("{}");
      return;
    }
    response.writeHead(404, { "content-type": "application/json" });
    response.end(JSON.stringify({ errors: [{ message: "Not found" }] }));
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Directus mock did not start");
  return {
    state,
    url: `http://127.0.0.1:${address.port}`,
    close: () =>
      new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())))
  };
}

/**
 * Parses a JSON response and applies a focused assertion.
 *
 * @param {Response} response - Response to parse.
 * @param {(body: Record<string, any>) => boolean} assertion - Validation predicate.
 * @returns {Promise<Record<string, any>>} Parsed response body.
 */
async function readJson(response, assertion) {
  const body = await response.json();
  if (!assertion(body))
    throw new Error(`External consumer assertion failed: ${JSON.stringify(body)}`);
  return body;
}

/**
 * Checks that native avatars use the session-backed proxy alongside provider-generated images.
 * @param {string} origin - Origin of the temporary consumer.
 * @param {string} cookie - Sealed cookie from a Directus login.
 * @returns {Promise<void>} Resolves after checking markup and the protected image response.
 */
async function checkDirectusImageAssets(origin, cookie) {
  const headers = { cookie };
  const html = await (await waitForResponse(`${origin}/directus-avatars`, { headers })).text();
  const protectedImage = html.match(/<img\b[^>]*\balt="Protected avatar"[^>]*>/u)?.[0] ?? "";
  const publicImage = html.match(/<img\b[^>]*\balt="Public avatar"[^>]*>/u)?.[0] ?? "";
  const protectedSrc = protectedImage.match(/\ssrc="([^"]+)"/u)?.[1];
  assert.equal(protectedSrc, `${directusAssetPath}/external-avatar`);
  assert.doesNotMatch(protectedImage, /\ssrcset=/u);

  const publicSrc = publicImage.match(/\ssrc="([^"]+)"/u)?.[1];
  const publicSrcset = publicImage.match(/\ssrcset="([^"]+)"/u)?.[1];
  assert.ok(publicSrcset, "The public avatar should have a provider-generated srcset.");
  for (const source of [publicSrc, ...publicSrcset.split(",").map((entry) => entry.trim())]) {
    assert.ok(
      source?.startsWith("https://assets.example.test/assets/public-avatar?"),
      `Unexpected public avatar URL ${source}`
    );
  }

  const assetUrl = new URL(protectedSrc, origin);
  const guest = await fetch(assetUrl, { signal: AbortSignal.timeout(5_000) });
  assert.equal(guest.status, 403);
  await guest.body?.cancel();

  const authenticated = await fetch(assetUrl, { headers, signal: AbortSignal.timeout(5_000) });
  assert.equal(authenticated.status, 200);
  assert.equal(authenticated.headers.get("content-type"), "image/svg+xml");
  assert.equal(authenticated.headers.get("cache-control"), "private, no-store");
  assert.match(await authenticated.text(), /^<svg\b/u);
}

/**
 * Runs checks shared by focused and full profiles.
 *
 * Every active layer must expose both an API sanity endpoint and a page that
 * fetches that endpoint. This ensures the module works at the server boundary
 * and survives Nuxt's client/server build and rendering pipeline.
 *
 * @param {number} port - Nitro server port.
 * @param {{modules: string[], full: boolean}} profile - Selected consumer profile.
 * @param {{state: {userRequests: number}}} directusMock - Directus mock state.
 * @param {boolean} sentryV11 - Whether the consumer installs Sentry SDK 11.
 * @returns {Promise<void>}
 */
async function runFocusedAssertions(port, profile, directusMock, sentryV11) {
  await readJson(
    await waitForResponse(`http://127.0.0.1:${port}/api/consumer/profile`),
    (body) =>
      body.full === profile.full &&
      JSON.stringify(body.layers) === JSON.stringify(profile.modules.map(getLayerName))
  );
  for (const module of profile.modules) {
    const layer = getLayerName(module);
    const search = layer === "directus-client" ? "?preview=true" : "";
    await readJson(
      await waitForResponse(`http://127.0.0.1:${port}/api/sanity/${layer}${search}`),
      (body) =>
        body.layer === layer &&
        (layer !== "directus-client" || body.isPreview === !directusDisabled)
    );
    if (layer === "sentry-config") {
      const previewQuery = sentryV11
        ? "?preview=true&previewCredential=SENTRY_PREVIEW_QUERY_SENTINEL&id=preview-test-article"
        : "";
      await readJson(
        await waitForResponse(`http://127.0.0.1:${port}/api/sanity/sentry-config${previewQuery}`, {
          headers: {
            authorization: "Bearer SENTRY_AUTH_SENTINEL",
            cookie: "session=SENTRY_COOKIE_SENTINEL",
            "x-forwarded-for": "203.0.113.39",
            ...(sentryV11
              ? {
                  "x-directus-preview-token": "SENTRY_PREVIEW_HEADER_SENTINEL",
                  Referer:
                    "https://preview.example.test/?previewCredential=SENTRY_PREVIEW_REFERER_SENTINEL"
                }
              : {})
          }
        }),
        (body) =>
          body.initializations === 1 &&
          (sentryV11
            ? body.dataCollection?.userInfo === false && body.dataCollection?.cookies === false
            : body.sendDefaultPii === false && body.enableLogs === true) &&
          body.events?.length === 1 &&
          body.events[0].includes("SENTRY_PACKED_ERROR") &&
          body.events[0].includes("/api/sanity/sentry-config") &&
          !body.events[0].includes('"ip_address"') &&
          !/SENTRY_(AUTH|COOKIE)_SENTINEL/u.test(body.events[0]) &&
          (!sentryV11 ||
            (body.events[0].includes("preview-test-article") &&
              !/SENTRY_PREVIEW_(QUERY|HEADER|REFERER)_SENTINEL/u.test(body.events[0])))
      );
      if (sentryV11) {
        const response = await fetch(`http://127.0.0.1:${port}/api/_sentry/trigger-error`);
        await response.body?.cancel();
        if (response.status !== 500)
          throw new Error(`Expected a thrown Sentry diagnostic error, got ${response.status}.`);
        await readJson(
          await waitForResponse(`http://127.0.0.1:${port}/api/sanity/sentry-config?inspect=true`),
          (body) =>
            body.initializations === 1 &&
            body.events.filter((event) => event.includes("Sentry test API route error")).length ===
              1
        );
      }
    }
    if (layer === "markdown-documents") {
      const prefix = markdownDocumentsPrefix ? "/raw" : "";
      await readJson(
        await waitForResponse(`http://127.0.0.1:${port}/api/sanity/markdown-documents`),
        (body) =>
          body.document?.frontmatter?.title === "Public document" &&
          body.document.body === "# Public" &&
          body.missing === null &&
          body.entries?.length === 2 &&
          body.entries.some((entry) => entry.path === "/sanity/markdown-documents") &&
          body.rootURL === `${prefix}/index.md` &&
          body.url === `${prefix}/sanity/markdown-documents.md`
      );
      const llmsResponse = await waitForResponse(`http://127.0.0.1:${port}/llms.txt`);
      const llms = await llmsResponse.text();
      for (const expected of [
        "## Existing section",
        "## Public articles",
        "Packed consumer articles",
        "## Public pages",
        `[Public article](${prefix}/sanity/markdown-documents/articles/public.md): Article summary`,
        `[Public document](${prefix}/sanity/markdown-documents.md)`
      ]) {
        if (!llms.includes(expected)) throw new Error(`Packed LLMS index is missing: ${expected}`);
      }
      if (llms.includes("# Packed article") || llms.includes("Packed root document")) {
        throw new Error("Packed LLMS index included a body or a definition without LLMS metadata.");
      }
      const fullResponse = await waitForResponse(`http://127.0.0.1:${port}/llms-full.txt`);
      const full = await fullResponse.text();
      for (const expected of [
        "## Public articles",
        "## Public pages",
        "title: Public article",
        "# Packed article",
        "title: Public document",
        "# Public"
      ]) {
        if (!full.includes(expected))
          throw new Error(`Packed LLMS full output is missing: ${expected}`);
      }
      if (full.includes("PACKED_PROVIDER_SECRET_354") || full.includes("Packed root document")) {
        throw new Error("Packed LLMS full output included an unlisted or excluded document.");
      }
      const response = await waitForResponse(
        `http://127.0.0.1:${port}${prefix}/sanity/markdown-documents.md`
      );
      const markdown = await response.text();
      if (
        response.headers.get("content-type") !== "text/plain; charset=utf-8" ||
        markdown !== "---\ntitle: Public document\n---\n\n# Public"
      ) {
        throw new Error(
          "Packed Markdown Documents did not serve plain-text Markdown with YAML frontmatter."
        );
      }
      const origin = `http://127.0.0.1:${port}`;
      for (const name of ["accept", "content-type"]) {
        const fixedTypeResponse = await waitForResponse(
          `${origin}${prefix}/sanity/markdown-documents.md`,
          { headers: { [name]: "text/markdown" } }
        );
        if (
          fixedTypeResponse.headers.get("content-type") !== "text/plain; charset=utf-8" ||
          (await fixedTypeResponse.text()) !== markdown
        ) {
          throw new Error(
            "Packed Markdown request headers overrode the configured response type or changed document bytes."
          );
        }
      }
      const root = await waitForResponse(`${origin}${prefix}/index.md`);
      if (
        root.headers.get("content-type") !== "text/plain; charset=utf-8" ||
        (await root.text()) !== "# Packed root document"
      ) {
        throw new Error("Packed root Markdown mapping or empty-frontmatter delivery failed.");
      }
      const article = await waitForResponse(
        `${origin}${prefix}/sanity/markdown-documents/articles/public.md`
      );
      if (!(await article.text()).includes("author:\n  name: Example author")) {
        throw new Error("Packed parameter document did not preserve nested YAML metadata.");
      }
      for (const slug of ["private", "missing"]) {
        await waitForResponse(
          `${origin}${prefix}/sanity/markdown-documents/articles/${slug}.md`,
          {},
          404
        );
      }
      const failure = await waitForResponse(
        `${origin}${prefix}/sanity/markdown-documents/articles/failure.md`,
        {},
        500
      );
      if ((await failure.text()).includes("PACKED_PROVIDER_SECRET_354")) {
        throw new Error("Packed provider failure exposed backend details.");
      }
      const head = await waitForResponse(
        `${origin}${prefix}/sanity/markdown-documents.md`,
        { method: "HEAD" },
        405
      );
      if (head.headers.get("allow") !== "GET")
        throw new Error("Packed method guard is missing Allow: GET.");
      const neighbor = await waitForResponse(`${origin}/markdown-documents-neighbor.md`);
      if ((await neighbor.text()) !== "Application-owned packed Markdown") {
        throw new Error("Packed module claimed an application-owned Markdown route.");
      }
      const html = await waitForResponse(`${origin}/sanity/markdown-documents`);
      if (
        !html.headers.get("content-type")?.includes("text/html") ||
        !(await html.text()).includes('data-sanity="markdown-documents"')
      ) {
        throw new Error("Packed module did not preserve its canonical HTML page.");
      }
    }
    if (layer === "markdown-renderer") {
      await readJson(
        await waitForResponse(`http://127.0.0.1:${port}/api/sanity/markdown-renderer`),
        (body) =>
          body.components.includes("MarkdownButton") &&
          body.components.includes("MarkdownItemList") &&
          body.components.includes("MarkdownRelatedItemList") &&
          body.components.some((name) => name.endsWith("MarkdownHero")) &&
          !body.components.includes("Unrelated") &&
          !body.components.includes("UButton")
      );
      await readJson(
        await waitForResponse(`http://127.0.0.1:${port}/api/markdown-renderer/components`),
        (body) =>
          body.some(
            (component) =>
              component.name === "MarkdownAnchor" &&
              component.description === "Add a link target for jumping to this spot on the page."
          ) &&
          body.some(
            (component) =>
              component.name === "MarkdownButton" &&
              component.props.label?.description === "Label displayed inside the button."
          ) &&
          body.some(
            (component) =>
              component.name === "MarkdownHero" &&
              component.label === "Hero" &&
              component.props.videoSrc?.label === "My Video" &&
              component.props.videoSrc.type === "string" &&
              component.props.videoSrc.tags?.some(
                (tag) => tag.name === "specialInputType" && tag.text === "video"
              )
          ) &&
          body.some((component) => {
            const itemProperties = component.props.items?.items?.properties ?? {};
            const descriptions = Object.entries(itemProperties).map(([name, property]) => [
              name,
              property.description
            ]);
            return (
              component.name === "MarkdownItemList" &&
              component.nodeType === "block" &&
              component.description ===
                "Display a vertical list of cards with optional images, icons, and links." &&
              itemProperties.image?.type === "string" &&
              itemProperties.external?.type === "boolean" &&
              isDeepStrictEqual(descriptions, [
                ["title", "title of the list item"],
                ["description", "Supporting text below the title."],
                ["to", "Link destination, either an internal path or a full URL."],
                ["external", "Whether to open the destination as an external link in a new tab."],
                ["image", "Image that is leading the list item."],
                ["icon", "Icon that is displayed when no image is provided."]
              ])
            );
          }) &&
          !body.some((component) => ["Reference", "RelatedItemList"].includes(component.name))
      );
    }
    const page = await (
      await waitForResponse(`http://127.0.0.1:${port}/sanity/${layer}${search}`)
    ).text();
    if (!page.includes(`data-sanity="${layer}"`) || !page.includes(layer))
      throw new Error(`External consumer page assertion failed for layer ${layer}.`);
    if (
      layer === "directus-client" &&
      !page.includes(`data-directus-preview="${!directusDisabled}"`)
    )
      throw new Error("Packed Directus client did not detect preview in the host app page.");
    if (
      layer === "loops-renderer" &&
      (!page.includes("<article data-loops-island") ||
        !page.includes("Mapped campaign proof") ||
        !page.includes("color:var(--campaign-text)") ||
        !page.includes("padding-top:16px"))
    )
      throw new Error(
        "Packed Loops renderer did not apply runtime color policy in the SSR island."
      );
    if (layer === "redirects" && !page.includes('data-shared-pinia="true"'))
      throw new Error("Packed Redirects store did not use the application Pinia instance.");
    if (
      layer === "markdown-renderer" &&
      !/<p[^>]*class="[^"]*\bmarkdown-prose-proof\b[^"]*"[^>]*><!--\[-->Some content<!--\]--><\/p>/u.test(
        page
      )
    )
      throw new Error(
        "Packed Markdown renderer did not render the styled Prose paragraph during SSR."
      );
    if (
      layer === "markdown-renderer" &&
      (!page.includes("<article data-markdown-island") ||
        !page.includes("Packed Markdown island proof"))
    )
      throw new Error("Packed Markdown renderer did not render in the host's SSR island.");
    if (
      layer === "markdown-renderer" &&
      (!page.includes("Reference proof") ||
        !page.includes('href="/events/42"') ||
        /<reference\b/iu.test(page))
    )
      throw new Error(
        "Packed Markdown renderer did not link Reference through referenceConfig outside its component set."
      );
    if (
      layer === "markdown-renderer" &&
      !page.includes('src="https://media.example.com/assets/clip.mp4"')
    )
      throw new Error("Packed Markdown renderer did not prefix the relative video source.");
    if (
      layer === "markdown-renderer" &&
      (!page.includes('<iframe src="https://www.youtube-nocookie.com/embed/packed-example"') ||
        !page.includes('<iframe src="https://player.vimeo.com/video/12345"'))
    )
      throw new Error("Packed Markdown renderer did not render the video iframes.");
    if (
      layer === "markdown-renderer" &&
      !page.includes('<span id="existing-fragment" class="markdown-anchor"></span>')
    )
      throw new Error("Packed Markdown renderer did not render the fragment anchor.");
    if (
      layer === "markdown-renderer" &&
      (!page.includes("Packed item list") ||
        !page.includes("Packed list description") ||
        !page.includes('src="/assets/list-image.svg"') ||
        !/<a\b[^>]*href="https:\/\/example\.com\/item-list"[^>]*target="_blank"/u.test(page))
    )
      throw new Error(
        "Packed Markdown renderer did not render the item list and its external link."
      );
    if (
      layer === "markdown-renderer" &&
      (!page.includes("Packed related article") ||
        !page.includes("Related snapshot proof") ||
        !page.includes('href="/articles/packed-related-article"') ||
        /<related-item-list\b/iu.test(page))
    )
      throw new Error("Packed Markdown renderer did not map and link its CMS-owned related list.");
  }
  if (profile.modules.includes("@onderwijsin/nuxt-directus-client") && !directusDisabled) {
    const response = await fetch(`http://127.0.0.1:${port}/auth-state`, {
      signal: AbortSignal.timeout(5_000)
    });
    const body = await response.text();
    if (
      body.includes("ERR_PACKAGE_IMPORT_NOT_DEFINED") ||
      body.includes("#nitro-internal-virtual/storage")
    )
      throw new Error(`Packed Directus auth runtime regression: ${body}`);
    if (!response.ok)
      throw new Error(`Packed Directus auth SSR returned ${response.status}: ${body}`);
    if (!body.includes('data-testid="external-directus-auth-state"'))
      throw new Error(`Packed Directus auth SSR assertion failed: ${body}`);
    if (!body.includes('data-testid="external-directus-user-mapper"'))
      throw new Error(`Packed Directus user mapper SSR assertion failed: ${body}`);

    const userRequestsBeforeLogin = directusMock.state.userRequests;
    const loginResponse = await waitForResponse(`http://127.0.0.1:${port}/_directus/auth/login`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: `http://127.0.0.1:${port}`
      },
      body: JSON.stringify({ email: "external@example.test", password: "password" })
    });
    const sessionCookie = loginResponse.headers.get("set-cookie")?.split(";", 1)[0];
    if (!sessionCookie) throw new Error("Packed Directus login did not set a session cookie.");

    const userResponse = await waitForResponse(`http://127.0.0.1:${port}/_directus/auth/user`, {
      headers: { cookie: sessionCookie }
    });
    const userBody = await userResponse.text();
    if (!userBody.includes('"displayName":"external@example.test"'))
      throw new Error(`Packed Directus mapped user endpoint assertion failed: ${userBody}`);
    if (!userBody.includes('"role":"Editor"'))
      throw new Error(`Packed Directus nested mapper endpoint assertion failed: ${userBody}`);

    const authenticatedResponse = await waitForResponse(`http://127.0.0.1:${port}/auth-state`, {
      headers: { cookie: sessionCookie }
    });
    const authenticatedBody = await authenticatedResponse.text();
    if (!authenticatedBody.includes("authenticated:external-user"))
      throw new Error(`Packed Directus authenticated SSR assertion failed: ${authenticatedBody}`);
    if (!authenticatedBody.includes("external@example.test"))
      throw new Error(`Packed Directus mapped user SSR assertion failed: ${authenticatedBody}`);
    if (!authenticatedBody.includes("Editor"))
      throw new Error(`Packed Directus nested mapper SSR assertion failed: ${authenticatedBody}`);
    if (directusMock.state.userRequests !== userRequestsBeforeLogin + 3)
      throw new Error(
        `Packed Directus current-user request count changed unexpectedly: ${directusMock.state.userRequests}`
      );
    if (directusImageAssets)
      await checkDirectusImageAssets(`http://127.0.0.1:${port}`, sessionCookie);
    for (const authenticated of [false, true]) {
      const previewResponse = await waitForResponse(
        `http://127.0.0.1:${port}/_directus/proxy/items/preview-regression?version=draft`,
        {
          headers: {
            "x-directus-preview-token": "external-preview",
            ...(authenticated ? { cookie: sessionCookie } : {})
          }
        }
      );
      await readJson(
        previewResponse,
        (body) =>
          body.data.preview === !authenticated &&
          body.data.session === authenticated &&
          !body.data.leaked
      );
    }
  }
}

/**
 * Runs the additional release-facing assertions for a complete artifact set.
 *
 * @param {number} port - Nitro server port.
 * @param {{modules: string[], full: boolean}} profile - Selected consumer profile.
 * @returns {Promise<void>}
 */
async function runFullAssertions(port, profile) {
  if (profile.modules.includes("@onderwijsin/nuxt-directus-client")) {
    const response = await fetch(`http://127.0.0.1:${port}${directusAssetPath}/packed-regression`, {
      signal: AbortSignal.timeout(5_000)
    });
    const body = await response.text();
    if (
      body.includes("ERR_PACKAGE_IMPORT_NOT_DEFINED") ||
      body.includes("#nitro-internal-virtual/storage")
    )
      throw new Error(`Packed Directus storage regression: ${body}`);
    if (response.status !== 404)
      throw new Error(`Packed Directus asset storage path returned ${response.status}: ${body}`);
  }
  if (
    profile.modules.includes("@onderwijsin/nuxt-healthcheck") &&
    (await (await waitForResponse(`http://127.0.0.1:${port}/api/system/ping`)).text()) !== "pong"
  )
    throw new Error("Healthcheck ping did not return pong.");
  await readJson(
    await waitForResponse(`http://127.0.0.1:${port}/api/_directus-sitemaps/urls`),
    (body) => Array.isArray(body)
  );
  if (profile.modules.includes("@onderwijsin/nuxt-healthcheck"))
    await readJson(
      await waitForResponse(`http://127.0.0.1:${port}/api/system/health`),
      (body) => body.data?.status === "ok"
    );
  if (profile.modules.includes("@onderwijsin/nuxt-storage-admin"))
    await readJson(
      await waitForResponse(`http://127.0.0.1:${port}/api/_storage/config`, {
        headers: { "x-admin-token": "dummy-storage-token" }
      }),
      (body) => body.data?.mounts?.some((mount) => mount.mount === "cache")
    );
  if (profile.modules.includes("@onderwijsin/nuxt-redirects")) {
    await readJson(
      await waitForResponse(`http://127.0.0.1:${port}/api/sanity/redirects`, { method: "POST" }),
      (body) => body.data?.["/redirect-sanity"]?.to === "/"
    );
    await waitForResponse(`http://127.0.0.1:${port}/api/_redirects/%2Fredirect-sanity`);
  }
  await waitForResponse(`http://127.0.0.1:${port}/thema`);
  if (profile.modules.includes("@onderwijsin/nuxt-webmanifest"))
    await readJson(
      await waitForResponse(`http://127.0.0.1:${port}/app.webmanifest`),
      (body) => body.name === "External consumer validation"
    );
}

export async function main() {
  // The manifest is deliberately read before copying the fixture so the selected profile
  // controls the generated dependency metadata and the fixture's conditional Nuxt config.
  const manifest = readManifest();
  const packageManifests = validateWorkspaceDependencies(manifest);
  const workspacePackages = discoverWorkspacePackages(root);
  const peerDependencies = {};
  // Keep the normal consumer on the catalog-pinned development graph. Published peer ranges
  // describe compatibility; they should not silently turn this check into a latest-version matrix.
  for (const metadata of packageManifests) {
    const workspacePackage = workspacePackages.find(
      ({ manifest }) => manifest.name === metadata.name
    );
    if (!workspacePackage) throw new Error(`Unknown workspace package: ${metadata.name}`);
    for (const name of Object.keys(metadata.peerDependencies ?? {})) {
      const developmentManifest = JSON.parse(
        readFileSync(join(workspacePackage.directory, "node_modules", name, "package.json"), "utf8")
      );
      peerDependencies[name] = developmentManifest.version;
    }
  }
  const profile = getProfile(manifest);
  if (directusImageAssets !== undefined) {
    if (directusImageAssets !== "default" && directusImageAssets !== "custom")
      throw new Error("--directus-image-assets must be default or custom.");
    if (!profile.modules.includes("@onderwijsin/nuxt-directus-client") || directusDisabled)
      throw new Error(
        "--directus-image-assets requires the enabled packed Directus client module."
      );
    consumerEnvironment.DIRECTUS_EXTERNAL_IMAGE_ASSETS = "true";
  }
  // Match the Nuxt Image version that reproduced #413 in the isolated consumer.
  const directusImageDependencies = directusImageAssets ? { "@nuxt/image": "2.2.1" } : {};
  const hasModuleUtils = profile.packageNames.includes("@onderwijsin/nuxt-module-utils");
  if (moduleUtilsCompatibility && !hasModuleUtils)
    throw new Error("--module-utils-compatibility requires the packed module utilities package.");
  const nuxtVersion = moduleUtilsCompatibility
    ? "4.6.2"
    : createRequire(import.meta.url)("nuxt/package.json").version;
  const moduleUtilsDependencies = hasModuleUtils
    ? { "@nuxt/kit": nuxtVersion, ...(moduleUtilsCompatibility ? { zod: "4.6.7" } : {}) }
    : {};
  if (vueuseNuxtVersion && !profile.modules.includes("@onderwijsin/nuxt-theme-customizer"))
    throw new Error("--vueuse-nuxt-version requires the packed theme customizer module.");
  const vueuseDependencies = vueuseNuxtVersion ? { "@vueuse/nuxt": vueuseNuxtVersion } : {};
  // Nuxt's generated typecheck config requires the Volar plugin shipped by this router.
  const themeDependencies = profile.modules.includes("@onderwijsin/nuxt-theme-customizer")
    ? {
        "vue-router": JSON.parse(
          readFileSync(
            createRequire(import.meta.resolve("nuxt")).resolve("vue-router/package.json"),
            "utf8"
          )
        ).version
      }
    : {};
  if (sentrySdkVersion) {
    if (!profile.modules.includes("@onderwijsin/nuxt-sentry-config"))
      throw new Error("--sentry-sdk-version requires the packed Sentry config module.");
    peerDependencies["@sentry/nuxt"] = sentrySdkVersion;
  }
  const sentryV11 = peerDependencies["@sentry/nuxt"]?.startsWith("11.") ?? false;
  const llmsDependencies = profile.modules.includes("@onderwijsin/nuxt-markdown-documents")
    ? {
        "nuxt-llms": JSON.parse(
          readFileSync(
            join(root, "modules/markdown-documents/playground/node_modules/nuxt-llms/package.json"),
            "utf8"
          )
        ).version
      }
    : {};
  const packedDependencies = getPackedDependencies(manifest);
  const consumerDirectory = mkdtempSync(join(tmpdir(), "nuxt-external-consumer-"));
  const directusMock = await startDirectusMock();
  consumerEnvironment.DIRECTUS_EXTERNAL_URL = directusMock.url;
  consumerEnvironment.NUXT_DIRECTUS_CLIENT_BASE_URL = directusMock.url;
  if (customDirectusAssets) {
    consumerEnvironment.DIRECTUS_EXTERNAL_ASSET_PATH = directusAssetPath;
    consumerEnvironment.DIRECTUS_EXTERNAL_ASSET_URL = `${directusMock.url}${upstreamAssetPath}`;
  }
  try {
    // The temporary directory is outside the workspace: this validates packed output rather
    // than accidentally resolving workspace symlinks or source files.
    cpSync(fixtureDirectory, consumerDirectory, { recursive: true });
    writeFileSync(
      join(consumerDirectory, "consumer-profile.json"),
      `${JSON.stringify({ layers: profile.modules.map(getLayerName), full: profile.full, markdownDocumentsPrefix, vueuseNuxt: Boolean(vueuseNuxtVersion) }, null, 2)}\n`
    );
    const packageJson = {
      name: "external-nuxt-consumer",
      private: true,
      type: "module",
      packageManager: "pnpm@11.13.1",
      dependencies: {
        nuxt: nuxtVersion,
        ...peerDependencies,
        ...moduleUtilsDependencies,
        ...llmsDependencies,
        ...vueuseDependencies,
        ...themeDependencies,
        ...directusImageDependencies,
        ...(sharedRuntimeRegression || markdownRuntimeRegression
          ? { vue: "3.5.45", "@nuxt/ui": "4.10.0" }
          : {}),
        ...(sharedRuntimeRegression ? { pinia: "4.0.2" } : {}),
        ...packedDependencies
      }
    };
    writeFileSync(
      join(consumerDirectory, "package.json"),
      `${JSON.stringify(packageJson, null, 2)}\n`
    );
    writeFileSync(
      join(consumerDirectory, "pnpm-workspace.yaml"),
      [
        "allowBuilds:",
        "  '@sentry/cli': true",
        "  esbuild: true",
        "  sharp: true",
        "  vue-demi: true",
        "overrides:",
        ...Object.entries({ ...packedDependencies, ...themeDependencies }).map(
          ([name, dependency]) => `  ${JSON.stringify(name)}: ${JSON.stringify(dependency)}`
        ),
        ""
      ].join("\n")
    );
    console.log(
      `Consumer profile: ${profile.full ? "full" : "focused"} (${profile.modules.map(getLayerName).join(", ") || "base"})`
    );
    // Resolve once, then install frozen so validation cannot silently change the graph.
    installConsumerDependencies(consumerDirectory);
    const sharedRuntimeCheck = join(consumerDirectory, "check-shared-runtime.mjs");
    writeFileSync(
      sharedRuntimeCheck,
      `
const manifests = ${JSON.stringify(packageManifests)};
for (const metadata of manifests) {
  const entry = import.meta.resolve(metadata.name);
  for (const name of Object.keys(metadata.peerDependencies ?? {})) {
    if (import.meta.resolve(name, entry) !== import.meta.resolve(name))
      throw new Error(metadata.name + " resolves a separate " + name + " runtime.");
  }
}
`
    );
    run("node", ["--experimental-import-meta-resolve", sharedRuntimeCheck], consumerDirectory);
    if (hasModuleUtils) {
      cpSync(
        join(root, "packages/module-utils/__tests__/fixtures/consumer.ts"),
        join(consumerDirectory, "module-utils-check.ts")
      );
      run(
        "node",
        [
          join(root, "node_modules/typescript/bin/tsc"),
          "--noEmit",
          "--strict",
          "--skipLibCheck",
          "--module",
          "NodeNext",
          "--moduleResolution",
          "NodeNext",
          "--target",
          "ESNext",
          "--types",
          "node",
          "--typeRoots",
          join(root, "node_modules/@types"),
          "module-utils-check.ts"
        ],
        consumerDirectory
      );
      run("node", ["module-utils-check.ts"], consumerDirectory);
    }
    if (markdownRuntimeRegression) {
      const runtimeCheck = join(consumerDirectory, "check-markdown-runtime.mjs");
      writeFileSync(
        runtimeCheck,
        `
const comarkVue = import.meta.resolve("@comark/vue");
for (const name of ["vue", "comark"]) {
  if (import.meta.resolve(name, comarkVue) !== import.meta.resolve(name))
    throw new Error("Comark Vue resolves a separate " + name + " runtime.");
}
`
      );
      run("node", ["--experimental-import-meta-resolve", runtimeCheck], consumerDirectory);
    }
    if (profile.modules.includes("@onderwijsin/nuxt-markdown-documents")) {
      writeFileSync(
        join(consumerDirectory, "markdown-documents-types.ts"),
        `
import { defineMarkdownDocument } from "@onderwijsin/nuxt-markdown-documents/server";
import type { ModuleOptions } from "@onderwijsin/nuxt-markdown-documents";
import type {
  MarkdownDocument, MarkdownDocumentContext, MarkdownDocumentDefinition,
  MarkdownDocumentFetchContext, MarkdownDocumentListItem, MarkdownDocumentLlmsSection, MarkdownDocumentService
} from "@onderwijsin/nuxt-markdown-documents/server";
const options: ModuleOptions = { rawPrefix: "/raw", contentType: "markdown" };
const context: MarkdownDocumentContext = {};
const fetchContext: MarkdownDocumentFetchContext = { params: { slug: "public" }, ...context };
const section: MarkdownDocumentLlmsSection = { title: "Articles", description: "Public articles" };
const definition = defineMarkdownDocument({
  route: "/articles/:slug",
  llms: section,
  fetch: async ({ params }) => params.slug ? { title: "Public" } : null,
  transform: (article) => ({ frontmatter: { title: article.title.toUpperCase() }, body: "# Public" })
});
const typed: MarkdownDocumentDefinition<{ title: string }> = definition;
const document: MarkdownDocument = await typed.transform({ title: "Public" });
const entries: MarkdownDocumentListItem[] = [{ title: "Public", path: "/articles/public" }];
declare const service: MarkdownDocumentService;
const resolved: Promise<MarkdownDocument | null> = service.resolveMarkdownDocument("/articles/public", context);
const listed: Promise<MarkdownDocumentListItem[]> = service.listMarkdownDocuments();
const url: string = service.getMarkdownDocumentURL("/");
void [options, document, entries, resolved, listed, url, fetchContext];
`
      );
      writeFileSync(
        join(consumerDirectory, "tsconfig.markdown-documents.json"),
        JSON.stringify({
          compilerOptions: {
            strict: true,
            target: "ESNext",
            module: "ESNext",
            moduleResolution: "Bundler",
            types: [],
            skipLibCheck: true,
            noEmit: true
          },
          files: ["markdown-documents-types.ts"]
        })
      );
      run(
        "node",
        [
          join(root, "node_modules/typescript/bin/tsc"),
          "--project",
          "tsconfig.markdown-documents.json"
        ],
        consumerDirectory
      );
    }
    if (profile.modules.includes("@onderwijsin/nuxt-sentry-config")) {
      const defaults = sentryV11 ? "defaultSentryConfigV11" : "defaultSentryClientConfig";
      const overrides = sentryV11
        ? "{ dataCollection: { userInfo: false } }"
        : "{ sendDefaultPii: false, enableLogs: false }";
      const previewTypes = sentryV11
        ? `
import { getSentryPreviewDataCollection, getSentryPreviewOptions } from "@onderwijsin/nuxt-sentry-config/runtime";
const configFromApp: unknown = { preview: { enabled: true } };
const { hasPreviewToken, ...previewOptions } = getSentryPreviewOptions("?preview=true", configFromApp);
const browserPreviewConfig: Parameters<typeof init>[0] = { ...${defaults}, ...previewOptions };
const serverPreviewConfig: Parameters<typeof init>[0] = defineSentryServerConfig({
  dataCollection: getSentryPreviewDataCollection("previewCredential")
});
void [hasPreviewToken, browserPreviewConfig, serverPreviewConfig];
`
        : "";
      writeFileSync(
        join(consumerDirectory, "sentry-types.ts"),
        `
import type { init } from "@sentry/nuxt";
import { defineSentryServerConfig, ${defaults} } from "@onderwijsin/nuxt-sentry-config/runtime";
import type { SentryInitConfig } from "@onderwijsin/nuxt-sentry-config/runtime";
const config: SentryInitConfig = ${overrides};
const sdkConfig: Parameters<typeof init>[0] = defineSentryServerConfig(config);
const clientConfig: Parameters<typeof init>[0] = { ...${defaults}, ...config };
void [sdkConfig, clientConfig];
${previewTypes}
`
      );
      run(
        "node",
        [
          join(root, "node_modules/typescript/bin/tsc"),
          "--noEmit",
          "--strict",
          "--skipLibCheck",
          "--module",
          "ESNext",
          "--moduleResolution",
          "Bundler",
          "--target",
          "ESNext",
          "sentry-types.ts"
        ],
        consumerDirectory
      );
    }
    run("pnpm", ["exec", "nuxt", "prepare"], consumerDirectory);
    if (profile.modules.includes("@onderwijsin/nuxt-directus-client")) {
      run(
        "node",
        [
          join(root, "node_modules/typescript/bin/tsc"),
          "--types",
          "node",
          "--typeRoots",
          join(root, "node_modules/@types"),
          "--project",
          "tsconfig.directus-client.json"
        ],
        consumerDirectory
      );
    }
    if (profile.modules.includes("@onderwijsin/nuxt-theme-customizer")) {
      writeFileSync(
        join(consumerDirectory, "tsconfig.theme-customizer.json"),
        JSON.stringify({
          extends: "./.nuxt/tsconfig.app.json",
          compilerOptions: { types: ["node"], typeRoots: [join(root, "node_modules/@types")] },
          include: [
            ".nuxt/**/*.d.ts",
            "consumer-layers/theme-customizer/**/*.vue",
            "node_modules/@onderwijsin/nuxt-theme-customizer/dist/runtime/app/**/*.vue",
            "node_modules/@onderwijsin/nuxt-theme-customizer/dist/runtime/app/**/*.ts"
          ],
          exclude: []
        })
      );
      run(
        "node",
        [
          join(root, "node_modules/vue-tsc/bin/vue-tsc.js"),
          "--noEmit",
          "--project",
          "tsconfig.theme-customizer.json"
        ],
        consumerDirectory
      );
    }
    run("pnpm", ["exec", "nuxt", "build"], consumerDirectory);
    const serverEntryPath = join(consumerDirectory, ".output", "server", "index.mjs");
    if (!existsSync(serverEntryPath))
      throw new Error(`Nitro Node entrypoint was not emitted: ${serverEntryPath}`);
    if (profile.modules.includes("@onderwijsin/nuxt-markdown-documents")) {
      const publicDirectory = join(consumerDirectory, ".output/public");
      for (const path of readdirSync(publicDirectory, { recursive: true })) {
        if (
          path.endsWith(".js") &&
          readFileSync(join(publicDirectory, path), "utf8").includes("PACKED_PROVIDER_SECRET_354")
        ) {
          throw new Error(
            "Markdown document source leaked into the packed consumer client bundle."
          );
        }
      }
    }
    if (profile.modules.includes("@onderwijsin/nuxt-directus-prerenderer")) {
      const syntheticPrerenderedPage = join(
        consumerDirectory,
        ".output",
        "public",
        "this-is-a-prerendered-route",
        "index.html"
      );
      if (!existsSync(syntheticPrerenderedPage))
        throw new Error(
          `Synthetic Directus prerender route was not emitted: ${syntheticPrerenderedPage}`
        );
    }
    const port = 31_000 + Math.floor(Math.random() * 1_000);
    const server = spawn("node", [".output/server/index.mjs"], {
      cwd: consumerDirectory,
      env: { ...consumerEnvironment, HOST: "127.0.0.1", PORT: String(port) },
      stdio: "inherit"
    });
    try {
      // Focused checks are the baseline for every profile. Full mode adds only
      // release-level behavior checks after this baseline has completed.
      await runFocusedAssertions(port, profile, directusMock, sentryV11);
      if (profile.full) await runFullAssertions(port, profile);
      console.log(`External consumer ${profile.full ? "full" : "focused"} checks passed.`);
    } finally {
      await stopServer(server);
    }
  } finally {
    await directusMock.close();
    if (!keepConsumer) rmSync(consumerDirectory, { recursive: true, force: true });
    else console.log(`Consumer retained at ${consumerDirectory}`);
  }
}

/**
 * Stops the temporary Nitro process without leaving a child process behind.
 *
 * @param {import("node:child_process").ChildProcess} server - Running Nitro process.
 * @returns {Promise<void>} Resolves after the process exits or is forcefully terminated.
 */
async function stopServer(server) {
  if (server.exitCode !== null || server.signalCode !== null) return;
  await new Promise((resolvePromise) => {
    const forceKill = setTimeout(() => {
      if (server.exitCode === null && server.signalCode === null) server.kill("SIGKILL");
      resolvePromise();
    }, 5_000);
    server.once("exit", () => {
      clearTimeout(forceKill);
      resolvePromise();
    });
    server.kill("SIGTERM");
  });
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
