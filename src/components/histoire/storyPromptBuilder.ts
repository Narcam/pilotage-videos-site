import type { MergedVoiceCastingEntry } from "../../contracts/companionSchemas";
import { formatReadableRefLabel } from "./refFormatters";

export interface BuildAiBreakdownPromptInput {
  projectId: string;
  projectDisplayName: string;
  episodeId: string;
  episodeTitle: string;
  defaultRatio: string;
  dureeTotaleCibleSec?: number | null;
  mergedVoiceCasting?: MergedVoiceCastingEntry[];
  bibleCastingVoix?: Record<string, unknown>;
}

function formatVoiceSummaryLine(
  speaker: string,
  voiceName: string,
  provenance: "bible" | "episode" | "fallback",
  genre?: string | null,
): string {
  const label = formatReadableRefLabel(speaker);
  const isNarrator = speaker.toUpperCase() === "NARRATEUR" || label.toLowerCase().includes("narrateur");
  const usage = isNarrator ? "voix off / narration" : "dialogues parlés";
  const provLabel =
    provenance === "bible" ? "Bible" : provenance === "episode" ? "Épisode" : "Secours";
  const genrePart = genre ? `, ${genre}` : "";
  return `- ${label} : ${voiceName} (${usage}${genrePart} · ${provLabel})`;
}

export function buildAiBreakdownPrompt(input: BuildAiBreakdownPromptInput): string {
  const voiceLines: string[] = [];
  if (input.mergedVoiceCasting && input.mergedVoiceCasting.length > 0) {
    for (const entry of input.mergedVoiceCasting) {
      const voiceName = String(entry.nom_voix ?? entry.voice_id ?? "Charon").trim() || "Charon";
      voiceLines.push(
        formatVoiceSummaryLine(entry.speaker, voiceName, entry.provenance, entry.genre),
      );
    }
  } else if (input.bibleCastingVoix) {
    for (const [key, val] of Object.entries(input.bibleCastingVoix)) {
      const info = typeof val === "object" && val !== null ? (val as Record<string, unknown>) : {};
      const voiceName = String(info.nom_voix ?? info.voice_id ?? "Charon").trim() || "Charon";
      const genre = typeof info.genre === "string" ? info.genre : null;
      voiceLines.push(formatVoiceSummaryLine(key, voiceName, "bible", genre));
    }
  }

  if (!voiceLines.some((l) => l.toLowerCase().includes("narrateur"))) {
    voiceLines.push("- Narrateur : Charon (voix off / narration · défaut)");
  }

  const targetDur =
    typeof input.dureeTotaleCibleSec === "number" && input.dureeTotaleCibleSec > 0
      ? `${Math.round(input.dureeTotaleCibleSec)} s`
      : "à calibrer selon le récit";

  return [
    `Contexte studio — Workspace Antigravity : D:\\Antigravity_Hub\\Pilotage_Videos`,
    `Projet : ${input.projectDisplayName} (project_id: ${input.projectId})`,
    `Épisode : « ${input.episodeTitle} » (episode_id: ${input.episodeId})`,
    `Format vidéo verrouillé : ${input.defaultRatio} · Durée cible : ${targetDur}`,
    ``,
    `Voix disponibles (casting_voix_officiel.json / casting fusionné) :`,
    ...voiceLines,
    ``,
    `Consigne de découpage :`,
    `1. Lis le récit de travail (00_BRIEF_ET_LORE/) et la Bible officielle du projet.`,
    `2. Propose le découpage complet (scènes avec atmosphère, clips calibrés, descriptions visuelles, dialogues parlés vs voix off, émotions vocales, bruitages SFX et intentions musicales).`,
    `3. POINT D'ARRÊT OBLIGATOIRE : présente le découpage synthétique et attends ma validation explicite avant toute écriture de 01_STORYBOARD/master_storyboard.json.`,
    `4. Après validation, écris master_storyboard.json puis exécute impérativement scripts/valider_storyboard.py pour vérifier la conformité avant de rendre la main.`,
  ].join("\n");
}
