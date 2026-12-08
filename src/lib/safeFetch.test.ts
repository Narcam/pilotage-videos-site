import { describe, expect, it, vi } from "vitest";
import {
  buildCompanionMediaUrl,
  classifyCompanionProbeError,
  probeCompanionHealth,
} from "./companionClient";
import { bindFetch, safeFetch } from "./safeFetch";

describe("safeFetch, LNA detection, and Unicode media URLs", () => {
  it("keeps globalThis binding on safeFetch and bindFetch without Illegal invocation", async () => {
    const observedThis: unknown[] = [];
    const originalFetch = globalThis.fetch;

    const spyFetch = vi.fn(function (this: unknown) {
      observedThis.push(this);
      return Promise.resolve(
        new Response(JSON.stringify({ ok: true }), { status: 200 }),
      );
    }) as unknown as typeof fetch;

    globalThis.fetch = spyFetch;
    try {
      await safeFetch("http://127.0.0.1:5185/api/health");
      const bound = bindFetch(spyFetch);
      await bound("http://127.0.0.1:5185/api/health");
      expect(observedThis[0]).toBe(globalThis);
      expect(observedThis[1]).toBe(globalThis);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("passes targetAddressSpace: 'loopback' when probing companion health", async () => {
    let capturedInit: RequestInit | undefined;
    const mockFetch = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      capturedInit = init;
      return new Response(
        JSON.stringify({
          status: "ok",
          service: "studio-video-companion",
          version: "0.1.0",
          port: 5185,
          timestamp: "2026-12-08T10:00:00+00:00",
          jobs_running: 0,
        }),
        { status: 200 },
      );
    }) as unknown as typeof fetch;

    const result = await probeCompanionHealth(mockFetch);
    expect(result.state).toBe("connected_pc");
    expect((capturedInit as { targetAddressSpace?: string })?.targetAddressSpace).toBe(
      "loopback",
    );
  });

  it("classifies LNA blocked vs offline PC cleanly", () => {
    expect(
      classifyCompanionProbeError({
        error: new TypeError("Failed to fetch"),
        permissionState: "denied",
        isSecureRemoteOrigin: true,
        isTimedOut: false,
      }),
    ).toBe("lna_permission_required");

    expect(
      classifyCompanionProbeError({
        error: new TypeError("Failed to fetch"),
        permissionState: "granted",
        isSecureRemoteOrigin: true,
        isTimedOut: true,
      }),
    ).toBe("consultation_drive");
  });

  it("encodes Unicode ellipsis (U+2026) properly in companion media URLs", () => {
    const url = buildCompanionMediaUrl(
      "chasse-brume",
      "2026-11-25_Ep01",
      "05_VIDEOS_GENEREES/C010_Catherine_observing_…_a1cab115.mp4",
    );
    expect(url).toBe(
      "http://127.0.0.1:5185/api/media/chasse-brume/2026-11-25_Ep01/05_VIDEOS_GENEREES/C010_Catherine_observing_%E2%80%A6_a1cab115.mp4",
    );
  });
});
