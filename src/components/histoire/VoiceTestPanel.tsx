import { Mic, Play, Square, Volume2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useStudioStore } from "../../hooks/useStudioStore";
import { resolveCompanionMediaUrl } from "../../lib/companionClient";
import { MediaAudioPreview } from "../MediaPreview";

interface VoiceTestPanelProps {
  readOnly: boolean;
}

export function VoiceTestPanel({ readOnly }: VoiceTestPanelProps) {
  const {
    selectedProject,
    episodeDetail,
    bible,
    lastVoiceTest,
    runVoiceTest,
  } = useStudioStore();

  const speakerOptions = useMemo(() => {
    const entries = bible ? Object.entries(bible.casting_voix) : [];
    const mapped = entries.map(([key, val]) => {
      const info =
        typeof val === "object" && val !== null ? (val as Record<string, unknown>) : {};
      const cleanName = key.replace(/^REF_PERSO_/, "");
      const voiceName = String(info.nom_voix ?? info.voice_id ?? "Charon");
      return {
        speaker: key,
        label: `${cleanName} (${voiceName})`,
        voice: voiceName,
      };
    });
    if (!mapped.some((m) => m.speaker === "NARRATEUR")) {
      mapped.push({
        speaker: "NARRATEUR",
        label: "Narrateur (Charon)",
        voice: "Charon",
      });
    }
    return mapped;
  }, [bible]);

  const [selectedSpeaker, setSelectedSpeaker] = useState(
    speakerOptions[0]?.speaker ?? "NARRATEUR",
  );
  const [sampleText, setSampleText] = useState(
    "La brume s'étend sur les galets noirs, immobile et froide.",
  );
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
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  if (!episodeDetail) {
    return null;
  }

  const chosenOption =
    speakerOptions.find((o) => o.speaker === selectedSpeaker) ?? speakerOptions[0];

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
    const utterance = new window.SpeechSynthesisUtterance(
      sampleText.trim() || "Test de lecture vocale en français.",
    );
    utterance.lang = "fr-FR";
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

      <div className="mt-4 grid gap-3 sm:grid-cols-[240px_minmax(0,1fr)]">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="voice-test-speaker" className="text-xs font-semibold text-[#A3A3AD]">
            Personnage / Voix
          </label>
          <select
            id="voice-test-speaker"
            value={selectedSpeaker}
            onChange={(e) => setSelectedSpeaker(e.target.value)}
            className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#121212] px-2.5 text-xs text-[#F2F2F2] md:h-9 md:min-h-0"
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
            Phrase d'essai en français
          </label>
          <input
            id="voice-test-text"
            type="text"
            readOnly={readOnly}
            value={sampleText}
            onChange={(e) => setSampleText(e.target.value)}
            className="min-h-[44px] w-full rounded-md border border-[#7A7A7A] bg-[#121212] px-3 text-xs text-[#F2F2F2] md:h-9 md:min-h-0"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleBrowserDraftListen}
          className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#24242A] px-3.5 text-xs font-bold text-[#F2F2F2] hover:bg-[#2C2C34] md:h-9 md:min-h-0 md:min-w-0"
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
            disabled={isGeneratingGemini}
            onClick={() => void handleGeminiVoiceTest()}
            className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md bg-[#34D399] px-4 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-50 md:h-9 md:min-h-0 md:min-w-0"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            <span>
              {isGeneratingGemini
                ? "Génération en cours..."
                : "Générer un essai voix finale (Gemini)"}
            </span>
          </button>
        )}
      </div>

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
            src={resolvedAudioUrl}
            label={`Essai voix finale · ${lastVoiceTest.speaker} (${lastVoiceTest.voice})`}
          />
        </div>
      )}
    </section>
  );
}
