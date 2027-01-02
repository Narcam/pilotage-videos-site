import { AlertTriangle, CheckCircle2, Mic } from "lucide-react";
import { useState } from "react";
import type { MergedVoiceCastingEntry } from "../../contracts/companionSchemas";
import { useStudioStore } from "../../hooks/useStudioStore";
import { formatReadableRefLabel } from "../histoire/refFormatters";
import { VoiceCastingCard } from "./VoiceCastingCard";

interface VoiceCastingEditorProps {
  readOnly: boolean;
  compact?: boolean;
}

export function VoiceCastingEditor({ readOnly, compact = false }: VoiceCastingEditorProps) {
  const { episodeDetail, updateEpisodeVoiceCastingAction } = useStudioStore();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const entries = episodeDetail?.merged_voice_casting ?? [];

  if (!episodeDetail) {
    return null;
  }

  const effectiveMode =
    episodeDetail.default_fabrication_mode ??
    episodeDetail.project_default_fabrication_mode ??
    "ANIMATION_FLOW";
  const isSceneCompleteMode = effectiveMode === "SCENE_COMPLETE_IA";

  const handleVoiceChange = async (entry: MergedVoiceCastingEntry, nextVoice: string) => {
    const charKey = entry.character_key ?? entry.speaker;
    setBusyKey(charKey);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await updateEpisodeVoiceCastingAction({
        character_key: charKey,
        voice_name: nextVoice,
        label: entry.label,
      });
      const label = entry.label || formatReadableRefLabel(charKey);
      setStatusMsg(`Voix de ${label} enregistrée (${nextVoice}).`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Impossible de mettre à jour le casting vocal.",
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleSaveVoicePrompt = async (
    entry: MergedVoiceCastingEntry,
    nextPrompt: string | null,
  ) => {
    const charKey = entry.character_key ?? entry.speaker;
    const currentVoice = entry.voice_name ?? entry.nom_voix ?? entry.voice_id ?? "Charon";
    setBusyKey(charKey);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await updateEpisodeVoiceCastingAction({
        character_key: charKey,
        voice_name: currentVoice,
        voice_prompt_en: nextPrompt,
        label: entry.label,
      });
      const label = entry.label || formatReadableRefLabel(charKey);
      setStatusMsg(`Signature vocale de ${label} enregistrée.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Impossible d'enregistrer la signature vocale.",
      );
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div
      aria-label="Casting vocal fusionné"
      className={compact ? "flex flex-col gap-2.5" : "mt-4 flex flex-col gap-3 border-t border-[#2C2C34] pt-4"}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Mic className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#F2F2F2]">
            Casting vocal de l&apos;épisode ({entries.length})
          </h3>
        </div>
        <span className="text-[11px] text-[#A3A3AD]">
          Bible verrouillée · Épisode et Secours modifiables
        </span>
      </div>

      {statusMsg && (
        <p
          role="status"
          className="flex items-center gap-1.5 rounded-md border border-[#34D399] bg-[#121212] px-3 py-1.5 text-xs font-semibold text-[#34D399]"
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{statusMsg}</span>
        </p>
      )}
      {errorMsg && (
        <p
          role="alert"
          className="flex items-center gap-1.5 rounded-md border border-[#FB7185] bg-[#261318] px-3 py-1.5 text-xs font-semibold text-[#FB7185]"
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </p>
      )}

      {entries.length === 0 ? (
        <p className="rounded-md border border-[#2C2C34] bg-[#121212] p-3 text-xs text-[#A3A3AD]">
          Aucun personnage parlant détecté sur cet épisode.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {entries.map((entry) => {
            const charKey = entry.character_key ?? entry.speaker;
            return (
              <VoiceCastingCard
                key={charKey}
                entry={entry}
                readOnly={readOnly}
                busy={busyKey === charKey}
                isSceneCompleteMode={isSceneCompleteMode}
                onVoiceChange={handleVoiceChange}
                onSaveVoicePrompt={handleSaveVoicePrompt}
              />
            );
          })}
        </ul>
      )}
    </div>
  );
}
