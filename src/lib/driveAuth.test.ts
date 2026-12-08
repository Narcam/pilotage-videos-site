import { beforeEach, describe, expect, it } from "vitest";
import {
  clearDriveSession,
  DRIVE_EXPIRY_MARGIN_MS,
  DRIVE_READONLY_SCOPE,
  DRIVE_SESSION_STORAGE_KEY,
  handleDriveUnauthorized,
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
