import { createServer, type Server } from "node:http";
import { json } from "node:stream/consumers";

export type RefreshBehavior = "success" | "transient" | "terminal";

/**
 * Controls and observes the small Directus HTTP double used by authentication E2E tests.
 */
export class MockDirectus {
  private server: Server | undefined;
  private _loginRequests = 0;
  private _refreshRequests = 0;
  private _userRequests = 0;
  private _lastItemsAuthorization: string | undefined;
  lastItemsUrl: string | undefined;
  lastPreviewHeader: string | undefined;

  refreshBehavior: RefreshBehavior = "success";
  refreshDelayMs = 0;
  userDelayMs = 0;
  loginExpires = 1;
  requiredOtp: string | undefined;
  readonly inviteAcceptRequests: { body: unknown; authorization?: string; cookie?: string }[] = [];
  inviteAcceptResponse: { status: number; code?: string } = { status: 204 };
  readonly registrationRequests: unknown[] = [];
  readonly registrationVerificationTokens: (string | null)[] = [];

  /** Returns the number of login requests received by the mock.
   * @returns The login request count.
   */
  get loginRequests(): number {
    return this._loginRequests;
  }

  /** Returns the number of refresh requests received by the mock.
   * @returns The refresh request count.
   */
  get refreshRequests(): number {
    return this._refreshRequests;
  }

  /** Returns the number of current-user requests received by the mock.
   * @returns The current-user request count.
   */
  get userRequests(): number {
    return this._userRequests;
  }

  /** Returns the last authorization header received by the items endpoint.
   * @returns The last authorization header, if one was received.
   */
  get lastItemsAuthorization(): string | undefined {
    return this._lastItemsAuthorization;
  }

  /** Returns the listening mock URL.
   * @returns The mock server URL.
   */
  get url(): string {
    const address = this.server?.address();
    if (!address || typeof address === "string")
      throw new Error("Mock Directus server is not running");
    return `http://127.0.0.1:${address.port}`;
  }

  /** Resets mutable request behavior while retaining observations for assertions. */
  reset(): void {
    this.refreshBehavior = "success";
    this.refreshDelayMs = 0;
    this.userDelayMs = 0;
    this.loginExpires = 1;
    this.requiredOtp = undefined;
    this.inviteAcceptRequests.length = 0;
    this.inviteAcceptResponse = { status: 204 };
    this.registrationRequests.length = 0;
    this.registrationVerificationTokens.length = 0;
    this._lastItemsAuthorization = undefined;
    this.lastItemsUrl = undefined;
    this.lastPreviewHeader = undefined;
    this._userRequests = 0;
  }

  /** Starts the mock Directus server on an ephemeral localhost port. */
  async start(): Promise<void> {
    if (this.server) throw new Error("Mock Directus server is already running");

    const server = createServer(async (request, response) => {
      if (request.url?.startsWith("/items/pages")) {
        this._lastItemsAuthorization = request.headers.authorization;
        this.lastItemsUrl = request.url;
        const previewHeader = request.headers["x-directus-preview-token"];
        this.lastPreviewHeader = typeof previewHeader === "string" ? previewHeader : undefined;
        const itemUrl = new URL(request.url, "http://directus.test");
        const version = itemUrl.searchParams.get("version");
        if (itemUrl.pathname === "/items/pages/page-1" && version && version !== "main") {
          const authorization = request.headers.authorization;
          const authorized =
            authorization === "Bearer preview-secret" ||
            authorization?.startsWith("Bearer access-") ||
            authorization === "Bearer refreshed-access";
          if (!authorized) {
            response.writeHead(403, { "content-type": "application/json" });
            response.end(
              JSON.stringify({
                errors: [{ message: "Forbidden", extensions: { code: "FORBIDDEN" } }]
              })
            );
            return;
          }
          if (version !== "draft") {
            response.writeHead(404, { "content-type": "application/json" });
            response.end(
              JSON.stringify({
                errors: [{ message: "Version not found", extensions: { code: "NOT_FOUND" } }]
              })
            );
            return;
          }
        }
        response.writeHead(200, { "content-type": "application/json" });
        response.end(
          JSON.stringify({
            data:
              itemUrl.pathname === "/items/pages/page-1"
                ? { id: version === "draft" ? "Draft title" : "page-1" }
                : [{ id: "page-1" }]
          })
        );
        return;
      }

      if (request.url?.startsWith("/auth/login")) {
        this._loginRequests += 1;
        const body = await new Promise<string>((resolve) => {
          let value = "";
          request.on("data", (chunk: Buffer) => (value += chunk.toString()));
          request.on("end", () => resolve(value));
        });
        const input = JSON.parse(body);
        if (this.requiredOtp !== undefined && input.otp !== this.requiredOtp) {
          response.writeHead(401, { "content-type": "application/json" });
          response.end(
            JSON.stringify({
              errors: [{ message: "Invalid user OTP", extensions: { code: "INVALID_OTP" } }]
            })
          );
          return;
        }
        const email = input.email ?? "user@example.test";
        const tokenSuffix = email === "user@example.test" ? String(this._loginRequests) : email;
        response.writeHead(200, { "content-type": "application/json" });
        response.end(
          JSON.stringify({
            data: {
              access_token: `access-${tokenSuffix}`,
              refresh_token: `refresh-${tokenSuffix}`,
              expires: this.loginExpires
            }
          })
        );
        return;
      }

      if (request.url?.startsWith("/auth/refresh")) {
        this._refreshRequests += 1;
        if (this.refreshDelayMs > 0)
          await new Promise<void>((resolve) => setTimeout(resolve, this.refreshDelayMs));
        if (this.refreshBehavior === "transient") {
          response.writeHead(500, { "content-type": "application/json" });
          response.end(
            JSON.stringify({
              errors: [
                { message: "Refresh unavailable", extensions: { code: "SERVICE_UNAVAILABLE" } }
              ]
            })
          );
          return;
        }
        if (this.refreshBehavior === "terminal") {
          response.writeHead(401, { "content-type": "application/json" });
          response.end(
            JSON.stringify({
              errors: [{ message: "Invalid token", extensions: { code: "INVALID_TOKEN" } }]
            })
          );
          return;
        }
        response.writeHead(200, { "content-type": "application/json" });
        response.end(
          JSON.stringify({
            data: {
              access_token: "refreshed-access",
              refresh_token: "refreshed-refresh",
              expires: 60_000
            }
          })
        );
        return;
      }

      if (request.url?.startsWith("/auth/logout")) {
        response.writeHead(200, { "content-type": "application/json" });
        response.end(JSON.stringify({}));
        return;
      }

      if (request.method === "POST" && request.url === "/users/invite/accept") {
        const body = await json(request);
        this.inviteAcceptRequests.push({
          body,
          authorization: request.headers.authorization,
          cookie: request.headers.cookie
        });
        const { status, code } = this.inviteAcceptResponse;
        if (code) {
          response.writeHead(status, { "content-type": "application/json" });
          response.end(
            JSON.stringify({
              errors: [{ message: "private upstream details", extensions: { code, value: body } }]
            })
          );
          return;
        }
        if (status === 307) response.setHeader("location", request.url);
        response.writeHead(status).end();
        return;
      }

      if (request.method === "POST" && request.url === "/users/register") {
        this.registrationRequests.push(await json(request));
        response.writeHead(204).end();
        return;
      }

      if (request.method === "GET" && request.url?.startsWith("/users/register/verify-email?")) {
        const token = new URL(request.url, "http://directus.test").searchParams.get("token");
        this.registrationVerificationTokens.push(token);
        if (token === "verification-token") {
          response.writeHead(302, { location: "/admin/users/user-1" }).end();
          return;
        }
        if (token === "invalid-token") {
          response.writeHead(401, { "content-type": "application/json" });
          response.end(
            JSON.stringify({
              errors: [
                { message: "private upstream details", extensions: { code: "INVALID_TOKEN" } }
              ]
            })
          );
          return;
        }
        response.writeHead(302, { location: "/admin/login" }).end();
        return;
      }

      if (request.url?.startsWith("/users/me")) {
        this._userRequests += 1;
        if (this.userDelayMs > 0)
          await new Promise<void>((resolve) => setTimeout(resolve, this.userDelayMs));
        const token = request.headers.authorization?.replace(/^Bearer\s+/i, "");
        const tokenValue = token?.replace(/^access-/, "") ?? "user@example.test";
        const email = tokenValue.includes("@") ? tokenValue : "user@example.test";
        const user =
          tokenValue === "user-a@example.test"
            ? { id: "user-a", email }
            : tokenValue === "user-b@example.test"
              ? { id: "user-b", email }
              : { id: "user-1", email: "user@example.test" };
        response.writeHead(200, { "content-type": "application/json" });
        response.end(JSON.stringify({ data: { ...user, role: { id: "role-1", name: "Editor" } } }));
        return;
      }

      if (
        request.url?.startsWith("/auth/password/request") ||
        request.url?.startsWith("/auth/password/reset") ||
        request.url?.startsWith("/auth/magic-links/request")
      ) {
        response.writeHead(200, { "content-type": "application/json" });
        response.end(JSON.stringify({}));
        return;
      }

      if (request.url?.startsWith("/auth/magic-links/redeem")) {
        const body = await new Promise<string>((resolve) => {
          let value = "";
          request.on("data", (chunk: Buffer) => (value += chunk.toString()));
          request.on("end", () => resolve(value));
        });
        const input = JSON.parse(body);
        if (this.requiredOtp !== undefined && input.otp !== this.requiredOtp) {
          response.writeHead(401, { "content-type": "application/json" });
          response.end(
            JSON.stringify({
              errors: [{ message: "Invalid user OTP", extensions: { code: "INVALID_OTP" } }]
            })
          );
          return;
        }
        response.writeHead(200, { "content-type": "application/json" });
        response.end(
          JSON.stringify({
            data: { access_token: "magic-access", refresh_token: "magic-refresh", expires: 60_000 }
          })
        );
        return;
      }

      response.writeHead(404, { "content-type": "application/json" });
      response.end(
        JSON.stringify({ errors: [{ message: "Not found", extensions: { code: "NOT_FOUND" } }] })
      );
    });

    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    this.server = server;
  }

  /** Stops the mock Directus server. */
  async close(): Promise<void> {
    const server = this.server;
    this.server = undefined;
    if (!server) return;
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}
