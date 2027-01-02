import type {
  CameraMovement,
  EpisodePlan,
  RaccordSceneMode,
} from "../../contracts/companionSchemas";
import type { UpdateClipPayload } from "../../lib/companionClient";

interface ClipSceneCompleteControlsProps {
  plan: EpisodePlan;
  cameraMovements: CameraMovement[];
  disabled?: boolean;
  onUpdateClip: (payload: UpdateClipPayload) => Promise<void>;
}

export function ClipSceneCompleteControls({
  plan,
  cameraMovements,
  disabled = false,
  onUpdateClip,
}: ClipSceneCompleteControlsProps) {
  return (
    <div
      aria-label="Paramètres Scène complète du clip"
      className="flex flex-col gap-2.5 rounded-lg border border-[#38BDF8]/40 bg-[#121212] p-3 text-xs"
    >
      <p className="font-bold text-[#38BDF8]">Repère Scène complète</p>

      <label className="flex flex-col gap-1 text-[11px] text-[#A3A3AD]">
        <span>Mouvement de caméra</span>
        <select
          aria-label="Mouvement de caméra"
          disabled={disabled}
          value={plan.camera_movement_id ?? ""}
          onChange={(e) => {
            void onUpdateClip({
              camera_movement_id: e.target.value || null,
            });
          }}
          className="min-h-[38px] rounded border border-[#7A7A7A] bg-[#1B1B20] px-2 text-xs text-[#F2F2F2]"
        >
          <option value="">Automatique (aucun mouvement imposé)</option>
          {cameraMovements.map((m) => (
            <option key={m.id} value={m.id}>
              {m.category_fr} — {m.label_fr}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-[11px] text-[#A3A3AD]">
        <span>Raccord dans la scène</span>
        <select
          aria-label="Raccord dans la scène"
          disabled={disabled}
          value={plan.raccord_scene_mode ?? "coupe_franche"}
          onChange={(e) => {
            void onUpdateClip({
              raccord_scene_mode: e.target.value as RaccordSceneMode,
            });
          }}
          className="min-h-[38px] rounded border border-[#7A7A7A] bg-[#1B1B20] px-2 text-xs text-[#F2F2F2]"
        >
          <option value="coupe_franche">Coupe franche</option>
          <option value="continuer_derniere_image">Plan continu</option>
        </select>
      </label>

      <label className="inline-flex items-center gap-2 text-[11px] text-[#F2F2F2]">
        <input
          type="checkbox"
          checked={Boolean(plan.include_keyframe_in_scene_prompt)}
          disabled={disabled}
          onChange={(e) => {
            void onUpdateClip({
              include_keyframe_in_scene_prompt: e.target.checked,
            });
          }}
          className="h-4 w-4 accent-[#38BDF8]"
        />
        <span>Inclure cette image clé dans les ingrédients de la scène</span>
      </label>
    </div>
  );
}
