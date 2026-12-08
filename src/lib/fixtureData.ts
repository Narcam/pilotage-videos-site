import type {
  AtelierExportsListResponse,
  BibleSummaryResponse,
  CompileFrToEnResponse,
  DraftUniverse,
  EpisodeDetailResponse,
  EpisodePlan,
  EpisodeReference,
  EpisodesResponse,
  EpisodeStoryResponse,
  JobsListResponse,
  PreflightResponse,
  ProjectsResponse,
} from "../contracts/companionSchemas";

export const EP01_ID = "2026-11-25_Le_Chasse_Brume_Ep01_Plage_Galets_Noirs";
export const EP02_ID = "2026-12-02_Le_Chasse_Brume_Ep02_Pente_Isolateurs";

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
    niveau: "ANIMATION_FLOW",
    cadrage: "FACE_CAM_LIPSYNC",
    faceSide: "center",
    statut: "OK",
    desc: "Claire prend son pouls au poignet puis lève les yeux vers Marc avec un demi-sourire fatigué.",
    speaker: "Claire",
    dialogue: "Dites-moi que vous êtes aussi paumé que moi. Ça m'évitera d'envisager l'accident vasculaire.",
    rushName: "C004_Claire_looks_toward_Marc_6b2e49ff.mp4",
    hasLipsync: true,
    qcVerdict: "PASS",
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
    niveau: "ANIMATION_FLOW",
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
  },
];

function buildFixturePlans(): EpisodePlan[] {
  return RAW_EP01_PLANS.map((raw) => {
    const clipCode = `C${String(raw.index).padStart(3, "0")}`;
    const isCut = raw.statut === "COUPE";
    const keyframeRel = `02_ASSETS_VISUELS/02b_KEYFRAMES/${raw.planId}_keyframe.png`;
    const rushRel = raw.rushName ? `05_VIDEOS_GENEREES/${raw.rushName}` : null;
    const lipsyncRel = raw.hasLipsync ? `05b_LIPSYNC_PRETS/${clipCode}_${raw.planId}_lipsync.mp4` : null;
    const voiceRel =
      raw.speaker && raw.dialogue
        ? `03_ASSETS_AUDIO/03a_VOIX_OFF/${raw.planId}_dlg01_${raw.speaker}.wav`
        : raw.voixOff
          ? `03_ASSETS_AUDIO/03a_VOIX_OFF/${raw.planId}_voix.wav`
          : null;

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
      duree_estimee_sec: raw.dur,
      duree_rush_reelle_sec: raw.rushDur,
      duree_audio_reelle_sec: raw.audioDur,
      palier_flow_sec: raw.palier,
      description_visuelle: raw.desc,
      voix_off: raw.voixOff ?? null,
      dialogues:
        raw.speaker && raw.dialogue
          ? [
              {
                ordre: 1,
                locuteur: raw.speaker,
                replique: raw.dialogue,
                duree_reelle_sec: raw.audioDur,
              },
            ]
          : [],
      has_keyframe: !isCut,
      keyframe_rel_path: isCut ? null : keyframeRel,
      keyframe_media_url: isCut
        ? null
        : createCinemaPlaceholderSvg(`${clipCode} · ${raw.planId}`, raw.sceneId, "#F59E0B"),
      has_flow_rush: Boolean(rushRel),
      flow_rush_rel_path: rushRel,
      flow_rush_media_url: null,
      stale_rush: Boolean(raw.stale),
      lipsync_required: Boolean(raw.hasLipsync && !isCut),
      has_lipsync: Boolean(raw.hasLipsync),
      lipsync_rel_path: lipsyncRel,
      lipsync_media_url: null,
      lipsync_qc_png_rel_path: null,
      lipsync_qc_verdict: raw.qcVerdict ?? null,
      audio_rel_paths: voiceRel ? [voiceRel] : [],
      sfx_rel_path: raw.index === 3 ? "03_ASSETS_AUDIO/03b_SFX_BRUITAGES/SC01_PL03_sfx.mp3" : null,
    };
  });
}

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
};

export const FIXTURE_EPISODE_DETAILS: Record<string, EpisodeDetailResponse> = {
  [EP01_ID]: {
    project_id: "chasse-brume",
    episode_id: EP01_ID,
    episode_dir: EP01_ID,
    title: "Ep01 — Le Réveil sur la Plage de Galets Noirs",
    episode_status: "Publié (synchronisé Bible)",
    local_media_missing: false,
    has_bible_draft_dir: false,
    is_legacy_without_bible_draft: true,
    ratio_image: "9:16",
    mode_generation_video: "MODE_ECONOMIE_PRO",
    can_assemble_final: true,
    missing_lipsync_plan_ids: [],
    stale_lipsync_plan_ids: [],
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
    contact_sheets: [
      "04_RUSHS_PRETS_FLOW/ADR_RUSHS_CONTACT_SHEET.png",
      "04_RUSHS_PRETS_FLOW/QC_TIMELINE_CHECK.png",
      "05b_LIPSYNC_PRETS/QC_LIPSYNC_SC02_PL05a.png",
      "05b_LIPSYNC_PRETS/QC_LIPSYNC_SC02_PL05b.png",
    ],
    plans: buildFixturePlans(),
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
    ratio_image: "9:16",
    mode_generation_video: "MODE_ECONOMIE_PRO",
    can_assemble_final: false,
    missing_lipsync_plan_ids: [],
    stale_lipsync_plan_ids: [],
    final_video_rel_path: null,
    final_video_versions: [],
    preview_video_rel_path: null,
    qc_lipsync_diagnostics: [],
    qc_lipsync_is_blocking: false,
    docs_present: {},
    reference_images: [],
    music_takes: [],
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
      },
      {
        filename: "direction_artistique.md",
        rel_path: "01_Univers/direction_artistique.md",
        preview:
          "Aquarelle et gouache sur papier grainé : gris brume, bleu pastel, vert-de-gris, cuivre oxydé et éclats ambrés.",
      },
    ],
    characters: [
      { id: "Marc (44 ans · Plombier)", rel_path: "02_Personnages/Marc.md" },
      { id: "Claire (42 ans · Infirmière)", rel_path: "02_Personnages/Claire.md" },
      { id: "Hélène (46 ans · Boulangère)", rel_path: "02_Personnages/Helene.md" },
      { id: "Thomas (48 ans · Terrassier)", rel_path: "02_Personnages/Thomas.md" },
      { id: "Catherine (47 ans · Cheffe de chantier)", rel_path: "02_Personnages/Catherine.md" },
      { id: "Étienne (53 ans · Archiviste)", rel_path: "02_Personnages/Etienne.md" },
    ],
    locations: [
      { id: "Plage de Galets Noirs", rel_path: "03_Lieux/PlageGaletsNoirs.md" },
      { id: "Rivage & Poteau d'amarrage", rel_path: "03_Lieux/RivagePoteauBrume.md" },
      { id: "Pente aux Isolateurs", rel_path: "03_Lieux/PenteIsolateurs.md" },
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
    visual_refs: { personnages: [], decors: [] },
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
    sfx_family_count: 4,
    sfx_families: ["Rivage", "Brume", "Pas", "Métal"],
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

export const FIXTURE_ATELIER_EXPORTS: Record<string, AtelierExportsListResponse> = {
  "chasse-brume": {
    project_id: "chasse-brume",
    atelier_exports_dir: "<FIXTURE>/Drive/Le Chasse Brume/Atelier_Drive/Exports_Atelier/Exports_F23",
    available: true,
    files: [
      {
        filename: "ep01_plage_galets_noirs_atelier.md",
        rel_path: "ep01_plage_galets_noirs_atelier.md",
        ext: ".md",
        size_bytes: 298,
        updated_at: "2026-11-24T18:20:00+00:00",
        preview:
          "# Épisode 1 — Le Réveil sur la Plage de Galets Noirs\n\nSix adultes ordinaires reprennent connaissance sur une grève de basalte noir, coupés du monde par une nappe de brume immobile.\n",
      },
      {
        filename: "ep02_pente_isolateurs_atelier.md",
        rel_path: "ep02_pente_isolateurs_atelier.md",
        ext: ".md",
        size_bytes: 214,
        updated_at: "2026-12-01T17:10:00+00:00",
        preview:
          "# Épisode 2 — La Pente aux Isolateurs\n\nLe groupe suit la ligne d'isolateurs en porcelaine fêlée à flanc de mâchefer vers un relais silencieux.\n",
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
};

export const FIXTURE_EPISODE_REFERENCES: Record<string, EpisodeReference[]> = {
  [EP01_ID]: [
    {
      ref_id: "REF_PERSO_Marc",
      ref_type: "PERSO",
      rel_path: "00_BRIEF_ET_LORE/references/REF_PERSO_Marc.png",
      media_url: createCinemaPlaceholderSvg("Marc · Référence", "Veste bleu pétrole usée", "#34D399"),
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
      rel_path: "00_BRIEF_ET_LORE/references/REF_DECOR_PlageGaletsNoirs.png",
      media_url: createCinemaPlaceholderSvg(
        "Plage de galets noirs",
        "Basalte sombre et brume immobile",
        "#38BDF8",
      ),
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
  };
}
