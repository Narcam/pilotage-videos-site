export type RefKind = "PERSO" | "DECOR" | "AUTRE";

export const REF_KIND_LABEL: Record<RefKind, string> = {
  PERSO: "Personnage",
  DECOR: "Décor",
  AUTRE: "Autre",
};

const RAW_REF_PREFIX_RE = /^REF_(PERSO|DECOR|AUTRE)_/i;
const RAW_VARIANT_SEP_RE = /^(?:REF_(?:PERSO|DECOR|AUTRE)_)?(.+?)__(.+)$/i;

export function formatReadableRefLabel(
  rawId: string,
  nomLisible?: string | null,
): string {
  const cleanCandidate = typeof nomLisible === "string" ? nomLisible.trim() : "";
  if (cleanCandidate && !RAW_REF_PREFIX_RE.test(cleanCandidate) && !cleanCandidate.includes("__")) {
    return cleanCandidate;
  }
  const trimmed = rawId.trim();
  if (trimmed.toUpperCase() === "NARRATEUR") {
    return "Narrateur (voix off)";
  }
  const variantMatch = trimmed.match(RAW_VARIANT_SEP_RE);
  if (variantMatch) {
    const basePart = formatReadableRefLabel(variantMatch[1]!);
    const varPart = variantMatch[2]!.replace(/_/g, " ").replace(/\s+/g, " ").trim();
    return `${basePart} — ${varPart}`;
  }
  const stripped = trimmed.replace(RAW_REF_PREFIX_RE, "");
  const spaced = stripped
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return spaced || rawId;
}

export function formatRefCategoryBadge(rawIdOrType: string): string {
  const upper = rawIdOrType.trim().toUpperCase();
  if (upper === "PERSO" || upper === "PERSONNAGE" || upper.startsWith("REF_PERSO_")) {
    return "Personnage";
  }
  if (upper === "DECOR" || upper === "LIEU" || upper.startsWith("REF_DECOR_")) {
    return "Décor";
  }
  return "Élément";
}

export function sanitizeMontageUiMessage(rawMessage: string): string {
  return rawMessage
    .replace(/\[BLOQU[EÉ]\]\s*/gi, "")
    .replace(/\[ERR_H_CONFLICT_CHEVAUCHEMENT_RESPIRATION\]/gi, "")
    .replace(/05_VIDEOS_GENEREES\/[^\s"')]+/gi, "la vidéo source")
    .replace(/\bSC\d{2,3}_PL\d{2,3}[A-Z]?\b/gi, "ce clip")
    .replace(/\bREF_(?:PERSO|DECOR|AUTRE)_/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

const FLOW_PLAN_SEGMENT_RE = /_?SC\d{2,3}_PL\d{2,3}[A-Z]?/gi;
const FLOW_SCENE_ONLY_RE = /(?:^|[_-])SC\d{2,3}(?=[_.-]|$)/gi;

export function formatFlowSuggestedFilename(
  suggestedFilename: string,
  clipCode?: string | null,
): string {
  const cleaned = suggestedFilename
    .replace(FLOW_PLAN_SEGMENT_RE, "")
    .replace(FLOW_SCENE_ONLY_RE, "")
    .replace(/_{2,}/g, "_")
    .replace(/_\./g, ".")
    .replace(/^[_-]+/, "");
  if (cleaned && cleaned !== ".mp4" && !/SC\d+_PL\w+/i.test(cleaned)) {
    return cleaned;
  }
  const safeClip = clipCode?.trim() || "clip";
  return `${safeClip}_flow.mp4`;
}

export function formatFlowInboxItemLabel(
  filename: string,
  suggestedClipCode?: string | null,
): string {
  const trimmed = filename.trim();
  const hadLeadingPlan =
    /^SC\d{2,3}_PL\d{2,3}[A-Z]?/i.test(trimmed) ||
    /^SC\d{2,3}(?=[_.-]|$)/i.test(trimmed);
  const cleaned = filename
    .replace(FLOW_PLAN_SEGMENT_RE, "")
    .replace(FLOW_SCENE_ONLY_RE, "")
    .replace(/_{2,}/g, "_")
    .replace(/_\./g, ".")
    .replace(/^[_-]+/, "");
  if (!cleaned || cleaned === ".mp4") {
    const safeClip = suggestedClipCode?.trim() || "clip";
    return `${safeClip}_flow.mp4`;
  }
  if (hadLeadingPlan && suggestedClipCode?.trim()) {
    return `${suggestedClipCode.trim()}_${cleaned}`;
  }
  return cleaned;
}
