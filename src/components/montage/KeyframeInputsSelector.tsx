import type {
  EpisodePlan,
  EpisodeReference,
  EpisodeReferenceVariant,
  InspirationImageItem,
} from "../../contracts/companionSchemas";
import { formatReadableRefLabel, formatRefCategoryBadge } from "../histoire/refFormatters";
import { KeyframeInputCheckList, type KeyframeCheckOption } from "./KeyframeInputCheckList";

export const MAX_KEYFRAME_INPUTS = 8;

interface KeyframeInputsSelectorProps {
  mode: "from_scratch" | "retouch_current";
  hasKeyframe: boolean;
  hasPlanMaitre: boolean;
  isPlanMaitreClip: boolean;
  episodeReferences: EpisodeReference[];
  episodeVariants: EpisodeReferenceVariant[];
  episodeInspirations: InspirationImageItem[];
  scenePlans: EpisodePlan[];
  currentPlanId: string;
  selectedRefIds: string[];
  selectedVariantIds: string[];
  selectedInspirationIds: string[];
  selectedKeyframeClipIds: string[];
  disabled: boolean;
  onChangeRefs: (ids: string[]) => void;
  onChangeVariants: (ids: string[]) => void;
  onChangeInspirations: (ids: string[]) => void;
  onChangeKeyframes: (ids: string[]) => void;
}

function toggleId(list: string[], id: string, limitReached: boolean): string[] {
  if (list.includes(id)) {
    return list.filter((item) => item !== id);
  }
  if (limitReached) {
    return list;
  }
  return [...list, id];
}

export function KeyframeInputsSelector({
  mode,
  hasKeyframe,
  hasPlanMaitre,
  isPlanMaitreClip,
  episodeReferences,
  episodeVariants,
  episodeInspirations,
  scenePlans,
  currentPlanId,
  selectedRefIds,
  selectedVariantIds,
  selectedInspirationIds,
  selectedKeyframeClipIds,
  disabled,
  onChangeRefs,
  onChangeVariants,
  onChangeInspirations,
  onChangeKeyframes,
}: KeyframeInputsSelectorProps) {
  const baseSlots =
    (mode === "retouch_current" && hasKeyframe ? 1 : 0) +
    (hasPlanMaitre && !isPlanMaitreClip ? 1 : 0);
  const totalCount =
    baseSlots +
    selectedRefIds.length +
    selectedVariantIds.length +
    selectedInspirationIds.length +
    selectedKeyframeClipIds.length;
  const limitReached = totalCount >= MAX_KEYFRAME_INPUTS;

  const refOptions: KeyframeCheckOption[] = episodeReferences
    .filter((r) => !r.ref_id.includes("__"))
    .map((ref) => ({
      id: ref.ref_id,
      label: formatReadableRefLabel(ref.ref_id, ref.nom_lisible),
      badge: formatRefCategoryBadge(ref.ref_type),
    }));

  const variantOptions: KeyframeCheckOption[] = episodeVariants.map((v) => {
    const checked = selectedVariantIds.includes(v.ref_id);
    const cat = formatRefCategoryBadge(v.entity_type || v.ref_id);
    return {
      id: v.ref_id,
      label: v.label || formatReadableRefLabel(v.ref_id),
      badge: checked ? `Remplace la base · ${cat}` : cat,
      accentClass: "accent-[#38BDF8]",
      badgeClass: "rounded bg-[#38BDF8]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#38BDF8]",
    };
  });

  const inspOptions: KeyframeCheckOption[] = episodeInspirations.map((insp) => {
    const note = insp.note_fr?.trim();
    return {
      id: insp.id,
      label: note ? `${insp.filename} (${note})` : insp.filename,
      accentClass: "accent-[#A78BFA]",
    };
  });

  const otherSceneKeyframes = scenePlans.filter(
    (p) =>
      !p.is_cut &&
      p.plan_id !== currentPlanId &&
      p.has_keyframe &&
      p.keyframe_validated === true,
  );

  return (
    <div className="flex flex-col gap-2 rounded-md border border-[#2C2C34] bg-[#121212] p-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-[#F2F2F2]">
          Images de référence à joindre
        </span>
        <span
          data-testid="keyframe-inputs-counter"
          className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
            limitReached ? "bg-[#F59E0B]/20 text-[#F59E0B]" : "bg-[#24242A] text-[#38BDF8]"
          }`}
        >
          {totalCount} / {MAX_KEYFRAME_INPUTS}
        </span>
      </div>

      {limitReached && (
        <p className="text-[11px] font-semibold text-[#F59E0B]" role="status">
          Limite atteinte : {MAX_KEYFRAME_INPUTS} images maximum par génération ou retouche.
        </p>
      )}

      <KeyframeInputCheckList
        legend="Références (personnages, décors, éléments)"
        options={refOptions}
        selectedIds={selectedRefIds}
        disabled={disabled}
        limitReached={limitReached}
        onToggle={(id) => onChangeRefs(toggleId(selectedRefIds, id, limitReached))}
      />

      <KeyframeInputCheckList
        legend="Variantes d'état (remplace la base correspondante)"
        legendClassName="text-[11px] font-semibold text-[#38BDF8]"
        options={variantOptions}
        selectedIds={selectedVariantIds}
        disabled={disabled}
        limitReached={limitReached}
        onToggle={(id) => onChangeVariants(toggleId(selectedVariantIds, id, limitReached))}
      />

      <KeyframeInputCheckList
        legend="Images d'inspiration (0 cochée par défaut)"
        options={inspOptions}
        selectedIds={selectedInspirationIds}
        disabled={disabled}
        limitReached={limitReached}
        onToggle={(id) => onChangeInspirations(toggleId(selectedInspirationIds, id, limitReached))}
      />

      <fieldset className="flex flex-col gap-1">
        <legend className="text-[11px] font-semibold text-[#A3A3AD]">
          Autres images clés validées de la scène
        </legend>
        {otherSceneKeyframes.length === 0 ? (
          <p className="text-[11px] text-[#949494]">
            Aucune autre image clé validée dans cette scène
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {otherSceneKeyframes.map((scPlan) => {
              const checked = selectedKeyframeClipIds.includes(scPlan.clip_code);
              return (
                <label
                  key={scPlan.plan_id}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-2 py-1 text-[11px] ${
                    checked
                      ? "border-[#34D399] bg-[#13221D] text-[#34D399]"
                      : "border-[#2C2C34] bg-[#1B1B20] text-[#F2F2F2]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled || (!checked && limitReached)}
                    onChange={() =>
                      onChangeKeyframes(
                        toggleId(selectedKeyframeClipIds, scPlan.clip_code, limitReached),
                      )
                    }
                    className="h-3.5 w-3.5 accent-[#34D399]"
                  />
                  <span>{scPlan.clip_code}</span>
                </label>
              );
            })}
          </div>
        )}
      </fieldset>
    </div>
  );
}
