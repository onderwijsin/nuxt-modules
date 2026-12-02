import type { ErrorEvent } from "@sentry/nuxt";
import { describe, expect, it, vi } from "vitest";

import {
  defaultSentryConfigV11,
  getSentryPreviewDataCollection,
  getSentryPreviewOptions
} from "../src/runtime";

const previewEnabled = { preview: { enabled: true } };
const credential = "synthetic-preview-credential";

describe("Sentry Directus preview options", () => {
  it("extends the restrictive SDK 11 defaults without changing their deny lists", () => {
    const defaults = defaultSentryConfigV11.dataCollection;
    const collection = getSentryPreviewDataCollection("accessKey");

    expect(collection).toEqual({
      ...defaults,
      urlQueryParams: { deny: ["accessKey", ...defaults.urlQueryParams.deny] },
      httpHeaders: {
        ...defaults.httpHeaders,
        request: {
          deny: ["x-directus-preview-token", "referer", ...defaults.httpHeaders.request.deny]
        }
      }
    });
    expect(defaults.urlQueryParams.deny).not.toContain("accessKey");
    expect(defaults.httpHeaders.request.deny).not.toContain("referer");
  });

  it.each([
    [undefined],
    [null],
    [[]],
    [{}],
    [{ preview: false }],
    [{ preview: { enabled: false } }]
  ])("keeps Replay available with missing or disabled Directus config (%#)", (config) => {
    const options = getSentryPreviewOptions(`?preview=true&token=${credential}`, config);

    expect(options.hasPreviewToken).toBe(false);
    expect(options.dataCollection.urlQueryParams.deny).toContain("token");
  });

  it.each(["", `?token=${credential}`, "?preview=true", "?preview=true&token=&token="])(
    "keeps Replay available on ordinary and token-free loads (%s)",
    (search) => {
      expect(getSentryPreviewOptions(search, previewEnabled).hasPreviewToken).toBe(false);
    }
  );

  it("identifies a default preview token even when the preview flag is repeated", () => {
    const options = getSentryPreviewOptions(`?preview=false&preview=true&token=${credential}`, {
      preview: { enabled: true, queryKeys: { preview: null, token: 42 } }
    });
    expect(options.hasPreviewToken).toBe(true);
  });

  it("removes a custom credential from error URLs and router navigation spans", () => {
    const options = getSentryPreviewOptions(`?draft=true&accessKey=${credential}`, {
      preview: { enabled: true, queryKeys: { preview: "draft", token: "accessKey" } }
    });
    const event: ErrorEvent = {
      type: undefined,
      request: {
        url: `https://example.test/article?draft=true&accessKey=${credential}&id=42&accessKey=${credential}#section`
      }
    };
    const span = {
      trace_id: "trace",
      span_id: "span",
      start_timestamp: 1,
      op: "navigation",
      data: {},
      attributes: { "query.accessKey": credential, "query.id": "42" }
    };

    expect(options.hasPreviewToken).toBe(true);
    expect(options.dataCollection.urlQueryParams.deny).toContain("accessKey");
    expect(options.beforeSend(event)?.request?.url).toBe(
      "https://example.test/article?draft=true&id=42#section"
    );
    expect(options.beforeSendSpan(span)).toBe(span);
    expect(span.attributes).toEqual({ "query.id": "42" });
  });

  it("lets the application filter errors and keeps errors without a request URL", () => {
    const shouldIgnoreEvent = vi.fn((event: ErrorEvent) => event.message === "Ignored error");
    const { beforeSend } = getSentryPreviewOptions("", previewEnabled, shouldIgnoreEvent);
    const ignored: ErrorEvent = { type: undefined, message: "Ignored error" };
    const reportable: ErrorEvent = { type: undefined, message: "Reportable error" };

    expect(beforeSend(ignored)).toBeNull();
    expect(beforeSend(reportable)).toBe(reportable);
    expect(shouldIgnoreEvent).toHaveBeenCalledWith(ignored);
  });
});
