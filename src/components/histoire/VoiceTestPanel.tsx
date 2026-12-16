import { Loader2, Mic, Play, Square, Volume2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useStudioStore } from "../../hooks/useStudioStore";
import { resolveCompanionMediaUrl } from "../../lib/companionClient";
import { VoiceCastingEditor } from "../audio/VoiceCastingEditor";
import { MediaAudioPreview } from "../MediaPreview";
import { formatReadableRefLabel } from "./refFormatters";

interface VoiceTestPanelProps {
  readOnly: boolean;
  bibleLocked?: boolean;
}

export interface DraftSpeechVoiceLike {
  name: string;
  lang: string;
}

export interface DraftSpeechProfile<T extends DraftSpeechVoiceLike = DraftSpeechVoiceLike> {
  voice: T | null;
  pitch: number;
  rate: number;
}

const FEMALE_VOICE_HINTS = [
  "hortense",
  "julie",
  "denise",
  "celine",
  "céline",
  "amelie",
  "amélie",
  "audrey",
  "aurelie",
  "aurélie",
  "virginie",
  "marie",
  "claire",
  "elise",
  "élise",
  "vivienne",
  "sylvie",
  "brigitte",
  "female",
  "femme",
];

const MALE_VOICE_HINTS = [
  "paul",
  "henri",
  "claude",
  "thomas",
  "nicolas",
  "daniel",
  "alain",
  "antoine",
  "remy",
  "rémy",
  "jerome",
  "jérôme",
  "mathieu",
  "male",
  "homme",
];

function cleanVoiceName(raw: unknown): string {
  if (typeof raw !== "string") {
    return "Charon";
  }
  const stripped = raw.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim();
  return stripped || "Charon";
}

function stableHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function selectDraftSpeechProfile<T extends DraftSpeechVoiceLike>(
  speaker: string,
  gender: string | null | undefined,
  speakerIndex: number,
  availableVoices: readonly T[],
): DraftSpeechProfile<T> {
  const frVoices = availableVoices.filter((v) =>
    v.lang.toLowerCase().startsWith("fr"),
  );
  const pool = frVoices.length > 0 ? frVoices : availableVoices;
  const g = (gender ?? "").toLowerCase();
  const isFemale = g.includes("femme") || g.includes("female") || g === "f";
  const isMale = g.includes("homme") || g.includes("male") || g === "m";

  let chosenVoice: T | null = null;
  if (pool.length > 0) {
    const gendered = isFemale
      ? pool.filter((v) =>
          FEMALE_VOICE_HINTS.some((hint) => v.name.toLowerCase().includes(hint)),
        )
      : isMale
        ? pool.filter((v) =>
            MALE_VOICE_HINTS.some((hint) => v.name.toLowerCase().includes(hint)),
          )
        : [];
    const candidatePool = gendered.length > 0 ? gendered : pool;
    const idx = Math.abs(speakerIndex) % candidatePool.length;
    chosenVoice = candidatePool[idx] ?? pool[0] ?? null;
  }

  const hash = stableHash(speaker);
  const pitchSteps = [-0.04, 0, 0.04, 0.08];
  const rateSteps = [0.95, 0.99, 1.02, 1.05];
  const pitchOffset = pitchSteps[hash % pitchSteps.length] ?? 0;
  const basePitch = isFemale ? 1.08 : isMale ? 0.90 : 0.96;
  const pitch = Number(Math.max(0.75, Math.min(1.35, basePitch + pitchOffset)).toFixed(2));
  const rate = rateSteps[(hash >>> 3) % rateSteps.length] ?? 1.0;

  return { voice: chosenVoice, pitch, rate };
}

export function VoiceTestPanel({ readOnly, bibleLocked = false }: VoiceTestPanelProps) {
  const {
    selectedProject,
    episodeDetail,
    bible,
    lastVoiceTest,
    runVoiceTest,
  } = useStudioStore();

  const speakerOptions = useMemo(() => {
    const merged = episodeDetail?.merged_voice_casting;
    const mapped: Array<{
      speaker: string;
      label: string;
      voice: string;
      gender: string | null;
      provenance: "bible" | "episode" | "fallback";
    }> = [];

    if (merged && merged.length > 0) {
      for (const entry of merged) {
        const charKey = entry.character_key ?? entry.speaker;
        const cleanName = entry.label || formatReadableRefLabel(charKey);
        const voiceName = cleanVoiceName(entry.voice_name ?? entry.nom_voix ?? entry.voice_id);
        const provLabel =
          entry.provenance === "bible"
            ? "Bible"
            : entry.provenance === "episode"
              ? "Épisode"
              : "Secours";
        mapped.push({
          speaker: charKey,
          label: `${cleanName} (${voiceName}) · ${provLabel}`,
          voice: voiceName,
          gender: entry.genre ?? null,
          provenance: entry.provenance,
        });
      }
    } else {
      const entries = bible ? Object.entries(bible.casting_voix) : [];
      for (const [key, val] of entries) {
        const info =
          typeof val === "object" && val !== null ? (val as Record<string, unknown>) : {};
        const cleanName = formatReadableRefLabel(key);
        const voiceName = cleanVoiceName(info.nom_voix ?? info.voice_id ?? val);
        const gender = typeof info.genre === "string" ? info.genre : null;
        mapped.push({
          speaker: key,
          label: `${cleanName} (${voiceName}) · Bible`,
          voice: voiceName,
          gender,
          provenance: "bible",
        });
      }
    }

    if (!mapped.some((m) => m.speaker === "NARRATEUR")) {
      mapped.push({
        speaker: "NARRATEUR",
        label: "Narrateur (Charon) · Bible",
        voice: "Charon",
        gender: "homme",
        provenance: "bible",
      });
    }
    return mapped;
  }, [bible, episodeDetail?.merged_voice_casting]);

  const [selectedSpeaker, setSelectedSpeaker] = useState(
    speakerOptions[0]?.speaker ?? "NARRATEUR",
  );
  const [sampleText, setSampleText] = useState(
    "La brume s'étend sur les galets noirs, immobile et froide.",
  );
  const [browserVoices, setBrowserVoices] = useState<SpeechSynthesisVoice[]>(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      return window.speechSynthesis.getVoices();
    }
    return [];
  });
  const [isSpeakingBrowser, setSpeakingBrowser] = useState(false);
  const [browserSpeechNote, setBrowserSpeechNote] = useState<string | null>(null);
  const [isGeneratingGemini, setGeneratingGemini] = useState(false);
  const [geminiError, setGeminiError] = useState<string | null>(null);

  useEffect(() => {
    if (!speakerOptions.some((o) => o.speaker === selectedSpeaker)) {
      setSelectedSpeaker(speakerOptions[0]?.speaker ?? "NARRATEUR");
    }
  }, [selectedSpeaker, speakerOptions]);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    const synth = window.speechSynthesis;
    const syncVoices = () => {
      const list = synth.getVoices();
      if (list.length > 0) {
        setBrowserVoices(list);
      }
    };
    syncVoices();
    if (typeof synth.addEventListener === "function") {
      synth.addEventListener("voiceschanged", syncVoices);
    }
    return () => {
      if (typeof synth.removeEventListener === "function") {
        synth.removeEventListener("voiceschanged", syncVoices);
      }
      synth.cancel();
    };
  }, []);

  if (!episodeDetail) {
    return null;
  }

  const chosenIndex = Math.max(
    0,
    speakerOptions.findIndex((o) => o.speaker === selectedSpeaker),
  );
  const chosenOption = speakerOptions[chosenIndex] ?? speakerOptions[0];

  const handleBrowserDraftListen = () => {
    setBrowserSpeechNote(null);
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      typeof window.SpeechSynthesisUtterance === "undefined"
    ) {
      setBrowserSpeechNote(
        "La lecture vocale instantanée n'est pas disponible sur ce navigateur. Utilisez l'essai voix finale ci-contre.",
      );
      return;
    }

    if (isSpeakingBrowser) {
      window.speechSynthesis.cancel();
      setSpeakingBrowser(false);
      return;
    }

    window.speechSynthesis.cancel();
    const availableVoices =
      browserVoices.length > 0 ? browserVoices : window.speechSynthesis.getVoices();
    const profile = selectDraftSpeechProfile(
      selectedSpeaker,
      chosenOption?.gender,
      chosenIndex,
      availableVoices,
    );
    const utterance = new window.SpeechSynthesisUtterance(
      sampleText.trim() || "Test de lecture vocale en français.",
    );
    utterance.lang = "fr-FR";
    if (profile.voice) {
      utterance.voice = profile.voice;
    }
    utterance.pitch = profile.pitch;
    utterance.rate = profile.rate;
    utterance.onend = () => setSpeakingBrowser(false);
    utterance.onerror = () => {
      setSpeakingBrowser(false);
      setBrowserSpeechNote("Lecture navigateur interrompue ou indisponible.");
    };
    setSpeakingBrowser(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleGeminiVoiceTest = async () => {
    setGeneratingGemini(true);
    setGeminiError(null);
    try {
      await runVoiceTest({
        speaker: selectedSpeaker,
        voice: chosenOption?.voice,
        text_fr: sampleText.trim() || "Test de timbre et de rythme en français.",
      });
    } catch (err) {
      setGeminiError(
        err instanceof Error ? err.message : "Impossible de générer l'essai voix finale.",
      );
    } finally {
      setGeneratingGemini(false);
    }
  };

  const resolvedAudioUrl = lastVoiceTest?.media_url
    ? resolveCompanionMediaUrl(
        lastVoiceTest.media_url,
        selectedProject?.project_id ?? episodeDetail.project_id,
        episodeDetail.episode_id,
      )
    : null;

  return (
    <section
      aria-label="Tests de voix"
      aria-busy={isGeneratingGemini}
      className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5"
    >
      <div className="flex items-center gap-2 border-b border-[#2C2C34] pb-3">
        <Mic className="h-5 w-5 text-[#34D399]" aria-hidden="true" />
        <div>
          <h2 className="text-base font-bold text-[#F2F2F2]">Tests de voix</h2>
          <p className="text-xs text-[#A3A3AD]">
            Testez le rythme instantanément dans votre navigateur ou générez un rendu voix finale
            (Gemini).
          </p>
        </div>
      </div>

      {bibleLocked && !readOnly && (
        <p className="mt-3 rounded-md border border-[#F59E0B]/50 bg-[#241E12] px-3 py-2 text-xs text-[#F59E0B]">
          Tests de voix verrouillés tant que la Bible canonique n&apos;est pas officialisée dans
          Antigravity (bandeau @ag-bible-keeper).
        </p>
      )}

      <div className="mt-4 grid gap-3 sm:grid-cols-[260px_minmax(0,1fr)]">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="voice-test-speaker" className="text-xs font-semibold text-[#A3A3AD]">
              Personnage / Voix
            </label>
            {chosenOption && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  chosenOption.provenance === "bible"
                    ? "bg-[#34D399] text-[#121212]"
                    : chosenOption.provenance === "episode"
                      ? "bg-[#38BDF8] text-[#121212]"
                      : "bg-[#F59E0B] text-[#121212]"
                }`}
              >
                {chosenOption.provenance === "bible"
                  ? "Bible"
                  : chosenOption.provenance === "episode"
                    ? "Épisode"
                    : "Secours"}
              </span>
            )}
          </div>
          <select
            id="voice-test-speaker"
            disabled={bibleLocked}
            value={selectedSpeaker}
            onChange={(e) => setSelectedSpeaker(e.target.value)}
            className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#121212] px-2.5 text-xs text-[#F2F2F2] disabled:opacity-50 md:h-9 md:min-h-0"
          >
            {speakerOptions.map((opt) => (
              <option key={opt.speaker} value={opt.speaker}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="voice-test-text" className="text-xs font-semibold text-[#A3A3AD]">
            Phrase d&apos;essai en français
          </label>
          <input
            id="voice-test-text"
            type="text"
            readOnly={readOnly}
            disabled={bibleLocked}
            value={sampleText}
            onChange={(e) => setSampleText(e.target.value)}
            className="min-h-[44px] w-full rounded-md border border-[#7A7A7A] bg-[#121212] px-3 text-xs text-[#F2F2F2] disabled:opacity-50 md:h-9 md:min-h-0"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          disabled={bibleLocked}
          onClick={handleBrowserDraftListen}
          className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#24242A] px-3.5 text-xs font-bold text-[#F2F2F2] hover:bg-[#2C2C34] disabled:opacity-50 md:h-9 md:min-h-0 md:min-w-0"
        >
          {isSpeakingBrowser ? (
            <Square className="h-3.5 w-3.5 text-[#FB7185]" aria-hidden="true" />
          ) : (
            <Play className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
          )}
          <span>
            {isSpeakingBrowser
              ? "Arrêter l'écoute brouillon"
              : "Écoute brouillon instantanée"}
          </span>
        </button>

        {!readOnly && (
          <button
            type="button"
            disabled={bibleLocked || isGeneratingGemini}
            onClick={() => void handleGeminiVoiceTest()}
            className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md bg-[#34D399] px-4 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-50 md:h-9 md:min-h-0 md:min-w-0"
          >
            {isGeneratingGemini ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {isGeneratingGemini
                ? "Génération en cours…"
                : "Générer un essai voix finale (Gemini)"}
            </span>
          </button>
        )}
      </div>

      <p className="mt-2 text-[11px] text-[#949494]">
        « Écoute brouillon » utilise la voix synthétique du navigateur pour tester le rythme ; «
        Générer un essai voix finale (Gemini) » produit la vraie voix du casting.
      </p>

      {browserSpeechNote && (
        <p role="status" className="mt-2.5 text-xs text-[#A3A3AD]">
          {browserSpeechNote}
        </p>
      )}

      {geminiError && (
        <p role="alert" className="mt-2.5 text-xs font-semibold text-[#FB7185]">
          {geminiError}
        </p>
      )}

      {lastVoiceTest && (
        <div className="mt-4">
          <MediaAudioPreview
            key={resolvedAudioUrl ?? lastVoiceTest.sha256}
            src={resolvedAudioUrl}
            label={`Essai voix finale · ${formatReadableRefLabel(lastVoiceTest.speaker)} (${lastVoiceTest.voice_label ?? lastVoiceTest.voice})`}
          />
        </div>
      )}

      <VoiceCastingEditor readOnly={readOnly || bibleLocked} />
    </section>
  );
}
