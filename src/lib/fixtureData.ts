import type {
  BibleSummaryResponse,
  CameraMovement,
  ClosureStateResponse,
  CompileFrToEnResponse,
  DraftUniverse,
  EpisodeDetailResponse,
  EpisodeImportsListResponse,
  EpisodePlan,
  EpisodeReference,
  EpisodeReferenceVariant,
  EpisodeScene,
  EpisodesResponse,
  EpisodeSfxItem,
  EpisodeStoryResponse,
  FilmStateResponse,
  FlowAttachmentItem,
  FlowCardResponse,
  FlowInboxResponse,
  FlowPromptLintWarning,
  InspirationImageItem,
  JobsListResponse,
  MusicSegment,
  PreflightResponse,
  ProjectsResponse,
  SfxLibraryFamily,
  SfxLibraryResponse,
  VoiceFit,
} from "../contracts/companionSchemas";
import { computeVideoReadiness } from "./driveAdapters";

export const EP01_ID = "2026-11-25_Le_Chasse_Brume_Ep01_Plage_Galets_Noirs";
export const EP02_ID = "2026-12-02_Le_Chasse_Brume_Ep02_Pente_Isolateurs";
export const EP_NO_BIBLE_ID = "2026-12-12_Les_Brumes_Sans_Bible_Ep01_Jetee_Nord";

export function isFixtureModeEnabled(): boolean {
  if (import.meta.env.VITE_FIXTURE_MODE === "true") {
    return true;
  }
  if (typeof window === "undefined") {
    return false;
  }
  const search = new URLSearchParams(window.location.search);
  if (search.get("fixture") === "1") {
    return true;
  }
  const hashQuery = window.location.hash.split("?")[1] ?? "";
  return new URLSearchParams(hashQuery).get("fixture") === "1";
}

const cachedFixtureImageBlobUrls = new Map<string, string>();

export function createFixtureImageBlobUrl(
  cacheKey: string,
  title: string,
  subtitle: string,
  accent = "#F59E0B",
): string {
  const existing = cachedFixtureImageBlobUrls.get(cacheKey);
  if (existing) {
    return existing;
  }
  const safeTitle = title.replace(/[<>&"']/g, "");
  const safeSub = subtitle.replace(/[<>&"']/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 640" width="360" height="640"><defs><linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#141B24"/><stop offset="55%" stop-color="#263342"/><stop offset="100%" stop-color="#0B0B0D"/></linearGradient></defs><rect width="360" height="640" fill="url(#gb)"/><circle cx="180" cy="240" r="76" fill="none" stroke="${accent}" stroke-width="2" opacity="0.55"/><rect x="28" y="480" width="304" height="106" rx="10" fill="#121212" fill-opacity="0.82" stroke="#2C2C34"/><text x="180" y="522" text-anchor="middle" fill="#F2F2F2" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="700">${safeTitle}</text><text x="180" y="552" text-anchor="middle" fill="#A3A3AD" font-family="Segoe UI, Arial, sans-serif" font-size="12">${safeSub}</text></svg>`;
  if (
    typeof URL !== "undefined" &&
    typeof URL.createObjectURL === "function" &&
    typeof Blob !== "undefined"
  ) {
    try {
      const blobUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
      cachedFixtureImageBlobUrls.set(cacheKey, blobUrl);
      return blobUrl;
    } catch {
      // Fallback below
    }
  }
  const fallback = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  cachedFixtureImageBlobUrls.set(cacheKey, fallback);
  return fallback;
}

export function createCinemaPlaceholderSvg(title: string, subtitle: string, accent = "#F59E0B"): string {
  const safeTitle = title.replace(/[<>&"']/g, "");
  const safeSub = subtitle.replace(/[<>&"']/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 640" width="360" height="640"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#141B24"/><stop offset="55%" stop-color="#263342"/><stop offset="100%" stop-color="#0B0B0D"/></linearGradient></defs><rect width="360" height="640" fill="url(#g)"/><circle cx="180" cy="240" r="76" fill="none" stroke="${accent}" stroke-width="2" opacity="0.55"/><rect x="28" y="480" width="304" height="106" rx="10" fill="#121212" fill-opacity="0.82" stroke="#2C2C34"/><text x="180" y="522" text-anchor="middle" fill="#F2F2F2" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="700">${safeTitle}</text><text x="180" y="552" text-anchor="middle" fill="#A3A3AD" font-family="Segoe UI, Arial, sans-serif" font-size="12">${safeSub}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function createLandscapePlaceholderSvg(title: string, subtitle: string, accent = "#F59E0B"): string {
  const safeTitle = title.replace(/[<>&"']/g, "");
  const safeSub = subtitle.replace(/[<>&"']/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360"><defs><linearGradient id="gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1A1514"/><stop offset="55%" stop-color="#2D2520"/><stop offset="100%" stop-color="#0B0B0D"/></linearGradient></defs><rect width="640" height="360" fill="url(#gl)"/><circle cx="320" cy="140" r="68" fill="none" stroke="${accent}" stroke-width="2" opacity="0.6"/><rect x="44" y="248" width="552" height="82" rx="10" fill="#121212" fill-opacity="0.84" stroke="#2C2C34"/><text x="320" y="284" text-anchor="middle" fill="#F2F2F2" font-family="Segoe UI, Arial, sans-serif" font-size="17" font-weight="700">${safeTitle}</text><text x="320" y="310" text-anchor="middle" fill="#A3A3AD" font-family="Segoe UI, Arial, sans-serif" font-size="13">${safeSub}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function slugifyUniverseName(name: string): string {
  const normalized = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  const base = normalized.length >= 2 ? normalized.slice(0, 48) : `univers_${Date.now().toString().slice(-6)}`;
  return /^[a-z0-9]/.test(base) ? base : `u_${base}`;
}

interface RawFixturePlan {
  index: number;
  planId: string;
  sceneId: string;
  acte: number;
  dur: number;
  rushDur: number | null;
  audioDur: number | null;
  palier: number | null;
  niveau: "ANIMATION_FLOW" | "LIPSYNC_LOCAL" | "KEN_BURNS_2D";
  cadrage: string | null;
  faceSide: string | null;
  statut: string;
  desc: string;
  speaker?: string;
  dialogue?: string;
  voixOff?: string | null;
  rushName?: string;
  hasLipsync?: boolean;
  qcVerdict?: string | null;
  stale?: boolean;
  staleLipsync?: boolean;
  multiVideoVersions?: boolean;
  voiceMissing?: boolean;
}

const RAW_EP01_PLANS: RawFixturePlan[] = [
  {
    index: 1,
    planId: "SC01_PL01",
    sceneId: "SC01",
    acte: 1,
    dur: 3.0,
    rushDur: 6.04,
    audioDur: 0,
    palier: 6,
    niveau: "ANIMATION_FLOW",
    cadrage: "MUET",
    faceSide: null,
    statut: "OK",
    desc: "La joue de Marc repose contre les galets de basalte noirs, froids et luisants. Il ouvre lentement les yeux.",
    rushName: "C001_Marc_opening_eyes_in_mist_45da22a7.mp4",
  },
  {
    index: 2,
    planId: "SC01_PL02",
    sceneId: "SC01",
    acte: 1,
    dur: 3.2,
    rushDur: 6.04,
    audioDur: 0,
    palier: 6,
    niveau: "ANIMATION_FLOW",
    cadrage: "MUET",
    faceSide: null,
    statut: "OK",
    desc: "Marc se redresse sur un coude devant de gros câbles coaxiaux vert-de-gris et du verre cathodique.",
    rushName: "C002_Marc_pushes_up_on_elbow_fba4f4d6.mp4",
  },
  {
    index: 3,
    planId: "SC01_PL03",
    sceneId: "SC01",
    acte: 1,
    dur: 2.8,
    rushDur: 5.03,
    audioDur: 0,
    palier: 5,
    niveau: "ANIMATION_FLOW",
    cadrage: "MUET",
    faceSide: null,
    statut: "OK",
    desc: "Marc, debout de dos face à la mer immobile, observe une nappe de brume grise qui avale l'horizon.",
    rushName: "C003_Character_gazing_over_foggy_shore_87126fe4.mp4",
  },
  {
    index: 4,
    planId: "SC01_PL04",
    sceneId: "SC01",
    acte: 1,
    dur: 4.99,
    rushDur: 6.04,
    audioDur: 4.96,
    palier: 6,
    niveau: "LIPSYNC_LOCAL",
    cadrage: "FACE_CAM_LIPSYNC",
    faceSide: "center",
    statut: "OK",
    desc: "Claire prend son pouls au poignet puis lève les yeux vers Marc avec un demi-sourire fatigué.",
    speaker: "Claire",
    dialogue: "Dites-moi que vous êtes aussi paumé que moi. Ça m'évitera d'envisager l'accident vasculaire.",
    rushName: "C004_Claire_looks_toward_Marc_6b2e49ff.mp4",
    hasLipsync: true,
    qcVerdict: "PASS",
    multiVideoVersions: true,
  },
  {
    index: 5,
    planId: "SC01_PL05",
    sceneId: "SC01",
    acte: 1,
    dur: 5.75,
    rushDur: 8.04,
    audioDur: 5.74,
    palier: 8,
    niveau: "ANIMATION_FLOW",
    cadrage: "FACE_CAM_LIPSYNC",
    faceSide: "left",
    statut: "OK",
    desc: "Claire et Marc sont côte à côte sur les galets noirs ; Claire explique l'étincelle bleue dans l'autoradio.",
    speaker: "Claire",
    dialogue: "Claire, infirmière. Une étincelle bleue dans l'autoradio, et me voilà sur des galets mouillés et froids.",
    rushName: "C005_Claire_and_Marc_speaking_outdoors_d53f4f75.mp4",
    hasLipsync: true,
    qcVerdict: "PASS",
    stale: true,
  },
  {
    index: 6,
    planId: "SC01_PL06",
    sceneId: "SC01",
    acte: 1,
    dur: 5.5,
    rushDur: 6.04,
    audioDur: 5.03,
    palier: 6,
    niveau: "ANIMATION_FLOW",
    cadrage: "FACE_CAM_LIPSYNC",
    faceSide: "center",
    statut: "OK",
    desc: "Contre-champ sur Marc, Claire en amorce d'épaule au premier plan.",
    speaker: "Marc",
    dialogue: "Marc, plombier. J'étais sous un évier quand l'eau a sifflé comme un vieux modem.",
    rushName: "C006_Marc_nodding_while_Claire_listens_4aaa29e6.mp4",
    hasLipsync: true,
    qcVerdict: "PASS",
  },
  {
    index: 7,
    planId: "SC02_PL01",
    sceneId: "SC02",
    acte: 2,
    dur: 4.03,
    rushDur: 4.03,
    audioDur: 0,
    palier: 6,
    niveau: "ANIMATION_FLOW",
    cadrage: "MUET",
    faceSide: null,
    statut: "OK",
    desc: "Plus loin sur la grève, Hélène s'assoit lentement et secoue la poussière de ses mains.",
    rushName: "C007_Helene_sits_on_beach_ab2d5e8c.mp4",
  },
  {
    index: 8,
    planId: "SC02_PL02",
    sceneId: "SC02",
    acte: 2,
    dur: 7.53,
    rushDur: 8.04,
    audioDur: 7.53,
    palier: 8,
    niveau: "LIPSYNC_LOCAL",
    cadrage: "FACE_CAM_LIPSYNC",
    faceSide: "left",
    statut: "OK",
    desc: "Hélène effleure la trace blanche de farine sur sa manche de laine alors que Claire s'arrête auprès d'elle.",
    speaker: "Hélène",
    dialogue: "Mon fournil était désert. La radio a craché une note blanche, puis plus rien.",
    rushName: "C008_Helene_and_Claire_conversing_fbb06b52.mp4",
    hasLipsync: true,
    qcVerdict: "PASS",
    multiVideoVersions: true,
  },
  {
    index: 9,
    planId: "SC02_PL03",
    sceneId: "SC02",
    acte: 2,
    dur: 4.53,
    rushDur: 5.03,
    audioDur: 4.47,
    palier: 5,
    niveau: "ANIMATION_FLOW",
    cadrage: "FACE_CAM_LIPSYNC",
    faceSide: "left",
    statut: "OK",
    desc: "Thomas presse sa large paume contre la grève froide puis se redresse lourdement face à Marc.",
    speaker: "Thomas",
    dialogue: "Rien qui pousse là-dessous. Que du mâchefer et du fil de fer.",
    rushName: "C009_Thomas_stands_up_facing_Marc_d38eb12e.mp4",
    hasLipsync: true,
    qcVerdict: "PASS",
  },
  {
    index: 10,
    planId: "SC02_PL04",
    sceneId: "SC02",
    acte: 2,
    dur: 4.61,
    rushDur: 6.04,
    audioDur: 4.64,
    palier: 6,
    niveau: "ANIMATION_FLOW",
    cadrage: "FACE_CAM_LIPSYNC",
    faceSide: "left",
    statut: "OK",
    desc: "Près du poteau d'amarrage rongé par le sel, Catherine évalue le relief à côté d'Étienne.",
    speaker: "Catherine",
    dialogue: "Pas de courant, pas de marée. On dirait une cuvette fermée.",
    rushName: "C010_Catherine_and_Etienne_observing_…_a1cab115.mp4",
    hasLipsync: true,
    qcVerdict: "PASS",
  },
  {
    index: 11,
    planId: "SC02_PL05a",
    sceneId: "SC02",
    acte: 2,
    dur: 2.89,
    rushDur: 4.08,
    audioDur: 2.91,
    palier: 4,
    niveau: "ANIMATION_FLOW",
    cadrage: "FACE_CAM_LIPSYNC",
    faceSide: "center",
    statut: "OK",
    desc: "Étienne achève d'essuyer ses lunettes à hauteur de poitrine face à Catherine.",
    speaker: "Étienne",
    dialogue: "Étienne, archiviste.",
    rushName: "C011_new_rush.mp4",
    hasLipsync: true,
    qcVerdict: "PASS",
  },
  {
    index: 12,
    planId: "SC02_PL05b",
    sceneId: "SC02",
    acte: 2,
    dur: 6.48,
    rushDur: 7.12,
    audioDur: 6.41,
    palier: 8,
    niveau: "LIPSYNC_LOCAL",
    cadrage: "FACE_CAM_LIPSYNC",
    faceSide: "center",
    statut: "A_REGENERER",
    desc: "Gros plan sur Étienne qui rechausse ses lunettes fines et désigne la nappe de brume grise.",
    speaker: "Étienne",
    dialogue: "Les lampes ont clignoté trois fois… puis ce brouillard.",
    rushName: "C012_new_rush.mp4",
    hasLipsync: true,
    qcVerdict: "FAIL_VOICE_NO_LIP_MOTION",
    stale: false,
    staleLipsync: true,
  },
  {
    index: 13,
    planId: "SC02_PL06",
    sceneId: "SC02",
    acte: 2,
    dur: 4.03,
    rushDur: 4.03,
    audioDur: 0,
    palier: 6,
    niveau: "ANIMATION_FLOW",
    cadrage: "MUET",
    faceSide: null,
    statut: "OK",
    desc: "Étienne, Hélène et Thomas se tiennent un instant immobiles face au mur de brume grise.",
    rushName: "C013_Three_people_facing_fog_3febd064.mp4",
  },
  {
    index: 14,
    planId: "SC02_PL07",
    sceneId: "SC02",
    acte: 2,
    dur: 4.03,
    rushDur: 4.03,
    audioDur: 0,
    palier: 5,
    niveau: "KEN_BURNS_2D",
    cadrage: "MUET",
    faceSide: null,
    statut: "OK",
    desc: "Insert sur le poteau d'amarrage cerclé de fil de fer rouillé et un éclat de verre cathodique.",
    rushName: "C014_Mist_around_weathered_mooring_post_cc41b926.mp4",
  },
  {
    index: 15,
    planId: "SC03_PL01",
    sceneId: "SC03",
    acte: 3,
    dur: 3.84,
    rushDur: 5.03,
    audioDur: 3.9,
    palier: 5,
    niveau: "ANIMATION_FLOW",
    cadrage: "FACE_CAM_LIPSYNC",
    faceSide: "left",
    statut: "OK",
    desc: "Catherine croise les bras sur sa veste de chantier et rassemble le groupe d'un ton calme.",
    speaker: "Catherine",
    dialogue: "On ne va pas rester plantés là à prendre froid. Tout le monde est entier ?",
    rushName: "C015_Catherine_folds_arms_speaking_Fr…_4ea0ca21.mp4",
    hasLipsync: true,
    qcVerdict: "PASS",
  },
  {
    index: 16,
    planId: "SC03_PL02",
    sceneId: "SC03",
    acte: 3,
    dur: 4.12,
    rushDur: 7.04,
    audioDur: 4.02,
    palier: 5,
    niveau: "ANIMATION_FLOW",
    cadrage: "FACE_CAM_LIPSYNC",
    faceSide: "left",
    statut: "OK",
    desc: "Claire jauge Hélène et Étienne d'un bref regard clinique, puis pointe vers la pente.",
    speaker: "Claire",
    dialogue: "Regardez là-haut, on devrait aller jeter un œil… Mais sinon, moi, ça va.",
    rushName: "C016_Claire_pointing_up_hill_fe5abe9b.mp4",
    hasLipsync: true,
    qcVerdict: "PASS",
  },
  {
    index: 17,
    planId: "SC03_PL03",
    sceneId: "SC03",
    acte: 3,
    dur: 4.03,
    rushDur: 4.03,
    audioDur: 0,
    palier: 6,
    niveau: "ANIMATION_FLOW",
    cadrage: "MUET",
    faceSide: null,
    statut: "OK",
    desc: "Une file d'isolateurs en porcelaine blanche fêlée monte sur le basalte, suivie d'un câble de plomb.",
    rushName: "C017_Mist_drifts_over_basalt_stones_c6ee13aa.mp4",
  },
  {
    index: 18,
    planId: "SC03_PL04",
    sceneId: "SC03",
    acte: 3,
    dur: 5.73,
    rushDur: 8.04,
    audioDur: 5.67,
    palier: 6,
    niveau: "ANIMATION_FLOW",
    cadrage: "FACE_CAM_LIPSYNC",
    faceSide: "left",
    statut: "OK",
    desc: "Marc et Catherine observent ensemble la montée de la ligne d'isolateurs.",
    speaker: "Marc",
    dialogue: "Ça monte. C'est notre ligne de vie : quand on suit un câble, on finit toujours par trouver une maison.",
    rushName: "C018_Man_and_woman_inspecting_cable_c4cdaf94.mp4",
    hasLipsync: true,
    qcVerdict: "PASS",
  },
  {
    index: 19,
    planId: "SC03_PL05",
    sceneId: "SC03",
    acte: 3,
    dur: 5.5,
    rushDur: 4.03,
    audioDur: 0,
    palier: 6,
    niveau: "ANIMATION_FLOW",
    cadrage: "MUET",
    faceSide: null,
    statut: "COUPE",
    desc: "Thomas s'engage le premier sur le versant de mâchefer et tend l'avant-bras à Hélène.",
    rushName: "C019_Thomas_and_Helene_climb_slope_cdeeca86.mp4",
  },
  {
    index: 20,
    planId: "SC03_PL06",
    sceneId: "SC03",
    acte: 3,
    dur: 4.25,
    rushDur: 6.04,
    audioDur: 4.04,
    palier: 5,
    niveau: "ANIMATION_FLOW",
    cadrage: "FACE_CAM_LIPSYNC",
    faceSide: "center",
    statut: "OK",
    desc: "En montée sur la pente, Étienne marche vers la caméra pendant que Claire remonte son col.",
    speaker: "Étienne",
    dialogue: "Espérons que celui qui a tiré ce câble savait où il allait.",
    rushName: "C020_Group_climbing_uphill_on_slope_09f81eb4.mp4",
    hasLipsync: true,
    qcVerdict: "PASS",
  },
  {
    index: 21,
    planId: "SC03_PL07",
    sceneId: "SC03",
    acte: 3,
    dur: 6.7,
    rushDur: 8.04,
    audioDur: 6.24,
    palier: 8,
    niveau: "ANIMATION_FLOW",
    cadrage: "MUET",
    faceSide: null,
    statut: "OK",
    desc: "Les six naufragés gravissent ensemble la file d'isolateurs vers la brume grise.",
    voixOff: "Ils quittèrent la grève sans se retourner, guidés par l'acier froid vers l'inconnu.",
    rushName: "C021_Three_figures_walking_up_slope_36e338b0.mp4",
    voiceMissing: true,
  },
];

// Minimal valid 0.1s silent PCM WAV (8 kHz mono 8-bit) for fixture audio previews (0 network calls)
const SILENT_WAV_B64 =
  "UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

let cachedFixtureAudioUrl: string | null = null;

export function createFixtureAudioDataUrl(): string {
  if (cachedFixtureAudioUrl) {
    return cachedFixtureAudioUrl;
  }
  if (
    typeof URL !== "undefined" &&
    typeof URL.createObjectURL === "function" &&
    typeof Blob !== "undefined" &&
    typeof atob === "function"
  ) {
    try {
      const binary = atob(SILENT_WAV_B64);
      const wavBytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        wavBytes[i] = binary.charCodeAt(i);
      }
      cachedFixtureAudioUrl = URL.createObjectURL(
        new Blob([wavBytes], { type: "audio/wav" }),
      );
      return cachedFixtureAudioUrl;
    } catch {
      // Fallback to data URL below when createObjectURL is unavailable or fails
    }
  }
  cachedFixtureAudioUrl = `data:audio/wav;base64,${SILENT_WAV_B64}`;
  return cachedFixtureAudioUrl;
}

export function buildDeterministicWaveform(seedInput: string, buckets = 48): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seedInput.length; i += 1) {
    hash ^= seedInput.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const peaks: number[] = [];
  for (let i = 0; i < buckets; i += 1) {
    const x = Math.sin((i + 1) * 0.43 + (hash % 97) * 0.17) * 0.5 + 0.5;
    const y = Math.cos((i + 3) * 0.21 + ((hash >>> 8) % 53) * 0.11) * 0.5 + 0.5;
    const val = Math.max(0.12, Math.min(0.98, Number((0.18 + x * 0.48 + y * 0.32).toFixed(3))));
    peaks.push(val);
  }
  return peaks;
}

export function computeFixtureVoiceFit(plan: {
  niveau_fabrication: EpisodePlan["niveau_fabrication"];
  duree_rush_reelle_sec?: number | null;
  duree_cible_sec?: number | null;
  palier_flow_sec?: number | null;
  duree_estimee_sec?: number;
  duree_audio_reelle_sec?: number | null;
  duree_audio_sec?: number | null;
  dialogue?: string;
  voix_off?: string | null;
  dialogues?: Array<{ replique: string; duree_reelle_sec?: number | null }>;
}): VoiceFit {
  const niveau = plan.niveau_fabrication;
  const clipDuration =
    [
      plan.duree_rush_reelle_sec,
      plan.duree_cible_sec,
      plan.palier_flow_sec,
      plan.duree_estimee_sec,
    ].find((v): v is number => typeof v === "number" && v > 0) ?? 4.0;

  let voiceDuration = 0;
  if (typeof plan.duree_audio_reelle_sec === "number" && plan.duree_audio_reelle_sec >= 0) {
    voiceDuration = plan.duree_audio_reelle_sec;
  } else if (typeof plan.duree_audio_sec === "number" && plan.duree_audio_sec >= 0) {
    voiceDuration = plan.duree_audio_sec;
  } else {
    const text =
      (plan.dialogues ?? []).map((d) => d.replique).join(" ").trim() ||
      (plan.dialogue ?? "").trim() ||
      (plan.voix_off ?? "").trim();
    if (text) {
      const words = text.split(/\s+/).filter(Boolean).length;
      voiceDuration = Math.max(0.5, Number((words / 2.5).toFixed(2)));
    }
  }

  if (niveau === "KEN_BURNS_2D") {
    const effective = Math.max(clipDuration, voiceDuration);
    return {
      voice_duration_sec: Number(voiceDuration.toFixed(2)),
      clip_duration_sec: Number(effective.toFixed(2)),
      status: "ken_burns_auto",
      delta_sec: 0,
      message_fr: "Durée ajustée automatiquement à la voix (Image animée 2D).",
    };
  }
  if (voiceDuration <= 0) {
    return {
      voice_duration_sec: 0,
      clip_duration_sec: Number(clipDuration.toFixed(2)),
      status: "ok",
      delta_sec: Number(clipDuration.toFixed(2)),
      message_fr: "Aucune voix sur ce clip.",
    };
  }
  const delta = Number((clipDuration - voiceDuration).toFixed(2));
  if (delta < 0) {
    return {
      voice_duration_sec: Number(voiceDuration.toFixed(2)),
      clip_duration_sec: Number(clipDuration.toFixed(2)),
      status: "overflow",
      delta_sec: delta,
      message_fr: `La voix dépasse le clip de ${Math.abs(delta).toFixed(1)} s : raccourcir la réplique ou allonger le clip.`,
    };
  }
  if (delta < 0.5) {
    return {
      voice_duration_sec: Number(voiceDuration.toFixed(2)),
      clip_duration_sec: Number(clipDuration.toFixed(2)),
      status: "tight",
      delta_sec: delta,
      message_fr: `Rythme serré (marge restante : ${delta.toFixed(1)} s).`,
    };
  }
  return {
    voice_duration_sec: Number(voiceDuration.toFixed(2)),
    clip_duration_sec: Number(clipDuration.toFixed(2)),
    status: "ok",
    delta_sec: delta,
    message_fr: `La voix tient dans le clip (marge : ${delta.toFixed(1)} s).`,
  };
}

function buildFixturePlans(): EpisodePlan[] {
  return RAW_EP01_PLANS.map((raw) => {
    const clipCode = `C${String(raw.index).padStart(3, "0")}`;
    const isCut = raw.statut === "COUPE";
    const keyframeRel = `02_ASSETS_VISUELS/02b_KEYFRAMES/${raw.planId}_keyframe.png`;
    const rushRel = raw.rushName ? `05_VIDEOS_GENEREES/${raw.rushName}` : null;
    const lipsyncRel = raw.hasLipsync ? `05b_LIPSYNC_PRETS/${clipCode}_${raw.planId}_lipsync.mp4` : null;
    const voiceRel =
      raw.voiceMissing
        ? null
        : raw.speaker && raw.dialogue
          ? `03_ASSETS_AUDIO/03a_VOIX_OFF/${raw.planId}_dlg01_${raw.speaker}.wav`
          : raw.voixOff
            ? `03_ASSETS_AUDIO/03a_VOIX_OFF/${raw.planId}_voix.wav`
            : null;
    const kfUrl = isCut
      ? null
      : createCinemaPlaceholderSvg(`${clipCode} · ${raw.planId}`, raw.sceneId, "#F59E0B");
    const kfUrlAlt = isCut
      ? null
      : createCinemaPlaceholderSvg(`${clipCode} · Prise 1`, raw.sceneId, "#38BDF8");
    const hasTwoKeyframes = !isCut && raw.index === 1;
    const isC002 = raw.index === 2;
    const hasVoice = Boolean(voiceRel);
    const hasRush = Boolean(rushRel);
    const canLipsync = !isCut && hasRush && hasVoice;
    const lipsyncDisabledReason = isCut
      ? "Ce clip est écarté du montage."
      : !hasRush
        ? "Rush vidéo manquant : importez ou générez d'abord la vidéo de ce clip avant de lancer la synchro labiale."
        : !hasVoice
          ? "Voix manquante : générez d'abord la piste vocale de ce clip avant de lancer la synchro labiale."
          : null;
    const canExtractLastFrame = !isCut && raw.index > 1;
    const lastFrameDisabledReason = isCut
      ? "Ce clip est écarté du montage."
      : raw.index === 1
        ? "Aucun clip actif précédent dans le montage pour reprendre une image."
        : null;
    const dialogueText = raw.dialogue ?? raw.voixOff ?? "";
    const dialogues =
      raw.speaker && raw.dialogue
        ? [
            {
              ordre: 1,
              locuteur: raw.speaker,
              replique: raw.dialogue,
              duree_reelle_sec: raw.audioDur,
            },
          ]
        : [];
    const dureeCible = raw.niveau === "KEN_BURNS_2D" ? null : raw.dur;
    const hasAudio = Boolean(raw.rushName) && raw.niveau !== "KEN_BURNS_2D";
    const voiceFit = computeFixtureVoiceFit({
      niveau_fabrication: raw.niveau,
      duree_rush_reelle_sec: raw.rushDur,
      duree_cible_sec: dureeCible,
      palier_flow_sec: raw.palier,
      duree_estimee_sec: raw.dur,
      duree_audio_reelle_sec: raw.audioDur,
      dialogue: dialogueText,
      voix_off: raw.voixOff ?? null,
      dialogues,
    });

    const initialVoiceUrl = voiceRel
      ? `${createFixtureAudioDataUrl()}#v=1-fixture-voice-${raw.planId}`
      : null;
    const hasSpokenText = Boolean(raw.dialogue?.trim() || raw.voixOff?.trim());
    const voiceStatus = voiceRel
      ? ("generated" as const)
      : hasSpokenText
        ? ("planned" as const)
        : ("muted" as const);
    const lipsyncRequired = Boolean((raw.hasLipsync || raw.niveau === "LIPSYNC_LOCAL") && !isCut);
    const audioBadgeMode =
      voiceStatus === "muted"
        ? ("muted" as const)
        : voiceStatus === "planned"
          ? ("voice_missing" as const)
          : lipsyncRequired
            ? ("voice_ready" as const)
            : ("voice_only_no_lipsync" as const);
    const speakerName = raw.speaker ?? (raw.voixOff ? "Narrateur" : null);
    const resolvedVoiceInfo: { name: string | null; source: "bible" | "episode" | "fallback" } =
      speakerName === "Claire"
        ? { name: "Aoede", source: "bible" }
        : speakerName === "Marc"
          ? { name: "Charon", source: "bible" }
          : speakerName === "Hélène"
            ? { name: "Kore", source: "bible" }
            : speakerName === "Catherine"
              ? { name: "Leda", source: "bible" }
              : speakerName === "Étienne"
                ? { name: "Fenrir", source: "bible" }
                : speakerName === "Thomas"
                  ? { name: "Charon", source: "fallback" }
                  : speakerName === "Narrateur"
                    ? { name: "Charon", source: "bible" }
                    : { name: null, source: "fallback" };

    return {
      index_1based: raw.index,
      index_c: clipCode,
      clip_code: clipCode,
      plan_id: raw.planId,
      scene_id: raw.sceneId,
      acte: raw.acte,
      statut_sync: raw.statut,
      is_cut: isCut,
      niveau_fabrication: raw.niveau,
      cadrage_lip_sync: raw.cadrage,
      face_side: raw.faceSide,
      audio_natif_volume: 0,
      has_audio: hasAudio,
      duree_estimee_sec: raw.dur,
      duree_cible_sec: dureeCible,
      duree_rush_reelle_sec: raw.rushDur,
      duree_audio_reelle_sec: raw.audioDur,
      duree_audio_sec: raw.audioDur ?? 0,
      palier_flow_sec: raw.palier,
      camera: isC002 ? "Plan moyen fixe" : null,
      description_visuelle: raw.desc,
      description_fr: raw.desc,
      prompt_image_en: null,
      prompt_video_en: null,
      personnages_presents: raw.speaker ? [raw.speaker] : [],
      variantes_personnages: [],
      variantes_etat_ids: [],
      entrees_en_cours_de_plan: isC002
        ? [
            {
              entite_type: "personnage",
              entite_id: "claire",
              ref_id: "REF_PERSO_Claire",
              label: "Claire",
              description_entree_fr: "Claire apparaît sur le côté gauche dans la brume.",
              media_url: createFixtureImageBlobUrl(
                "entree-claire-c002",
                "Claire",
                "Entrée en cours de plan",
                "#34D399",
              ),
            },
          ]
        : [],
      raccord_plan_precedent: isC002 ? "continuer_derniere_image" : "coupe_franche",
      visage_locuteur_degage: raw.cadrage === "FACE_CAM_LIPSYNC" ? true : null,
      personnage: raw.speaker ?? null,
      decor_id: null,
      flow_extra_reference_ids: [],
      flow_extra_inspiration_ids: [],
      bruitages_sfx: isC002 ? "Ressac doux sur galets" : null,
      intention_musicale: isC002 ? "Nappe grave retenue" : null,
      transition_montage:
        raw.index === 1 || raw.index === 7 || raw.index === 15
          ? "coupe_franche"
          : raw.index === 2 || raw.index === 8
            ? "fondu_enchaine"
            : "coupe_franche",
      chevauchement_sonore: "aucun",
      respiration:
        raw.index === 3 || raw.index === 6 ? "pause_courte" : "normale",
      accent_musical:
        raw.index === 20 ? "montee_emotionnelle" : "heriter_scene",
      dialogue: dialogueText,
      emotion_vocale: raw.speaker ? "Sobre et posée" : null,
      voix_off: raw.voixOff ?? null,
      dialogues,
      voice_fit: voiceFit,
      has_keyframe: !isCut,
      keyframe_rel_path: isCut ? null : keyframeRel,
      keyframe_media_url: kfUrl,
      keyframe_validated: !isCut,
      validated_keyframe_version_id: hasTwoKeyframes ? "v2" : !isCut ? "v1" : null,
      active_keyframe_version_id: hasTwoKeyframes ? "v2" : !isCut ? "v1" : null,
      active_keyframe_index: hasTwoKeyframes ? 1 : 0,
      can_lipsync: canLipsync,
      lipsync_disabled_reason_fr: lipsyncDisabledReason,
      can_extract_last_frame: canExtractLastFrame,
      last_frame_disabled_reason_fr: lastFrameDisabledReason,
      has_flow_rush: Boolean(rushRel),
      flow_rush_rel_path: rushRel,
      flow_rush_media_url: null,
      video_source_url: null,
      stale_rush: Boolean(raw.stale),
      stale_lipsync: Boolean(raw.staleLipsync),
      lipsync_required: Boolean((raw.hasLipsync || raw.niveau === "LIPSYNC_LOCAL") && !isCut),
      has_lipsync: Boolean(raw.hasLipsync),
      lipsync_rel_path: lipsyncRel,
      lipsync_media_url: null,
      lipsync_url: null,
      has_before_after: Boolean(rushRel && lipsyncRel),
      lipsync_qc_png_rel_path: null,
      lipsync_qc_verdict: raw.qcVerdict ?? null,
      audio_rel_paths: voiceRel ? [voiceRel] : [],
      voice_url: initialVoiceUrl,
      voice_status: voiceStatus,
      audio_badge_mode: audioBadgeMode,
      resolved_voice_name: resolvedVoiceInfo.name,
      resolved_voice_source: resolvedVoiceInfo.source,
      resolved_speaker_label: speakerName,
      sfx_rel_path: raw.index === 3 ? "03_ASSETS_AUDIO/03b_SFX_BRUITAGES/SC01_PL03_sfx.mp3" : null,
      versions: {
        keyframe: kfUrl
          ? hasTwoKeyframes
            ? {
                active_version: 2,
                active_index: 1,
                total_versions: 2,
                sha256: `fixture-kf-${raw.planId}-v2`,
                validated: true,
                validated_version_id: "v2",
                versions: [
                  {
                    version: 1,
                    version_id: "v1",
                    label: "Essai 1",
                    filename: `v001_${raw.planId}.png`,
                    rel_path: `_versions/keyframes/${raw.planId}/v001.png`,
                    sha256: `fixture-kf-${raw.planId}-v1`,
                    size_bytes: 3200,
                    created_at: "2026-11-25T11:50:00+00:00",
                    metadata: { mock_ai: true },
                    media_url: kfUrlAlt ?? kfUrl,
                    is_validated: false,
                  },
                  {
                    version: 2,
                    version_id: "v2",
                    label: "Essai 2",
                    filename: `v002_${raw.planId}.png`,
                    rel_path: `_versions/keyframes/${raw.planId}/v002.png`,
                    sha256: `fixture-kf-${raw.planId}-v2`,
                    size_bytes: 3400,
                    created_at: "2026-11-25T12:00:00+00:00",
                    metadata: { mock_ai: true },
                    media_url: kfUrl,
                    is_validated: true,
                  },
                ],
              }
            : {
                active_version: 1,
                active_index: 0,
                total_versions: 1,
                sha256: `fixture-kf-${raw.planId}`,
                validated: true,
                validated_version_id: "v1",
                versions: [
                  {
                    version: 1,
                    version_id: "v1",
                    label: "Essai 1",
                    filename: `v001_${raw.planId}.png`,
                    rel_path: `_versions/keyframes/${raw.planId}/v001.png`,
                    sha256: `fixture-kf-${raw.planId}`,
                    size_bytes: 3400,
                    created_at: "2026-11-25T12:00:00+00:00",
                    metadata: { mock_ai: true },
                    media_url: kfUrl,
                    is_validated: true,
                  },
                ],
              }
          : { active_version: 0, active_index: 0, total_versions: 0, versions: [] },
        voice: voiceRel
          ? {
              active_version: 1,
              active_index: 0,
              total_versions: 1,
              sha256: `fixture-voice-${raw.planId}`,
              versions: [
                {
                  version: 1,
                  label: "Essai 1",
                  filename: `v001_${raw.planId}.wav`,
                  rel_path: `_versions/voix/${raw.planId}/v001.wav`,
                  sha256: `fixture-voice-${raw.planId}`,
                  size_bytes: 24000,
                  created_at: "2026-11-25T12:05:00+00:00",
                  metadata: { duration_sec: raw.audioDur ?? 2.5, mock_ai: true },
                  media_url: initialVoiceUrl ?? createFixtureAudioDataUrl(),
                },
              ],
            }
          : { active_version: 0, active_index: 0, total_versions: 0, versions: [] },
        rush: rushRel
          ? {
              active_version: raw.multiVideoVersions ? 2 : 1,
              active_index: raw.multiVideoVersions ? 1 : 0,
              total_versions: raw.multiVideoVersions ? 2 : 1,
              sha256: `fixture-rush-${raw.planId}-v${raw.multiVideoVersions ? 2 : 1}`,
              versions: raw.multiVideoVersions
                ? [
                    {
                      version: 1,
                      label: `${raw.niveau === "KEN_BURNS_2D" ? "Image animée 2D" : "Google Flow"} · 25/11 13:00`,
                      filename: `v001_${raw.planId}_flow.mp4`,
                      rel_path: `_versions/rushes/${raw.planId}/v001.mp4`,
                      sha256: `fixture-rush-${raw.planId}-v1`,
                      size_bytes: 1840000,
                      created_at: "2026-11-25T13:00:00+00:00",
                      metadata: {
                        source: "inbox",
                        source_filename: raw.rushName ?? `${clipCode}_flow_v1.mp4`,
                        duration_sec: raw.rushDur ?? raw.dur,
                      },
                    },
                    {
                      version: 2,
                      label: `${raw.niveau === "KEN_BURNS_2D" ? "Image animée 2D" : "Google Flow"} · 25/11 13:15`,
                      filename: `v002_${raw.planId}_flow.mp4`,
                      rel_path: `_versions/rushes/${raw.planId}/v002.mp4`,
                      sha256: `fixture-rush-${raw.planId}-v2`,
                      size_bytes: 1920000,
                      created_at: "2026-11-25T13:15:00+00:00",
                      metadata: {
                        source: "inbox",
                        source_filename: raw.rushName ?? `${clipCode}_flow_v2.mp4`,
                        duration_sec: raw.rushDur ?? raw.dur,
                      },
                    },
                  ]
                : [
                    {
                      version: 1,
                      label: `${raw.niveau === "KEN_BURNS_2D" ? "Image animée 2D" : "Google Flow"} · 25/11 13:00`,
                      filename: `v001_${raw.planId}_flow.mp4`,
                      rel_path: `_versions/rushes/${raw.planId}/v001.mp4`,
                      sha256: `fixture-rush-${raw.planId}-v1`,
                      size_bytes: 1840000,
                      created_at: "2026-11-25T13:00:00+00:00",
                      metadata: {
                        source: "inbox",
                        source_filename: raw.rushName ?? `${clipCode}_flow.mp4`,
                        duration_sec: raw.rushDur ?? raw.dur,
                      },
                    },
                  ],
            }
          : { active_version: 0, active_index: 0, total_versions: 0, versions: [] },
        lipsync: lipsyncRel
          ? {
              active_version: raw.multiVideoVersions ? 2 : 1,
              active_index: raw.multiVideoVersions ? 1 : 0,
              total_versions: raw.multiVideoVersions ? 2 : 1,
              sha256: `fixture-lipsync-${raw.planId}-v${raw.multiVideoVersions ? 2 : 1}`,
              versions: raw.multiVideoVersions
                ? [
                    {
                      version: 1,
                      label: "Synchro labiale · 25/11 14:00",
                      filename: `v001_${raw.planId}_lipsync.mp4`,
                      rel_path: `_versions/lipsync/${raw.planId}/v001.mp4`,
                      sha256: `fixture-lipsync-${raw.planId}-v1`,
                      size_bytes: 2150000,
                      created_at: "2026-11-25T14:00:00+00:00",
                      metadata: { face_side: raw.faceSide ?? "center", mock_ai: true },
                    },
                    {
                      version: 2,
                      label: "Synchro labiale · 25/11 14:20",
                      filename: `v002_${raw.planId}_lipsync.mp4`,
                      rel_path: `_versions/lipsync/${raw.planId}/v002.mp4`,
                      sha256: `fixture-lipsync-${raw.planId}-v2`,
                      size_bytes: 2210000,
                      created_at: "2026-11-25T14:20:00+00:00",
                      metadata: { face_side: raw.faceSide ?? "center", mock_ai: true },
                    },
                  ]
                : [
                    {
                      version: 1,
                      label: "Synchro labiale · 25/11 14:00",
                      filename: `v001_${raw.planId}_lipsync.mp4`,
                      rel_path: `_versions/lipsync/${raw.planId}/v001.mp4`,
                      sha256: `fixture-lipsync-${raw.planId}-v1`,
                      size_bytes: 2150000,
                      created_at: "2026-11-25T14:00:00+00:00",
                      metadata: { face_side: raw.faceSide ?? "center", mock_ai: true },
                    },
                  ],
            }
          : { active_version: 0, active_index: 0, total_versions: 0, versions: [] },
      },
    };
  });
}

const FIXTURE_EP01_PLANS = buildFixturePlans();

const FIXTURE_EP01_SCENES: EpisodeScene[] = [
  {
    scene_id: "SC01",
    acte: 1,
    titre: "Plage de Galets Noirs",
    atmosphere: "Brume immobile, basalte froid, ressac lointain",
    decor_id: "REF_DECOR_PlageGaletsNoirs",
    conditions_lumiere_fr: "Aube grise diffuse, brume côtière froide",
    description_plan_maitre_fr: "Vue d'ensemble de la plage de galets noirs sous la brume matinale.",
    transition_entree: "coupe_franche",
    intensite_musicale: "discrete",
    ingredient_refs: [
      {
        ref_id: "REF_DECOR_PlageGaletsNoirs",
        label_fr: "Plage de galets noirs",
        ref_type: "DECOR",
        kind: "DECOR",
        included: true,
      },
      {
        ref_id: "REF_PERSO_Marc",
        label_fr: "Marc",
        ref_type: "PERSO",
        kind: "PERSO",
        included: true,
      },
      {
        ref_id: "REF_PERSO_Claire",
        label_fr: "Claire",
        ref_type: "PERSO",
        kind: "PERSO",
        included: true,
      },
    ],
    target_tool: "google_flow",
    acting_notes: {
      scene_direction_en: "Slow breathing pace under cold coastal mist.",
      character_motives: [],
    },
    has_plan_maitre: true,
    plan_maitre_rel_path: "02_ASSETS_VISUELS/02a_REFERENCES/PLAN_MAITRE_PlageGaletsNoirs_SC01.png",
    plan_maitre_media_url: createFixtureImageBlobUrl(
      "pm-sc01",
      "Plan Maître · Scène 1",
      "Plage de galets noirs",
      "#38BDF8",
    ),
    clip_count: 6,
    active_clip_count: 6,
    discarded_clip_count: 0,
    clip_ids: FIXTURE_EP01_PLANS.filter((p) => p.scene_id === "SC01").map((p) => p.plan_id),
  },
  {
    scene_id: "SC02",
    acte: 2,
    titre: "Poteau d'amarrage",
    atmosphere: "Vent salé, silhouettes dans le brouillard",
    decor_id: "REF_DECOR_RivagePoteauBrume",
    transition_entree: "fondu_enchaine",
    intensite_musicale: "normale",
    clip_count: 8,
    active_clip_count: 8,
    discarded_clip_count: 0,
    clip_ids: FIXTURE_EP01_PLANS.filter((p) => p.scene_id === "SC02").map((p) => p.plan_id),
  },
  {
    scene_id: "SC03",
    acte: 3,
    titre: "Pente aux Isolateurs",
    atmosphere: "Montée sur le mâchefer, câble vert-de-gris",
    decor_id: "REF_DECOR_PenteIsolateurs",
    transition_entree: "coupe_franche",
    intensite_musicale: "crescendo",
    clip_count: 7,
    active_clip_count: 6,
    discarded_clip_count: 1,
    clip_ids: FIXTURE_EP01_PLANS.filter((p) => p.scene_id === "SC03").map((p) => p.plan_id),
  },
];

const FIXTURE_EP01_MUSIC_SEGMENTS: MusicSegment[] = [
  {
    id: "mus_01",
    label: "Thème de la Brume",
    start_scene: "SC01",
    end_scene: "SC03",
    start_scene_id: "SC01",
    end_scene_id: "SC03",
    volume: 55,
    prompt_fr: "Piano feutré et cordes graves suspendues dans la brume côtière",
    prompt_en: "soft muted piano and sustained low strings in coastal mist, instrumental score",
    target_duration_sec: 60,
    actual_duration_sec: 42,
    duration_sec: 60,
    duration_mismatch_warning_fr:
      "La prise actuelle dure 42 s pour une durée cible de 60 s : un recalage et fondu automatique sera appliqué à l'assemblage.",
    active_take_index: 0,
    takes: [
      {
        id: "take_001",
        version: 1,
        title: "Prise 1",
        mood: "Piano feutré et cordes graves suspendues",
        sha256: "fixture-mus-01-v1",
        audio_rel_path: "03_ASSETS_AUDIO/03c_MUSIQUE_FLOW/_versions/mus_01/v001.wav",
        media_url: `${createFixtureAudioDataUrl()}#v=1-fixture-mus-01-v1`,
        duration_sec: 42.0,
        created_at: "2026-11-25T15:00:00+00:00",
      },
      {
        id: "take_002",
        version: 2,
        title: "Prise 2",
        mood: "Nappe grave plus retenue et violoncelle",
        sha256: "fixture-mus-01-v2",
        audio_rel_path: "03_ASSETS_AUDIO/03c_MUSIQUE_FLOW/_versions/mus_01/v002.wav",
        media_url: `${createFixtureAudioDataUrl()}#v=2-fixture-mus-01-v2`,
        duration_sec: 42.0,
        created_at: "2026-11-25T15:10:00+00:00",
      },
    ],
  },
];

const FIXTURE_EP01_SFX_ITEMS: EpisodeSfxItem[] = [
  {
    id: "sfx_01",
    family: "Eau_et_Mer",
    filename: "ressac_galets_01.wav",
    label: "Ressac sur galets",
    scope: "multi_scenes",
    clip_id: null,
    target_clip_id: null,
    scene_ids: ["SC01", "SC02"],
    start_scene_id: "SC01",
    end_scene_id: "SC02",
    variant_index: 0,
    volume: 65,
    removed: false,
    audio_rel_path: "Eau_et_Mer/ressac_galets_01.wav",
    media_url: `${createFixtureAudioDataUrl()}#sfx=Eau_et_Mer-ressac_galets_01.wav`,
    url: `${createFixtureAudioDataUrl()}#sfx=Eau_et_Mer-ressac_galets_01.wav`,
    source: "manual",
    duration_sec: 2.4,
  },
  {
    id: "sfx_02",
    family: "Pas",
    filename: "pas_galets_01.wav",
    label: "Pas sur basalte",
    scope: "clip",
    clip_id: "SC01_PL03",
    target_clip_id: "SC01_PL03",
    scene_ids: ["SC01"],
    start_scene_id: "SC01",
    end_scene_id: "SC01",
    variant_index: 0,
    volume: 70,
    removed: false,
    audio_rel_path: "Pas/pas_galets_01.wav",
    media_url: `${createFixtureAudioDataUrl()}#sfx=Pas-pas_galets_01.wav`,
    url: `${createFixtureAudioDataUrl()}#sfx=Pas-pas_galets_01.wav`,
    source: "auto_suggested",
    duration_sec: 2.4,
  },
];

function makeSfxFamily(
  id: string,
  label: string,
  filenames: Array<[string, string]>,
): SfxLibraryFamily {
  const items = filenames.map(([filename, title], idx) => {
    const itemAudioUrl = `${createFixtureAudioDataUrl()}#sfx=${encodeURIComponent(id)}-${encodeURIComponent(filename)}`;
    return {
      id: `${id.toLowerCase()}_${idx + 1}`,
      family: id,
      rel_path: `${id}/${filename}`,
      filename,
      title,
      ext: ".wav",
      duration_sec: 2.4 + idx * 0.6,
      sample_rate: 48000,
      channels: 2,
      size_bytes: 120000 + idx * 14000,
      tags: [label.toLowerCase()],
      source_pack: "Bibliothèque locale CC0",
      license: "CC0-1.0",
      attribution_required: false,
      url: itemAudioUrl,
      media_url: itemAudioUrl,
    };
  });
  return {
    id,
    name: id,
    family: id,
    label,
    count: items.length,
    total_size_bytes: items.reduce((sum, it) => sum + it.size_bytes, 0),
    items,
  };
}

export const FIXTURE_CAMERA_MOVEMENTS: CameraMovement[] = [
  {
    id: "static_locked_off",
    label_fr: "Plan fixe (sur pied)",
    category_fr: "Fixe",
    movement_en: "Static locked-off camera on tripod, zero pan, tilt, or drift",
    speed_en: "Motionless / steady",
    framing_en: "Fixed frame preserving exact subject placement and negative space",
    end_en: "Holds cleanly on the exact initial composition",
    prompt_en:
      "Movement: Static locked-off camera on tripod, zero pan, tilt, or drift; Speed: Motionless / steady; Framing: Fixed frame preserving exact subject placement and negative space; End: Holds cleanly on the exact initial composition.",
  },
  {
    id: "pan_left",
    label_fr: "Panoramique gauche",
    category_fr: "Rotation",
    movement_en: "Smooth horizontal pan rotating left from a fixed tripod pivot",
    speed_en: "Slow and controlled",
    framing_en: "Maintains constant horizon height and subject eye-line",
    end_en: "Settles gently on the left-side subject or landmark",
    prompt_en:
      "Movement: Smooth horizontal pan rotating left from a fixed tripod pivot; Speed: Slow and controlled; Framing: Maintains constant horizon height and subject eye-line; End: Settles gently on the left-side subject or landmark.",
  },
  {
    id: "pan_right",
    label_fr: "Panoramique droite",
    category_fr: "Rotation",
    movement_en: "Smooth horizontal pan rotating right from a fixed tripod pivot",
    speed_en: "Slow and controlled",
    framing_en: "Maintains constant horizon height and subject eye-line",
    end_en: "Settles gently on the right-side subject or landmark",
    prompt_en:
      "Movement: Smooth horizontal pan rotating right from a fixed tripod pivot; Speed: Slow and controlled; Framing: Maintains constant horizon height and subject eye-line; End: Settles gently on the right-side subject or landmark.",
  },
  {
    id: "tilt_up",
    label_fr: "Panoramique vertical haut (tilt up)",
    category_fr: "Rotation",
    movement_en: "Vertical tilt upward from a fixed pivot revealing upper geometry",
    speed_en: "Measured and steady",
    framing_en: "Starts grounded on lower foreground detail and rises along the vertical axis",
    end_en: "Rests cleanly on the upper subject, face, or architecture",
    prompt_en:
      "Movement: Vertical tilt upward from a fixed pivot revealing upper geometry; Speed: Measured and steady; Framing: Starts grounded on lower foreground detail and rises along the vertical axis; End: Rests cleanly on the upper subject, face, or architecture.",
  },
  {
    id: "dolly_in",
    label_fr: "Travelling avant (dolly in / push-in)",
    category_fr: "Translation",
    movement_en: "Smooth physical dolly push-in moving forward toward the subject along a straight axis",
    speed_en: "Slow and deliberate",
    framing_en: "Compresses distance gradually while maintaining clean headroom",
    end_en: "Settles into an intimate closer framing",
    prompt_en:
      "Movement: Smooth physical dolly push-in moving forward toward the subject along a straight axis; Speed: Slow and deliberate; Framing: Compresses distance gradually while maintaining clean headroom; End: Settles into an intimate closer framing.",
  },
  {
    id: "handheld",
    label_fr: "Caméra portée (handheld)",
    category_fr: "Dynamique",
    movement_en: "Subtle organic handheld camera with natural breathing micro-movement and shoulder poise",
    speed_en: "Responsive to actor rhythm",
    framing_en: "Close or medium intimate framing anchored on human eye-lines",
    end_en: "Settles slightly without jarring shake or artificial jitter",
    prompt_en:
      "Movement: Subtle organic handheld camera with natural breathing micro-movement and shoulder poise; Speed: Responsive to actor rhythm; Framing: Close or medium intimate framing anchored on human eye-lines; End: Settles slightly without jarring shake or artificial jitter.",
  },
  {
    id: "fpv",
    label_fr: "Trajectoire immersive FPV",
    category_fr: "Dynamique",
    movement_en: "Fluid continuous FPV glide weaving smoothly through architectural openings and depth layers",
    speed_en: "Agile and brisk, controlled banking",
    framing_en: "Wide dynamic perspective keeping clear forward sightline and stable horizon cues",
    end_en: "Flattens into a clear steady reveal of the destination zone",
    prompt_en:
      "Movement: Fluid continuous FPV glide weaving smoothly through architectural openings and depth layers; Speed: Agile and brisk, controlled banking; Framing: Wide dynamic perspective keeping clear forward sightline and stable horizon cues; End: Flattens into a clear steady reveal of the destination zone.",
  },
];

export const FIXTURE_SFX_LIBRARY: SfxLibraryResponse = (() => {
  const families: SfxLibraryFamily[] = [
    makeSfxFamily("Ambiances", "Ambiances", [
      ["ambiance_boucle_fond_01.wav", "Ambiance fond calme"],
      ["ambiance_salle_souffle_02.wav", "Souffle intérieur feutré"],
      ["ambiance_port_nuit_03.wav", "Port brumeux nocturne"],
    ]),
    makeSfxFamily("Eau_et_Mer", "Eau et mer", [
      ["ressac_galets_01.wav", "Ressac sur galets"],
      ["clapotis_quai_02.wav", "Clapotis contre la digue"],
      ["vague_lointaine_03.wav", "Vague lointaine régulière"],
    ]),
    makeSfxFamily("Vent_et_Meteo", "Vent et météo", [
      ["brise_froide_01.wav", "Brise froide continue"],
      ["rafale_brume_02.wav", "Rafale dans la brume"],
      ["pluie_fine_03.wav", "Pluie fine sur ardoise"],
    ]),
    makeSfxFamily("Pas", "Pas", [
      ["pas_galets_01.wav", "Pas sur basalte"],
      ["pas_gravier_lent_02.wav", "Pas lents sur gravier"],
      ["pas_bois_humide_03.wav", "Pas sur planches humides"],
    ]),
    makeSfxFamily("Impacts_et_Objets", "Impacts et objets", [
      ["verre_choc_01.wav", "Éclat de verre posé"],
      ["metal_lourd_02.wav", "Choc métallique sourd"],
      ["bois_caisse_03.wav", "Objet posé sur bois"],
    ]),
    makeSfxFamily("Portes_et_Mecanismes", "Portes et mécanismes", [
      ["grincement_fer_01.wav", "Grincement de ferrure"],
      ["loquet_laiton_02.wav", "Cliquetis de loquet"],
      ["rouage_horloge_03.wav", "Mécanisme d'horloge lent"],
    ]),
    makeSfxFamily("Nature_et_Faune", "Nature et faune", [
      ["mouette_loin_01.wav", "Mouette lointaine"],
      ["nuit_insectes_02.wav", "Insectes crépusculaires"],
      ["roseaux_vent_03.wav", "Froissement de roseaux"],
    ]),
    makeSfxFamily("Cinematique", "Cinématique", [
      ["drone_tension_01.wav", "Nappe grave de tension"],
      ["sub_impact_02.wav", "Transition grave feutrée"],
      ["souffle_transition_03.wav", "Souffle de passage"],
    ]),
  ];
  return {
    available: true,
    source: "sfx_index.json",
    sfx_library_root: "<FIXTURE>/SFX_Library",
    updated_at: "2026-12-08T14:08:12Z",
    total_files: families.reduce((acc, f) => acc + f.count, 0),
    total_size_bytes: families.reduce((acc, f) => acc + f.total_size_bytes, 0),
    families,
  };
})();

export const FIXTURE_PROJECTS: ProjectsResponse = {
  registry_ok: true,
  registry_error: null,
  active_locks_accessible: true,
  active_locks_error: null,
  projects: [
    {
      project_id: "chasse-brume",
      display_name: "Le Chasse-Brume",
      status: "Prêt pour la production",
      mode: "serie",
      mode_univers: "detaille",
      universe_mode: "approfondi",
      default_ratio: "9:16",
      archived: false,
      is_draft: false,
      work_media_root: "<FIXTURE>/Videos/Le Chasse-Brume",
      bible_root: "<FIXTURE>/Le_Chasse_Brume/Bible",
      drive_mirror_root: "<FIXTURE>/Drive/Le Chasse Brume/Bible",
      bible_exists: true,
      bible_mirror_sync_ok: true,
      mirror_sync_status: "SYNCED",
      work_media_exists: true,
      orphan_lock: false,
      orphan_lock_episode_dir: null,
      lock: {
        project_id: "chasse-brume",
        status: "IDLE",
        bible_root: "<FIXTURE>/Le_Chasse_Brume/Bible",
        episode_id: null,
        episode_dir: null,
        current_phase: null,
        last_completed_episode: EP01_ID,
      },
    },
    {
      project_id: "draft-horloge-cendres",
      slug: "horloge_cendres",
      display_name: "L'Horloge des Cendres",
      status: "En préparation",
      mode: "serie",
      mode_univers: "simplifie",
      universe_mode: "express",
      default_ratio: "16:9",
      archived: false,
      is_draft: true,
      draft_dir: "<FIXTURE>/Videos/_BROUILLONS_UNIVERS/horloge_cendres",
      moodboard_count: 3,
      bible_exists: false,
      bible_mirror_sync_ok: true,
      mirror_sync_status: "UNKNOWN",
      work_media_exists: false,
      orphan_lock: false,
      orphan_lock_episode_dir: null,
      lock: null,
    },
    {
      project_id: "brumes-sans-bible",
      display_name: "Les Brumes Sans Bible",
      status: "Prêt pour la production",
      mode: "serie",
      mode_univers: "simplifie",
      universe_mode: "express",
      default_ratio: "9:16",
      archived: false,
      is_draft: false,
      work_media_root: "<FIXTURE>/Videos/Les Brumes Sans Bible",
      bible_root: null,
      drive_mirror_root: null,
      bible_exists: false,
      bible_mirror_sync_ok: false,
      mirror_sync_status: "MISSING",
      work_media_exists: true,
      orphan_lock: false,
      orphan_lock_episode_dir: null,
      lock: null,
    },
  ],
};

export const FIXTURE_EPISODES_BY_PROJECT: Record<string, EpisodesResponse> = {
  "chasse-brume": {
    project_id: "chasse-brume",
    is_draft: false,
    work_media_exists: true,
    active_locks_accessible: true,
    orphan_lock: false,
    orphan_lock_episode_dir: null,
    episodes: [
      {
        episode_id: EP01_ID,
        episode_dir: EP01_ID,
        episode_code: "Ep01",
        title: "Ep01 — Le Réveil sur la Plage de Galets Noirs",
        created_date: "2026-11-25",
        episode_status: "Publié (synchronisé Bible)",
        local_media_missing: false,
        has_bible_draft_dir: false,
        is_legacy_without_bible_draft: true,
        plan_count: 21,
        final_video_count: 4,
        latest_final_rel_path: `04_RUSHS_PRETS_FLOW/${EP01_ID}_FINAL_V4.mp4`,
        trial_of: null,
      },
      {
        episode_id: EP02_ID,
        episode_dir: null,
        episode_code: "Ep02",
        title: "Ep02 — La Pente aux Isolateurs (archivé local)",
        created_date: "2026-12-02",
        episode_status: "Publié (médias locaux retirés)",
        local_media_missing: true,
        has_bible_draft_dir: false,
        is_legacy_without_bible_draft: false,
        plan_count: 0,
        final_video_count: 0,
        latest_final_rel_path: null,
        trial_of: null,
      },
    ],
  },
  "draft-horloge-cendres": {
    project_id: "draft-horloge-cendres",
    is_draft: true,
    work_media_exists: false,
    orphan_lock: false,
    orphan_lock_episode_dir: null,
    episodes: [],
  },
  "brumes-sans-bible": {
    project_id: "brumes-sans-bible",
    is_draft: false,
    work_media_exists: true,
    active_locks_accessible: true,
    orphan_lock: false,
    orphan_lock_episode_dir: null,
    episodes: [
      {
        episode_id: EP_NO_BIBLE_ID,
        episode_dir: EP_NO_BIBLE_ID,
        episode_code: "Ep01",
        title: "Ep01 — La Jetée Nord (sans Bible)",
        created_date: "2026-12-12",
        updated_at: "2026-12-12T10:00:00+00:00",
        episode_status: "En cours",
        local_media_missing: false,
        has_bible_draft_dir: true,
        is_legacy_without_bible_draft: false,
        plan_count: 0,
        final_video_count: 0,
        latest_final_rel_path: null,
        trial_of: null,
      },
    ],
  },
};

export const FIXTURE_EPISODE_DETAILS: Record<string, EpisodeDetailResponse> = {
  [EP01_ID]: {
    project_id: "chasse-brume",
    episode_id: EP01_ID,
    episode_dir: EP01_ID,
    bible_exists: true,
    default_ratio: "9:16",
    duree_totale_cible_sec: 95,
    merged_voice_casting: [
      {
        character_key: "REF_PERSO_Marc",
        speaker: "REF_PERSO_Marc",
        label: "Marc",
        voice_name: "Charon",
        voice_id: "Charon",
        nom_voix: "Charon",
        genre: "homme",
        langue: "fr",
        moteur: "gemini-3.8-flash-tts",
        profil: "Voix posée et grave",
        style_defaut: "calme, réaliste",
        voice_prompt_en: null,
        provenance: "bible",
        editable: false,
      },
      {
        character_key: "REF_PERSO_Claire",
        speaker: "REF_PERSO_Claire",
        label: "Claire",
        voice_name: "Aoede",
        voice_id: "Aoede",
        nom_voix: "Aoede",
        genre: "femme",
        langue: "fr",
        moteur: "gemini-3.8-flash-tts",
        profil: "Voix claire et précise",
        style_defaut: "clinique, mesurée",
        voice_prompt_en: null,
        provenance: "bible",
        editable: false,
      },
      {
        character_key: "REF_PERSO_Helene",
        speaker: "REF_PERSO_Helene",
        label: "Hélène",
        voice_name: "Kore",
        voice_id: "Kore",
        nom_voix: "Kore",
        genre: "femme",
        langue: "fr",
        moteur: "gemini-3.8-flash-tts",
        profil: "Voix douce et attentive",
        style_defaut: "posée, chaleureuse",
        voice_prompt_en: null,
        provenance: "bible",
        editable: false,
      },
      {
        character_key: "REF_PERSO_VeilleurMole",
        speaker: "REF_PERSO_VeilleurMole",
        voice_name: "Orus",
        voice_id: "Orus",
        nom_voix: "Orus",
        genre: "homme",
        langue: "fr",
        moteur: "gemini-3.8-flash-tts",
        profil: "Voix rauque de marin",
        style_defaut: "retenue, grave",
        voice_prompt_en: null,
        provenance: "episode",
        editable: true,
      },
      {
        character_key: "REF_PERSO_Thomas",
        speaker: "REF_PERSO_Thomas",
        label: "Thomas",
        voice_name: "Charon",
        voice_id: "Charon",
        nom_voix: "Charon",
        genre: "homme",
        langue: "fr",
        moteur: "gemini-3.8-flash-tts",
        profil: "",
        style_defaut: "",
        voice_prompt_en: null,
        provenance: "fallback",
        editable: true,
      },
    ],
    title: "Ep01 — Le Réveil sur la Plage de Galets Noirs",
    episode_status: "Publié (synchronisé Bible)",
    local_media_missing: false,
    has_bible_draft_dir: false,
    is_legacy_without_bible_draft: true,
    parent_episode_id: null,
    trial_label: null,
    ratio_image: "9:16",
    mode_generation_video: "MODE_ECONOMIE_PRO",
    intention_montage_fr:
      "Rythme posé et atmosphérique, coupes franches sur les dialogues et respirations appuyées face à la brume.",
    can_undo_montage_plan: false,
    montage_plan_warnings: [],
    can_assemble_final: false,
    missing_lipsync_plan_ids: [],
    stale_lipsync_plan_ids: FIXTURE_EP01_PLANS.filter((p) => p.stale_lipsync).map((p) => p.plan_id),
    video_readiness: computeVideoReadiness(FIXTURE_EP01_PLANS),
    final_video_rel_path: `04_RUSHS_PRETS_FLOW/${EP01_ID}_FINAL_V4.mp4`,
    final_video_versions: [
      {
        version_label: "Version 4 — Actuelle",
        version_number: 4,
        filename: `${EP01_ID}_FINAL_V4.mp4`,
        rel_path: `04_RUSHS_PRETS_FLOW/${EP01_ID}_FINAL_V4.mp4`,
        is_latest: true,
        drive_web_view_link: "https://drive.google.com/file/d/fixture-ep01-v4/view",
      },
      {
        version_label: "Version 3",
        version_number: 3,
        filename: `${EP01_ID}_FINAL_V3.mp4`,
        rel_path: `04_RUSHS_PRETS_FLOW/${EP01_ID}_FINAL_V3.mp4`,
        is_latest: false,
      },
      {
        version_label: "Version 2 — Dynamique",
        version_number: 2,
        filename: `${EP01_ID}_FINAL_V2_DYNAMIQUE.mp4`,
        rel_path: `04_RUSHS_PRETS_FLOW/${EP01_ID}_FINAL_V2_DYNAMIQUE.mp4`,
        is_latest: false,
      },
      {
        version_label: "Version 1 — Initiale",
        version_number: 1,
        filename: `${EP01_ID}_FINAL.mp4`,
        rel_path: `04_RUSHS_PRETS_FLOW/${EP01_ID}_FINAL.mp4`,
        is_latest: false,
      },
    ],
    preview_video_rel_path: `04_RUSHS_PRETS_FLOW/${EP01_ID}_APERCU.mp4`,
    qc_lipsync_diagnostics: [
      {
        plan_id: "SC02_PL05b",
        verdict: "FAIL_VOICE_NO_LIP_MOTION",
      },
    ],
    qc_lipsync_is_blocking: false,
    docs_present: {
      brief_technique: true,
      lore_extrait: true,
      script_narratif: true,
      prompts_flow_music: true,
      charte_graphique: true,
      batch_generation_flow: true,
      qc_report: true,
      adr_plan_de_revue: true,
    },
    reference_images: [
      "02_ASSETS_VISUELS/02a_REFERENCES/REF_PERSO_Marc.png",
      "02_ASSETS_VISUELS/02a_REFERENCES/REF_PERSO_Claire.png",
      "02_ASSETS_VISUELS/02a_REFERENCES/REF_DECOR_PlageGaletsNoirs.png",
    ],
    music_takes: [
      "03_ASSETS_AUDIO/03c_MUSIQUE_FLOW/MUSIQUE_Ep01_Plage_Galets_Noirs_lyria35.mp3",
    ],
    music_segments: FIXTURE_EP01_MUSIC_SEGMENTS,
    sfx_items: FIXTURE_EP01_SFX_ITEMS,
    scenes: FIXTURE_EP01_SCENES,
    discarded_clips: FIXTURE_EP01_PLANS.filter((p) => p.is_cut),
    contact_sheets: [
      "04_RUSHS_PRETS_FLOW/ADR_RUSHS_CONTACT_SHEET.png",
      "04_RUSHS_PRETS_FLOW/QC_TIMELINE_CHECK.png",
      "05b_LIPSYNC_PRETS/QC_LIPSYNC_SC02_PL05a.png",
      "05b_LIPSYNC_PRETS/QC_LIPSYNC_SC02_PL05b.png",
    ],
    plans: FIXTURE_EP01_PLANS,
  },
  [EP02_ID]: {
    project_id: "chasse-brume",
    episode_id: EP02_ID,
    episode_dir: null,
    title: "Ep02 — La Pente aux Isolateurs (archivé local)",
    episode_status: "Publié (médias locaux retirés)",
    local_media_missing: true,
    has_bible_draft_dir: false,
    is_legacy_without_bible_draft: false,
    parent_episode_id: null,
    trial_label: null,
    ratio_image: "9:16",
    mode_generation_video: "MODE_ECONOMIE_PRO",
    intention_montage_fr:
      "Rythme posé et atmosphérique, coupes franches sur les dialogues et respirations appuyées face à la brume.",
    can_undo_montage_plan: false,
    montage_plan_warnings: [],
    can_assemble_final: false,
    missing_lipsync_plan_ids: [],
    stale_lipsync_plan_ids: [],
    video_readiness: computeVideoReadiness([]),
    final_video_rel_path: null,
    final_video_versions: [],
    preview_video_rel_path: null,
    qc_lipsync_diagnostics: [],
    qc_lipsync_is_blocking: false,
    docs_present: {},
    reference_images: [],
    music_takes: [],
    music_segments: [],
    sfx_items: [],
    scenes: [],
    discarded_clips: [],
    contact_sheets: [],
    plans: [],
  },
  [EP_NO_BIBLE_ID]: {
    project_id: "brumes-sans-bible",
    episode_id: EP_NO_BIBLE_ID,
    episode_dir: EP_NO_BIBLE_ID,
    bible_exists: false,
    default_ratio: "9:16",
    duree_totale_cible_sec: 45,
    merged_voice_casting: [],
    title: "Ep01 — La Jetée Nord (sans Bible)",
    episode_status: "En cours",
    local_media_missing: false,
    has_bible_draft_dir: true,
    is_legacy_without_bible_draft: false,
    parent_episode_id: null,
    trial_label: null,
    ratio_image: "9:16",
    mode_generation_video: "MODE_ECONOMIE_PRO",
    intention_montage_fr:
      "Rythme posé et atmosphérique, coupes franches sur les dialogues et respirations appuyées face à la brume.",
    can_undo_montage_plan: false,
    montage_plan_warnings: [],
    can_assemble_final: false,
    missing_lipsync_plan_ids: [],
    stale_lipsync_plan_ids: [],
    video_readiness: computeVideoReadiness([]),
    final_video_rel_path: null,
    final_video_versions: [],
    preview_video_rel_path: null,
    qc_lipsync_diagnostics: [],
    qc_lipsync_is_blocking: false,
    docs_present: {
      brief_technique: true,
      lore_extrait: true,
      script_narratif: true,
      prompts_flow_music: true,
    },
    reference_images: [],
    music_takes: [],
    music_segments: [],
    sfx_items: [],
    scenes: [],
    discarded_clips: [],
    contact_sheets: [],
    plans: [],
  },
};

export const FIXTURE_BIBLES: Record<string, BibleSummaryResponse> = {
  "chasse-brume": {
    project_id: "chasse-brume",
    read_only: true,
    bible_exists: true,
    bible_root: "<FIXTURE>/Le_Chasse_Brume/Bible",
    drive_mirror_root: "<FIXTURE>/Drive/Le Chasse Brume/Bible",
    mirror_sync: {
      status: "SYNCED",
      bible_exists: true,
      mirror_exists: true,
      hub_file_count: 14,
      mirror_file_count: 14,
      missing_in_mirror: [],
      extra_in_mirror: [],
      modified_files: [],
      checked_at: "2026-12-08T10:00:00+00:00",
    },
    schema: {
      schema_version: "1.0",
      universe_name: "Le Chasse-Brume",
      mode: "serie",
    },
    univers_docs: [
      {
        filename: "histoire_et_regles.md",
        rel_path: "01_Univers/histoire_et_regles.md",
        preview:
          "Un réseau informatique rétro matérialisé en îles de basalte noir et mers de brume immobile. Six adultes ordinaires cherchent à comprendre ce territoire sans issue.",
        content:
          "# Histoire et règles de l'univers — Le Chasse-Brume\n\n## Topologie & phénomène\nUn réseau informatique rétro matérialisé en îles de basalte noir et mers de brume immobile. Six adultes ordinaires cherchent à comprendre ce territoire sans issue.\n\n## Règles immuables\n1. Aucun téléphone portable ni boussole ne fonctionne au-delà du rivage.\n2. Les câbles coaxiaux vert-de-gris relient chaque secteur à un relais silencieux.\n3. La brume fige la marée : aucun courant, aucune étoile visible.",
      },
      {
        filename: "direction_artistique.md",
        rel_path: "01_Univers/direction_artistique.md",
        preview:
          "Aquarelle et gouache sur papier grainé : gris brume, bleu pastel, vert-de-gris, cuivre oxydé et éclats ambrés.",
        content:
          "# Direction artistique\n\n## Palette & matière\nAquarelle et gouache sur papier grainé : gris brume, bleu pastel, vert-de-gris, cuivre oxydé et éclats ambrés.\n\n## Lumière\nLumière diffuse de littoral couvert, contrastée uniquement par les lanternes de laiton et les tubes cathodiques ambrés.",
      },
    ],
    characters: [
      {
        id: "Marc (44 ans · Plombier)",
        rel_path: "02_Personnages/Marc.md",
        media_url: createCinemaPlaceholderSvg("Marc · Référence", "Personnage · fiche Bible", "#34D399"),
        ref_id: "REF_PERSO_Marc",
        content:
          "# Marc — Plombier (44 ans)\n\n## Apparence\nVeste de travail bleu pétrole usée, barbe courte poivre et sel, regard attentif.\n\n## Tempérament\nPragmatique, calme face à l'inexplicable, cherche d'abord comment fonctionnent les conduites et câbles du rivage.",
      },
      {
        id: "Claire (42 ans · Infirmière)",
        rel_path: "02_Personnages/Claire.md",
        media_url: createCinemaPlaceholderSvg("Claire · Référence", "Personnage · fiche Bible", "#F59E0B"),
        ref_id: "REF_PERSO_Claire",
        content:
          "# Claire — Infirmière (42 ans)\n\n## Apparence\nManteau coupe-vent gris ardoise, gestes précis, sacoche médicale en toile.\n\n## Tempérament\nObserve l'état physique du groupe avant tout, garde son sang-froid par un humour sec.",
      },
      {
        id: "Hélène (46 ans · Boulangère)",
        rel_path: "02_Personnages/Helene.md",
        media_url: createCinemaPlaceholderSvg("Helene · Référence", "Personnage · fiche Bible", "#F59E0B"),
        ref_id: "REF_PERSO_Helene",
        content:
          "# Hélène — Boulangère (46 ans)\n\n## Apparence\nPull en laine épaisse encore marqué d'une trace blanche de farine sur la manche.\n\n## Tempérament\nMémoire fine des sons et des habitudes quotidiennes, repère vite les anomalies acoustiques.",
      },
      {
        id: "Thomas (48 ans · Terrassier)",
        rel_path: "02_Personnages/Thomas.md",
        media_url: createCinemaPlaceholderSvg("Thomas · Référence", "Personnage · fiche Bible", "#F59E0B"),
        ref_id: "REF_PERSO_Thomas",
        content:
          "# Thomas — Terrassier (48 ans)\n\n## Apparence\nCarrure massive, parka toile cirée sombre, bottes couvertes de mâchefer.\n\n## Tempérament\nLit le terrain et la composition du sol d'un coup d'œil.",
      },
      {
        id: "Catherine (47 ans · Cheffe de chantier)",
        rel_path: "02_Personnages/Catherine.md",
        media_url: createCinemaPlaceholderSvg("Catherine · Référence", "Personnage · fiche Bible", "#F59E0B"),
        ref_id: "REF_PERSO_Catherine",
        content:
          "# Catherine — Cheffe de chantier (47 ans)\n\n## Apparence\nGilet matelassé sombre, carnet technique imperméable.\n\n## Tempérament\nStructure la progression du groupe et mesure les distances.",
      },
      {
        id: "Étienne (53 ans · Archiviste)",
        rel_path: "02_Personnages/Etienne.md",
        media_url: createCinemaPlaceholderSvg("Etienne · Référence", "Personnage · fiche Bible", "#F59E0B"),
        ref_id: "REF_PERSO_Etienne",
        content:
          "# Étienne — Archiviste (53 ans)\n\n## Apparence\nLunettes rondes à monture d'écaille, manteau long beige grisé.\n\n## Tempérament\nDécrypte les marquages et numéros de série sur les isolateurs et relais.",
      },
    ],
    locations: [
      {
        id: "Plage de Galets Noirs",
        rel_path: "03_Lieux/PlageGaletsNoirs.md",
        media_url: createLandscapePlaceholderSvg("Plage de Galets Noirs · Référence", "Decor · fiche Bible", "#38BDF8"),
        ref_id: "REF_DECOR_PlageGaletsNoirs",
        content:
          "# Plage de Galets Noirs\n\n## Description\nGrève de basalte noir luisant sous une brume immobile. Des câbles coaxiaux vert-de-gris et du verre cathodique affleurent entre les pierres.",
      },
      {
        id: "Rivage & Poteau d'amarrage",
        rel_path: "03_Lieux/RivagePoteauBrume.md",
        media_url: createLandscapePlaceholderSvg("Rivage et Poteau · Référence", "Decor · fiche Bible", "#38BDF8"),
        ref_id: "REF_DECOR_RivagePoteauBrume",
        content:
          "# Rivage & Poteau d'amarrage\n\n## Description\nPoteau d'acier rongé par le sel marquant l'entrée d'une cuvette sans marée.",
      },
      {
        id: "Pente aux Isolateurs",
        rel_path: "03_Lieux/PenteIsolateurs.md",
        media_url: createLandscapePlaceholderSvg("Pente aux Isolateurs · Référence", "Decor · fiche Bible", "#38BDF8"),
        ref_id: "REF_DECOR_PenteIsolateurs",
        content:
          "# Pente aux Isolateurs\n\n## Description\nMontée de mâchefer jalonnée d'isolateurs en porcelaine fêlée menant vers les hauteurs brumeuses.",
      },
    ],
    elements: [
      {
        id: "Isolateur en porcelaine fêlée",
        rel_path: "05_Elements/IsolateurPorcelaine.md",
        media_url: createCinemaPlaceholderSvg(
          "Isolateur en porcelaine",
          "Élément · fiche Bible",
          "#A78BFA",
        ),
        ref_id: "REF_AUTRE_IsolateurPorcelaine",
        content:
          "# Isolateur en porcelaine fêlée\n\n## Apparence\nCloche de porcelaine blanche fendue par le sel, sertie sur un câble coaxial vert-de-gris.\n\n## Rôle dans l'univers\nBalise physique reliant les secteurs du territoire à travers la brume.",
      },
    ],
    visual_refs: {
      personnages: [
        "REF_PERSO_Marc.png",
        "REF_PERSO_Claire.png",
        "REF_PERSO_Helene.png",
        "REF_PERSO_Thomas.png",
        "REF_PERSO_Catherine.png",
        "REF_PERSO_Etienne.png",
      ],
      decors: [
        "REF_DECOR_PlageGaletsNoirs.png",
        "REF_DECOR_RivagePoteauBrume.png",
        "REF_DECOR_PenteIsolateurs.png",
      ],
      elements: ["REF_AUTRE_IsolateurPorcelaine.png"],
    },
    casting_voix: {
      REF_PERSO_Marc: { nom_voix: "Charon", genre: "homme", langue: "fr" },
      REF_PERSO_Claire: { nom_voix: "Aoede", genre: "femme", langue: "fr" },
      REF_PERSO_Helene: { nom_voix: "Kore", genre: "femme", langue: "fr" },
      REF_PERSO_Thomas: { nom_voix: "Fenrir", genre: "homme", langue: "fr" },
      REF_PERSO_Catherine: { nom_voix: "Leda", genre: "femme", langue: "fr" },
      REF_PERSO_Etienne: { nom_voix: "Orus", genre: "homme", langue: "fr" },
    },
    episodes_index: [
      {
        id: "Ep01",
        titre: "Le Réveil sur la Plage de Galets Noirs",
        statut: "PUBLIE",
      },
      {
        id: "Ep02",
        titre: "La Pente aux Isolateurs",
        statut: "PUBLIE",
      },
    ],
  },
  "draft-horloge-cendres": {
    project_id: "draft-horloge-cendres",
    read_only: true,
    bible_exists: false,
    bible_root: null,
    drive_mirror_root: null,
    mirror_sync: {
      status: "UNKNOWN",
      bible_exists: false,
      mirror_exists: false,
      hub_file_count: 0,
      mirror_file_count: 0,
      missing_in_mirror: [],
      extra_in_mirror: [],
      modified_files: [],
      checked_at: "2026-12-08T10:00:00+00:00",
    },
    schema: null,
    univers_docs: [],
    characters: [],
    locations: [],
    elements: [],
    visual_refs: { personnages: [], decors: [], elements: [] },
    casting_voix: {},
    episodes_index: [],
  },
  "brumes-sans-bible": {
    project_id: "brumes-sans-bible",
    read_only: true,
    bible_exists: false,
    bible_root: null,
    drive_mirror_root: null,
    mirror_sync: {
      status: "MISSING",
      bible_exists: false,
      mirror_exists: false,
      hub_file_count: 0,
      mirror_file_count: 0,
      missing_in_mirror: [],
      extra_in_mirror: [],
      modified_files: [],
      checked_at: "2026-12-12T10:00:00+00:00",
    },
    schema: null,
    univers_docs: [],
    characters: [],
    locations: [],
    elements: [],
    visual_refs: { personnages: [], decors: [], elements: [] },
    casting_voix: {},
    episodes_index: [],
  },
};

export const FIXTURE_PREFLIGHT: PreflightResponse = {
  checked_at: "2026-12-08T10:00:00+00:00",
  ffmpeg: {
    imageio_ffmpeg_ok: true,
    executable: "<FIXTURE>/ffmpeg",
    nvenc_ok: true,
    error: null,
  },
  latentsync: {
    detected: true,
    latentsync_dir: "<FIXTURE>/Tools/LatentSync",
    venv_python_exists: true,
    torch_version: "2.11.0+cu128",
    cuda_available: true,
    device_name: "NVIDIA GeForce RTX 5060 Ti",
    compute_capability: [12, 0],
    cuda_sm120_ok: true,
    error: null,
  },
  google_genai: {
    package_available: true,
    gemini_api_key_present: true,
  },
  paths: {
    studio_registry_ok: true,
    active_locks_ok: true,
    temp_media_root_ok: true,
    sfx_library_ok: true,
    sfx_family_count: 8,
    sfx_families: [
      "Ambiances",
      "Eau_et_Mer",
      "Vent_et_Meteo",
      "Pas",
      "Impacts_et_Objets",
      "Portes_et_Mecanismes",
      "Nature_et_Faune",
      "Cinematique",
    ],
    scripts_dir_ok: true,
  },
  bible_mirror_sync_ok: true,
};

export const FIXTURE_JOBS: JobsListResponse = {
  jobs: [
    {
      job_id: "job_fixture_running",
      action: "preflight",
      status: "RUNNING",
      resumable: false,
      cancellable: true,
      exit_code: null,
      created_at: "2026-12-08T09:59:45+00:00",
      started_at: "2026-12-08T09:59:46+00:00",
      finished_at: null,
      lines: ["Vérification de l'encodage matériel et de la bibliothèque sonore..."],
      next_line: 1,
      result: null,
      error: null,
      metadata: {},
    },
    {
      job_id: "job_fixture_interrupted",
      action: "lipsync",
      status: "INTERRUPTED",
      resumable: true,
      cancellable: false,
      exit_code: null,
      created_at: "2026-12-08T09:30:00+00:00",
      started_at: "2026-12-08T09:30:01+00:00",
      finished_at: "2026-12-08T09:35:00+00:00",
      lines: ["Tâche interrompue suite au redémarrage du poste local."],
      next_line: 1,
      result: null,
      error: null,
      metadata: {},
    },
    {
      job_id: "job_fixture_old_failed",
      action: "lipsync_local",
      kind: "lipsync_local",
      status: "FAILED",
      resumable: false,
      cancellable: false,
      exit_code: 1,
      created_at: "2026-12-08T08:00:00+00:00",
      started_at: "2026-12-08T08:00:02+00:00",
      finished_at: "2026-12-08T08:01:00+00:00",
      lines: ["Ancien échec d'une session précédente"],
      next_line: 1,
      result: null,
      error: "Ancien échec d'une session précédente",
      metadata: {
        plan_id: "SC01_PL04",
        clip_code: "C004",
      },
    },
    ...Array.from({ length: 19 }, (_, idx) => {
      const actions = [
        "lipsync_local",
        "ken_burns_2d",
        "render_preview",
        "render_final",
        "sync_mirror",
      ] as const;
      const action = actions[idx % actions.length]!;
      const ts = new Date(Date.UTC(2026, 11, 7, 23, 50 - idx, 0)).toISOString();
      return {
        job_id: `job_fixture_history_${String(idx + 1).padStart(2, "0")}`,
        action,
        kind: action,
        status: "SUCCEEDED" as const,
        resumable: false,
        cancellable: false,
        exit_code: 0,
        created_at: ts,
        started_at: ts,
        finished_at: ts,
        lines: [`Opération terminée (#${idx + 1}).`],
        next_line: 1,
        result: null,
        error: null,
        metadata: {},
      };
    }),
  ],
};

const HORLOGE_SYNOPSIS =
  "Dans une cité enfouie sous la cendre volcanique, l'horloger Élias ranime une tour arrêtée depuis sept hivers.";
const HORLOGE_RULES = [
  "Les mécanismes de la tour réagissent uniquement à la chaleur des lanternes à huile.",
  "Chaque heure sonnée dissipe temporairement la cendre dans le quartier bas.",
];
const HORLOGE_STYLE =
  "Gravure sombre — Laiton chaud, poussière de cendre fine et lueurs de lanterne";

export const FIXTURE_DRAFT_UNIVERSES: Record<string, DraftUniverse> = {
  horloge_cendres: {
    project_id: "draft-horloge-cendres",
    slug: "horloge_cendres",
    display_name: "L'Horloge des Cendres",
    synopsis: HORLOGE_SYNOPSIS,
    rules: HORLOGE_RULES,
    visual_style: HORLOGE_STYLE,
    default_ratio: "16:9",
    mode: "serie",
    mode_univers: "simplifie",
    universe_mode: "express",
    status: "En préparation",
    validated: false,
    validated_project_id: null,
    created_at: "2026-12-08T09:00:00+00:00",
    updated_at: "2026-12-08T09:45:00+00:00",
    draft_dir: "<FIXTURE>/Videos/_BROUILLONS_UNIVERS/horloge_cendres",
    moodboard: {
      active_version: 3,
      active_index: 2,
      total_versions: 3,
      active_media_url: createLandscapePlaceholderSvg(
        "L'Horloge des Cendres · Essai 3",
        "Gravure sombre · Tour du Grand Balancier",
        "#F59E0B",
      ),
      versions: [
        {
          version: 1,
          label: "Essai 1",
          filename: "v001_horloge_1.png",
          rel_path: "_versions/moodboard/primary/v001_horloge_1.png",
          sha256: "11111111111111111111111111111111",
          size_bytes: 2450,
          created_at: "2026-12-08T09:10:00+00:00",
          metadata: { aspect_ratio: "16:9", mock_ai: true },
          media_url: createLandscapePlaceholderSvg(
            "L'Horloge des Cendres · Essai 1",
            "Esquisse initiale sous la cendre",
            "#949494",
          ),
        },
        {
          version: 2,
          label: "Essai 2",
          filename: "v002_horloge_2.png",
          rel_path: "_versions/moodboard/primary/v002_horloge_2.png",
          sha256: "22222222222222222222222222222222",
          size_bytes: 2680,
          created_at: "2026-12-08T09:25:00+00:00",
          metadata: { aspect_ratio: "16:9", mock_ai: true },
          media_url: createLandscapePlaceholderSvg(
            "L'Horloge des Cendres · Essai 2",
            "Laiton oxydé et lueur de lanterne",
            "#38BDF8",
          ),
        },
        {
          version: 3,
          label: "Essai 3",
          filename: "v003_horloge_3.png",
          rel_path: "_versions/moodboard/primary/v003_horloge_3.png",
          sha256: "33333333333333333333333333333333",
          size_bytes: 2910,
          created_at: "2026-12-08T09:45:00+00:00",
          metadata: { aspect_ratio: "16:9", mock_ai: true },
          media_url: createLandscapePlaceholderSvg(
            "L'Horloge des Cendres · Essai 3",
            "Gravure sombre · Tour du Grand Balancier",
            "#F59E0B",
          ),
        },
      ],
    },
    concrete_impact: {
      tone_and_ambiance: HORLOGE_STYLE,
      imperative_rules_count: HORLOGE_RULES.length,
      imperative_rules: HORLOGE_RULES,
      synopsis_summary: HORLOGE_SYNOPSIS,
    },
  },
};

export const FIXTURE_EPISODE_IMPORTS: Record<string, EpisodeImportsListResponse> = {
  "chasse-brume": {
    project_id: "chasse-brume",
    configured: true,
    available: true,
    files: [
      {
        filename: "ep03-signal-du-mole.studio.json",
        rel_path: "ep03-signal-du-mole.studio.json",
        valid: true,
        validation_error: null,
        external_id: "ep03-signal-du-mole",
        numero: 3,
        titre: "Épisode 3 — Le Signal du Môle",
        exported_at: "2026-12-10T14:30:00+00:00",
        duree_cible_sec: 24,
        ratio_indicatif: "16:9",
        ratio_mismatch_warning:
          "Format indicatif du fichier (16:9) différent du format verrouillé du projet (9:16) : le format 9:16 est conservé.",
        warnings: [
          "Format indicatif du fichier (16:9) différent du format verrouillé du projet (9:16) : le format 9:16 est conservé.",
        ],
        already_imported: false,
        conflict_reason: null,
        scenes_count: 2,
        plans_count: 4,
        manual_draft_targets: [
          {
            entity_id: "veilleur",
            nom: "Le Veilleur",
            category: "personnage",
            ref_id: "REF_PERSO_LeVeilleur",
            source_rel_path: "references_brouillon/veilleur.png",
            target_dir: "00_BRIEF_ET_LORE/references",
            target_filename: "REF_PERSO_LeVeilleur.png",
            target_rel_path: "00_BRIEF_ET_LORE/references/REF_PERSO_LeVeilleur.png",
          },
          {
            entity_id: "fanal-cuivre",
            nom: "Fanal de cuivre",
            category: "element",
            ref_id: "REF_AUTRE_FanalCuivre",
            source_rel_path: "references_brouillon/fanal_cuivre.png",
            target_dir: "02_ASSETS_VISUELS/02a_REFERENCES",
            target_filename: "REF_AUTRE_FanalCuivre.png",
            target_rel_path: "02_ASSETS_VISUELS/02a_REFERENCES/REF_AUTRE_FanalCuivre.png",
          },
        ],
      },
    ],
    imports: [
      {
        filename: "ep03-signal-du-mole.studio.json",
        rel_path: "ep03-signal-du-mole.studio.json",
        valid: true,
        validation_error: null,
        external_id: "ep03-signal-du-mole",
        numero: 3,
        titre: "Épisode 3 — Le Signal du Môle",
        exported_at: "2026-12-10T14:30:00+00:00",
        duree_cible_sec: 24,
        ratio_indicatif: "16:9",
        ratio_mismatch_warning:
          "Format indicatif du fichier (16:9) différent du format verrouillé du projet (9:16) : le format 9:16 est conservé.",
        warnings: [
          "Format indicatif du fichier (16:9) différent du format verrouillé du projet (9:16) : le format 9:16 est conservé.",
        ],
        already_imported: false,
        conflict_reason: null,
        scenes_count: 2,
        plans_count: 4,
        manual_draft_targets: [
          {
            entity_id: "veilleur",
            nom: "Le Veilleur",
            category: "personnage",
            ref_id: "REF_PERSO_LeVeilleur",
            source_rel_path: "references_brouillon/veilleur.png",
            target_dir: "00_BRIEF_ET_LORE/references",
            target_filename: "REF_PERSO_LeVeilleur.png",
            target_rel_path: "00_BRIEF_ET_LORE/references/REF_PERSO_LeVeilleur.png",
          },
          {
            entity_id: "fanal-cuivre",
            nom: "Fanal de cuivre",
            category: "element",
            ref_id: "REF_AUTRE_FanalCuivre",
            source_rel_path: "references_brouillon/fanal_cuivre.png",
            target_dir: "02_ASSETS_VISUELS/02a_REFERENCES",
            target_filename: "REF_AUTRE_FanalCuivre.png",
            target_rel_path: "02_ASSETS_VISUELS/02a_REFERENCES/REF_AUTRE_FanalCuivre.png",
          },
        ],
      },
    ],
  },
};

export const FIXTURE_EPISODE_STORIES: Record<string, EpisodeStoryResponse> = {
  [EP01_ID]: {
    project_id: "chasse-brume",
    episode_id: EP01_ID,
    documents: {
      brief_technique: {
        filename: "brief_technique.md",
        rel_path: "00_BRIEF_ET_LORE/brief_technique.md",
        readonly: false,
        exists: true,
        total_versions: 2,
        content:
          "# Brief technique — Épisode 1\n\n- Format verrouillé : 9:16 Vertical\n- Cadence : 25 images/seconde\n- Durée cible : 1 min 35\n- Mode : Économie Pro avec synchro labiale locale sur les plans face caméra.",
      },
      lore_extrait: {
        filename: "lore_extrait.md",
        rel_path: "00_BRIEF_ET_LORE/lore_extrait.md",
        readonly: false,
        exists: true,
        total_versions: 1,
        content:
          "# Repères d'univers mobilisés\n\n- Territoire : Plage de galets noirs et câble coaxial vert-de-gris.\n- Personnages présents : Marc, Claire, Hélène, Thomas, Catherine, Étienne.\n- Règle d'or : aucun téléphone ni boussole ne fonctionne dans la brume.",
      },
      script_narratif: {
        filename: "script_narratif.md",
        rel_path: "00_BRIEF_ET_LORE/script_narratif.md",
        readonly: false,
        exists: true,
        total_versions: 3,
        content:
          "# Le Réveil sur la Plage de Galets Noirs\n\n## Scène 1 — Le rivage\nMarc ouvre les yeux sur les galets de basalte froid. Claire le rejoint près des câbles vert-de-gris.\n\nCLAIRE : « Dites-moi que vous êtes aussi paumé que moi. »\nMARC : « Marc, plombier. J'étais sous un évier quand l'eau a sifflé comme un vieux modem. »",
      },
      prompts_flow_music: {
        filename: "prompts_flow_music.md",
        rel_path: "00_BRIEF_ET_LORE/prompts_flow_music.md",
        readonly: false,
        exists: true,
        total_versions: 1,
        content:
          "# Intentions visuelles & musique\n\n- Aquarelle et gouache minérale, brume froide et éclats ambrés.\n- Musique : piano feutré, cordes graves retenues, aucun rythme percussif brutal.",
      },
    },
    readonly_artefacts: [
      "BATCH_GENERATION_FLOW.md",
      "QC_REPORT.md",
      "ADR_PLAN_DE_REVUE.md",
      "charte_graphique.md",
    ],
  },
  [EP02_ID]: {
    project_id: "chasse-brume",
    episode_id: EP02_ID,
    documents: {
      brief_technique: {
        filename: "brief_technique.md",
        rel_path: "00_BRIEF_ET_LORE/brief_technique.md",
        readonly: false,
        exists: true,
        total_versions: 1,
        content: "# Brief technique — Épisode 2\n\n- Format verrouillé : 9:16 Vertical",
      },
      lore_extrait: {
        filename: "lore_extrait.md",
        rel_path: "00_BRIEF_ET_LORE/lore_extrait.md",
        readonly: false,
        exists: true,
        total_versions: 1,
        content: "# Repères d'univers — La Pente aux Isolateurs",
      },
      script_narratif: {
        filename: "script_narratif.md",
        rel_path: "00_BRIEF_ET_LORE/script_narratif.md",
        readonly: false,
        exists: true,
        total_versions: 1,
        content: "# Script narratif — Épisode 2\n\nAscension le long de la ligne d'isolateurs.",
      },
      prompts_flow_music: {
        filename: "prompts_flow_music.md",
        rel_path: "00_BRIEF_ET_LORE/prompts_flow_music.md",
        readonly: false,
        exists: true,
        total_versions: 1,
        content: "# Intentions musicales — Épisode 2\n\nNappe grave et bourdonnement souterrain.",
      },
    },
    readonly_artefacts: [
      "BATCH_GENERATION_FLOW.md",
      "QC_REPORT.md",
      "ADR_PLAN_DE_REVUE.md",
      "charte_graphique.md",
    ],
  },
  [EP_NO_BIBLE_ID]: {
    project_id: "brumes-sans-bible",
    episode_id: EP_NO_BIBLE_ID,
    documents: {
      brief_technique: {
        filename: "brief_technique.md",
        rel_path: "00_BRIEF_ET_LORE/brief_technique.md",
        readonly: false,
        exists: true,
        total_versions: 1,
        content: "# Brief technique — La Jetée Nord\n\nBrouillon libre avant officialisation de la Bible.",
      },
      lore_extrait: {
        filename: "lore_extrait.md",
        rel_path: "00_BRIEF_ET_LORE/lore_extrait.md",
        readonly: false,
        exists: true,
        total_versions: 1,
        content: "# Repères provisoires\n\nJetée battue par les vents.",
      },
      script_narratif: {
        filename: "script_narratif.md",
        rel_path: "00_BRIEF_ET_LORE/script_narratif.md",
        readonly: false,
        exists: true,
        total_versions: 1,
        content: "# Récit brouillon\n\nUne silhouette avance sur la jetée.",
      },
      prompts_flow_music: {
        filename: "prompts_flow_music.md",
        rel_path: "00_BRIEF_ET_LORE/prompts_flow_music.md",
        readonly: false,
        exists: true,
        total_versions: 1,
        content: "# Intentions visuelles\n\nBrume marine et cuivre oxydé.",
      },
    },
    readonly_artefacts: [
      "BATCH_GENERATION_FLOW.md",
      "QC_REPORT.md",
      "ADR_PLAN_DE_REVUE.md",
      "charte_graphique.md",
    ],
  },
};

export const FIXTURE_EPISODE_INSPIRATIONS: Record<string, InspirationImageItem[]> = {
  [EP01_ID]: [
    {
      id: "insp_fixture_silhouette_01",
      filename: "silhouette_cire_marin.png",
      role: "silhouette",
      note_fr: "Coupe du ciré long et capuche sous la pluie côtière.",
      entity_refs: ["REF_PERSO_VeilleurMole"],
      source: "import",
      sha256: "insp01aaabbb",
      rel_path: "00_BRIEF_ET_LORE/images_inspiration/silhouette_cire_marin.png",
      media_url: createFixtureImageBlobUrl(
        "insp_fixture_silhouette_01",
        "Guide Silhouette",
        "Ciré marin long",
        "#38BDF8",
      ),
      exists: true,
    },
    {
      id: "insp_fixture_ambiance_02",
      filename: "ambiance_brume_ambee.jpg",
      role: "ambiance",
      note_fr: "Halo ambré de lanterne dans une brume épaisse.",
      entity_refs: [],
      source: "upload",
      sha256: "insp02cccddd",
      rel_path: "00_BRIEF_ET_LORE/images_inspiration/ambiance_brume_ambee.jpg",
      media_url: createFixtureImageBlobUrl(
        "insp_fixture_ambiance_02",
        "Guide Ambiance",
        "Halo ambré dans la brume",
        "#F59E0B",
      ),
      exists: true,
    },
  ],
};

export const FIXTURE_EPISODE_REFERENCES: Record<string, EpisodeReference[]> = {
  [EP01_ID]: [
    {
      ref_id: "REF_PERSO_Marc",
      ref_type: "PERSO",
      nom_lisible: "Marc",
      category: "personnage",
      description_fr: "Marc, 44 ans, visage sobre, veste bleu pétrole humide.",
      inspiration_ids: [],
      status: "ready",
      is_missing: false,
      rel_path: "00_BRIEF_ET_LORE/references/REF_PERSO_Marc.png",
      media_url: createCinemaPlaceholderSvg("Marc · Référence", "Veste bleu pétrole usée", "#34D399"),
      source: "bible",
      validated: true,
      active_version: 2,
      active_index: 1,
      total_versions: 2,
      sha256: "aaaa1111bbbb2222cccc3333dddd4444",
      versions: [
        {
          version: 1,
          label: "Essai 1",
          filename: "v001_marc.png",
          rel_path: "_versions/references/REF_PERSO_Marc/v001_marc.png",
          sha256: "aaaa1111bbbb2222cccc3333dddd0001",
          size_bytes: 14200,
          created_at: "2026-11-24T14:00:00+00:00",
          metadata: {
            ref_id: "REF_PERSO_Marc",
            description_fr: "Marc, 44 ans, plombier, veste de travail bleu pétrole.",
          },
          media_url: createCinemaPlaceholderSvg("Marc · Essai 1", "Première esquisse", "#949494"),
        },
        {
          version: 2,
          label: "Essai 2",
          filename: "v002_marc.png",
          rel_path: "_versions/references/REF_PERSO_Marc/v002_marc.png",
          sha256: "aaaa1111bbbb2222cccc3333dddd4444",
          size_bytes: 15800,
          created_at: "2026-11-24T14:15:00+00:00",
          metadata: {
            ref_id: "REF_PERSO_Marc",
            description_fr: "Marc, 44 ans, visage sobre, veste bleu pétrole humide.",
          },
          media_url: createCinemaPlaceholderSvg("Marc · Essai 2", "Veste bleu pétrole usée", "#34D399"),
        },
      ],
    },
    {
      ref_id: "REF_DECOR_PlageGaletsNoirs",
      ref_type: "DECOR",
      nom_lisible: "Plage Galets Noirs",
      category: "decor",
      description_fr: "Grève de basalte noir sous une brume grise épaisse.",
      inspiration_ids: [],
      status: "ready",
      is_missing: false,
      rel_path: "00_BRIEF_ET_LORE/references/REF_DECOR_PlageGaletsNoirs.png",
      media_url: createCinemaPlaceholderSvg(
        "Plage de galets noirs",
        "Basalte sombre et brume immobile",
        "#38BDF8",
      ),
      source: "episode",
      validated: false,
      active_version: 1,
      active_index: 0,
      total_versions: 1,
      sha256: "eeee5555ffff6666aaaa7777bbbb8888",
      versions: [
        {
          version: 1,
          label: "Essai 1",
          filename: "v001_plage.png",
          rel_path: "_versions/references/REF_DECOR_PlageGaletsNoirs/v001_plage.png",
          sha256: "eeee5555ffff6666aaaa7777bbbb8888",
          size_bytes: 16400,
          created_at: "2026-11-24T14:30:00+00:00",
          metadata: {
            ref_id: "REF_DECOR_PlageGaletsNoirs",
            description_fr: "Grève de basalte noir sous une brume grise épaisse.",
          },
          media_url: createCinemaPlaceholderSvg(
            "Plage de galets noirs",
            "Basalte sombre et brume immobile",
            "#38BDF8",
          ),
        },
      ],
    },
    {
      ref_id: "REF_AUTRE_IsolateurPorcelaine",
      ref_type: "AUTRE",
      nom_lisible: "Isolateur Porcelaine",
      category: "element",
      description_fr: "Isolateur en porcelaine blanche fêlée serti sur câble vert-de-gris.",
      inspiration_ids: [],
      status: "ready",
      is_missing: false,
      rel_path: "02_ASSETS_VISUELS/02a_REFERENCES/REF_AUTRE_IsolateurPorcelaine.png",
      media_url: createCinemaPlaceholderSvg(
        "Isolateur en porcelaine",
        "Élément canonique Bible",
        "#34D399",
      ),
      source: "bible",
      validated: true,
      active_version: 1,
      active_index: 0,
      total_versions: 1,
      sha256: "cccc9999dddd0000eeee1111ffff2222",
      versions: [
        {
          version: 1,
          label: "Essai 1",
          filename: "v001_isolateur.png",
          rel_path: "_versions/references/REF_AUTRE_IsolateurPorcelaine/v001_isolateur.png",
          sha256: "cccc9999dddd0000eeee1111ffff2222",
          size_bytes: 12100,
          created_at: "2026-11-24T14:40:00+00:00",
          metadata: {
            ref_id: "REF_AUTRE_IsolateurPorcelaine",
            description_fr: "Isolateur en porcelaine blanche fêlée serti sur câble vert-de-gris.",
          },
          media_url: createCinemaPlaceholderSvg(
            "Isolateur en porcelaine",
            "Élément canonique Bible",
            "#34D399",
          ),
        },
      ],
    },
    {
      ref_id: "REF_AUTRE_CarnetMarine",
      ref_type: "AUTRE",
      nom_lisible: "Carnet Marine",
      category: "element",
      description_fr: "Carnet ouvert sur un croquis de câble coaxial.",
      inspiration_ids: [],
      status: "ready",
      is_missing: false,
      rel_path: "02_ASSETS_VISUELS/02a_REFERENCES/REF_AUTRE_CarnetMarine.png",
      media_url: createCinemaPlaceholderSvg(
        "Carnet de marine · Essai 2",
        "Cuir mouillé et pages quadrillées",
        "#A78BFA",
      ),
      source: "episode",
      validated: false,
      active_version: 2,
      active_index: 1,
      total_versions: 2,
      sha256: "bbbb2222cccc3333dddd4444eeee5555",
      versions: [
        {
          version: 1,
          label: "Essai 1",
          filename: "v001_carnet.png",
          rel_path: "_versions/references/REF_AUTRE_CarnetMarine/v001_carnet.png",
          sha256: "bbbb2222cccc3333dddd4444eeee0001",
          size_bytes: 11800,
          created_at: "2026-11-24T15:00:00+00:00",
          metadata: {
            ref_id: "REF_AUTRE_CarnetMarine",
            description_fr: "Carnet imperméable fermé par un élastique noir.",
          },
          media_url: createCinemaPlaceholderSvg(
            "Carnet de marine · Essai 1",
            "Couverture fermée",
            "#949494",
          ),
        },
        {
          version: 2,
          label: "Essai 2",
          filename: "v002_carnet.png",
          rel_path: "_versions/references/REF_AUTRE_CarnetMarine/v002_carnet.png",
          sha256: "bbbb2222cccc3333dddd4444eeee5555",
          size_bytes: 13200,
          created_at: "2026-11-24T15:10:00+00:00",
          metadata: {
            ref_id: "REF_AUTRE_CarnetMarine",
            description_fr: "Carnet ouvert sur un croquis de câble coaxial.",
          },
          media_url: createCinemaPlaceholderSvg(
            "Carnet de marine · Essai 2",
            "Cuir mouillé et pages quadrillées",
            "#A78BFA",
          ),
        },
      ],
    },
    {
      ref_id: "REF_PERSO_VeilleurMole",
      ref_type: "PERSO",
      nom_lisible: "Veilleur du Môle",
      category: "personnage",
      description_fr: "Silhouette en ciré sombre tenant une lanterne en laiton sur le môle.",
      inspiration_ids: [],
      status: "to_generate",
      is_missing: true,
      rel_path: null,
      media_url: null,
      source: "episode",
      has_bible_canonical: false,
      active_is_bible_canonical: false,
      validated: false,
      active_version: 0,
      active_index: 0,
      total_versions: 0,
      sha256: null,
      versions: [],
    },
  ],
};

export function compileFixtureFrToEn(
  textFr: string,
  styleContext = "",
  target = "image",
): CompileFrToEnResponse {
  const glossary: Array<[RegExp, string]> = [
    [/lanterne/gi, "warm glowing brass lantern"],
    [/brume/gi, "dense drifting sea mist"],
    [/plage de galets noirs/gi, "black pebble beach"],
    [/gardien/gi, "solitary keeper"],
    [/phare/gi, "weathered coastal lighthouse"],
    [/horloge|balancier/gi, "monumental rusted clockwork pendulum"],
    [/cendre/gi, "fine volcanic ash"],
    [/isolateur/gi, "cracked porcelain insulator"],
  ];
  let translated = textFr.trim();
  for (const [pattern, replacement] of glossary) {
    translated = translated.replace(pattern, replacement);
  }
  const stylePart = styleContext.trim() || "cinematic atmospheric realism";
  const framing =
    target === "video"
      ? "slow measured camera movement, no music, no dialogue"
      : "cinematic framing, coherent material textures, no text overlay";
  return {
    prompt_en: `${translated}, visual style: ${stylePart}, ${framing}`,
    text_fr: textFr,
    style_context: stylePart,
    target,
    provider: "fixture",
    model: "fixture-deterministic",
    mock_ai: true,
    used_fallback: true,
    warning: "Traduction IA indisponible — texte de secours utilisé",
  };
}

export const FIXTURE_EPISODE_VARIANTS: Record<string, EpisodeReferenceVariant[]> = {
  [EP01_ID]: [
    {
      ref_id: "REF_PERSO_Claire__tenue_pluie",
      base_ref_id: "REF_PERSO_Claire",
      entity_type: "personnage",
      entity_slug: "Claire",
      character_name: "Claire",
      label: "Claire — tenue pluie",
      variant_label: "tenue pluie",
      variant: "tenue_pluie",
      filename: "REF_PERSO_Claire__tenue_pluie.png",
      rel_path: "02_ASSETS_VISUELS/02a_REFERENCES/REF_PERSO_Claire__tenue_pluie.png",
      media_url: createCinemaPlaceholderSvg(
        "Claire · tenue_pluie",
        "Variante épisode (ciré sombre humide)",
        "#A78BFA",
      ),
      sha256: "fixture-variant-claire-tenue-pluie-v1",
      active_version: 1,
      total_versions: 1,
      versions: [
        {
          version: 1,
          label: "Variante tenue_pluie",
          filename: "v001_claire_tenue_pluie.png",
          rel_path: "_versions/references/REF_PERSO_Claire__tenue_pluie/v001.png",
          sha256: "fixture-variant-claire-tenue-pluie-v1",
          size_bytes: 14600,
          created_at: "2026-12-08T09:15:00+00:00",
          metadata: {
            entity_type: "personnage",
            character_name: "Claire",
            variant: "tenue_pluie",
            description_fr: "Claire en ciré de pluie sombre éclaboussé d'embruns.",
            mock_ai: true,
          },
          media_url: createCinemaPlaceholderSvg(
            "Claire · tenue_pluie",
            "Variante épisode (ciré sombre humide)",
            "#A78BFA",
          ),
        },
      ],
    },
    {
      ref_id: "REF_DECOR_PlageGaletsNoirs__nuit_brumeuse",
      base_ref_id: "REF_DECOR_PlageGaletsNoirs",
      entity_type: "lieu",
      entity_slug: "PlageGaletsNoirs",
      character_name: "PlageGaletsNoirs",
      label: "Plage Galets Noirs — nuit brumeuse",
      variant_label: "nuit brumeuse",
      variant: "nuit_brumeuse",
      filename: "REF_DECOR_PlageGaletsNoirs__nuit_brumeuse.png",
      rel_path: "02_ASSETS_VISUELS/02a_REFERENCES/REF_DECOR_PlageGaletsNoirs__nuit_brumeuse.png",
      media_url: createCinemaPlaceholderSvg(
        "Plage · nuit brumeuse",
        "Variante de lieu (épisode)",
        "#38BDF8",
      ),
      sha256: "fixture-variant-plage-nuit-v1",
      active_version: 1,
      total_versions: 1,
      versions: [
        {
          version: 1,
          label: "Variante nuit_brumeuse",
          filename: "v001_plage_nuit.png",
          rel_path: "_versions/references/REF_DECOR_PlageGaletsNoirs__nuit_brumeuse/v001.png",
          sha256: "fixture-variant-plage-nuit-v1",
          size_bytes: 14200,
          created_at: "2026-12-08T09:20:00+00:00",
          metadata: {
            entity_type: "lieu",
            character_name: "PlageGaletsNoirs",
            variant: "nuit_brumeuse",
            description_fr: "Plage de galets noirs sous un éclairage nocturne diffus.",
            mock_ai: true,
          },
          media_url: createCinemaPlaceholderSvg(
            "Plage · nuit brumeuse",
            "Variante de lieu (épisode)",
            "#38BDF8",
          ),
        },
      ],
    },
    {
      ref_id: "REF_AUTRE_IsolateurPorcelaine__fissure",
      base_ref_id: "REF_AUTRE_IsolateurPorcelaine",
      entity_type: "element",
      entity_slug: "IsolateurPorcelaine",
      character_name: "IsolateurPorcelaine",
      label: "Isolateur Porcelaine — fissuré",
      variant_label: "fissuré",
      variant: "fissure",
      filename: "REF_AUTRE_IsolateurPorcelaine__fissure.png",
      rel_path: "02_ASSETS_VISUELS/02a_REFERENCES/REF_AUTRE_IsolateurPorcelaine__fissure.png",
      media_url: createCinemaPlaceholderSvg(
        "Isolateur · fissuré",
        "Variante d'élément (épisode)",
        "#34D399",
      ),
      sha256: "fixture-variant-isolateur-fissure-v1",
      active_version: 1,
      total_versions: 1,
      versions: [
        {
          version: 1,
          label: "Variante fissure",
          filename: "v001_isolateur_fissure.png",
          rel_path: "_versions/references/REF_AUTRE_IsolateurPorcelaine__fissure/v001.png",
          sha256: "fixture-variant-isolateur-fissure-v1",
          size_bytes: 12900,
          created_at: "2026-12-08T09:25:00+00:00",
          metadata: {
            entity_type: "element",
            character_name: "IsolateurPorcelaine",
            variant: "fissure",
            description_fr: "Isolateur fêlé laissant suinter une lueur ambrée.",
            mock_ai: true,
          },
          media_url: createCinemaPlaceholderSvg(
            "Isolateur · fissuré",
            "Variante d'élément (épisode)",
            "#34D399",
          ),
        },
      ],
    },
  ],
};

export const FIXTURE_FLOW_INBOX: FlowInboxResponse = {
  inbox_dir: "<FIXTURE>/Downloads",
  exists: true,
  count: 3,
  limit: 20,
  items: [
    {
      filename: "C005_SC01_PL05_flow_v2.mp4",
      size_bytes: 2480120,
      modified_at: "2026-12-08T10:15:00+00:00",
      duration_sec: 6.0,
      has_audio: false,
      width: 1080,
      height: 1920,
      fps: 25,
      suggested_clip_code: "C005",
      suggested_plan_id: "SC01_PL05",
      suggested_clip: "C005",
    },
    {
      filename: "C001_Marc_galets_brume_flow.mp4",
      size_bytes: 2150400,
      modified_at: "2026-12-08T09:50:00+00:00",
      duration_sec: 6.0,
      has_audio: false,
      width: 1080,
      height: 1920,
      fps: 25,
      suggested_clip_code: "C001",
      suggested_plan_id: null,
      suggested_clip: "C001",
    },
    {
      filename: "flow_export_rivage_brume.mp4",
      size_bytes: 1945000,
      modified_at: "2026-12-08T09:20:00+00:00",
      duration_sec: 5.0,
      has_audio: false,
      width: 1080,
      height: 1920,
      fps: 25,
      suggested_clip_code: null,
      suggested_plan_id: null,
      suggested_clip: null,
    },
  ],
};

export function buildFixtureFlowCard(
  plan: EpisodePlan,
  projectId: string,
  episodeId: string,
  aspectRatio = "9:16",
  extras?: {
    episodeReferences?: EpisodeReference[];
    episodeVariants?: EpisodeReferenceVariant[];
    episodeInspirations?: InspirationImageItem[];
    allPlans?: EpisodePlan[];
  },
): FlowCardResponse {
  const rawDur =
    plan.palier_flow_sec ??
    plan.duree_cible_sec ??
    plan.duree_estimee_sec ??
    4;
  const targetDurationSec = Math.max(3, Math.min(15, Math.ceil(rawDur)));
  const basePrompt =
    (plan.prompt_video_en || plan.prompt_image_en || "").trim() ||
    compileFixtureFrToEn(plan.description_fr || plan.description_visuelle, "", "video").prompt_en;
  const cleaned = basePrompt.replace(/\s+/g, " ").trim().replace(/\.$/, "");
  const cleanLabel = (raw: string) =>
    raw
      .replace(/^REF_(PERSO|DECOR|AUTRE)_/i, "")
      .replace(/__/g, " — ")
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/_/g, " ")
      .trim();
  const entrees = plan.entrees_en_cours_de_plan ?? [];
  const extraRefs = plan.flow_extra_reference_ids ?? [];
  const extraInsps = plan.flow_extra_inspiration_ids ?? [];
  const activePlans = (extras?.allPlans ?? []).filter((p) => !p.is_cut);
  const currentIdx = activePlans.findIndex((p) => p.plan_id === plan.plan_id);
  const nextPlan = currentIdx >= 0 && currentIdx + 1 < activePlans.length
    ? activePlans[currentIdx + 1]
    : null;
  const hasDedicatedEndKeyframe = Boolean(
    plan.has_end_keyframe && plan.end_keyframe_media_url,
  );
  const nextHasValidatedKeyframe = Boolean(
    nextPlan &&
      nextPlan.has_keyframe &&
      nextPlan.keyframe_media_url &&
      nextPlan.keyframe_validated !== false,
  );
  const endFrameAvailable = Boolean(nextPlan && nextHasValidatedKeyframe);
  const endFrameSource: "clip_end_keyframe" | "next_clip_keyframe" | null =
    hasDedicatedEndKeyframe
      ? "clip_end_keyframe"
      : plan.use_next_clip_end_frame && endFrameAvailable
        ? "next_clip_keyframe"
        : null;
  const endFrameActive = endFrameSource !== null;
  const endFrameGuardReasonFr = hasDedicatedEndKeyframe
    ? "Une image de fin dédiée est définie sur ce clip : elle est utilisée en priorité."
    : !nextPlan
      ? "Dernier clip de l'épisode : aucun clip suivant pour l'image de fin."
      : !nextHasValidatedKeyframe
        ? "Le clip suivant n'a pas encore d'image clé validée : option image de fin désactivée."
        : null;
  const refById = new Map((extras?.episodeReferences ?? []).map((r) => [r.ref_id, r]));
  const varById = new Map((extras?.episodeVariants ?? []).map((v) => [v.ref_id, v]));
  const inspById = new Map((extras?.episodeInspirations ?? []).map((i) => [i.id, i]));
  const flowAttachments: FlowAttachmentItem[] = [];
  if (plan.has_keyframe && plan.keyframe_media_url) {
    flowAttachments.push({
      index: 1,
      kind: "keyframe",
      id: plan.clip_code,
      label: `Image clé de départ (${plan.clip_code})`,
      media_url: plan.keyframe_media_url,
    });
  }
  if (hasDedicatedEndKeyframe && plan.end_keyframe_media_url) {
    flowAttachments.push({
      index: flowAttachments.length + 1,
      kind: "end_frame",
      id: plan.plan_id,
      label: `Image de fin du clip (${plan.clip_code})`,
      media_url: plan.end_keyframe_media_url,
    });
  } else if (endFrameSource === "next_clip_keyframe" && nextPlan) {
    flowAttachments.push({
      index: flowAttachments.length + 1,
      kind: "end_frame",
      id: nextPlan.plan_id,
      label: `Image clé du clip suivant (${nextPlan.clip_code})`,
      media_url: nextPlan.keyframe_media_url,
    });
  }
  for (const ent of entrees) {
    flowAttachments.push({
      index: flowAttachments.length + 1,
      kind: "entree_en_cours",
      id: ent.ref_id || ent.entite_id || "",
      label: cleanLabel(ent.label || ent.ref_id || ent.entite_id || "Entrée"),
      media_url: ent.media_url ?? null,
    });
  }
  for (const rid of extraRefs) {
    const matchedRef = refById.get(rid);
    const matchedVar = varById.get(rid);
    flowAttachments.push({
      index: flowAttachments.length + 1,
      kind: matchedVar ? "variante" : "reference_supplementaire",
      id: rid,
      label:
        matchedVar?.label ||
        matchedRef?.nom_lisible ||
        cleanLabel(rid),
      media_url: matchedVar?.media_url ?? matchedRef?.media_url ?? null,
    });
  }
  for (const iid of extraInsps) {
    const matchedInsp = inspById.get(iid);
    flowAttachments.push({
      index: flowAttachments.length + 1,
      kind: "inspiration",
      id: iid,
      label: matchedInsp?.note_fr || matchedInsp?.filename || iid,
      media_url: matchedInsp?.media_url ?? null,
    });
  }
  const mappingParts = flowAttachments.map(
    (att) => `Image ${att.index} = ${att.label}`,
  );
  const mappingPrefix =
    mappingParts.length > 0
      ? `Reference image mapping (strict order): ${mappingParts.join(", ")}. `
      : "";
  const promptEn = `${mappingPrefix}${cleaned}. Duration: ${targetDurationSec}s (${targetDurationSec} seconds), aspect ratio ${aspectRatio}. No music, no dialogue, no speech.`;
  const needsMultiRef = entrees.length > 0 || extraRefs.length > 0 || extraInsps.length > 0;
  const flowMode: FlowCardResponse["flow_mode"] = needsMultiRef
    ? "ingredients_to_video"
    : "frames_to_video";
  const lintWarnings: FlowPromptLintWarning[] = [];
  const hollowMatch = basePrompt.match(/\b(cinematic|epic|stunning|amazing|gorgeous|hyper-realistic|photorealistic|masterpiece)\b/gi);
  if (hollowMatch && hollowMatch.length > 0) {
    const uniqueHollow = Array.from(new Set(hollowMatch.map((w) => w.toLowerCase())));
    lintWarnings.push({
      code: "HOLLOW_ADJECTIVES",
      severity: "warning",
      message_fr: `Adjectifs trop vagues détectés (${uniqueHollow.join(", ")}) : privilégiez des détails visuels ou gestuels concrets.`,
    });
  }
  const kfValidated = plan.keyframe_validated ?? Boolean(plan.has_keyframe);
  const validatedKfVerId = kfValidated
    ? (plan.validated_keyframe_version_id ?? plan.versions?.keyframe?.validated_version_id ?? "v1")
    : null;
  return {
    project_id: projectId,
    episode_id: episodeId,
    clip_code: plan.clip_code,
    plan_id: plan.plan_id,
    suggested_filename: `${plan.clip_code}_${plan.plan_id}_flow.mp4`,
    target_duration_sec: targetDurationSec,
    aspect_ratio: aspectRatio,
    prompt_en: promptEn,
    flow_prompt_en: promptEn,
    flow_mode: flowMode,
    use_next_clip_end_frame: Boolean(plan.use_next_clip_end_frame),
    end_frame_source: endFrameSource,
    has_end_keyframe: hasDedicatedEndKeyframe,
    end_frame_available: endFrameAvailable,
    end_frame_active: endFrameActive,
    end_frame_plan_id: hasDedicatedEndKeyframe ? plan.plan_id : (nextPlan?.plan_id ?? null),
    end_frame_clip_code: hasDedicatedEndKeyframe ? plan.clip_code : (nextPlan?.clip_code ?? null),
    end_frame_url: hasDedicatedEndKeyframe
      ? (plan.end_keyframe_media_url ?? null)
      : endFrameAvailable && nextPlan
        ? nextPlan.keyframe_media_url
        : null,
    end_frame_guard_reason_fr: endFrameGuardReasonFr,
    lint_warnings: lintWarnings,
    keyframe_rel_path: plan.keyframe_rel_path,
    keyframe_url: plan.keyframe_media_url ?? null,
    keyframe_exists: plan.has_keyframe,
    keyframe_validated: kfValidated,
    validated_keyframe_version_id: validatedKfVerId,
    niveau_fabrication: plan.niveau_fabrication,
    cadrage_lip_sync: plan.cadrage_lip_sync,
    visage_locuteur_degage: plan.visage_locuteur_degage ?? null,
    raccord_plan_precedent: plan.raccord_plan_precedent ?? "coupe_franche",
    needs_previous_last_frame: plan.raccord_plan_precedent === "continuer_derniere_image",
    needs_multi_ref_flow: needsMultiRef,
    entrees_en_cours_de_plan: entrees,
    flow_extra_reference_ids: extraRefs,
    flow_extra_inspiration_ids: extraInsps,
    extra_reference_ids: extraRefs,
    extra_inspiration_ids: extraInsps,
    flow_attachments: flowAttachments,
  };
}

export const FIXTURE_FILM_STATES: Record<string, FilmStateResponse> = {
  [EP01_ID]: {
    project_id: "chasse-brume",
    episode_id: EP01_ID,
    ratio_image: "9:16",
    fps: 25,
    audio_sample_rate_hz: 48000,
    latest_final_rel_path: `04_RUSHS_PRETS_FLOW/${EP01_ID}_FINAL_V2.mp4`,
    latest_final_media_url: null,
    renders: [
      {
        version_label: "V2",
        version_number: 2,
        filename: `${EP01_ID}_FINAL_V2.mp4`,
        rel_path: `04_RUSHS_PRETS_FLOW/${EP01_ID}_FINAL_V2.mp4`,
        media_url: "",
        size_bytes: 18420000,
        is_latest: true,
        drive_web_view_link: "https://drive.google.com/file/d/fixture-ep01-v2/view",
      },
      {
        version_label: "V1",
        version_number: 1,
        filename: `${EP01_ID}_FINAL_V1.mp4`,
        rel_path: `04_RUSHS_PRETS_FLOW/${EP01_ID}_FINAL_V1.mp4`,
        media_url: "",
        size_bytes: 17910000,
        is_latest: false,
      },
    ],
    preview: {
      filename: `${EP01_ID}_APERCU.mp4`,
      rel_path: `04_RUSHS_PRETS_FLOW/${EP01_ID}_APERCU.mp4`,
      media_url: "",
      size_bytes: 4820000,
    },
    scene_previews: [
      {
        scene_id: "SC02",
        filename: `${EP01_ID}_APERCU_SC02.mp4`,
        rel_path: `04_RUSHS_PRETS_FLOW/scenes_previews/${EP01_ID}_APERCU_SC02.mp4`,
        media_url: "",
        size_bytes: 2140000,
      },
    ],
    blocking_lipsync_clips: [
      {
        clip_code: "C012",
        plan_id: "SC02_PL05b",
        scene_id: "SC02",
        reasons: ["stale_lipsync"],
        missing_lipsync: false,
        stale_rush: false,
        message_fr: "C012 (SC02_PL05b) : synchronisation du visage obsolète à régénérer.",
      },
    ],
    can_render_final: false,
    can_render_preview: true,
    qc_diagnostic: {
      is_blocking: false,
      qc_local_only: true,
      visual_ai_review_enabled: false,
      present: true,
      rel_path: "05b_LIPSYNC_PRETS/qc_lipsync_report.json",
      item_count: 1,
      warning_count: 1,
      items: [
        {
          plan_id: "SC02_PL05b",
          verdict: "FAIL_VOICE_NO_LIP_MOTION",
        },
      ],
      mouth_alerts: [
        {
          plan_id: "SC02_PL05b",
          clip_code: "C012",
          verdict: "FAIL_VOICE_NO_LIP_MOTION",
          blocking: false,
          message_fr: "Mouvement labial discret à vérifier à l'œil sur le clip C012.",
        },
      ],
      mouth_alert_count: 1,
      luminance_warnings: [
        {
          code: "WARN_DECOR_LUMINANCE_JUMP",
          severity: "warning",
          blocking: false,
          decor_id: "Plage Galets Noirs",
          prev_clip_code: "C009",
          clip_code: "C010",
          scene_id: "SC02",
          timecode_sec: 42,
          timecode_label: "00:42",
          delta_luma: 41.2,
          hist_distance: 0.51,
          message_fr: "Écart de luminosité remarqué entre les plans C009 et C010 sur le décor Plage Galets Noirs.",
        },
      ],
      luminance_warning_count: 1,
      contact_sheet: {
        present: true,
        rel_path: "04_RUSHS_PRETS_FLOW/QC_TIMELINE_CHECK.png",
        media_url: "",
      },
      note_fr: "Diagnostic informatif uniquement (100 % local) : ne bloque jamais la création du film final.",
    },
    inter_scene_warnings: [
      {
        code: "WARN_INTER_SCENE_AUDIO_TAIL",
        severity: "warning",
        blocking: false,
        scene_id: "SC02",
        from_scene_id: "SC01",
        to_scene_id: "SC02",
        clip_code: "C007",
        timecode_sec: 27.5,
        timecode_label: "00:27",
        message_fr: "Léger chevauchement audio entre la scène 1 et la scène 2.",
      },
    ],
    inter_scene_warnings_non_blocking: true,
    animatic_preview_summary: {
      animatic_clips_count: 0,
      animatic_clip_codes: [],
      missing_both_clip_codes: [],
    },
    scenes_cache: {
      cache_dir_rel: "04_RUSHS_PRETS_FLOW/scenes_cache",
      exists: true,
      cached_scene_count: 3,
      total_bytes: 18450000,
      cached_scenes: [
        {
          scene_id: "SC01",
          filename: "SC01_cache.mp4",
          rel_path: "04_RUSHS_PRETS_FLOW/scenes_cache/SC01_cache.mp4",
          size_bytes: 5920000,
          fingerprint: "sc01-v1",
          codec: null,
        },
        {
          scene_id: "SC02",
          filename: "SC02_cache.mp4",
          rel_path: "04_RUSHS_PRETS_FLOW/scenes_cache/SC02_cache.mp4",
          size_bytes: 6810000,
          fingerprint: "sc02-v1",
          codec: null,
        },
        {
          scene_id: "SC03",
          filename: "SC03_cache.mp4",
          rel_path: "04_RUSHS_PRETS_FLOW/scenes_cache/SC03_cache.mp4",
          size_bytes: 5720000,
          fingerprint: "sc03-v1",
          codec: null,
        },
      ],
    },
    chapters: [
      {
        scene_id: "SC01",
        titre: "Le Réveil sur la grève",
        start_sec: 0,
        duration_sec: 27.5,
        active_clip_count: 6,
      },
      {
        scene_id: "SC02",
        titre: "La Rencontre dans la brume",
        start_sec: 27.5,
        duration_sec: 38.2,
        active_clip_count: 8,
      },
      {
        scene_id: "SC03",
        titre: "La Ligne d'isolateurs",
        start_sec: 65.7,
        duration_sec: 24.7,
        active_clip_count: 6,
      },
    ],
    lock_status: "IDLE",
    lock: FIXTURE_PROJECTS.projects[0]?.lock ?? null,
  },
  [EP02_ID]: {
    project_id: "chasse-brume",
    episode_id: EP02_ID,
    ratio_image: "9:16",
    fps: 25,
    audio_sample_rate_hz: 48000,
    latest_final_rel_path: null,
    latest_final_media_url: null,
    renders: [],
    preview: null,
    blocking_lipsync_clips: [],
    can_render_final: false,
    can_render_preview: false,
    qc_diagnostic: {
      is_blocking: false,
      present: false,
      rel_path: null,
      item_count: 0,
      warning_count: 0,
      items: [],
      note_fr: "Diagnostic informatif uniquement : ne bloque jamais la création du film final.",
    },
    scenes_cache: {
      cache_dir_rel: "04_RUSHS_PRETS_FLOW/scenes_cache",
      exists: false,
      cached_scene_count: 0,
      total_bytes: 0,
      cached_scenes: [],
    },
    chapters: [],
    lock_status: "IDLE",
    lock: FIXTURE_PROJECTS.projects[0]?.lock ?? null,
  },
};

export const FIXTURE_CLOSURE_STATES: Record<string, ClosureStateResponse> = {
  [EP01_ID]: {
    project_id: "chasse-brume",
    episode_id: EP01_ID,
    episode_status: "Publié (synchronisé Bible)",
    closure_mode: "with_bible",
    has_bible_draft_dir: true,
    candidates: {
      characters: [
        {
          ref_id: "REF_PERSO_Marc",
          ref_type: "PERSO",
          rel_path: "00_BRIEF_ET_LORE/references/REF_PERSO_Marc.png",
          media_url: "",
          validated: true,
          default_selected: true,
          sha256: "aaaa1111bbbb2222cccc3333dddd4444",
        },
        {
          ref_id: "REF_PERSO_Claire",
          ref_type: "PERSO",
          rel_path: "00_BRIEF_ET_LORE/references/REF_PERSO_Claire.png",
          media_url: "",
          validated: true,
          default_selected: true,
          sha256: "cccc3333dddd4444eeee5555ffff6666",
        },
      ],
      locations: [
        {
          ref_id: "REF_DECOR_PlageGaletsNoirs",
          ref_type: "DECOR",
          rel_path: "00_BRIEF_ET_LORE/references/REF_DECOR_PlageGaletsNoirs.png",
          media_url: "",
          validated: false,
          default_selected: false,
          sha256: "eeee5555ffff6666aaaa7777bbbb8888",
        },
      ],
      notes: [
        {
          id: "notes_ep01.md",
          rel_path: "99_LOT_BIBLE_DRAFT/notes_ep01.md",
          default_selected: true,
        },
      ],
    },
    lock_status: "IDLE",
    lock: FIXTURE_PROJECTS.projects[0]?.lock ?? null,
    other_episode_locked: false,
    can_reopen: true,
    reopen_mode_candidate: "post_merge_technical",
    temp_inventory: {
      file_count: 13,
      total_bytes: 35640000,
      categories: {
        scenes_cache: { file_count: 3, total_bytes: 18450000 },
        archive: { file_count: 2, total_bytes: 4200000 },
        inactive_versions: { file_count: 6, total_bytes: 9840000 },
        temp_backups: { file_count: 2, total_bytes: 3150000 },
      },
      files: [
        { rel_path: "04_RUSHS_PRETS_FLOW/scenes_cache/SC01_cache.mp4", category: "scenes_cache", size_bytes: 5920000 },
        { rel_path: "04_RUSHS_PRETS_FLOW/scenes_cache/SC02_cache.mp4", category: "scenes_cache", size_bytes: 6810000 },
        { rel_path: "04_RUSHS_PRETS_FLOW/scenes_cache/SC03_cache.mp4", category: "scenes_cache", size_bytes: 5720000 },
        { rel_path: "_archive/ancien_montage_v1.mp4", category: "archive", size_bytes: 2400000 },
        { rel_path: "_archive/esquisse_sonore.wav", category: "archive", size_bytes: 1800000 },
        { rel_path: "_versions/keyframes/SC01_PL04/v001.png", category: "inactive_versions", size_bytes: 1420000 },
        { rel_path: "_versions/rushes/SC01_PL04/v001.mp4", category: "inactive_versions", size_bytes: 1840000 },
        { rel_path: "_versions/rushes/SC02_PL02/v001.mp4", category: "inactive_versions", size_bytes: 1920000 },
        { rel_path: "_versions/lipsync/SC01_PL04/v001.mp4", category: "inactive_versions", size_bytes: 1750000 },
        { rel_path: "_versions/voix/SC01_PL04/v001.wav", category: "inactive_versions", size_bytes: 1210000 },
        { rel_path: "_versions/musique/mus_01/v001.wav", category: "inactive_versions", size_bytes: 1700000 },
        { rel_path: "05_VIDEOS_GENEREES/C005_essai.old.mp4", category: "temp_backups", size_bytes: 1650000 },
        { rel_path: "05b_LIPSYNC_PRETS/C012_test.TEST_1.mp4", category: "temp_backups", size_bytes: 1500000 },
      ],
    },
    latest_staging_lot: null,
  },
  [EP02_ID]: {
    project_id: "chasse-brume",
    episode_id: EP02_ID,
    episode_status: "Publié (médias locaux retirés)",
    closure_mode: "without_bible",
    has_bible_draft_dir: false,
    candidates: {
      characters: [],
      locations: [],
      notes: [],
    },
    lock_status: "IDLE",
    lock: FIXTURE_PROJECTS.projects[0]?.lock ?? null,
    other_episode_locked: false,
    can_reopen: false,
    reopen_mode_candidate: null,
    temp_inventory: {
      file_count: 0,
      total_bytes: 0,
      categories: {},
      files: [],
    },
    latest_staging_lot: null,
  },
};
