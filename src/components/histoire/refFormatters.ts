export type RefKind = "PERSO" | "DECOR" | "AUTRE";

export const REF_KIND_LABEL: Record<RefKind, string> = {
  PERSO: "Personnage",
  DECOR: "Décor",
  AUTRE: "Autre",
};

const RAW_REF_PREFIX_RE = /^REF_(PERSO|DECOR|AUTRE)_/i;

export function formatReadableRefLabel(
  rawId: string,
  nomLisible?: string | null,
): string {
  const cleanCandidate = typeof nomLisible === "string" ? nomLisible.trim() : "";
  if (cleanCandidate && !RAW_REF_PREFIX_RE.test(cleanCandidate)) {
    return cleanCandidate;
  }
  const stripped = rawId.replace(RAW_REF_PREFIX_RE, "");
  const spaced = stripped
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return spaced || rawId;
}
