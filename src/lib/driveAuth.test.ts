import { render } from "@testing-library/react";
import { createElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { StudioProvider } from "../hooks/useStudioStore";
import {
  clearDriveSession,
  DRIVE_EXPIRY_MARGIN_MS,
  DRIVE_READONLY_SCOPE,
  DRIVE_SESSION_STORAGE_KEY,
  GOOGLE_IDENTITY_SCRIPT_SRC,
  handleDriveUnauthorized,
  loadGoogleIdentityScript,
  loadValidDriveSession,
  saveDriveSession,
} from "./driveAuth";

describe("driveAuth 1h session and 60s margin", () => {
  beforeEach(() => {
    globalThis.localStorage?.clear();
  });

  it("uses strict drive.readonly scope", () => {
    expect(DRIVE_READONLY_SCOPE).toBe(
      "https://www.googleapis.com/auth/drive.readonly",
    );
    expect(DRIVE_EXPIRY_MARGIN_MS).toBe(60_000);
  });

  it("persists token for 1h and invalidates inside 60s safety margin", () => {
    const t0 = 1_700_000_000_000;
    const saved = saveDriveSession("tok_abc123", 3600, t0);
    expect(saved.expiresAt).toBe(t0 + 3_600_000);

    // Valid 2 minutes before expiry
    expect(loadValidDriveSession(t0 + 3_480_000)?.accessToken).toBe("tok_abc123");

    // Purged when 59 seconds left (inside 60s margin)
    expect(loadValidDriveSession(t0 + 3_541_000)).toBeNull();
    expect(globalThis.localStorage?.getItem(DRIVE_SESSION_STORAGE_KEY)).toBeNull();
  });

  it("purges session on HTTP 401 or explicit disconnect", () => {
    const t0 = 1_700_000_000_000;
    saveDriveSession("tok_xyz", 3600, t0);
    handleDriveUnauthorized();
    expect(loadValidDriveSession(t0 + 1000)).toBeNull();

    saveDriveSession("tok_xyz2", 3600, t0);
    clearDriveSession();
    expect(loadValidDriveSession(t0 + 1000)).toBeNull();
  });
});

describe("loadGoogleIdentityScript and ?fixture=1 isolation", () => {
  beforeEach(() => {
    document.querySelectorAll('script[src*="accounts.google.com"]').forEach((el) => el.remove());
    delete window.google;
  });

  afterEach(() => {
    document.querySelectorAll('script[src*="accounts.google.com"]').forEach((el) => el.remove());
    delete window.google;
    vi.unstubAllGlobals();
    window.history.replaceState({}, "", "/");
  });

  it("injects the Google Identity script idempotently even across concurrent and repeat calls", async () => {
    const p1 = loadGoogleIdentityScript();
    const p2 = loadGoogleIdentityScript();
    expect(p1).toBe(p2);

    const scripts = document.head.querySelectorAll<HTMLScriptElement>(
      `script[src="${GOOGLE_IDENTITY_SCRIPT_SRC}"]`,
    );
    expect(scripts).toHaveLength(1);
    const script = scripts[0];
    if (!script) {
      throw new Error("Expected GIS script element");
    }
    expect(script.async).toBe(true);
    expect(script.defer).toBe(true);

    script.dispatchEvent(new Event("load"));
    await Promise.all([p1, p2]);

    await loadGoogleIdentityScript();
    expect(
      document.head.querySelectorAll(`script[src="${GOOGLE_IDENTITY_SCRIPT_SRC}"]`),
    ).toHaveLength(1);
  });

  it("never injects any Google Identity script when rendering App in ?fixture=1 mode", () => {
    window.history.replaceState({}, "", "/?fixture=1#/montage");
    const fetchSpy = vi.fn(() => Promise.reject(new Error("Network forbidden in fixture mode")));
    vi.stubGlobal("fetch", fetchSpy);

    render(
      createElement(
        MemoryRouter,
        { initialEntries: ["/montage"] },
        createElement(StudioProvider, null, createElement(App)),
      ),
    );

    expect(document.querySelectorAll('script[src*="accounts.google.com"]')).toHaveLength(0);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
