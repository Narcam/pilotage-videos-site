import type {
  EpisodeScene,
  IntensiteMusicaleH,
  MontagePlanPatch,
  TransitionMontageH,
} from "../../contracts/companionSchemas";
import {
  INTENSITE_MUSICALE_OPTIONS_H,
  SCENE1_TRANSITION_OPTIONS_H,
  TRANSITION_OPTIONS_H,
} from "../../lib/montagePlanLabels";

interface MontagePlanSceneControlsProps {
  scene: EpisodeScene;
  sceneIndex: number;
  disabled: boolean;
  onPatchMontagePlan: (patch: MontagePlanPatch) => void;
}

export function MontagePlanSceneControls({
  scene,
  sceneIndex,
  disabled,
  onPatchMontagePlan,
}: MontagePlanSceneControlsProps) {
  const sceneIntensity: IntensiteMusicaleH = scene.intensite_musicale ?? "normale";
  const sceneTransition: TransitionMontageH =
    scene.transition_entree ?? scene.transition_scene ?? "coupe_franche";
  const sceneTransitionOptions =
    sceneIndex <= 0 ? SCENE1_TRANSITION_OPTIONS_H : TRANSITION_OPTIONS_H;

  return (
    <div className="flex flex-col gap-2 rounded-md border border-[#2C2C34] bg-[#121212] p-2.5">
      <p className="text-[11px] font-semibold text-[#38BDF8]">
        Scène {scene.acte} · {scene.titre}
      </p>
      <div className="flex flex-col gap-1">
        <label htmlFor="montage-scene-transition" className="text-[11px] font-semibold text-[#A3A3AD]">
          Transition d&apos;entrée de la scène
        </label>
        <select
          id="montage-scene-transition"
          aria-label="Transition d'entrée de la scène"
          disabled={disabled}
          value={sceneTransition}
          onChange={(e) =>
            onPatchMontagePlan({
              scenes: [{ scene_id: scene.scene_id, transition_entree: e.target.value as TransitionMontageH }],
            })
          }
          className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 py-1.5 text-xs text-[#F2F2F2] md:min-h-0"
        >
          {sceneTransitionOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="montage-scene-intensity" className="text-[11px] font-semibold text-[#A3A3AD]">
          Intensité musicale
        </label>
        <select
          id="montage-scene-intensity"
          aria-label="Intensité musicale"
          disabled={disabled}
          value={sceneIntensity}
          onChange={(e) =>
            onPatchMontagePlan({
              scenes: [{ scene_id: scene.scene_id, intensite_musicale: e.target.value as IntensiteMusicaleH }],
            })
          }
          className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 py-1.5 text-xs text-[#F2F2F2] md:min-h-0"
        >
          {INTENSITE_MUSICALE_OPTIONS_H.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
