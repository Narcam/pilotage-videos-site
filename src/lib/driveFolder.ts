export const DRIVE_FOLDER_STORAGE_KEY = "studio_video_drive_folder_id";

const FOLDER_URL_RE = /\/folders\/([A-Za-z0-9_-]{10,})(?:[/?#]|$)/i;
const FOLDER_ID_RE = /^[A-Za-z0-9_-]{10,}$/;

export type DriveFolderParseResult =
  | { ok: true; folderId: string }
  | { ok: false; error: string };

export function parseDriveFolderInput(rawInput: string): DriveFolderParseResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: "Veuillez saisir un identifiant de dossier Google Drive ou coller son lien.",
    };
  }
  if (trimmed.includes("@")) {
    return {
      ok: false,
      error:
        "Cet emplacement attend l'identifiant du dossier Drive (ou son lien /folders/...), pas une adresse e-mail.",
    };
  }

  const urlMatch = FOLDER_URL_RE.exec(trimmed);
  if (urlMatch?.[1]) {
    return { ok: true, folderId: urlMatch[1] };
  }

  if (FOLDER_ID_RE.test(trimmed)) {
    return { ok: true, folderId: trimmed };
  }

  return {
    ok: false,
    error:
      "Identifiant de dossier invalide. Collez le lien complet du dossier Drive ou son identifiant alphanumérique.",
  };
}

function getStorage(): Storage | null {
  try {
    const storage =
      typeof window !== "undefined" && window.localStorage
        ? window.localStorage
        : globalThis.localStorage;
    return storage && typeof storage.getItem === "function" ? storage : null;
  } catch {
    return null;
  }
}

export function saveDriveFolderId(rawInput: string): DriveFolderParseResult {
  const parsed = parseDriveFolderInput(rawInput);
  if (!parsed.ok) {
    return parsed;
  }
  try {
    getStorage()?.setItem(DRIVE_FOLDER_STORAGE_KEY, parsed.folderId);
  } catch {
    // Ignore storage quota errors
  }
  return parsed;
}

export function loadStoredDriveFolderId(): string | null {
  try {
    const raw = getStorage()?.getItem(DRIVE_FOLDER_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = parseDriveFolderInput(raw);
    return parsed.ok ? parsed.folderId : null;
  } catch {
    return null;
  }
}

export function clearStoredDriveFolderId(): void {
  try {
    getStorage()?.removeItem(DRIVE_FOLDER_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function resolveDriveFolderId(envDefault?: string): string {
  const stored = loadStoredDriveFolderId();
  if (stored) {
    return stored;
  }
  const fallback = (envDefault ?? "").trim();
  if (!fallback) {
    return "";
  }
  const parsed = parseDriveFolderInput(fallback);
  return parsed.ok ? parsed.folderId : "";
}
