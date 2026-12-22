import type {
  AccentMusicalH,
  ChevauchementSonoreH,
  EpisodePlan,
  IntensiteMusicaleH,
  RespirationH,
  TransitionMontageH,
} from "../contracts/companionSchemas";

export interface MontageOptionItem<T extends string> {
  value: T;
  label: string;
}

export const TRANSITION_OPTIONS_H: readonly MontageOptionItem<TransitionMontageH>[] = [
  { value: "coupe_franche", label: "Coupe franche" },
  { value: "fondu_enchaine", label: "Fondu enchaîné" },
  { value: "fondu_au_noir", label: "Fondu au noir" },
  { value: "fondu_au_blanc", label: "Fondu au blanc" },
];

export const SCENE1_TRANSITION_OPTIONS_H: readonly MontageOptionItem<TransitionMontageH>[] = [
  { value: "coupe_franche", label: "Coupe franche" },
  { value: "fondu_au_noir", label: "Fondu au noir" },
];

export const INTENSITE_MUSICALE_OPTIONS_H: readonly MontageOptionItem<IntensiteMusicaleH>[] = [
  { value: "silence", label: "Silence" },
  { value: "discrete", label: "Discrète" },
  { value: "normale", label: "Normale" },
  { value: "forte", label: "Forte" },
  { value: "crescendo", label: "Crescendo" },
  { value: "decrescendo", label: "Decrescendo" },
];

export const CHEVAUCHEMENT_SONORE_OPTIONS_H: readonly MontageOptionItem<ChevauchementSonoreH>[] = [
  { value: "aucun", label: "Aucun" },
  { value: "son_en_avance", label: "Son en avance" },
  { value: "son_qui_deborde", label: "Son qui déborde" },
];

export const RESPIRATION_OPTIONS_H: readonly MontageOptionItem<RespirationH>[] = [
  { value: "normale", label: "Normale" },
  { value: "pause_courte", label: "Pause courte" },
  { value: "silence_appuye", label: "Silence appuyé" },
];

export const ACCENT_MUSICAL_OPTIONS_H: readonly MontageOptionItem<AccentMusicalH>[] = [
  { value: "heriter_scene", label: "Hériter de la scène" },
  { value: "baisse_dramatique", label: "Baisse dramatique" },
  { value: "silence_suspendu", label: "Silence suspendu" },
  { value: "montee_emotionnelle", label: "Montée émotionnelle" },
];

const TRANSITION_LABELS: Record<TransitionMontageH, string> = {
  coupe_franche: "Coupe franche",
  fondu_enchaine: "Fondu enchaîné",
  fondu_au_noir: "Fondu au noir",
  fondu_au_blanc: "Fondu au blanc",
};

const INTENSITE_LABELS: Record<IntensiteMusicaleH, string> = {
  silence: "Silence",
  discrete: "Discrète",
  normale: "Normale",
  forte: "Forte",
  crescendo: "Crescendo",
  decrescendo: "Decrescendo",
};

const CHEVAUCHEMENT_LABELS: Record<ChevauchementSonoreH, string> = {
  aucun: "Aucun",
  son_en_avance: "Son en avance",
  son_qui_deborde: "Son qui déborde",
};

const RESPIRATION_LABELS: Record<RespirationH, string> = {
  normale: "Normale",
  pause_courte: "Pause courte",
  silence_appuye: "Silence appuyé",
};

const ACCENT_LABELS: Record<AccentMusicalH, string> = {
  heriter_scene: "Hériter de la scène",
  baisse_dramatique: "Baisse dramatique",
  silence_suspendu: "Silence suspendu",
  montee_emotionnelle: "Montée émotionnelle",
};

const FIELD_LABELS: Record<string, string> = {
  intention_montage_fr: "Intention générale de montage",
  transition_entree: "Transition d'entrée de scène",
  intensite_musicale: "Intensité musicale de la scène",
  transition_montage: "Transition avec le clip précédent",
  chevauchement_sonore: "Chevauchement sonore",
  respiration: "Respiration en fin de clip",
  accent_musical: "Accent musical du clip",
  intention_musicale: "Intention musicale du clip",
};

const RAW_ENUM_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bcoupe_franche\b/g, "Coupe franche"],
  [/\bfondu_enchaine\b/g, "Fondu enchaîné"],
  [/\bfondu_au_noir\b/g, "Fondu au noir"],
  [/\bfondu_au_blanc\b/g, "Fondu au blanc"],
  [/\bson_en_avance\b/g, "Son en avance"],
  [/\bson_qui_deborde\b/g, "Son qui déborde"],
  [/\bpause_courte\b/g, "Pause courte"],
  [/\bsilence_appuye\b/g, "Silence appuyé"],
  [/\bheriter_scene\b/g, "Hériter de la scène"],
  [/\bbaisse_dramatique\b/g, "Baisse dramatique"],
  [/\bsilence_suspendu\b/g, "Silence suspendu"],
  [/\bmontee_emotionnelle\b/g, "Montée émotionnelle"],
];

export function labelTransitionH(val: TransitionMontageH | null | undefined): string {
  return TRANSITION_LABELS[val ?? "coupe_franche"] ?? "Coupe franche";
}

export function labelIntensiteMusicaleH(val: IntensiteMusicaleH | null | undefined): string {
  return INTENSITE_LABELS[val ?? "normale"] ?? "Normale";
}

export function labelChevauchementH(val: ChevauchementSonoreH | null | undefined): string {
  return CHEVAUCHEMENT_LABELS[val ?? "aucun"] ?? "Aucun";
}

export function labelRespirationH(val: RespirationH | null | undefined): string {
  return RESPIRATION_LABELS[val ?? "normale"] ?? "Normale";
}

export function labelAccentMusicalH(val: AccentMusicalH | null | undefined): string {
  return ACCENT_LABELS[val ?? "heriter_scene"] ?? "Hériter de la scène";
}

export function labelMontageFieldH(field: string): string {
  return FIELD_LABELS[field] ?? field;
}

export function isFaceCameraPlanH(
  plan: Pick<EpisodePlan, "cadrage_lip_sync" | "niveau_fabrication" | "lipsync_required"> | null | undefined,
): boolean {
  if (!plan) {
    return false;
  }
  return (
    plan.cadrage_lip_sync === "FACE_CAM_LIPSYNC" ||
    plan.niveau_fabrication === "LIPSYNC_LOCAL" ||
    Boolean(plan.lipsync_required)
  );
}

export function sanitizeMontagePlanText(raw: string): string {
  let out = raw
    .replace(/\bREF_(?:PERSO|DECOR|AUTRE)_([A-Za-z0-9_]+)/g, (_m, name: string) =>
      name.replace(/_/g, " "),
    )
    .replace(/\bSC(\d{2,3})_PL(\d{2,3}[A-Z]?)\b/g, (_m, sc: string, pl: string) =>
      `Scène ${Number(sc)} · Clip ${Number(pl.replace(/[A-Z]+$/i, ""))}`,
    );
  for (const [pattern, replacement] of RAW_ENUM_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

const FACE_CAMERA_WARNING_RE = /face\s*cam[ée]ra|face_camera/i;
const CLIP_CODE_RE = /\b(C\d+[A-Z]?|Plan\s+\d+)\b/i;

export function compactMontagePlanWarnings(warnings: readonly string[]): string[] {
  const faceWarnings: string[] = [];
  const otherWarnings: string[] = [];

  for (const warning of warnings) {
    if (FACE_CAMERA_WARNING_RE.test(warning)) {
      faceWarnings.push(warning);
    } else {
      otherWarnings.push(warning);
    }
  }

  if (faceWarnings.length === 0) {
    return otherWarnings;
  }

  const clipCodes: string[] = [];
  const seen = new Set<string>();
  for (const warning of faceWarnings) {
    const clean = sanitizeMontagePlanText(warning).trim();
    const match = clean.match(CLIP_CODE_RE);
    const candidate = match?.[1] ?? clean.split(/[:(]/)[0]?.trim() ?? "";
    if (candidate && !seen.has(candidate)) {
      seen.add(candidate);
      clipCodes.push(candidate);
    }
  }

  const count = faceWarnings.length;
  const summaryLine =
    clipCodes.length > 0
      ? `${count} ${count > 1 ? "clips" : "clip"} face caméra (${clipCodes.join(", ")}) : la synchro labiale reste préservée, le chevauchement s'applique aux ambiances et bruitages.`
      : `${count} ${count > 1 ? "alertes" : "alerte"} face caméra : la synchro labiale reste préservée, le chevauchement s'applique aux ambiances et bruitages.`;

  return [summaryLine, ...otherWarnings];
}
