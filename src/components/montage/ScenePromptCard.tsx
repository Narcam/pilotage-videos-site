import { BookOpen, Copy, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import type {
  EpisodeScene,
  ScenePromptResult,
  TargetToolV14,
} from "../../contracts/companionSchemas";
import type {
  GenerateScenePromptPayload,
  UpdateSceneSettingsPayload,
} from "../../lib/companionClient";

interface ScenePromptCardProps {
  scene: EpisodeScene;
  readOnly: boolean;
  onUpdateSettings: (payload: UpdateSceneSettingsPayload) => Promise<void>;
  onGeneratePrompt: (payload?: GenerateScenePromptPayload) => Promise<ScenePromptResult | null>;
}

export function ScenePromptCard({
  scene,
  readOnly,
  onUpdateSettings,
  onGeneratePrompt,
}: ScenePromptCardProps) {
  const [targetTool, setTargetTool] = useState<TargetToolV14>(scene.target_tool ?? "google_flow");
  const [directionEn, setDirectionEn] = useState(scene.acting_notes?.scene_direction_en ?? "");
  const [promptText, setPromptText] = useState(scene.prompt_en ?? "");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setTargetTool(scene.target_tool ?? "google_flow");
    setDirectionEn(scene.acting_notes?.scene_direction_en ?? "");
    setPromptText(scene.prompt_en ?? "");
  }, [scene.scene_id, scene.target_tool, scene.acting_notes?.scene_direction_en, scene.prompt_en]);

  const handleGenerate = async () => {
    if (readOnly) {
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await onGeneratePrompt({ target_tool: targetTool });
      if (res) {
        setPromptText(res.prompt_en);
      }
      setFeedback("Prompt de scène généré.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Impossible de générer le prompt.");
    } finally {
      setBusy(false);
    }
  };

  const handleSavePrompt = async () => {
    if (readOnly) {
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      await onUpdateSettings({
        target_tool: targetTool,
        prompt_en: promptText,
        prompt_edited_manually: true,
        acting_notes: {
          scene_direction_en: directionEn,
          character_motives: scene.acting_notes?.character_motives ?? [],
        },
      });
      setFeedback("Prompt de scène enregistré.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Impossible d'enregistrer le prompt.");
    } finally {
      setBusy(false);
    }
  };

  const copyText = async (text: string, label: string) => {
    if (!text.trim()) {
      setErrorMsg(`Aucun contenu à copier pour ${label}.`);
      return;
    }
    setErrorMsg(null);
    try {
      await navigator.clipboard.writeText(text);
      setFeedback(`${label} copié.`);
    } catch {
      setFeedback(`${label} prêt à copier.`);
    }
  };

  return (
    <section
      aria-label="Prompt de scène et brief Notebook"
      className="flex flex-col gap-3 rounded-lg border border-[#2C2C34] bg-[#121212] p-3.5 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-bold text-[#F2F2F2]">
          <Sparkles className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
          <span>Prompt de Scène &amp; Brief Notebook</span>
        </div>

        <label className="inline-flex items-center gap-2 text-[11px] text-[#A3A3AD]">
          <span>Outil cible :</span>
          <select
            aria-label="Outil cible pour le prompt de scène"
            disabled={readOnly || busy}
            value={targetTool}
            onChange={(e) => {
              const nextTool = e.target.value as TargetToolV14;
              setTargetTool(nextTool);
              if (!readOnly) {
                void onUpdateSettings({ target_tool: nextTool });
              }
            }}
            className="min-h-[34px] rounded border border-[#7A7A7A] bg-[#1B1B20] px-2 text-xs text-[#F2F2F2] disabled:opacity-60"
          >
            <option value="google_flow">Google Flow</option>
            <option value="meta_muse_2">Meta Muse 2</option>
          </select>
        </label>
      </div>

      <details className="rounded border border-[#2C2C34] bg-[#1B1B20] p-2">
        <summary className="cursor-pointer text-[11px] font-semibold text-[#A3A3AD]">
          Direction de scène &amp; intentions de jeu
        </summary>
        <textarea
          aria-label="Direction de scène (acting_notes)"
          rows={2}
          readOnly={readOnly}
          value={directionEn}
          onChange={(e) => setDirectionEn(e.target.value)}
          placeholder="Ex. Subtle tension, slow gaze toward the misty horizon."
          className="mt-2 w-full rounded border border-[#7A7A7A] bg-[#121212] p-2 text-xs text-[#F2F2F2]"
        />
      </details>

      {!readOnly && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGenerate()}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded bg-[#F59E0B] px-3 font-bold text-[#121212] hover:opacity-90 disabled:opacity-45"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Générer le prompt de scène</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSavePrompt()}
            className="inline-flex min-h-[36px] items-center rounded border border-[#34D399] bg-[#1B1B20] px-3 font-bold text-[#34D399] hover:bg-[#24242A] disabled:opacity-45"
          >
            Enregistrer le prompt
          </button>
        </div>
      )}

      <textarea
        aria-label="Prompt de scène (anglais)"
        rows={4}
        readOnly={readOnly}
        value={promptText}
        onChange={(e) => setPromptText(e.target.value)}
        placeholder="Le prompt de scène s'affichera ici..."
        className="w-full rounded border border-[#7A7A7A] bg-[#1B1B20] p-2.5 text-xs text-[#F2F2F2]"
      />

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void copyText(promptText, "Prompt")}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded border border-[#7A7A7A] bg-[#1B1B20] px-3 text-[11px] font-semibold text-[#F2F2F2] hover:bg-[#24242A]"
        >
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Copier le prompt</span>
        </button>

        <button
          type="button"
          onClick={() => void copyText(scene.notebook_brief_md ?? "", "Brief Notebook")}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded border border-[#38BDF8] bg-[#1B1B20] px-3 text-[11px] font-semibold text-[#38BDF8] hover:bg-[#24242A]"
        >
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Copier le brief complet pour Notebook</span>
        </button>
      </div>

      {feedback && (
        <p role="status" className="text-[11px] font-semibold text-[#34D399]">
          {feedback}
        </p>
      )}
      {errorMsg && (
        <p role="alert" className="text-[11px] font-semibold text-[#FB7185]">
          {errorMsg}
        </p>
      )}
    </section>
  );
}
