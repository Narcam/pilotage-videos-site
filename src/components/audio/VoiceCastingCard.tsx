import { Lock, Save } from "lucide-react";
import { useEffect, useState } from "react";
import type { MergedVoiceCastingEntry } from "../../contracts/companionSchemas";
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

interface VoiceCastingCardProps {
  entry: MergedVoiceCastingEntry;
  readOnly: boolean;
  busy: boolean;
  isSceneCompleteMode: boolean;
  onVoiceChange: (entry: MergedVoiceCastingEntry, nextVoice: string) => Promise<void>;
  onSaveVoicePrompt: (entry: MergedVoiceCastingEntry, nextPrompt: string | null) => Promise<void>;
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

export function VoiceCastingCard({
  entry,
  readOnly,
  busy,
  isSceneCompleteMode,
  onVoiceChange,
  onSaveVoicePrompt,
}: VoiceCastingCardProps) {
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

  const [draftPrompt, setDraftPrompt] = useState(entry.voice_prompt_en ?? "");

  useEffect(() => {
    setDraftPrompt(entry.voice_prompt_en ?? "");
  }, [entry.voice_prompt_en, charKey]);

  const savedPrompt = (entry.voice_prompt_en ?? "").trim();
  const isPromptDirty = draftPrompt.trim() !== savedPrompt;

  const voiceSelectBlock =
    isBibleLocked || readOnly ? (
      <div className="flex items-center justify-between gap-2 rounded border border-[#2C2C34] bg-[#17171B] px-2.5 py-1.5 text-[11px] text-[#A3A3AD]">
        <span>
          {isSceneCompleteMode ? "Voix de secours : " : "Voix : "}
          <strong className="text-[#F2F2F2]">{currentVoice}</strong>
        </span>
        {isBibleLocked && <span className="text-[10px] text-[#34D399]">Lecture seule</span>}
      </div>
    ) : (
      <div className="flex flex-col gap-1">
        <label
          htmlFor={`casting-voice-${charKey}`}
          className={isSceneCompleteMode ? "text-[11px] text-[#A3A3AD]" : "sr-only"}
        >
          {isSceneCompleteMode ? "Voix de secours (optionnelle)" : `Voix pour ${label}`}
        </label>
        <select
          id={`casting-voice-${charKey}`}
          aria-label={`Voix pour ${label}`}
          disabled={busy}
          value={currentVoice}
          onChange={(e) => void onVoiceChange(entry, e.target.value)}
          className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 py-1 text-xs text-[#F2F2F2] disabled:opacity-50 md:h-8 md:min-h-0"
        >
          {voiceOptions.map((voiceOpt) => (
            <option key={voiceOpt} value={voiceOpt}>
              {voiceOpt}
            </option>
          ))}
        </select>
      </div>
    );

  const signatureBlock =
    isBibleLocked || readOnly ? (
      <div
        className={`flex flex-col gap-0.5 rounded border px-2.5 py-1.5 text-[11px] ${
          isSceneCompleteMode
            ? "border-[#38BDF8]/50 bg-[#131C22] text-[#D4D4DC]"
            : "border-[#2C2C34] bg-[#17171B] text-[#A3A3AD]"
        }`}
      >
        <span className="font-semibold text-[#A3A3AD]">Signature vocale (anglais)</span>
        <span className={savedPrompt ? "text-[#F2F2F2]" : "italic text-[#949494]"}>
          {savedPrompt || "Non définie"}
        </span>
      </div>
    ) : (
      <div
        className={`flex flex-col gap-1.5 rounded-md border p-2 ${
          isSceneCompleteMode
            ? "border-[#38BDF8]/60 bg-[#131C22]"
            : "border-[#2C2C34] bg-[#17171B]"
        }`}
      >
        <label
          htmlFor={`casting-prompt-${charKey}`}
          className={`text-[11px] font-semibold ${
            isSceneCompleteMode ? "text-[#38BDF8]" : "text-[#A3A3AD]"
          }`}
        >
          Signature vocale (anglais)
        </label>
        {isSceneCompleteMode && (
          <p className="text-[10px] leading-snug text-[#A3A3AD]">
            Décrit le timbre, le rythme et l&apos;accent utilisés pour générer directement la voix
            dans la scène.
          </p>
        )}
        <textarea
          id={`casting-prompt-${charKey}`}
          aria-label={`Signature vocale (anglais) pour ${label}`}
          rows={2}
          disabled={busy}
          value={draftPrompt}
          onChange={(e) => setDraftPrompt(e.target.value)}
          placeholder="Ex. Warm raspy baritone, slow measured pace, slight coastal accent"
          className="w-full rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 py-1.5 text-xs text-[#F2F2F2] placeholder:text-[#7A7A7A] disabled:opacity-50"
        />
        <div className="flex justify-end">
          <button
            type="button"
            disabled={busy || !isPromptDirty}
            onClick={() => void onSaveVoicePrompt(entry, draftPrompt.trim() || null)}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-[#38BDF8]/60 bg-[#1B1B20] px-2.5 text-[11px] font-semibold text-[#F2F2F2] hover:bg-[#24242A] disabled:opacity-45 md:h-7 md:min-h-0"
          >
            <Save className="h-3 w-3" aria-hidden="true" />
            <span>Enregistrer</span>
          </button>
        </div>
      </div>
    );

  return (
    <li className="flex flex-col gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] p-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate font-bold text-[#F2F2F2]">{label}</span>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${badge.classes}`}
        >
          {isBibleLocked && <Lock className="h-2.5 w-2.5" aria-hidden="true" />}
          <span>{badge.label}</span>
        </span>
      </div>

      {isSceneCompleteMode ? (
        <>
          {signatureBlock}
          {voiceSelectBlock}
        </>
      ) : (
        <>
          {voiceSelectBlock}
          {signatureBlock}
        </>
      )}
    </li>
  );
}
