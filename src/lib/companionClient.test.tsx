import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { StudioProvider } from "../hooks/useStudioStore";
import {
  COMPANION_BASE_URL,
  exportDriveSnapshot,
  resolveCompanionMediaUrl,
  resolveSfxMediaUrl,
} from "./companionClient";

function renderAppAt(route: string) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

describe("resolveCompanionMediaUrl & zero :5185 media in ?fixture=1", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/?fixture=1#/montage");
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("Network forbidden in fixture mode"))),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState({}, "", "/");
  });

  it("returns data:, blob:, http://, and https:// URLs unchanged", () => {
    const svgData = "data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C/svg%3E";
    const blobUrl = "blob:http://localhost:5175/1234-5678";
    const httpUrl = "http://127.0.0.1:5185/api/media/p/e/file.mp4";
    const httpsUrl = "https://example.com/media/file.png";

    expect(resolveCompanionMediaUrl(svgData, "proj", "ep")).toBe(svgData);
    expect(resolveCompanionMediaUrl(blobUrl, "proj", "ep")).toBe(blobUrl);
    expect(resolveCompanionMediaUrl(httpUrl, "proj", "ep")).toBe(httpUrl);
    expect(resolveCompanionMediaUrl(httpsUrl, "proj", "ep")).toBe(httpsUrl);
  });

  it("prefixes /api/media/ and relative paths with COMPANION_BASE_URL", () => {
    expect(
      resolveCompanionMediaUrl("/api/media/proj/ep/key.png", "proj", "ep"),
    ).toBe(`${COMPANION_BASE_URL}/api/media/proj/ep/key.png`);

    expect(
      resolveCompanionMediaUrl("02_ASSETS/key.png", "proj", "ep"),
    ).toBe(`${COMPANION_BASE_URL}/api/media/proj/ep/02_ASSETS/key.png`);

    expect(
      resolveCompanionMediaUrl("/api/sfx/media/Rivage/vague.wav", "proj", "ep"),
    ).toBe(`${COMPANION_BASE_URL}/api/sfx/media/Rivage/vague.wav`);

    expect(
      resolveSfxMediaUrl(
        "/api/media/proj/ep/03_ASSETS_AUDIO/03b_SFX_BRUITAGES/sfx.mp3",
        "Historique",
        "sfx.mp3",
      ),
    ).toBe(`${COMPANION_BASE_URL}/api/media/proj/ep/03_ASSETS_AUDIO/03b_SFX_BRUITAGES/sfx.mp3`);
  });

  it("mounts zero img/video/audio pointing to 127.0.0.1:5185 in ?fixture=1 on Montage and Film final", async () => {
    const { container, unmount } = renderAppAt("/montage");
    await screen.findByText("20 clips actifs");

    // Advance to a clip that has dialogues + audio + lipsync in fixture data (clip 4)
    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText(/SC01 · Clip 4/)).toBeInTheDocument();

    const imgs = Array.from(container.querySelectorAll("img"));
    expect(imgs.length).toBeGreaterThan(0);
    expect(
      imgs.some((img) => (img.getAttribute("src") ?? "").startsWith("data:image/svg+xml")),
    ).toBe(true);

    for (const el of container.querySelectorAll("img, video, audio")) {
      const src = el.getAttribute("src") ?? "";
      const poster = el.getAttribute("poster") ?? "";
      expect(src).not.toContain("127.0.0.1:5185");
      expect(poster).not.toContain("127.0.0.1:5185");
    }

    unmount();

    const filmRender = renderAppAt("/film");
    expect(await screen.findByText(/Ouvrir la vidéo sur Google Drive/i)).toBeInTheDocument();
    for (const el of filmRender.container.querySelectorAll("img, video, audio")) {
      const src = el.getAttribute("src") ?? "";
      const poster = el.getAttribute("poster") ?? "";
      expect(src).not.toContain("127.0.0.1:5185");
      expect(poster).not.toContain("127.0.0.1:5185");
    }
  });
});

describe("exportDriveSnapshot error handling & timeout", () => {
  it("translates Failed to fetch TypeError into a clear French message without :5185", async () => {
    const failingFetch = vi.fn(() =>
      Promise.reject(new TypeError("Failed to fetch")),
    ) as unknown as typeof fetch;

    await expect(exportDriveSnapshot(failingFetch)).rejects.toThrow(
      /Impossible de joindre le poste local pour cette action/i,
    );
    await expect(exportDriveSnapshot(failingFetch)).rejects.not.toThrow(/5185/);
  });

  it("aborts and throws a clear French timeout message when exceeding timeoutMs", async () => {
    const hangingFetch = vi.fn(
      (_url: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        }),
    ) as unknown as typeof fetch;

    await expect(exportDriveSnapshot(hangingFetch, 25)).rejects.toThrow(
      /Délai dépassé lors de la communication avec le poste local/i,
    );
  });
});
