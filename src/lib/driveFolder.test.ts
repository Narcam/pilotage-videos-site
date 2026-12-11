import { beforeEach, describe, expect, it } from "vitest";
import {
  clearStoredDriveFolderId,
  parseDriveFolderInput,
  resolveDriveFolderId,
  saveDriveFolderId,
} from "./driveFolder";

describe("driveFolder hardening", () => {
  beforeEach(() => {
    globalThis.localStorage?.clear();
  });

  it("rejects email addresses containing @", () => {
    const res = parseDriveFolderInput("utilisateur@gmail.com");
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toContain("adresse e-mail");
    }
  });

  it("extracts folder ID from full Google Drive URLs", () => {
    const res = parseDriveFolderInput(
      "https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz123456?usp=sharing",
    );
    expect(res).toEqual({
      ok: true,
      folderId: "1AbCdEfGhIjKlMnOpQrStUvWxYz123456",
    });
  });

  it("accepts raw Drive folder IDs and rejects short/malformed strings", () => {
    expect(parseDriveFolderInput("1AbCdEfGhIjKlMnOpQr")).toEqual({
      ok: true,
      folderId: "1AbCdEfGhIjKlMnOpQr",
    });
    expect(parseDriveFolderInput("abc")).toMatchObject({ ok: false });
  });

  it("prioritizes localStorage over VITE_DRIVE_FOLDER_ID", () => {
    expect(resolveDriveFolderId("1EnvDefaultFolderId12345")).toBe(
      "1EnvDefaultFolderId12345",
    );
    saveDriveFolderId("https://drive.google.com/drive/folders/1UserOverrideId987654");
    expect(resolveDriveFolderId("1EnvDefaultFolderId12345")).toBe(
      "1UserOverrideId987654",
    );
    clearStoredDriveFolderId();
    expect(resolveDriveFolderId("1EnvDefaultFolderId12345")).toBe(
      "1EnvDefaultFolderId12345",
    );
  });
});
