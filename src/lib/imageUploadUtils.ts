// Utilitaires partagés de validation et lecture base64 des images locales (Lot v1.3.1-b).

export const MAX_IMAGE_UPLOAD_BYTES = 15728640; // 15 Mo
export const IMAGE_UPLOAD_ACCEPT = "image/png,image/jpeg,image/webp";

const ALLOWED_IMAGE_EXT_RE = /\.(png|jpe?g|webp)$/i;
const ALLOWED_IMAGE_MIME_SET = new Set(["image/png", "image/jpeg", "image/jpg", "image/webp"]);

export const IMAGE_FORMAT_ERROR_FR =
  "Format refusé : importez uniquement une image PNG, JPG ou WebP.";
export const IMAGE_SIZE_ERROR_FR =
  "Image trop volumineuse : la taille maximale autorisée est de 15 Mo.";

export function validateLocalImageFile(file: File): string | null {
  const name = file.name.trim();
  const hasValidExt = ALLOWED_IMAGE_EXT_RE.test(name);
  const hasExt = /\.[a-z0-9]+$/i.test(name);
  const mime = (file.type || "").toLowerCase();
  const hasValidMime = ALLOWED_IMAGE_MIME_SET.has(mime);

  if (!hasValidExt && (hasExt || !hasValidMime)) {
    return IMAGE_FORMAT_ERROR_FR;
  }
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return IMAGE_SIZE_ERROR_FR;
  }
  return null;
}

export function validateImageUploadPayload(payload: {
  filename: string;
  content_base64: string;
}): string | null {
  if (!ALLOWED_IMAGE_EXT_RE.test(payload.filename.trim())) {
    return IMAGE_FORMAT_ERROR_FR;
  }
  const cleanB64 = payload.content_base64.replace(/^data:[^;]+;base64,/i, "").trim();
  const approxBytes = Math.floor((cleanB64.length * 3) / 4);
  if (approxBytes > MAX_IMAGE_UPLOAD_BYTES) {
    return IMAGE_SIZE_ERROR_FR;
  }
  return null;
}

export function readImageFileAsBase64(file: File): Promise<{
  filename: string;
  content_base64: string;
  dataUrl: string;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = dataUrl.indexOf(",");
      const content_base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
      resolve({
        filename: file.name,
        content_base64,
        dataUrl,
      });
    };
    reader.onerror = () => reject(new Error("Impossible de lire ce fichier image."));
    reader.readAsDataURL(file);
  });
}
