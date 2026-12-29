export interface UniverseStylePreset {
  id: string;
  label: string;
  sub: string;
  sky: string;
  fog: string;
  ground: string;
  accent: string;
}

export const UNIVERSE_STYLES: UniverseStylePreset[] = [
  {
    id: "aquarelle",
    label: "Aquarelle 2D poétique",
    sub: "Lavis doux sur papier grainé, brumes et lueurs chaudes",
    sky: "#18212B",
    fog: "#324354",
    ground: "#0E1116",
    accent: "#E59838",
  },
  {
    id: "cinema35",
    label: "Cinéma réaliste 35 mm",
    sub: "Grain argentique, lumière naturelle et profondeur de champ",
    sky: "#14181F",
    fog: "#2B323D",
    ground: "#090B0E",
    accent: "#F59E0B",
  },
  {
    id: "ligne_claire",
    label: "Bande dessinée ligne claire",
    sub: "Traits d'encre nets, aplats francs et lisibilité graphique",
    sky: "#1C2536",
    fog: "#385273",
    ground: "#121620",
    accent: "#FBBF24",
  },
  {
    id: "gravure",
    label: "Gravure sombre",
    sub: "Hachures fines, clair-obscur prononcé, cuivre et cendre",
    sky: "#1A1514",
    fog: "#3A2C26",
    ground: "#0C0A0A",
    accent: "#F59E0B",
  },
  {
    id: "stop_motion",
    label: "Papier découpé / Stop-motion",
    sub: "Plans superposés, ombres portées artisanales et reliefs",
    sky: "#17211E",
    fog: "#2D423A",
    ground: "#0D1210",
    accent: "#34D399",
  },
  {
    id: "animation_3d",
    label: "Animation 3D stylisée",
    sub: "Volumes sculptés, lumières douces et matières brossées",
    sky: "#17182B",
    fog: "#2E3156",
    ground: "#0D0E18",
    accent: "#38BDF8",
  },
];

export function parseVisualStyle(rawStyle: string): { styleId: string; customStyle: string } {
  const clean = rawStyle.trim();
  if (!clean) {
    return { styleId: "aquarelle", customStyle: "" };
  }
  const lower = clean.toLowerCase();
  for (const preset of UNIVERSE_STYLES) {
    const presetLabel = preset.label.toLowerCase();
    if (lower === presetLabel) {
      return { styleId: preset.id, customStyle: "" };
    }
    if (lower.startsWith(presetLabel)) {
      const rest = clean.slice(preset.label.length).replace(/^[\s—\-·:,]+/, "").trim();
      return { styleId: preset.id, customStyle: rest };
    }
  }
  return { styleId: "aquarelle", customStyle: clean };
}

const DEFAULT_STYLE: UniverseStylePreset = UNIVERSE_STYLES[0]!;

export function composeVisualStyle(styleId: string, customStyle: string): string {
  const preset = UNIVERSE_STYLES.find((s) => s.id === styleId) ?? DEFAULT_STYLE;
  const custom = customStyle.trim();
  return custom ? `${preset.label} — ${custom}` : preset.label;
}

export interface ComputedUniverseImpact {
  toneText: string;
  rulesSummary: string;
  visualsText: string;
  keywords: string[];
}

const FRENCH_VISUAL_STOPLIST = new Set<string>([
  "moment",
  "moments",
  "ouvrir",
  "ouvre",
  "devant",
  "faire",
  "voir",
  "avoir",
  "être",
  "etre",
  "pouvoir",
  "plus",
  "tout",
  "tous",
  "toute",
  "toutes",
  "dans",
  "pour",
  "avec",
  "sur",
  "sous",
  "comme",
  "après",
  "apres",
  "avant",
  "encore",
  "alors",
  "cette",
  "leur",
  "leurs",
  "autre",
  "autres",
  "aussi",
  "assez",
  "beaucoup",
  "celle",
  "celles",
  "celui",
  "chaque",
  "comment",
  "contre",
  "depuis",
  "derrière",
  "derriere",
  "enfin",
  "entre",
  "envers",
  "jamais",
  "jusque",
  "lorsque",
  "maintenant",
  "malgré",
  "malgre",
  "même",
  "meme",
  "mêmes",
  "memes",
  "moins",
  "notre",
  "parce",
  "parmi",
  "pendant",
  "plusieurs",
  "pourquoi",
  "pourtant",
  "presque",
  "puisque",
  "quand",
  "quelque",
  "quelques",
  "selon",
  "seulement",
  "sinon",
  "souvent",
  "toujours",
  "voici",
  "voilà",
  "voila",
  "votre",
  "aller",
  "arriver",
  "commencer",
  "continuer",
  "devenir",
  "devoir",
  "donner",
  "entrer",
  "falloir",
  "laisser",
  "mettre",
  "montrer",
  "parler",
  "partir",
  "passer",
  "penser",
  "permettre",
  "porter",
  "prendre",
  "regarder",
  "rester",
  "revenir",
  "savoir",
  "sembler",
  "sortir",
  "suivre",
  "tenir",
  "trouver",
  "venir",
  "vivre",
  "vouloir",
  "chose",
  "choses",
  "début",
  "debut",
  "épisode",
  "episode",
  "façon",
  "facon",
  "grand",
  "grande",
  "grands",
  "grandes",
  "histoire",
  "instant",
  "manière",
  "maniere",
  "monde",
  "nouveau",
  "nouvelle",
  "partie",
  "petit",
  "petite",
  "petits",
  "petites",
  "scène",
  "scene",
  "série",
  "serie",
  "temps",
  "univers",
  "vidéo",
  "video",
]);

export function computeUniverseImpact(
  synopsis: string,
  rulesText: string,
  styleId: string,
  customStyle: string,
): ComputedUniverseImpact {
  const preset = UNIVERSE_STYLES.find((s) => s.id === styleId) ?? DEFAULT_STYLE;
  const pitch = synopsis.trim();
  const rulesLines = rulesText
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  const custom = customStyle.trim();

  const low = `${pitch} ${rulesLines.join(" ")}`.toLowerCase();
  const toneMatch: string[] = [];
  if (low.includes("cendre") || low.includes("volcan")) {
    toneMatch.push("atmosphère minérale et cendrée");
  }
  if (low.includes("brume") || low.includes("mer")) {
    toneMatch.push("brume enveloppante et silence côtier");
  }
  if (low.includes("horlog") || low.includes("mécan") || low.includes("rouage")) {
    toneMatch.push("horlogerie et précision mécanique");
  }
  if (low.includes("lanterne") || low.includes("lueur") || low.includes("lumière")) {
    toneMatch.push("contrastes chauds de lanternes");
  }
  if (toneMatch.length === 0) {
    toneMatch.push(pitch ? "ton fidèle à votre synopsis" : "ton calme et lisible à définir");
  }

  const toneText = `${preset.label}${custom ? ` (« ${custom} »)` : ""} — ${toneMatch.join(", ")}.`;
  const rulesSummary =
    rulesLines.length > 0
      ? rulesLines.slice(0, 3).join(" · ")
      : "Aucune règle impérative ajoutée : l'IA appliquera une continuité narrative standard.";

  const words = `${pitch} ${rulesLines.join(" ")} ${custom}`
    .replace(/[.,;:!?«»"'’()–—-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 5 && !FRENCH_VISUAL_STOPLIST.has(w.toLowerCase()));
  const seen = new Set<string>();
  const keywords: string[] = [];
  for (const w of words) {
    const lw = w.toLowerCase();
    if (!seen.has(lw) && keywords.length < 5) {
      seen.add(lw);
      keywords.push(w);
    }
  }

  const visualsText =
    keywords.length > 0
      ? `Mots-clés mis en avant dans les scènes : ${keywords.join(", ")}.`
      : "Décrivez un lieu, une matière ou une lumière pour orienter les futures images.";

  return {
    toneText,
    rulesSummary,
    visualsText,
    keywords,
  };
}

export function createStyleSwatchSvg(style: UniverseStylePreset): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 64" width="160" height="64"><defs><linearGradient id="sw" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${style.sky}"/><stop offset="60%" stop-color="${style.fog}"/><stop offset="100%" stop-color="${style.ground}"/></linearGradient></defs><rect width="160" height="64" rx="6" fill="url(#sw)"/><circle cx="124" cy="24" r="11" fill="${style.accent}" opacity="0.88"/><path d="M0 48 Q45 34 88 46 T160 42 L160 64 L0 64 Z" fill="${style.ground}" opacity="0.72"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
