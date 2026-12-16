import { AlertTriangle, CheckCircle2, Lock, Mic } from "lucide-react";
import { useState } from "react";
import type { MergedVoiceCastingEntry } from "../../contracts/companionSchemas";
import { useStudioStore } from "../../hooks/useStudioStore";
import { formatReadableRefLabel } from "../histoire/refFormatters";

const GEMINI_VOICE_OPTIONS = [
  "Aoede",
  "Charon",
  "Fenrir",
  "Kore",
  "Leda",
  "Orus",
  "Puck",
  "Zephyr",
] as const;

interface VoiceCastingEditorProps {
  readOnly: boolean;
  compact?: boolean;
}

function provenanceBadge(provenance: MergedVoiceCastingEntry["provenance"]): {
  label: string;
  classes: string;
} {
  if (provenance === "bible") {
    return {
      label: "Bible",
      classes: "bg-[#34D399]/20 text-[#34D399] border border-[#34D399]/50",
    };
  }
  if (provenance === "episode") {
    return {
      label: "Épisode",
      classes: "bg-[#38BDF8]/20 text-[#38BDF8] border border-[#38BDF8]/50",
    };
  }
  return {
    label: "Secours",
    classes: "bg-[#F59E0B]/20 text-[#F59E0B] border border-[#F59E0B]/50",
  };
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
            const label = entry.label || formatReadableRefLabel(charKey);
            const currentVoice = entry.voice_name ?? entry.nom_voix ?? entry.voice_id ?? "Charon";
            const isBibleLocked = entry.provenance === "bible" || entry.editable === false;
            const badge = provenanceBadge(entry.provenance);
            const voiceOptions = GEMINI_VOICE_OPTIONS.includes(
              currentVoice as (typeof GEMINI_VOICE_OPTIONS)[number],
            )
              ? [...GEMINI_VOICE_OPTIONS]
              : [currentVoice, ...GEMINI_VOICE_OPTIONS];

            return (
              <li
                key={charKey}
                className="flex flex-col gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-bold text-[#F2F2F2]">{label}</span>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${badge.classes}`}>
                    {isBibleLocked && <Lock className="h-2.5 w-2.5" aria-hidden="true" />}
                    <span>{badge.label}</span>
                  </span>
                </div>

                {isBibleLocked || readOnly ? (
                  <div className="flex items-center justify-between gap-2 rounded border border-[#2C2C34] bg-[#17171B] px-2.5 py-1.5 text-[11px] text-[#A3A3AD]">
                    <span>
                      Voix : <strong className="text-[#F2F2F2]">{currentVoice}</strong>
                    </span>
                    {isBibleLocked && (
                      <span className="text-[10px] text-[#34D399]">Lecture seule</span>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col gap-1">
                    <label htmlFor={`casting-voice-${charKey}`} className="sr-only">
                      Voix pour {label}
                    </label>
                    <select
                      id={`casting-voice-${charKey}`}
                      aria-label={`Voix pour ${label}`}
                      disabled={busyKey === charKey}
                      value={currentVoice}
                      onChange={(e) => void handleVoiceChange(entry, e.target.value)}
                      className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 py-1 text-xs text-[#F2F2F2] disabled:opacity-50 md:h-8 md:min-h-0"
                    >
                      {voiceOptions.map((voiceOpt) => (
                        <option key={voiceOpt} value={voiceOpt}>
                          {voiceOpt}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
