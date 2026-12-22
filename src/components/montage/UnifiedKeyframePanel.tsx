import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import type {
  EpisodePlan,
  EpisodeReference,
  EpisodeReferenceVariant,
  EpisodeScene,
  InspirationImageItem,
  UsedKeyframeInput,
} from "../../contracts/companionSchemas";
import type {
  CreateEpisodeReferenceVariantPayload,
  UnifiedKeyframeGeneratePayload,
} from "../../lib/companionClient";
import type { CharacterVariantOption } from "./CharacterVariantsPanel";
import { KeyframeActionButtons, KeyframeModeToggle, type KeyframeMode } from "./KeyframeGenerateControls";
import { KeyframeInputsSelector } from "./KeyframeInputsSelector";
import { KeyframeVersionNavigator } from "./KeyframeVersionNavigator";
import { StateVariantCreator } from "./StateVariantCreator";

interface UnifiedKeyframePanelProps {
  projectId: string;
  episodeId: string;
  aspectRatio: string;
  plan: EpisodePlan;
  currentScene: EpisodeScene | null;
  scenePlans: EpisodePlan[];
  isFixture: boolean;
  episodeReferences: EpisodeReference[];
  episodeVariants: EpisodeReferenceVariant[];
  episodeInspirations: InspirationImageItem[];
  defaultCharacter: string;
  characterOptions: CharacterVariantOption[];
  locationOptions: CharacterVariantOption[];
  elementOptions: CharacterVariantOption[];
  busyAction: string | null;
  onGenerateUnified: (payload: UnifiedKeyframeGeneratePayload) => Promise<UsedKeyframeInput[]>;
  onUploadKeyframe?: (file: File) => Promise<void>;
  onSelectActiveKeyframe: (versionIndex: number) => Promise<void>;
  onValidateKeyframe?: (versionId: string, validated: boolean) => Promise<void>;
  onDeleteKeyframeVersion?: (versionId: string) => Promise<void>;
  onCreateVariant: (payload: CreateEpisodeReferenceVariantPayload) => Promise<void>;
}

export function UnifiedKeyframePanel({
  projectId,
  episodeId,
  aspectRatio,
  plan,
  currentScene,
  scenePlans,
  isFixture,
  episodeReferences,
  episodeVariants,
  episodeInspirations,
  defaultCharacter,
  characterOptions,
  locationOptions,
  elementOptions,
  busyAction,
  onGenerateUnified,
  onUploadKeyframe,
  onSelectActiveKeyframe,
  onValidateKeyframe,
  onDeleteKeyframeVersion,
  onCreateVariant,
}: UnifiedKeyframePanelProps) {
  const activeIndex = plan.versions?.keyframe?.active_index ?? 0;

  const [mode, setMode] = useState<KeyframeMode>("from_scratch");
  const [promptFr, setPromptFr] = useState(plan.description_fr ?? plan.description_visuelle ?? "");
  const [selectedRefIds, setSelectedRefIds] = useState<string[]>([]);
  const [selectedVariantIds, setSelectedVariantIds] = useState<string[]>(
    plan.variantes_personnages ?? [],
  );
  const [selectedInspirationIds, setSelectedInspirationIds] = useState<string[]>([]);
  const [selectedKeyframeIds, setSelectedKeyframeIds] = useState<string[]>([]);
  const [previewIndex, setPreviewIndex] = useState(activeIndex);
  const [usedInputs, setUsedInputs] = useState<UsedKeyframeInput[]>([]);

  useEffect(() => {
    setMode("from_scratch");
    setPromptFr(plan.description_fr ?? plan.description_visuelle ?? "");
    setSelectedRefIds([]);
    setSelectedVariantIds(plan.variantes_personnages ?? []);
    setSelectedInspirationIds([]);
    setSelectedKeyframeIds([]);
    setUsedInputs([]);
  }, [plan.plan_id]);

  useEffect(() => {
    setPreviewIndex(activeIndex);
  }, [activeIndex, plan.plan_id]);

  const isBusy =
    busyAction === "regen-kf" ||
    busyAction === "regen-kf-batch" ||
    busyAction === "select-kf" ||
    busyAction === "upload-kf";

  const handleGenerate = async (count: 1 | 3) => {
    const inputs = await onGenerateUnified({
      mode,
      prompt_fr: promptFr.trim() || plan.description_visuelle,
      reference_ids: selectedRefIds,
      variant_ids: selectedVariantIds,
      inspiration_ids: selectedInspirationIds,
      keyframe_clip_ids: selectedKeyframeIds,
      preserve_composition: mode === "retouch_current" ? true : undefined,
      count: mode === "retouch_current" ? 1 : count,
      compile_fr_en: true,
    });
    setUsedInputs(inputs);
  };

  return (
    <div
      aria-busy={isBusy}
      className="flex flex-col gap-2.5 rounded-lg border border-[#2C2C34] bg-[#1B1B20] p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#F2F2F2]">Image clé &amp; retouche</span>
        {plan.stale_rush && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FB7185] px-2 py-0.5 text-[11px] font-bold text-[#121212]">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>Vidéo à rafraîchir</span>
          </span>
        )}
      </div>

      <KeyframeVersionNavigator
        projectId={projectId}
        episodeId={episodeId}
        aspectRatio={aspectRatio}
        plan={plan}
        currentScene={currentScene}
        isFixture={isFixture}
        previewIndex={previewIndex}
        busyAction={busyAction}
        usedInputs={usedInputs}
        onStepPreview={setPreviewIndex}
        onSelectActiveKeyframe={onSelectActiveKeyframe}
        onValidateKeyframe={onValidateKeyframe}
        onDeleteKeyframeVersion={onDeleteKeyframeVersion}
      />

      <KeyframeModeToggle
        mode={mode}
        hasKeyframe={plan.has_keyframe}
        promptFr={promptFr}
        onModeChange={(next) => {
          setMode(next);
          if (next === "retouch_current") {
            setPromptFr("");
          }
        }}
        onPromptChange={setPromptFr}
      />
      <KeyframeInputsSelector
        mode={mode}
        hasKeyframe={plan.has_keyframe}
        hasPlanMaitre={Boolean(currentScene?.has_plan_maitre)}
        isPlanMaitreClip={Boolean(plan.est_plan_maitre)}
        episodeReferences={episodeReferences}
        episodeVariants={episodeVariants}
        episodeInspirations={episodeInspirations}
        scenePlans={scenePlans}
        currentPlanId={plan.plan_id}
        selectedRefIds={selectedRefIds}
        selectedVariantIds={selectedVariantIds}
        selectedInspirationIds={selectedInspirationIds}
        selectedKeyframeClipIds={selectedKeyframeIds}
        disabled={busyAction !== null}
        onChangeRefs={setSelectedRefIds}
        onChangeVariants={setSelectedVariantIds}
        onChangeInspirations={setSelectedInspirationIds}
        onChangeKeyframes={setSelectedKeyframeIds}
      />

      <KeyframeActionButtons
        mode={mode}
        promptFr={promptFr}
        busyAction={busyAction}
        isBusy={isBusy}
        onGenerate={(count) => void handleGenerate(count)}
        onUploadKeyframe={onUploadKeyframe}
      />
      <StateVariantCreator
        disabled={busyAction !== null}
        isCreating={busyAction === "create-variant"}
        defaultCharacter={defaultCharacter}
        characterOptions={characterOptions}
        locationOptions={locationOptions}
        elementOptions={elementOptions}
        onCreateVariant={onCreateVariant}
      />
    </div>
  );
}
