export const DRIVE_READONLY_SCOPE = "https://www.googleapis.com/auth/drive.readonly";
export const DRIVE_SESSION_STORAGE_KEY = "studio_video_drive_session";
export const DRIVE_EXPIRY_MARGIN_MS = 60_000;

export interface DriveSession {
  accessToken: string;
  expiresAt: number;
}

interface GisTokenResponse {
  access_token?: string;
  expires_in?: number | string;
  error?: string;
  error_description?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GoogleOAuth2Namespace {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    prompt?: string;
    callback: (response: GisTokenResponse) => void;
    error_callback?: (error: { type?: string; message?: string }) => void;
  }) => GisTokenClient;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleOAuth2Namespace;
      };
    };
  }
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

export function saveDriveSession(
  accessToken: string,
  expiresInSec = 3600,
  nowMs = Date.now(),
): DriveSession {
  const ttlMs = Math.max(0, Number(expiresInSec) * 1000);
  const session: DriveSession = {
    accessToken,
    expiresAt: nowMs + ttlMs,
  };
  try {
    getStorage()?.setItem(DRIVE_SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage unavailability
  }
  return session;
}

export function clearDriveSession(): void {
  try {
    getStorage()?.removeItem(DRIVE_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage unavailability
  }
}

export function isDriveSessionValid(
  session: DriveSession | null | undefined,
  nowMs = Date.now(),
): session is DriveSession {
  if (!session || typeof session.accessToken !== "string" || !session.accessToken.trim()) {
    return false;
  }
  if (typeof session.expiresAt !== "number" || !Number.isFinite(session.expiresAt)) {
    return false;
  }
  return session.expiresAt - DRIVE_EXPIRY_MARGIN_MS > nowMs;
}

export function loadValidDriveSession(nowMs = Date.now()): DriveSession | null {
  try {
    const raw = getStorage()?.getItem(DRIVE_SESSION_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      typeof (parsed as DriveSession).accessToken !== "string" ||
      typeof (parsed as DriveSession).expiresAt !== "number"
    ) {
      clearDriveSession();
      return null;
    }
    const candidate = parsed as DriveSession;
    if (!isDriveSessionValid(candidate, nowMs)) {
      clearDriveSession();
      return null;
    }
    return candidate;
  } catch {
    clearDriveSession();
    return null;
  }
}

export function handleDriveUnauthorized(): void {
  clearDriveSession();
}

export function requestDriveAccessToken(
  clientId: string,
  options: { prompt?: string; nowMs?: number } = {},
): Promise<DriveSession> {
  const cleanClientId = clientId.trim();
  if (!cleanClientId) {
    return Promise.reject(
      new Error("Identifiant client Google Drive manquant dans la configuration de l'application."),
    );
  }

  const oauth2 = typeof window !== "undefined" ? window.google?.accounts?.oauth2 : undefined;
  if (!oauth2) {
    return Promise.reject(
      new Error(
        "Le service de connexion Google n'est pas encore chargé. Vérifiez votre connexion internet et réessayez.",
      ),
    );
  }

  return new Promise<DriveSession>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: cleanClientId,
      scope: DRIVE_READONLY_SCOPE,
      prompt: options.prompt ?? "",
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(
            new Error(
              response.error_description ??
                "La connexion à Google Drive a été annulée ou refusée.",
            ),
          );
          return;
        }
        const expiresIn = Number(response.expires_in ?? 3600);
        const session = saveDriveSession(
          response.access_token,
          Number.isFinite(expiresIn) ? expiresIn : 3600,
          options.nowMs,
        );
        resolve(session);
      },
      error_callback: (err) => {
        reject(
          new Error(
            err.message ?? "Impossible d'ouvrir la fenêtre de connexion Google Drive.",
          ),
        );
      },
    });
    client.requestAccessToken({ prompt: options.prompt ?? "" });
  });
}
