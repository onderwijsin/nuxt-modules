import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { $fetch, fetch, setupFixture, url } from "../../../packages/test-utils/src";
import { useDirectusError } from "../src/runtime/errors/use-directus-error";
import { MockDirectus } from "./helpers/mock-directus";

describe("Directus client and server composables", async () => {
  const upstream = new MockDirectus();

  const originalUrl = process.env.DIRECTUS_E2E_URL;
  await upstream.start();
  process.env.DIRECTUS_E2E_URL = upstream.url;

  await setupFixture(import.meta.url, "basic", {
    dev: false,
    env: { NUXT_PUBLIC_SITE_URL: "https://app.example.test/base/" }
  });

  function getSessionCookie(response: Response): string | undefined {
    return response.headers.get("set-cookie")?.split(";", 1)[0];
  }

  function requestSession(cookie: string): Promise<Response> {
    return fetch(url("/_directus/auth/session"), { headers: { cookie } });
  }

  function requestInvite(
    input: Record<string, unknown> = { inviteToken: "invite-token", password: "initial-password" }
  ): Promise<Response> {
    return fetch(url("/_directus/auth/accept-invite"), {
      method: "POST",
      headers: { "content-type": "application/json", origin: new URL(url("/")).origin },
      body: JSON.stringify(input)
    });
  }

  async function loginWithAccessToken(expires = 1, email = "user@example.test"): Promise<string> {
    upstream.loginExpires = expires;
    const response = await fetch(url("/_directus/auth/login"), {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: new URL(url("/")).origin,
        "x-turnstile-token": "directus-login"
      },
      body: JSON.stringify({ email, password: "password" })
    });
    expect(response.status, await response.clone().text()).toBe(200);
    const cookie = getSessionCookie(response);
    if (!cookie) throw new Error("Login did not write a Directus session cookie");
    await new Promise<void>((resolve) => setTimeout(resolve, 5));
    return cookie;
  }

  beforeEach(() => {
    upstream.reset();
  });

  afterAll(async () => {
    if (originalUrl === undefined) delete process.env.DIRECTUS_E2E_URL;
    else process.env.DIRECTUS_E2E_URL = originalUrl;
    await upstream.close();
  });

  it("executes useDirectusServer through Nitro", async () => {
    await expect(
      $fetch<{ count: number; firstId: string }>("/api/directus-server")
    ).resolves.toMatchObject({ count: 1, firstId: expect.any(String) });
  });

  it("executes useDirectus during SSR", async () => {
    const html = await $fetch<string>("/");
    expect(html).toContain('<p data-testid="client-ssr-count">1</p>');
    expect(html).toContain('<p data-testid="client-ssr-error"></p>');
  });

  it("serves published prerendered data, then authorizes the browser preview refetch through the proxy", async () => {
    const html = await $fetch<string>(
      "/preview?preview=true&token=preview-secret&id=page-1&version=draft"
    );
    expect(html).toContain('<p data-testid="preview-title">page-1</p>');
    expect(html).not.toContain("preview-secret");
    const response = await fetch(url("/_directus/proxy/items/pages/page-1?version=draft"), {
      headers: { "x-directus-preview-token": "preview-secret", authorization: "Bearer untrusted" }
    });
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ data: { id: "Draft title" } });
    expect(upstream.lastItemsAuthorization).toBe("Bearer preview-secret");
    expect(upstream.lastItemsUrl).toBe("/items/pages/page-1?version=draft");
    expect(upstream.lastPreviewHeader).toBeUndefined();
  });

  it("prefers an authenticated session over the browser preview header", async () => {
    const cookie = await loginWithAccessToken(60_000);
    const response = await fetch(url("/_directus/proxy/items/pages?limit=1"), {
      headers: { cookie, "x-directus-preview-token": "preview-secret" }
    });
    expect(response.status).toBe(200);
    expect(upstream.lastItemsAuthorization).toMatch(/^Bearer access-/);
    expect(upstream.lastPreviewHeader).toBeUndefined();
  });

  it.each([undefined, "wrong-token"])(
    "rejects draft access with preview credential %s",
    async (token) => {
      const response = await fetch(url("/_directus/proxy/items/pages/page-1?version=draft"), {
        headers: token ? { "x-directus-preview-token": token } : {}
      });
      expect(response.status).toBe(403);
      await expect(response.json()).resolves.toMatchObject({
        errors: [{ extensions: { code: "FORBIDDEN" } }]
      });
    }
  );

  it("requires the requested version to exist and returns published content without a draft version", async () => {
    const headers = { "x-directus-preview-token": "preview-secret" };
    const unknown = await fetch(url("/_directus/proxy/items/pages/page-1?version=missing"), {
      headers
    });
    expect(unknown.status).toBe(404);
    for (const query of ["", "?version=main"]) {
      const published = await fetch(url(`/_directus/proxy/items/pages/page-1${query}`), {
        headers
      });
      expect(published.status).toBe(200);
      await expect(published.json()).resolves.toEqual({ data: { id: "page-1" } });
    }
  });

  it("authorizes a versioned draft with the session even when the preview token is invalid", async () => {
    const cookie = await loginWithAccessToken(60_000);
    const response = await fetch(url("/_directus/proxy/items/pages/page-1?version=draft"), {
      headers: { cookie, "x-directus-preview-token": "wrong-token" }
    });
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ data: { id: "Draft title" } });
    expect(upstream.lastItemsAuthorization).toMatch(/^Bearer access-/);
    expect(upstream.lastPreviewHeader).toBeUndefined();
  });

  it("resolves the opt-in current user through its private route", async () => {
    const cookie = await loginWithAccessToken(60_000);
    const response = await fetch(url("/_directus/auth/user"), { headers: { cookie } });

    expect(response.status, await response.clone().text()).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    await expect(response.json()).resolves.toEqual({
      id: "user-1",
      email: "user@example.test",
      displayName: "user@example.test",
      role: "Editor"
    });
  });

  it("isolates concurrent authenticated SSR user requests", async () => {
    const cookieA = await loginWithAccessToken(60_000, "user-a@example.test");
    const cookieB = await loginWithAccessToken(60_000, "user-b@example.test");
    upstream.userDelayMs = 100;

    const [responseA, responseB] = await Promise.all([
      fetch(url("/auth-state"), { headers: { cookie: cookieA } }),
      fetch(url("/auth-state"), { headers: { cookie: cookieB } })
    ]);
    const [bodyA, bodyB] = await Promise.all([responseA.text(), responseB.text()]);

    expect(bodyA).toContain("user-a</p>");
    expect(bodyA).toContain("user-a@example.test");
    expect(bodyA).not.toContain("user-b@example.test");
    expect(bodyB).toContain("user-b</p>");
    expect(bodyB).toContain("user-b@example.test");
    expect(bodyB).not.toContain("user-a@example.test");
  });

  it("refreshes an expired access token during initial SSR bootstrap", async () => {
    const cookie = await loginWithAccessToken();
    const refreshCount = upstream.refreshRequests;
    const userRequestCount = upstream.userRequests;

    const response = await fetch(url("/auth-state"), { headers: { cookie } });

    expect(response.status, await response.clone().text()).toBe(200);
    expect(upstream.refreshRequests).toBe(refreshCount + 1);
    expect(upstream.userRequests).toBe(userRequestCount + 1);
    await expect(response.text()).resolves.toContain(
      '<p data-testid="authenticated-user">user-1</p>'
    );
    const rotatedCookie = getSessionCookie(response);
    expect(rotatedCookie).toBeTruthy();
    expect(rotatedCookie).not.toBe(cookie);
  });

  it("uses one refresh and shares the rotated cookie for overlapping requests", async () => {
    const cookie = await loginWithAccessToken(1);
    const refreshCountBefore = upstream.refreshRequests;
    upstream.refreshDelayMs = 250;

    const [first, second] = await Promise.all([requestSession(cookie), requestSession(cookie)]);
    expect(first.status, await first.clone().text()).toBe(200);
    expect(second.status, await second.clone().text()).toBe(200);
    expect(upstream.refreshRequests).toBe(refreshCountBefore + 1);
    await expect(first.json()).resolves.toMatchObject({ userId: "user-1" });
    await expect(second.json()).resolves.toMatchObject({ userId: "user-1" });

    const firstCookie = getSessionCookie(first);
    const secondCookie = getSessionCookie(second);
    expect(firstCookie).toBeTruthy();
    expect(secondCookie).toBe(firstCookie);
    expect(firstCookie).not.toBe(cookie);
  });

  it("reuses a completed refresh result for a stale-cookie request", async () => {
    const staleCookie = await loginWithAccessToken(1);
    const refreshCountBefore = upstream.refreshRequests;

    const first = await requestSession(staleCookie);
    expect(first.status, await first.clone().text()).toBe(200);
    const firstCookie = getSessionCookie(first);
    expect(firstCookie).toBeTruthy();

    const second = await requestSession(staleCookie);
    expect(second.status, await second.clone().text()).toBe(200);
    expect(upstream.refreshRequests).toBe(refreshCountBefore + 1);
    await expect(second.json()).resolves.toMatchObject({ userId: "user-1" });
    expect(getSessionCookie(second)).toBe(firstCookie);
  });

  it("caches transient refresh failures briefly and recovers afterward", async () => {
    const cookie = await loginWithAccessToken(1);
    const refreshCountBefore = upstream.refreshRequests;
    upstream.refreshBehavior = "transient";

    const first = await requestSession(cookie);
    expect(first.status, await first.clone().text()).toBe(503);
    expect(upstream.refreshRequests).toBe(refreshCountBefore + 1);
    expect(first.headers.get("set-cookie") ?? "").not.toContain("directus_session=");

    upstream.refreshBehavior = "success";
    const immediateRetry = await requestSession(cookie);
    expect(immediateRetry.status, await immediateRetry.clone().text()).toBe(503);
    expect(upstream.refreshRequests).toBe(refreshCountBefore + 1);

    await new Promise<void>((resolve) => setTimeout(resolve, 1_100));
    const recovered = await requestSession(cookie);
    expect(recovered.status, await recovered.clone().text()).toBe(200);
    expect(upstream.refreshRequests).toBe(refreshCountBefore + 2);
    await expect(recovered.json()).resolves.toMatchObject({ userId: "user-1" });
    expect(getSessionCookie(recovered)).toBeTruthy();
  });

  it("shares one transient failure between overlapping requests", async () => {
    const cookie = await loginWithAccessToken(1);
    const refreshCountBefore = upstream.refreshRequests;
    upstream.refreshBehavior = "transient";
    upstream.refreshDelayMs = 250;

    const [first, second] = await Promise.all([requestSession(cookie), requestSession(cookie)]);
    expect(first.status, await first.clone().text()).toBe(503);
    expect(second.status, await second.clone().text()).toBe(503);
    expect(upstream.refreshRequests).toBe(refreshCountBefore + 1);
    expect(first.headers.get("set-cookie") ?? "").not.toContain("directus_session=");
    expect(second.headers.get("set-cookie") ?? "").not.toContain("directus_session=");
  });

  it("shares one terminal failure and clears both overlapping sessions", async () => {
    const cookie = await loginWithAccessToken(1);
    const refreshCountBefore = upstream.refreshRequests;
    upstream.refreshBehavior = "terminal";
    upstream.refreshDelayMs = 250;

    const [first, second] = await Promise.all([requestSession(cookie), requestSession(cookie)]);
    expect(upstream.refreshRequests).toBe(refreshCountBefore + 1);
    for (const response of [first, second]) {
      expect(response.status, await response.clone().text()).toBe(204);
      await expect(response.text()).resolves.toBe("");
      expect(response.headers.get("set-cookie")).toMatch(
        /directus_session=;.*(?:Max-Age=0|Expires=Thu, 01 Jan 1970)/
      );
    }
  });

  it("clears the session cookie after a terminal refresh rejection", async () => {
    const cookie = await loginWithAccessToken(1);
    upstream.refreshBehavior = "terminal";

    const response = await requestSession(cookie);
    expect(response.status, await response.clone().text()).toBe(204);
    await expect(response.text()).resolves.toBe("");
    expect(response.headers.get("set-cookie")).toMatch(
      /directus_session=;.*(?:Max-Age=0|Expires=Thu, 01 Jan 1970)/
    );
  });

  it("does not refresh a session with a fresh access token", async () => {
    const cookie = await loginWithAccessToken(120_000);
    const refreshCountBefore = upstream.refreshRequests;

    const response = await requestSession(cookie);
    expect(response.status, await response.clone().text()).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ userId: "user-1" });
    expect(upstream.refreshRequests).toBe(refreshCountBefore);
  });

  it("uses the refreshed access token for authenticated server requests", async () => {
    const cookie = await loginWithAccessToken(1);
    const refreshCountBefore = upstream.refreshRequests;

    const response = await fetch(url("/api/directus-server"), { headers: { cookie } });
    expect(response.status, await response.clone().text()).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ count: 1, firstId: "page-1" });
    expect(upstream.refreshRequests).toBe(refreshCountBefore + 1);
    expect(upstream.lastItemsAuthorization).toBe("Bearer refreshed-access");
  });

  it("falls back to the sealed snapshot when SSR refresh is temporarily unavailable", async () => {
    upstream.refreshBehavior = "transient";
    const cookie = await loginWithAccessToken();
    const refreshCount = upstream.refreshRequests;

    const response = await fetch(url("/auth-state"), { headers: { cookie } });

    expect(response.status, await response.clone().text()).toBe(200);
    expect(upstream.refreshRequests).toBe(refreshCount + 1);
    await expect(response.text()).resolves.toContain(
      '<p data-testid="authenticated-user">user-1</p>'
    );
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("hydrates as unauthenticated after a terminal SSR refresh failure", async () => {
    upstream.refreshBehavior = "terminal";
    const cookie = await loginWithAccessToken();

    const response = await fetch(url("/auth-state"), { headers: { cookie } });

    expect(response.status, await response.clone().text()).toBe(200);
    await expect(response.text()).resolves.not.toContain(
      '<p data-testid="authenticated-user">user-1</p>'
    );
    expect(response.headers.get("set-cookie")).toContain("directus_session=");
  });

  it("uses one refresh and shares the rotated cookie for overlapping requests", async () => {
    const cookie = await loginWithAccessToken(1);
    const refreshCountBefore = upstream.refreshRequests;
    upstream.refreshDelayMs = 250;

    const [first, second] = await Promise.all([requestSession(cookie), requestSession(cookie)]);
    expect(first.status, await first.clone().text()).toBe(200);
    expect(second.status, await second.clone().text()).toBe(200);
    expect(upstream.refreshRequests).toBe(refreshCountBefore + 1);
    await expect(first.json()).resolves.toMatchObject({ userId: "user-1" });
    await expect(second.json()).resolves.toMatchObject({ userId: "user-1" });

    const firstCookie = getSessionCookie(first);
    const secondCookie = getSessionCookie(second);
    expect(firstCookie).toBeTruthy();
    expect(secondCookie).toBe(firstCookie);
    expect(firstCookie).not.toBe(cookie);
  });

  it("reuses a completed refresh result for a stale-cookie request", async () => {
    const staleCookie = await loginWithAccessToken(1);
    const refreshCountBefore = upstream.refreshRequests;

    const first = await requestSession(staleCookie);
    expect(first.status, await first.clone().text()).toBe(200);
    const firstCookie = getSessionCookie(first);
    expect(firstCookie).toBeTruthy();

    const second = await requestSession(staleCookie);
    expect(second.status, await second.clone().text()).toBe(200);
    expect(upstream.refreshRequests).toBe(refreshCountBefore + 1);
    await expect(second.json()).resolves.toMatchObject({ userId: "user-1" });
    expect(getSessionCookie(second)).toBe(firstCookie);
  });

  it("caches transient refresh failures briefly and recovers afterward", async () => {
    const cookie = await loginWithAccessToken(1);
    const refreshCountBefore = upstream.refreshRequests;
    upstream.refreshBehavior = "transient";

    const first = await requestSession(cookie);
    expect(first.status, await first.clone().text()).toBe(503);
    expect(upstream.refreshRequests).toBe(refreshCountBefore + 1);
    expect(first.headers.get("set-cookie") ?? "").not.toContain("directus_session=");

    upstream.refreshBehavior = "success";
    const immediateRetry = await requestSession(cookie);
    expect(immediateRetry.status, await immediateRetry.clone().text()).toBe(503);
    expect(upstream.refreshRequests).toBe(refreshCountBefore + 1);

    await new Promise<void>((resolve) => setTimeout(resolve, 1_100));
    const recovered = await requestSession(cookie);
    expect(recovered.status, await recovered.clone().text()).toBe(200);
    expect(upstream.refreshRequests).toBe(refreshCountBefore + 2);
    await expect(recovered.json()).resolves.toMatchObject({ userId: "user-1" });
    expect(getSessionCookie(recovered)).toBeTruthy();
  });

  it("shares one transient failure between overlapping requests", async () => {
    const cookie = await loginWithAccessToken(1);
    const refreshCountBefore = upstream.refreshRequests;
    upstream.refreshBehavior = "transient";
    upstream.refreshDelayMs = 250;

    const [first, second] = await Promise.all([requestSession(cookie), requestSession(cookie)]);
    expect(first.status, await first.clone().text()).toBe(503);
    expect(second.status, await second.clone().text()).toBe(503);
    expect(upstream.refreshRequests).toBe(refreshCountBefore + 1);
    expect(first.headers.get("set-cookie") ?? "").not.toContain("directus_session=");
    expect(second.headers.get("set-cookie") ?? "").not.toContain("directus_session=");
  });

  it("shares one terminal failure and clears both overlapping sessions", async () => {
    const cookie = await loginWithAccessToken(1);
    const refreshCountBefore = upstream.refreshRequests;
    upstream.refreshBehavior = "terminal";
    upstream.refreshDelayMs = 250;

    const [first, second] = await Promise.all([requestSession(cookie), requestSession(cookie)]);
    expect(upstream.refreshRequests).toBe(refreshCountBefore + 1);
    for (const response of [first, second]) {
      expect(response.status, await response.clone().text()).toBe(204);
      await expect(response.text()).resolves.toBe("");
      expect(response.headers.get("set-cookie")).toMatch(
        /directus_session=;.*(?:Max-Age=0|Expires=Thu, 01 Jan 1970)/
      );
    }
  });

  it("clears the session cookie after a terminal refresh rejection", async () => {
    const cookie = await loginWithAccessToken(1);
    upstream.refreshBehavior = "terminal";

    const response = await requestSession(cookie);
    expect(response.status, await response.clone().text()).toBe(204);
    await expect(response.text()).resolves.toBe("");
    expect(response.headers.get("set-cookie")).toMatch(
      /directus_session=;.*(?:Max-Age=0|Expires=Thu, 01 Jan 1970)/
    );
  });

  it("does not refresh a session with a fresh access token", async () => {
    const cookie = await loginWithAccessToken(120_000);
    const refreshCountBefore = upstream.refreshRequests;

    const response = await requestSession(cookie);
    expect(response.status, await response.clone().text()).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ userId: "user-1" });
    expect(upstream.refreshRequests).toBe(refreshCountBefore);
  });

  it("uses the refreshed access token for authenticated server requests", async () => {
    const cookie = await loginWithAccessToken(1);
    const refreshCountBefore = upstream.refreshRequests;

    const response = await fetch(url("/api/directus-server"), { headers: { cookie } });
    expect(response.status, await response.clone().text()).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ count: 1, firstId: "page-1" });
    expect(upstream.refreshRequests).toBe(refreshCountBefore + 1);
    expect(upstream.lastItemsAuthorization).toBe("Bearer refreshed-access");
  });

  it.each([
    "/_directus/auth/login",
    "/_directus/auth/refresh",
    "/_directus/auth/logout",
    "/_directus/auth/password-request",
    "/_directus/auth/password-reset",
    "/_directus/auth/accept-invite",
    "/_directus/auth/register-user",
    "/_directus/auth/verify-registered-user",
    "/_directus/auth/magic-links/request",
    "/_directus/auth/magic-links/redeem"
  ])("rejects cross-origin authentication mutations at %s", async (route) => {
    await expect(
      $fetch(route, { method: "POST", headers: { origin: "https://attacker.example.test" } })
    ).rejects.toMatchObject({ statusCode: 403 });
    await expect($fetch(route, { method: "POST" })).rejects.toMatchObject({ statusCode: 403 });
  });

  it("allows a same-origin authentication mutation", async () => {
    await expect(
      $fetch("/_directus/auth/logout", {
        method: "POST",
        headers: { origin: new URL(url("/")).origin }
      })
    ).resolves.toBeUndefined();
  });

  it("accepts a guest invitation using only the token and password upstream", async () => {
    const response = await requestInvite({
      inviteToken: "invite-token",
      password: "initial-password",
      redirect: "https://example.test/after-invite"
    });

    expect(response.status, await response.clone().text()).toBe(204);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(response.headers.get("location")).toBeNull();
    await expect(response.text()).resolves.toBe("");
    expect(upstream.inviteAcceptRequests).toEqual([
      { body: { token: "invite-token", password: "initial-password" } }
    ]);
  });

  it("rejects invalid invitation input before requesting Directus", async () => {
    const response = await requestInvite({ inviteToken: "", password: "x".repeat(513) });

    expect(response.status).toBe(400);
    expect(useDirectusError(await response.json())).toMatchObject({
      isNitroError: true,
      isInvalidAuthInput: true,
      isInvalidPasswordInput: true,
      errors: expect.arrayContaining([
        expect.objectContaining({ extensions: expect.objectContaining({ field: "inviteToken" }) })
      ])
    });
    expect(upstream.inviteAcceptRequests).toHaveLength(0);
  });

  it.each([
    { status: 400, code: "INVALID_INVITE", isValidationError: false },
    { status: 400, code: "FAILED_VALIDATION", isValidationError: true },
    { status: 429, code: "REQUESTS_EXCEEDED", isValidationError: false }
  ])("exposes a sanitized invitation rejection for $code after one attempt", async (failure) => {
    upstream.inviteAcceptResponse = failure;
    const response = await requestInvite();

    expect(response.status).toBe(failure.status);
    const body = await response.text();
    expect(body).not.toMatch(/private upstream details|invite-token|initial-password/);
    expect(useDirectusError(JSON.parse(body))).toMatchObject({
      isDirectusError: true,
      isValidationError: failure.isValidationError,
      errors: [{ code: failure.code }]
    });
    expect(upstream.inviteAcceptRequests).toHaveLength(1);
  });

  it.each([200, 307])("rejects upstream status %i after one attempt", async (status) => {
    upstream.inviteAcceptResponse = { status };

    const response = await requestInvite();

    expect.soft(response.status).toBe(502);
    expect(upstream.inviteAcceptRequests).toHaveLength(1);
  });

  it("registers and verifies a guest using the configured email callback", async () => {
    const headers = { "content-type": "application/json", origin: new URL(url("/")).origin };
    const registration = await fetch(url("/_directus/auth/register-user"), {
      method: "POST",
      headers: { ...headers, "x-turnstile-token": "directus-register-user" },
      body: JSON.stringify({
        email: "new@example.test",
        password: "new-password",
        first_name: "New",
        last_name: "User",
        verification_url: "https://attacker.example.test/verify"
      })
    });

    expect(registration.status, await registration.clone().text()).toBe(204);
    expect(registration.headers.get("set-cookie")).toBeNull();
    expect(upstream.registrationRequests).toEqual([
      {
        email: "new@example.test",
        password: "new-password",
        first_name: "New",
        last_name: "User",
        verification_url: "https://app.example.test/base/auth/verify-email"
      }
    ]);

    const verification = await fetch(url("/_directus/auth/verify-registered-user"), {
      method: "POST",
      headers,
      body: JSON.stringify({ registrationToken: "verification-token" })
    });

    expect(verification.status, await verification.clone().text()).toBe(204);
    expect(verification.headers.get("set-cookie")).toBeNull();
    expect(verification.headers.get("location")).toBeNull();
    expect(upstream.registrationVerificationTokens).toEqual(["verification-token"]);
  });

  it("exposes the Directus invalid-token code without upstream details", async () => {
    const response = await fetch(url("/_directus/auth/verify-registered-user"), {
      method: "POST",
      headers: { "content-type": "application/json", origin: new URL(url("/")).origin },
      body: JSON.stringify({ registrationToken: "invalid-token" })
    });

    expect(response.status).toBe(401);
    const body = await response.text();
    expect(body).not.toContain("private upstream details");
    expect(useDirectusError(JSON.parse(body)).isInvalidTokenError).toBe(true);
    expect(upstream.registrationVerificationTokens).toEqual(["invalid-token"]);
  });

  it("rejects a Directus redirect to login during email verification", async () => {
    const response = await fetch(url("/_directus/auth/verify-registered-user"), {
      method: "POST",
      headers: { "content-type": "application/json", origin: new URL(url("/")).origin },
      body: JSON.stringify({ registrationToken: "redirect-token" })
    });

    expect(response.status).toBe(502);
    expect(upstream.registrationVerificationTokens).toEqual(["redirect-token"]);
  });

  it.each([
    ["/_directus/auth/login", "directus-login"],
    ["/_directus/auth/password-request", "directus-password-request"],
    ["/_directus/auth/magic-links/request", "directus-magic-link-request"],
    ["/_directus/auth/register-user", "directus-register-user"]
  ])("requires a Turnstile token for %s", async (route, expectedAction) => {
    const response = await fetch(route, {
      method: "POST",
      headers: { origin: new URL(url("/")).origin }
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      data: { code: "TURNSTILE_TOKEN_MISSING", expectedAction }
    });
  });

  it("accepts Turnstile tokens with the action exposed for each protected route", async () => {
    const headers = { origin: new URL(url("/")).origin };
    const actions = await $fetch<{
      login: string;
      passwordRequest: string;
      magicLinkRequest: string;
      registerUser: string;
    }>("/api/directus-turnstile-actions");
    expect(actions).toEqual({
      login: "directus-login",
      passwordRequest: "directus-password-request",
      magicLinkRequest: "directus-magic-link-request",
      registerUser: "directus-register-user"
    });
    await expect(
      $fetch("/_directus/auth/login", {
        method: "POST",
        body: { email: "user@example.test", password: "password" },
        headers: { ...headers, "x-turnstile-token": actions.login }
      })
    ).resolves.toMatchObject({ userId: "user-1" });
    await expect(
      $fetch("/_directus/auth/password-request", {
        method: "POST",
        body: { email: "user@example.test" },
        headers: { ...headers, "x-turnstile-token": actions.passwordRequest }
      })
    ).resolves.toEqual({ success: true });
    await expect(
      $fetch("/_directus/auth/magic-links/request", {
        method: "POST",
        body: { email: "user@example.test", redirectUrl: "https://attacker.example.test" },
        headers: { ...headers, "x-turnstile-token": actions.magicLinkRequest }
      })
    ).resolves.toBeUndefined();
  });

  it.each([
    {
      method: "password login",
      route: "/_directus/auth/login",
      input: { email: "user@example.test", password: "password" }
    },
    {
      method: "magic-link redemption",
      route: "/_directus/auth/magic-links/redeem",
      input: { magicLinkToken: "raw-token" }
    }
  ])(
    "preserves production OTP challenges for $method and allows retrying",
    async ({ route, input }) => {
      upstream.requiredOtp = "012345";
      const headers = {
        "content-type": "application/json",
        origin: new URL(url("/")).origin,
        "x-turnstile-token": "directus-login"
      };

      for (const otp of [undefined, "999999"]) {
        const response = await fetch(url(route), {
          method: "POST",
          headers,
          body: JSON.stringify({ ...input, ...(otp === undefined ? {} : { otp }) })
        });

        expect(response.status).toBe(401);
        expect(response.headers.get("set-cookie") ?? "").not.toContain("directus_session=");
        // Soft assertions also exercise invalid OTP and a successful retry when production strips data.
        expect.soft(await response.json(), `OTP ${otp ?? "missing"} at ${route}`).toMatchObject({
          data: { errors: [{ extensions: { code: "INVALID_OTP" } }] }
        });
      }

      const response = await fetch(url(route), {
        method: "POST",
        headers,
        body: JSON.stringify({ ...input, otp: upstream.requiredOtp })
      });
      expect(response.status, await response.clone().text()).toBe(200);
      await expect(response.json()).resolves.toMatchObject({
        userId: "user-1",
        requiresTfaSetup: false
      });
      expect(getSessionCookie(response)).toMatch(/^directus_session=/);
    }
  );

  it("redeems a magic link into the normal cookie session", async () => {
    await expect(
      $fetch("/_directus/auth/magic-links/redeem", {
        method: "POST",
        body: { magicLinkToken: "raw-token", otp: "123456" },
        headers: { origin: new URL(url("/")).origin }
      })
    ).resolves.toMatchObject({ userId: "user-1", requiresTfaSetup: false });
  });
});
