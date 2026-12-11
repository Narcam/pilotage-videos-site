import { VideoSnapshotSchema, type VideoSnapshot } from "../contracts/companionSchemas";
import { handleDriveUnauthorized } from "./driveAuth";
import { bindFetch } from "./safeFetch";

const DRIVE_API_V3 = "https://www.googleapis.com/drive/v3";

export interface DriveFileMeta {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string;
}

export class DriveAuthExpiredError extends Error {
  constructor(message = "Votre session Google Drive a expiré. Reconnectez-vous en un clic.") {
    super(message);
    this.name = "DriveAuthExpiredError";
  }
}

export class DriveNotFoundError extends Error {
  constructor(
    message = "Dossier ou fichier introuvable sur Google Drive (erreur 404). Vérifiez l'identifiant du dossier Données/ et les droits de partage.",
  ) {
    super(message);
    this.name = "DriveNotFoundError";
  }
}

async function driveFetch(
  url: string,
  accessToken: string,
  customFetch?: typeof fetch,
): Promise<Response> {
  const fetcher = bindFetch(customFetch);
  const response = await fetcher(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (response.status === 401) {
    handleDriveUnauthorized();
    throw new DriveAuthExpiredError();
  }
  if (response.status === 404) {
    throw new DriveNotFoundError();
  }
  if (!response.ok) {
    throw new Error(`Erreur Google Drive (${response.status}). Veuillez réessayer.`);
  }
  return response;
}

export async function findDriveFileInFolder(
  folderId: string,
  fileName: string,
  accessToken: string,
  customFetch?: typeof fetch,
): Promise<DriveFileMeta | null> {
  const safeName = fileName.replace(/'/g, "\\'");
  const safeFolder = folderId.replace(/'/g, "\\'");
  const q = `'${safeFolder}' in parents and name = '${safeName}' and trashed = false`;
  const url = `${DRIVE_API_V3}/files?q=${encodeURIComponent(q)}&fields=${encodeURIComponent("files(id,name,mimeType,webViewLink)")}&pageSize=5`;

  const response = await driveFetch(url, accessToken, customFetch);
  const payload = (await response.json()) as { files?: DriveFileMeta[] };
  return payload.files?.[0] ?? null;
}

export async function verifyDriveFolderExists(
  folderId: string,
  accessToken: string,
  customFetch?: typeof fetch,
): Promise<DriveFileMeta> {
  const url = `${DRIVE_API_V3}/files/${encodeURIComponent(folderId)}?fields=${encodeURIComponent("id,name,mimeType")}`;
  const response = await driveFetch(url, accessToken, customFetch);
  return (await response.json()) as DriveFileMeta;
}

export async function fetchDriveSnapshot(
  folderId: string,
  accessToken: string,
  customFetch?: typeof fetch,
): Promise<{ snapshot: VideoSnapshot; fileMeta: DriveFileMeta }> {
  await verifyDriveFolderExists(folderId, accessToken, customFetch);
  const snapshotMeta = await findDriveFileInFolder(
    folderId,
    "video_snapshot.json",
    accessToken,
    customFetch,
  );
  if (!snapshotMeta) {
    throw new DriveNotFoundError(
      "Le fichier video_snapshot.json est introuvable dans ce dossier Drive. Vérifiez qu'il s'agit bien du dossier Données/.",
    );
  }

  const mediaUrl = `${DRIVE_API_V3}/files/${encodeURIComponent(snapshotMeta.id)}?alt=media`;
  const response = await driveFetch(mediaUrl, accessToken, customFetch);
  const raw: unknown = await response.json();
  const snapshot = VideoSnapshotSchema.parse(raw);
  return { snapshot, fileMeta: snapshotMeta };
}

export async function fetchDriveMediaBlobUrl(
  fileId: string,
  accessToken: string,
  customFetch?: typeof fetch,
): Promise<string> {
  const mediaUrl = `${DRIVE_API_V3}/files/${encodeURIComponent(fileId)}?alt=media`;
  const response = await driveFetch(mediaUrl, accessToken, customFetch);
  const blob = await response.blob();
  return URL.createObjectURL(blob);
}
