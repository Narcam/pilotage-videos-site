import { Clapperboard } from "lucide-react";
import type { EpisodePlan, EpisodeScene } from "../../contracts/companionSchemas";
import { useStudioStore } from "../../hooks/useStudioStore";
import { SceneAudioRescueSection } from "./SceneAudioRescueSection";
import { SceneIngredientsList } from "./SceneIngredientsList";
import { ScenePromptCard } from "./ScenePromptCard";
import { SceneRushesSection } from "./SceneRushesSection";

interface SceneCompletePanelProps {
  projectId: string;
  episodeId: string;
  scene: EpisodeScene;
  scenePlans: EpisodePlan[];
  readOnly: boolean;
  canLoadCompanionMedia: boolean;
  isFixture: boolean;
}

export function SceneCompletePanel({
  projectId,
  episodeId,
  scene,
  scenePlans,
  readOnly,
  canLoadCompanionMedia,
  isFixture,
}: SceneCompletePanelProps) {
  const {
    flowInbox,
    episodeReferences,
    updateSceneSettingsAction,
    generateScenePromptAction,
    uploadSceneRushAction,
    reorderSceneRushesAction,
    updateSceneRushAction,
    deleteSceneRushAction,
    exportSceneIngredientsPackAction,
    updateSceneVoiceRescueAction,
  } = useStudioStore();

  return (
    <section
      aria-label="Panneau Scène complète"
      className="flex min-w-0 flex-col gap-3 rounded-xl border border-[#38BDF8]/40 bg-[#1B1B20] p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clapperboard className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
          <h2 className="text-sm font-bold text-[#F2F2F2]">
            Scène complète · {scene.scene_id} — {scene.titre}
          </h2>
        </div>
        <span className="rounded-full bg-[#38BDF8]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#38BDF8]">
          Mode Scène complète IA
        </span>
      </div>

      <SceneRushesSection
        projectId={projectId}
        episodeId={episodeId}
        scene={scene}
        scenePlans={scenePlans}
        flowInbox={flowInbox}
        readOnly={readOnly}
        canLoadCompanionMedia={canLoadCompanionMedia}
        isFixture={isFixture}
        onUploadRush={(payload) => uploadSceneRushAction(scene.scene_id, payload)}
        onReorderRushes={(payload) => reorderSceneRushesAction(scene.scene_id, payload)}
        onUpdateRush={(rushId, payload) => updateSceneRushAction(scene.scene_id, rushId, payload)}
        onDeleteRush={(rushId) => deleteSceneRushAction(scene.scene_id, rushId)}
      />

      <SceneIngredientsList
        projectId={projectId}
        episodeId={episodeId}
        scene={scene}
        episodeReferences={episodeReferences}
        readOnly={readOnly}
        canLoadCompanionMedia={canLoadCompanionMedia}
        isFixture={isFixture}
        onUpdateIngredients={(refs) =>
          updateSceneSettingsAction(scene.scene_id, { ingredient_refs: refs })
        }
        onExportPack={() => exportSceneIngredientsPackAction(scene.scene_id)}
      />

      <ScenePromptCard
        scene={scene}
        readOnly={readOnly}
        onUpdateSettings={(payload) => updateSceneSettingsAction(scene.scene_id, payload)}
        onGeneratePrompt={(payload) => generateScenePromptAction(scene.scene_id, payload)}
      />

      <SceneAudioRescueSection
        scene={scene}
        readOnly={readOnly}
        onUpdateSettings={(payload) => updateSceneSettingsAction(scene.scene_id, payload)}
        onUpdateVoiceRescue={(payload) => updateSceneVoiceRescueAction(scene.scene_id, payload)}
      />
    </section>
  );
}
