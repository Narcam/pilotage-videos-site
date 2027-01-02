import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Languages,
  Loader2,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useKeyedDebounce } from "../../hooks/useDebouncedCallback";
import type {
  BibleSummaryResponse,
  EpisodeDetailResponse,
  EpisodePlan,
  EpisodeReference,
} from "../../contracts/companionSchemas";
import { useStudioStore } from "../../hooks/useStudioStore";
import {
  resolveCompanionMediaUrl,
} from "../../lib/companionClient";
import { computeFixtureVoiceFit } from "../../lib/fixtureData";
import { readImageFileAsBase64 } from "../../lib/imageUploadUtils";
import { formatReadableRefLabel, sanitizeMontageUiMessage } from "../histoire/refFormatters";
import { MediaAudioPreview } from "../MediaPreview";
import { ClipSceneCompleteControls } from "./ClipSceneCompleteControls";
import { ClipVideoPanel, type VideoCompareMode } from "./ClipVideoPanel";
import { FabricationModeControl } from "./FabricationModeControl";
import { MobileClipNotesPanel } from "./MobileClipNotesPanel";
import { MontagePlanClipControls } from "./MontagePlanClipControls";
import { EndKeyframePanel } from "./EndKeyframePanel";
import { ReadOnlyClipDetails } from "./ReadOnlyClipDetails";
import { fabricationDisplayLabel } from "./TimelinePanel";
import { UnifiedKeyframePanel } from "./UnifiedKeyframePanel";
import { WaveformTrack } from "./WaveformTrack";

const VOCAL_CUES = ["[soupir]", "[hésite]", "[murmure]", "[rire bref]"] as const;

const NATURAL_VOCAL_STYLES = [
  "Posée et chaleureuse",
  "Intime et chuchotée",
  "Vive et déterminée",
  "Inquiète et haletante",
  "Émue et tremblante",
  "Grave et solennelle",
] as const;

interface ClipInspectorPanelProps {
  projectId: string;
  episodeId: string;
  aspectRatio: string;
  plan: EpisodePlan | null;
  readOnly: boolean;
  canLoadCompanionMedia: boolean;
  compareMode?: VideoCompareMode;
  onCompareModeChange?: (mode: VideoCompareMode) => void;
  onAfterDiscard: () => void;
  onAfterRestore: (planId: string) => void;
}

function voiceFitBadge(status: "ok" | "tight" | "overflow" | "ken_burns_auto"): {
  label: string;
  classes: string;
} {
  switch (status) {
    case "ken_burns_auto":
      return {
        label: "Automatique (Image animée 2D)",
        classes: "border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]",
      };
    case "overflow":
      return {
        label: "Voix trop longue",
        classes: "border-[#FB7185] bg-[#FB7185]/15 text-[#FB7185]",
      };
    case "tight":
      return {
        label: "Rythme serré",
        classes: "border-[#F59E0B] bg-[#F59E0B]/15 text-[#F59E0B]",
      };
    default:
      return {
        label: "Équilibre OK",
        classes: "border-[#34D399] bg-[#34D399]/15 text-[#34D399]",
      };
  }
}

export interface ClipCharacterOption {
  value: string;
  label: string;
}

function normalizeCharacterKey(raw: string): string {
  return raw
    .replace(/^REF_PERSO_/i, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function formatCharacterDisplayName(rawKeyOrName: string): string {
  return rawKeyOrName
    .replace(/^REF_PERSO_/i, "")
    .replace(/\s*\([^)]*\)\s*$/, "")
    .replace(/_/g, " ")
    .trim();
}

export function buildClipCharacterOptions({
  bible,
  episodeDetail,
  episodeReferences,
  currentValue,
}: {
  bible?: BibleSummaryResponse | null;
  episodeDetail?: EpisodeDetailResponse | null;
  episodeReferences?: EpisodeReference[];
  currentValue?: string | null;
}): {
  options: ClipCharacterOption[];
  selectedValue: string;
} {
  const options: ClipCharacterOption[] = [
    { value: "", label: "Aucun / non précisé" },
    { value: "NARRATEUR", label: "Narrateur (voix off)" },
  ];
  const seenKeys = new Set<string>(["narrateur"]);

  const addCandidate = (value: string, label: string) => {
    const cleanValue = value.trim();
    const cleanLabel = label.trim() || formatCharacterDisplayName(cleanValue);
    if (!cleanValue || !cleanLabel) {
      return;
    }
    const normValue = normalizeCharacterKey(cleanValue);
    const normLabel = normalizeCharacterKey(cleanLabel);
    if ((normValue && seenKeys.has(normValue)) || (normLabel && seenKeys.has(normLabel))) {
      return;
    }
    if (normValue) {
      seenKeys.add(normValue);
    }
    if (normLabel) {
      seenKeys.add(normLabel);
    }
    options.push({ value: cleanValue, label: cleanLabel });
  };

  // 3. Personnages canoniques de la Bible (characters puis casting_voix)
  for (const char of bible?.characters ?? []) {
    const displayName = formatCharacterDisplayName(char.id);
    const canonicalValue =
      (char.ref_id ?? "").trim() ||
      `REF_PERSO_${displayName.replace(/\s+/g, "_")}`;
    addCandidate(canonicalValue, displayName);
  }
  for (const key of Object.keys(bible?.casting_voix ?? {})) {
    const trimmedKey = key.trim();
    if (!trimmedKey || trimmedKey.toUpperCase() === "NARRATEUR") {
      continue;
    }
    const canonicalValue = /^REF_PERSO_/i.test(trimmedKey)
      ? trimmedKey
      : `REF_PERSO_${trimmedKey.replace(/\s+/g, "_")}`;
    addCandidate(canonicalValue, formatCharacterDisplayName(trimmedKey));
  }

  // 4. Nouveaux personnages propres à l'épisode
  for (const key of Object.keys(episodeDetail?.casting_voix ?? {})) {
    const trimmedKey = key.trim();
    if (!trimmedKey || trimmedKey.toUpperCase() === "NARRATEUR") {
      continue;
    }
    const canonicalValue = /^REF_PERSO_/i.test(trimmedKey)
      ? trimmedKey
      : `REF_PERSO_${trimmedKey.replace(/\s+/g, "_")}`;
    addCandidate(canonicalValue, formatCharacterDisplayName(trimmedKey));
  }
  for (const ref of episodeReferences ?? []) {
    if (ref.ref_id.includes("__")) {
      continue;
    }
    if (ref.ref_type === "PERSO" || /^REF_PERSO_/i.test(ref.ref_id)) {
      addCandidate(ref.ref_id, formatReadableRefLabel(ref.ref_id, ref.nom_lisible));
    }
  }
  for (const imgPath of episodeDetail?.reference_images ?? []) {
    const filename = imgPath.split(/[\\/]/).pop() ?? "";
    const stem = filename.replace(/\.[^.]+$/, "");
    if (!stem.includes("__") && /^REF_PERSO_/i.test(stem)) {
      addCandidate(stem, formatCharacterDisplayName(stem));
    }
  }

  // 5. Résolution / conservation de la valeur actuelle
  const trimmedCurrent = (currentValue ?? "").trim();
  if (!trimmedCurrent) {
    return { options, selectedValue: "" };
  }
  const exactMatch = options.find((opt) => opt.value === trimmedCurrent);
  if (exactMatch) {
    return { options, selectedValue: exactMatch.value };
  }
  const normCurrent = normalizeCharacterKey(trimmedCurrent);
  const normalizedMatch = options.find(
    (opt) =>
      opt.value !== "" &&
      (normalizeCharacterKey(opt.value) === normCurrent ||
        normalizeCharacterKey(opt.label) === normCurrent),
  );
  if (normalizedMatch) {
    return { options, selectedValue: normalizedMatch.value };
  }

  options.push({ value: trimmedCurrent, label: trimmedCurrent });
  return { options, selectedValue: trimmedCurrent };
}

export function ClipInspectorPanel({
  projectId,
  episodeId,
  aspectRatio,
  plan,
  readOnly,
  canLoadCompanionMedia,
  compareMode,
  onCompareModeChange,
  onAfterDiscard,
  onAfterRestore,
}: ClipInspectorPanelProps) {
  const {
    isFixture,
    bible,
    cameraMovements,
    episodeDetail,
    episodeReferences,
    episodeInspirations,
    episodeReferenceVariants,
    translateFrToEn,
    updateClipAction,
    patchMontagePlanAction,
    generateClipKeyframeUnifiedAction,
    selectClipActiveKeyframeAction,
    validateClipKeyframeAction,
    deleteClipKeyframeVersionAction,
    uploadClipKeyframeAction,
    uploadClipEndKeyframeAction,
    generateClipEndKeyframeAction,
    selectClipEndKeyframeAction,
    validateClipEndKeyframeAction,
    deleteClipEndKeyframeVersionAction,
    createEpisodeReferenceVariantAction,
    regenerateVoiceAction,
    selectVoiceVersionAction,
    discardClipAction,
    restoreClipAction,
  } = useStudioStore();

  const dialogueTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const { schedule: scheduleDebouncedSave } = useKeyedDebounce(350);

  const [descriptionFr, setDescriptionFr] = useState("");
  const [promptImageEn, setPromptImageEn] = useState("");
  const [dialogue, setDialogue] = useState("");
  const [personnage, setPersonnage] = useState("");
  const [emotionVocale, setEmotionVocale] = useState("");
  const [niveau, setNiveau] = useState<EpisodePlan["niveau_fabrication"]>("ANIMATION_FLOW");
  const [dureeCible, setDureeCible] = useState<number>(4);
  const [faceSide, setFaceSide] = useState<"left" | "center" | "right">("center");
  const [ambientVolumePct, setAmbientVolumePct] = useState<number>(0);

  const [activeTab, setActiveTab] = useState<"video" | "media" | "sheet">("video");
  const [promptEnOpen, setPromptEnOpen] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!plan) {
      return;
    }
    setDescriptionFr(plan.description_fr ?? plan.description_visuelle ?? "");
    setPromptImageEn(plan.prompt_image_en ?? "");
    setDialogue(plan.dialogue || plan.dialogues[0]?.replique || plan.voix_off || "");
    setPersonnage(plan.personnage ?? plan.dialogues[0]?.locuteur ?? "");
    setEmotionVocale(plan.emotion_vocale ?? plan.dialogues[0]?.emotion ?? "");
    setNiveau(plan.niveau_fabrication);
    setDureeCible(plan.duree_cible_sec ?? plan.duree_estimee_sec ?? 4);
    const fs = plan.face_side;
    setFaceSide(fs === "left" || fs === "right" ? fs : "center");
    setAmbientVolumePct(Math.round((plan.audio_natif_volume ?? 0) * 100));
    setStatusMsg(null);
    setWarningMsg(null);
    setErrorMsg(null);
    setPromptEnOpen(false);
  }, [plan?.plan_id, plan?.versions?.keyframe.active_index, plan?.versions?.voice.active_index, plan?.niveau_fabrication, plan?.duree_cible_sec, plan?.face_side, plan?.audio_natif_volume]);

  const liveVoiceFit = useMemo(() => {
    if (!plan) {
      return null;
    }
    const isDialogueUnchanged =
      dialogue.trim() === (plan.dialogue || plan.dialogues[0]?.replique || plan.voix_off || "").trim();
    return computeFixtureVoiceFit({
      niveau_fabrication: niveau,
      duree_rush_reelle_sec: plan.duree_rush_reelle_sec,
      duree_cible_sec: niveau === "KEN_BURNS_2D" ? null : dureeCible,
      palier_flow_sec: niveau === "KEN_BURNS_2D" ? null : Math.round(dureeCible),
      duree_estimee_sec: dureeCible,
      duree_audio_reelle_sec: isDialogueUnchanged ? plan.duree_audio_reelle_sec : undefined,
      dialogue,
      voix_off: plan.voix_off,
    });
  }, [dialogue, dureeCible, niveau, plan]);

  const { options: characterOptions, selectedValue: selectedPersonnageValue } = useMemo(
    () =>
      buildClipCharacterOptions({
        bible,
        episodeDetail,
        episodeReferences,
        currentValue: personnage,
      }),
    [bible, episodeDetail, episodeReferences, personnage],
  );

  const {
    options: variantCharacterOptions,
    selectedValue: defaultVariantCharacter,
  } = useMemo(() => {
    const rawCurrent =
      (personnage && personnage.toUpperCase() !== "NARRATEUR" ? personnage : "") ||
      plan?.personnages_presents.find((p) => p.toUpperCase() !== "NARRATEUR") ||
      "";
    const built = buildClipCharacterOptions({
      bible,
      episodeDetail,
      episodeReferences,
      currentValue: rawCurrent,
    });
    const filteredOptions = built.options.filter(
      (opt) => opt.value !== "" && opt.value !== "NARRATEUR",
    );
    const selected =
      built.selectedValue && built.selectedValue !== "NARRATEUR"
        ? built.selectedValue
        : filteredOptions[0]?.value ?? "";
    return { options: filteredOptions, selectedValue: selected };
  }, [bible, episodeDetail, episodeReferences, personnage, plan?.personnages_presents]);

  const clipEntities = useMemo(() => {
    if (!plan) {
      return [];
    }
    const seen = new Set<string>();
    const items: Array<{ key: string; label: string; kind: "character" | "variant" | "entry" }> = [];
    const pushItem = (rawKey: string, label: string, kind: "character" | "variant" | "entry") => {
      const cleanLabel = label.trim();
      const norm = cleanLabel.toLocaleLowerCase("fr");
      if (!cleanLabel || seen.has(norm)) {
        return;
      }
      seen.add(norm);
      items.push({ key: `${kind}-${rawKey}`, label: cleanLabel, kind });
    };
    if (plan.personnage) {
      pushItem(plan.personnage, formatReadableRefLabel(plan.personnage), "character");
    }
    for (const dlg of plan.dialogues) {
      if (dlg.locuteur) {
        pushItem(dlg.locuteur, formatReadableRefLabel(dlg.locuteur), "character");
      }
    }
    for (const p of plan.personnages_presents) {
      pushItem(p, formatReadableRefLabel(p), "character");
    }
    for (const vid of plan.variantes_personnages ?? []) {
      const match = episodeReferenceVariants.find((v) => v.ref_id === vid);
      pushItem(vid, match?.label || formatReadableRefLabel(vid), "variant");
    }
    for (const entry of plan.entrees_en_cours_de_plan ?? []) {
      const id = entry.ref_id || entry.entite_id || entry.label || "";
      if (id) {
        pushItem(id, formatReadableRefLabel(id, entry.label), "entry");
      }
    }
    return items;
  }, [episodeReferenceVariants, plan]);

  const locationOptions = useMemo(
    () =>
      episodeReferences
        .filter((r) => !r.ref_id.includes("__") && (r.ref_type === "DECOR" || /^REF_DECOR_/i.test(r.ref_id)))
        .map((r) => ({ value: r.ref_id, label: formatReadableRefLabel(r.ref_id, r.nom_lisible) })),
    [episodeReferences],
  );

  const elementOptions = useMemo(
    () =>
      episodeReferences
        .filter((r) => !r.ref_id.includes("__") && (r.ref_type === "AUTRE" || /^REF_AUTRE_/i.test(r.ref_id)))
        .map((r) => ({ value: r.ref_id, label: formatReadableRefLabel(r.ref_id, r.nom_lisible) })),
    [episodeReferences],
  );

  const currentScene = useMemo(
    () => episodeDetail?.scenes.find((s) => s.scene_id === plan?.scene_id) ?? null,
    [episodeDetail?.scenes, plan?.scene_id],
  );

  const currentSceneIndex = useMemo(() => {
    if (!episodeDetail || !plan) {
      return 0;
    }
    const idx = episodeDetail.scenes.findIndex((s) => s.scene_id === plan.scene_id);
    return idx >= 0 ? idx : 0;
  }, [episodeDetail, plan]);

  const scenePlans = useMemo(
    () => (episodeDetail?.plans ?? []).filter((p) => p.scene_id === plan?.scene_id),
    [episodeDetail?.plans, plan?.scene_id],
  );

  const isFirstActiveClipInScene = useMemo(() => {
    if (!plan) {
      return false;
    }
    const firstActive = scenePlans.find((p) => !p.is_cut && p.statut_sync !== "COUPE");
    return firstActive?.plan_id === plan.plan_id;
  }, [plan, scenePlans]);

  const insertVocalCue = (cue: string) => {
    const el = dialogueTextareaRef.current;
    if (el && typeof el.selectionStart === "number" && typeof el.selectionEnd === "number") {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const before = dialogue.slice(0, start);
      const after = dialogue.slice(end);
      const padLeft = before.length > 0 && !/\s$/.test(before) ? " " : "";
      const padRight = after.length > 0 && !/^\s/.test(after) ? " " : "";
      const next = `${before}${padLeft}${cue}${padRight}${after}`;
      setDialogue(next);
      return;
    }
    setDialogue((prev) => (prev.trim() ? `${prev.trimEnd()} ${cue}` : cue));
  };

  if (!plan) {
    return (
      <aside
        aria-label="Inspecteur du clip"
        className="flex h-auto min-w-0 max-w-full flex-col gap-3 overflow-x-hidden bg-[#121212] p-4 text-xs text-[#A3A3AD] lg:h-full lg:min-h-0 lg:overflow-hidden"
      >
        Sélectionnez un clip dans la frise pour l'inspecter.
      </aside>
    );
  }

  const voiceSlot = plan.versions?.voice;
  const voiceTotal = voiceSlot?.total_versions ?? (plan.audio_rel_paths.length > 0 ? 1 : 0);
  const voiceIndex = voiceSlot?.active_index ?? 0;

  const resolvedVoiceUrl = isFixture
    ? plan.voice_url ?? voiceSlot?.versions[voiceIndex]?.media_url ?? null
    : canLoadCompanionMedia
      ? resolveCompanionMediaUrl(
          plan.voice_url ??
            voiceSlot?.versions[voiceIndex]?.media_url ??
            plan.audio_rel_paths[0] ??
            null,
          projectId,
          episodeId,
        )
      : null;

  const hasGeneratedVoice =
    plan.voice_status === "generated" ||
    (plan.voice_status == null &&
      (voiceTotal > 0 || plan.audio_rel_paths.length > 0 || Boolean(resolvedVoiceUrl)));

  const resolvedSpeakerLabel =
    plan.resolved_speaker_label ||
    (selectedPersonnageValue
      ? formatReadableRefLabel(selectedPersonnageValue)
      : plan.voix_off
        ? "Narrateur"
        : "Aucun locuteur");
  const resolvedVoiceName = plan.resolved_voice_name ?? null;
  const resolvedVoiceSource = plan.resolved_voice_source ?? null;

  const runAction = async (
    key: string,
    fn: () => Promise<void>,
    successText?: string,
  ) => {
    if (readOnly) {
      return;
    }
    setBusyAction(key);
    setErrorMsg(null);
    setStatusMsg(null);
    setWarningMsg(null);
    try {
      await fn();
      if (successText) {
        setStatusMsg(successText);
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Action impossible pour ce clip.";
      setErrorMsg(sanitizeMontageUiMessage(raw));
    } finally {
      setBusyAction(null);
    }
  };

  const isSpokenPlan = useMemo(() => {
    if (!plan) {
      return false;
    }
    return Boolean(
      dialogue.trim() ||
        plan.dialogue?.trim() ||
        plan.voix_off?.trim() ||
        plan.dialogues.some((d) => Boolean(d.replique?.trim())),
    );
  }, [dialogue, plan]);

  const hasActiveSfxOnClip = useMemo(() => {
    if (!plan || !episodeDetail?.sfx_items?.length) {
      return false;
    }
    const sceneOrder = episodeDetail.scenes.map((sc) => sc.scene_id);
    const planSceneIdx = sceneOrder.indexOf(plan.scene_id);
    return episodeDetail.sfx_items.some((item) => {
      if (item.removed) {
        return false;
      }
      if (item.scope === "clip") {
        return (
          item.clip_id === plan.plan_id ||
          item.clip_id === plan.clip_code ||
          item.target_clip_id === plan.plan_id ||
          item.target_clip_id === plan.clip_code
        );
      }
      if (item.scene_ids.includes(plan.scene_id)) {
        return true;
      }
      if (item.start_scene_id === plan.scene_id || item.end_scene_id === plan.scene_id) {
        return true;
      }
      if (item.scope === "multi_scenes" && planSceneIdx >= 0) {
        const startIdx = sceneOrder.indexOf(item.start_scene_id);
        const endIdx = sceneOrder.indexOf(item.end_scene_id);
        if (startIdx >= 0 && endIdx >= 0) {
          const lo = Math.min(startIdx, endIdx);
          const hi = Math.max(startIdx, endIdx);
          return planSceneIdx >= lo && planSceneIdx <= hi;
        }
      }
      return false;
    });
  }, [episodeDetail, plan]);

  const effectiveAmbientPct = isSpokenPlan ? 0 : ambientVolumePct;

  const handleSaveSheet = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await runAction(
      "save",
      () =>
        updateClipAction(plan.plan_id, {
          description_fr: descriptionFr,
          prompt_image_en: promptImageEn.trim() || null,
          dialogue,
          personnage: selectedPersonnageValue || null,
          emotion_vocale: emotionVocale.trim() || null,
          niveau_fabrication: niveau,
          duree_cible_sec: niveau === "KEN_BURNS_2D" ? "auto" : dureeCible,
          face_side: faceSide,
          audio_natif_volume: isSpokenPlan
            ? 0
            : Number((ambientVolumePct / 100).toFixed(2)),
        }),
      "Fiche du clip enregistrée",
    );
  };

  const handleTranslate = async () => {
    if (readOnly || !descriptionFr.trim()) {
      return;
    }
    await runAction("translate", async () => {
      const res = await translateFrToEn(descriptionFr, "", "image");
      setPromptImageEn(res.prompt_en);
      if (res.used_fallback) {
        setStatusMsg(null);
        setWarningMsg(
          res.warning?.trim() || "Traduction IA indisponible — texte de secours utilisé",
        );
      } else {
        setWarningMsg(null);
        setStatusMsg("Consigne visuelle traduite");
      }
    });
  };

  const fitInfo = liveVoiceFit ?? plan.voice_fit;
  const fitBadge = fitInfo ? voiceFitBadge(fitInfo.status) : null;

  return (
    <aside
      aria-label="Inspecteur du clip"
      className="flex h-auto min-w-0 max-w-full flex-col overflow-x-hidden bg-[#121212] p-4"
    >
      <div className="min-w-0 max-w-full shrink-0 border-b border-[#2C2C34] pb-3">
        <p className="text-xs font-bold uppercase tracking-wider text-[#F59E0B]">
          Inspecteur du clip
        </p>
        <div className="mt-1 flex min-w-0 max-w-full flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
          <h2 className="min-w-0 break-words text-base font-bold text-[#F2F2F2]">
            Clip {plan.index_1based} ({plan.clip_code})
          </h2>
          <span className="inline-flex min-w-0 max-w-full shrink whitespace-normal break-words rounded bg-[#24242A] px-2 py-0.5 text-[11px] font-semibold leading-snug text-[#A3A3AD]">
            {fabricationDisplayLabel(niveau)}
          </span>
        </div>
        {plan.lipsync_required && (
          <p
            className={`mt-1 text-xs ${
              plan.has_lipsync && !plan.stale_lipsync
                ? "text-[#34D399]"
                : plan.stale_lipsync
                  ? "text-[#A78BFA]"
                  : "text-[#F59E0B]"
            }`}
          >
            {plan.has_lipsync && !plan.stale_lipsync
              ? "Synchro labiale effectuée"
              : plan.stale_lipsync
                ? "Synchro labiale à relancer"
                : "Synchro labiale requise sur ce clip"}
          </p>
        )}
      </div>

      {statusMsg && (
        <p className="mt-2.5 flex shrink-0 items-center gap-1.5 rounded-md border border-[#34D399] bg-[#1B1B20] px-3 py-2 text-xs font-semibold text-[#34D399]" role="status">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{statusMsg}</span>
        </p>
      )}
      {warningMsg && (
        <p className="mt-2.5 flex shrink-0 items-center gap-1.5 rounded-md border border-[#F59E0B] bg-[#241E12] px-3 py-2 text-xs font-semibold text-[#F59E0B]" role="status">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{warningMsg}</span>
        </p>
      )}
      {errorMsg && (
        <p className="mt-2.5 shrink-0 rounded-md border border-[#FB7185] bg-[#1B1B20] px-3 py-2 text-xs text-[#FB7185]" role="alert">
          {errorMsg}
        </p>
      )}

      {/* Lecture seule mobile / consultation Drive */}
      {readOnly ? (
        <div className="mt-3 flex min-h-0 min-w-0 max-w-full flex-1 flex-col gap-3 overflow-x-hidden overflow-y-auto pr-0.5">
          <ReadOnlyClipDetails
            projectId={projectId}
            episodeId={episodeId}
            aspectRatio={aspectRatio}
            plan={plan}
            resolvedVoiceUrl={resolvedVoiceUrl}
            episodeReferenceVariants={episodeReferenceVariants}
          />

          <ClipVideoPanel
            projectId={projectId}
            episodeId={episodeId}
            plan={plan}
            aspectRatio={aspectRatio}
            readOnly={true}
            canLoadCompanionMedia={canLoadCompanionMedia}
            compareMode={compareMode}
            onCompareModeChange={onCompareModeChange}
          />

          <p className="rounded-lg border border-[#38BDF8] bg-[#1B1B20] p-3 text-xs text-[#38BDF8]">
            Consultation en lecture seule : les actions d'édition sont disponibles sur le poste local.
          </p>
        </div>
      ) : (
        <>
          <div
            role="tablist"
            aria-label="Sections de l'inspecteur du clip"
            className="mt-3 grid shrink-0 grid-cols-3 gap-1 rounded-md border border-[#2C2C34] bg-[#1B1B20] p-1"
          >
            {(
              [
                ["video", "Vidéo & Flow"],
                ["media", "Image & Voix"],
                ["sheet", "Fiche & réglages"],
              ] as const
            ).map(([tabKey, tabLabel]) => {
              const selected = activeTab === tabKey;
              return (
                <button
                  key={tabKey}
                  id={`inspector-tab-${tabKey}`}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  aria-controls={`inspector-panel-${tabKey}`}
                  onClick={() => setActiveTab(tabKey)}
                  className={`min-h-[44px] rounded px-2 py-1.5 text-[11px] font-semibold leading-tight transition-colors md:min-h-[36px] ${
                    selected
                      ? "bg-[#F59E0B] font-bold text-[#121212]"
                      : "text-[#A3A3AD] hover:text-[#F2F2F2]"
                  }`}
                >
                  {tabLabel}
                </button>
              );
            })}
          </div>

          <div
            id={`inspector-panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`inspector-tab-${activeTab}`}
            className="mt-3 flex min-h-0 min-w-0 max-w-full flex-1 flex-col gap-3.5 overflow-x-hidden overflow-y-auto pr-0.5"
          >
            {activeTab === "video" && (
              <>
                <MobileClipNotesPanel
                  projectId={projectId}
                  episodeId={episodeId}
                  clipCode={plan.clip_code}
                  readOnly={false}
                  onReconcileNote={async (noteText) => {
                    const updatedDesc = descriptionFr.trim()
                      ? `${descriptionFr.trim()}\n[Note mobile] ${noteText}`
                      : noteText;
                    setDescriptionFr(updatedDesc);
                    await updateClipAction(plan.plan_id, { description_fr: updatedDesc });
                  }}
                />
                <ClipVideoPanel
                  projectId={projectId}
                  episodeId={episodeId}
                  plan={plan}
                  aspectRatio={aspectRatio}
                  readOnly={false}
                  canLoadCompanionMedia={canLoadCompanionMedia}
                  compareMode={compareMode}
                  onCompareModeChange={onCompareModeChange}
                />
              </>
            )}

            {activeTab === "media" && (
              <div className="flex flex-col gap-3">
                <div
                  aria-label="Entités du clip"
                  className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[#2C2C34] bg-[#121212] px-2.5 py-2 text-[11px]"
                >
                  <span className="font-bold text-[#A3A3AD]">Entités du clip :</span>
                  {clipEntities.length > 0 ? (
                    clipEntities.map((ent) => (
                      <span
                        key={ent.key}
                        className={`rounded-full px-2 py-0.5 font-semibold ${
                          ent.kind === "variant"
                            ? "border border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#38BDF8]"
                            : ent.kind === "entry"
                              ? "border border-[#A78BFA]/50 bg-[#A78BFA]/15 text-[#C4B5FD]"
                              : "border border-[#2C2C34] bg-[#1B1B20] text-[#F2F2F2]"
                        }`}
                      >
                        {ent.label}
                      </span>
                    ))
                  ) : (
                    <span className="text-[#949494]">Aucune entité identifiée sur ce clip</span>
                  )}
                </div>

                <UnifiedKeyframePanel
                  projectId={projectId}
                  episodeId={episodeId}
                  aspectRatio={aspectRatio}
                  plan={plan}
                  currentScene={currentScene}
                  scenePlans={scenePlans}
                  isFixture={isFixture}
                  episodeReferences={episodeReferences}
                  episodeVariants={episodeReferenceVariants}
                  episodeInspirations={episodeInspirations}
                  defaultCharacter={defaultVariantCharacter}
                  characterOptions={variantCharacterOptions}
                  locationOptions={locationOptions}
                  elementOptions={elementOptions}
                  busyAction={busyAction}
                  onGenerateUnified={async (payload) => {
                    const actionKey =
                      payload.mode === "from_scratch" && payload.count === 3
                        ? "regen-kf-batch"
                        : "regen-kf";
                    let usedInputsResult: Awaited<
                      ReturnType<typeof generateClipKeyframeUnifiedAction>
                    > = null;
                    await runAction(
                      actionKey,
                      async () => {
                        usedInputsResult = await generateClipKeyframeUnifiedAction(
                          plan.plan_id,
                          payload,
                        );
                      },
                      payload.mode === "retouch_current"
                        ? "Retouche appliquée à l'image clé"
                        : payload.count === 3
                          ? "3 propositions d'image clé générées"
                          : "Image clé générée",
                    );
                    const resolved = usedInputsResult as {
                      used_inputs?: import("../../contracts/companionSchemas").UsedKeyframeInput[];
                    } | null;
                    return resolved?.used_inputs ?? [];
                  }}
                  onSelectActiveKeyframe={async (versionIndex) => {
                    await runAction(
                      "select-kf",
                      async () => {
                        await selectClipActiveKeyframeAction(plan.plan_id, versionIndex);
                      },
                      "Prise active mise à jour",
                    );
                  }}
                  onValidateKeyframe={async (versionId, validated) => {
                    await runAction(
                      "validate-kf",
                      async () => {
                        await validateClipKeyframeAction(plan.plan_id, {
                          version_id: versionId,
                          validated,
                        });
                      },
                      validated
                        ? "Image clé validée pour la scène et Flow"
                        : "Validation de l'image clé retirée",
                    );
                  }}
                  onDeleteKeyframeVersion={async (versionId) => {
                    await runAction(
                      "delete-kf",
                      async () => {
                        await deleteClipKeyframeVersionAction(plan.plan_id, versionId);
                      },
                      "Essai d'image clé supprimé",
                    );
                  }}
                  onUploadKeyframe={async (file) => {
                    await runAction(
                      "upload-kf",
                      async () => {
                        const payload = await readImageFileAsBase64(file);
                        await uploadClipKeyframeAction(plan.plan_id, {
                          filename: payload.filename,
                          content_base64: payload.content_base64,
                          data_url: payload.dataUrl,
                        });
                      },
                      "Image clé importée",
                    );
                  }}
                  onCreateVariant={async (variantPayload) => {
                    await runAction(
                      "create-variant",
                      async () => {
                        await createEpisodeReferenceVariantAction(variantPayload);
                      },
                      "Variante d'état créée pour cet épisode",
                    );
                  }}
                />

                <EndKeyframePanel
                  projectId={projectId}
                  episodeId={episodeId}
                  aspectRatio={aspectRatio}
                  plan={plan}
                  busyAction={busyAction}
                  onGenerateEndKeyframe={async (promptFr) => {
                    await runAction(
                      "gen-end-kf",
                      async () => {
                        await generateClipEndKeyframeAction(plan.plan_id, {
                          prompt_fr: promptFr || undefined,
                        });
                      },
                      "Image de fin générée",
                    );
                  }}
                  onUploadEndKeyframe={async (file) => {
                    await runAction(
                      "upload-end-kf",
                      async () => {
                        const payload = await readImageFileAsBase64(file);
                        await uploadClipEndKeyframeAction(plan.plan_id, {
                          filename: payload.filename,
                          content_base64: payload.content_base64,
                          data_url: payload.dataUrl,
                        });
                      },
                      "Image de fin importée",
                    );
                  }}
                  onSelectEndKeyframe={async (versionIndex) => {
                    await runAction(
                      "select-end-kf",
                      async () => {
                        await selectClipEndKeyframeAction(plan.plan_id, versionIndex);
                      },
                      "Essai d'image de fin sélectionné",
                    );
                  }}
                  onValidateEndKeyframe={async (versionId, validated) => {
                    await runAction(
                      "validate-end-kf",
                      async () => {
                        await validateClipEndKeyframeAction(plan.plan_id, {
                          version_id: versionId,
                          validated,
                        });
                      },
                      validated
                        ? "Image de fin validée pour Google Flow"
                        : "Validation de l'image de fin retirée",
                    );
                  }}
                  onDeleteEndKeyframeVersion={async (versionId) => {
                    await runAction(
                      "delete-end-kf",
                      async () => {
                        await deleteClipEndKeyframeVersionAction(plan.plan_id, versionId);
                      },
                      "Essai d'image de fin supprimé",
                    );
                  }}
                />

                <div
                  aria-busy={busyAction === "regen-voice"}
                  className="rounded-lg border border-[#2C2C34] bg-[#1B1B20] p-3"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#F2F2F2]">
                      {resolvedSpeakerLabel}
                      {resolvedVoiceName ? ` · Voix : ${resolvedVoiceName}` : ""}
                    </span>
                    {resolvedVoiceSource === "fallback" && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#F59E0B]/60 bg-[#F59E0B]/15 px-2 py-0.5 text-[10px] font-bold text-[#F59E0B]">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        <span>Secours</span>
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={busyAction !== null || !dialogue.trim()}
                      onClick={() =>
                        void runAction(
                          "regen-voice",
                          () =>
                            regenerateVoiceAction(plan.plan_id, {
                              text_fr: dialogue,
                              dialogue,
                              personnage: selectedPersonnageValue || undefined,
                              emotion_vocale: emotionVocale.trim() || undefined,
                            }),
                          hasGeneratedVoice ? "Nouvelle prise de voix générée" : "Voix générée",
                        )
                      }
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#34D399] bg-[#121212] px-3 text-xs font-bold text-[#34D399] hover:bg-[#24242A] disabled:opacity-40 md:h-8 md:min-h-0"
                    >
                      {busyAction === "regen-voice" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {busyAction === "regen-voice"
                          ? "Génération de la voix en cours…"
                          : hasGeneratedVoice
                            ? "Régénérer la voix"
                            : "Générer la voix"}
                      </span>
                    </button>

                    {hasGeneratedVoice && voiceTotal > 0 && (
                      <div className="inline-flex items-center gap-1 rounded-md border border-[#7A7A7A] bg-[#121212] px-1.5 py-0.5">
                        <button
                          type="button"
                          aria-label="Voix précédente"
                          disabled={voiceTotal <= 1 || busyAction !== null}
                          onClick={() =>
                            void runAction("step-voice", () =>
                              selectVoiceVersionAction(plan.plan_id, {
                                active_index: (voiceIndex - 1 + voiceTotal) % voiceTotal,
                              }),
                            )
                          }
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#F2F2F2] disabled:opacity-40 md:h-7 md:w-7 md:min-h-0 md:min-w-0"
                        >
                          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <span className="px-1 text-xs font-bold tabular-nums text-[#F2F2F2]">
                          Voix {voiceIndex + 1} / {voiceTotal}
                        </span>
                        <button
                          type="button"
                          aria-label="Voix suivante"
                          disabled={voiceTotal <= 1 || busyAction !== null}
                          onClick={() =>
                            void runAction("step-voice", () =>
                              selectVoiceVersionAction(plan.plan_id, {
                                active_index: (voiceIndex + 1) % voiceTotal,
                              }),
                            )
                          }
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#F2F2F2] disabled:opacity-40 md:h-7 md:w-7 md:min-h-0 md:min-w-0"
                        >
                          <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>

                  {!hasGeneratedVoice ? (
                    <p className="mt-2 rounded-md border border-dashed border-[#7A7A7A]/70 bg-[#121212] px-3 py-2 text-xs text-[#A3A3AD]">
                      Voix non encore générée
                    </p>
                  ) : (
                    <div className="mt-2 flex flex-col gap-2">
                      <WaveformTrack
                        label={`Forme d'onde de la voix (${plan.clip_code})`}
                        waveformQuery={
                          plan.audio_rel_paths[0]
                            ? { source: "episode", rel_path: plan.audio_rel_paths[0], buckets: 40 }
                            : undefined
                        }
                        seed={`inspector-voice-${plan.plan_id}-${voiceIndex}`}
                        color="#34D399"
                        height={26}
                        buckets={40}
                      />
                      {resolvedVoiceUrl && (
                        <MediaAudioPreview key={resolvedVoiceUrl} src={resolvedVoiceUrl} label="Écouter la voix" />
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "sheet" && (
              <>
                {/* Fiche créative éditable */}
                <form
                  onSubmit={(e) => void handleSaveSheet(e)}
                  className="flex flex-col gap-3 rounded-lg border border-[#2C2C34] bg-[#1B1B20] p-3"
                >
                  <h3 className="text-xs font-bold text-[#F2F2F2]">Fiche créative du clip</h3>

                  <div
                    aria-busy={busyAction === "translate"}
                    className="flex flex-col gap-1"
                  >
                    <label htmlFor="clip-desc-fr" className="text-xs font-semibold text-[#A3A3AD]">
                      Description visuelle
                    </label>
                    <textarea
                      id="clip-desc-fr"
                      rows={2}
                      value={descriptionFr}
                      onChange={(e) => setDescriptionFr(e.target.value)}
                      className="rounded-md border border-[#7A7A7A] bg-[#121212] px-2.5 py-2 text-xs text-[#F2F2F2]"
                    />
                    <button
                      type="button"
                      disabled={busyAction !== null || !descriptionFr.trim()}
                      onClick={() => void handleTranslate()}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 self-start rounded-md border border-[#38BDF8] bg-[#121212] px-2.5 text-xs font-semibold text-[#38BDF8] hover:bg-[#24242A] disabled:opacity-40 md:h-8 md:min-h-0"
                    >
                      {busyAction === "translate" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {busyAction === "translate"
                          ? "Traduction en cours…"
                          : "Traduire en consigne visuelle (FR → EN)"}
                      </span>
                    </button>
                  </div>

                  <div className="flex flex-col rounded-md border border-[#2C2C34] bg-[#121212]">
                    <button
                      type="button"
                      aria-expanded={promptEnOpen}
                      aria-controls="clip-prompt-en-panel"
                      onClick={() => setPromptEnOpen((prev) => !prev)}
                      className="flex min-h-[44px] w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left hover:bg-[#1B1B20] md:min-h-[34px]"
                    >
                      <span className="text-xs font-semibold text-[#A3A3AD]">
                        Consigne visuelle (anglais)
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="rounded-full bg-[#1B1B20] px-2 py-0.5 text-[10px] font-semibold text-[#949494]">
                          {promptImageEn.trim() ? "Renseignée" : "Vide"}
                        </span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 text-[#A3A3AD] transition-transform ${promptEnOpen ? "rotate-180" : ""}`}
                          aria-hidden="true"
                        />
                      </span>
                    </button>
                    {promptEnOpen && (
                      <div id="clip-prompt-en-panel" className="flex flex-col gap-1 border-t border-[#2C2C34] p-2.5">
                        <label htmlFor="clip-prompt-en" className="sr-only">
                          Consigne visuelle (anglais)
                        </label>
                        <textarea
                          id="clip-prompt-en"
                          rows={2}
                          value={promptImageEn}
                          onChange={(e) => setPromptImageEn(e.target.value)}
                          placeholder="Générée automatiquement ou saisie libre..."
                          className="min-h-[44px] rounded-md border border-[#2C2C34] bg-[#1B1B20] px-2.5 py-1.5 text-xs text-[#F2F2F2]"
                        />
                      </div>
                    )}
                  </div>

                  {/* Bloc unifié : Voix & interprétation */}
                  <div
                    role="group"
                    aria-label="Voix et interprétation"
                    className="flex flex-col gap-2.5 rounded-md border border-[#2C2C34] bg-[#121212] p-2.5"
                  >
                    <span className="text-xs font-bold text-[#F2F2F2]">Voix &amp; interprétation</span>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="clip-dialogue" className="text-xs font-semibold text-[#A3A3AD]">
                        Réplique ou voix-off
                      </label>
                      <textarea
                        ref={dialogueTextareaRef}
                        id="clip-dialogue"
                        rows={2}
                        value={dialogue}
                        onChange={(e) => setDialogue(e.target.value)}
                        placeholder="Laisser vide pour un clip sans parole"
                        className="rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 py-2 text-xs text-[#F2F2F2]"
                      />
                      <div
                        className="flex flex-wrap items-center gap-1.5"
                        role="group"
                        aria-label="Repères scéniques vocaux"
                      >
                        {VOCAL_CUES.map((cue) => (
                          <button
                            key={cue}
                            type="button"
                            onClick={() => insertVocalCue(cue)}
                            className="inline-flex min-h-[44px] items-center rounded border border-[#34D399]/60 bg-[#1B1B20] px-2 text-[11px] font-semibold text-[#34D399] hover:bg-[#24242A] md:h-7 md:min-h-0"
                          >
                            {cue}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex flex-col gap-1">
                        <label htmlFor="clip-personnage" className="text-xs font-semibold text-[#A3A3AD]">
                          Personnage
                        </label>
                        <select
                          id="clip-personnage"
                          aria-label="Personnage"
                          value={selectedPersonnageValue}
                          onChange={(e) => setPersonnage(e.target.value)}
                          className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 py-1.5 text-xs text-[#F2F2F2] md:min-h-0"
                        >
                          {characterOptions.map((opt) => (
                            <option key={opt.value || "__none__"} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label htmlFor="clip-emotion" className="text-xs font-semibold text-[#A3A3AD]">
                          Émotion vocale
                        </label>
                        <input
                          id="clip-emotion"
                          type="text"
                          value={emotionVocale}
                          onChange={(e) => setEmotionVocale(e.target.value)}
                          placeholder="Ex. Posée, fatiguée"
                          className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 py-1.5 text-xs text-[#F2F2F2] md:min-h-0"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label htmlFor="clip-vocal-style" className="text-xs font-semibold text-[#A3A3AD]">
                        Style vocal naturel
                      </label>
                      <select
                        id="clip-vocal-style"
                        value={
                          NATURAL_VOCAL_STYLES.includes(
                            emotionVocale as (typeof NATURAL_VOCAL_STYLES)[number],
                          )
                            ? emotionVocale
                            : ""
                        }
                        onChange={(e) => {
                          if (e.target.value) {
                            setEmotionVocale(e.target.value);
                          }
                        }}
                        className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 py-1.5 text-xs text-[#F2F2F2] md:min-h-0"
                      >
                        <option value="">Choisir un style prédéfini…</option>
                        {NATURAL_VOCAL_STYLES.map((style) => (
                          <option key={style} value={style}>
                            {style}
                          </option>
                        ))}
                      </select>
                    </div>

                    {fitInfo && fitBadge && (
                      <div className={`rounded-md border p-2.5 text-xs ${fitBadge.classes}`}>
                        <div className="flex items-center justify-between gap-2 font-bold">
                          <span>Équilibre Voix / Durée du clip</span>
                          {fitInfo.status === "overflow" && (
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          )}
                        </div>
                        <p className="mt-1 font-bold">{fitBadge.label}</p>
                        <p className="mt-0.5 text-[11px] opacity-90">{fitInfo.message_fr}</p>
                      </div>
                    )}
                  </div>

                  {/* Mode de fabrication */}
                  {(episodeDetail?.default_fabrication_mode ??
                    episodeDetail?.project_default_fabrication_mode) === "SCENE_COMPLETE_IA" && (
                    <ClipSceneCompleteControls
                      plan={plan}
                      cameraMovements={cameraMovements}
                      disabled={busyAction !== null}
                      onUpdateClip={(payload) =>
                        runAction(
                          "scene-complete-clip",
                          () => updateClipAction(plan.plan_id, payload),
                          "Paramètres du repère enregistrés",
                        )
                      }
                    />
                  )}

                  <FabricationModeControl
                    idPrefix={`inspector-${plan.plan_id}`}
                    value={niveau}
                    disabled={busyAction !== null}
                    fabricationOverride={plan.fabrication_override ?? null}
                    inheritedMode={
                      episodeDetail?.default_fabrication_mode ??
                      episodeDetail?.project_default_fabrication_mode ??
                      "ANIMATION_FLOW"
                    }
                    effectiveMode={
                      plan.effective_fabrication_mode ??
                      plan.fabrication_override ??
                      episodeDetail?.default_fabrication_mode ??
                      episodeDetail?.project_default_fabrication_mode ??
                      "ANIMATION_FLOW"
                    }
                    onChangeOverride={(nextOverride) => {
                      const effectiveNext =
                        nextOverride ??
                        episodeDetail?.default_fabrication_mode ??
                        episodeDetail?.project_default_fabrication_mode ??
                        "ANIMATION_FLOW";
                      const nextNiveau =
                        effectiveNext === "KEN_BURNS_2D"
                          ? "KEN_BURNS_2D"
                          : niveau === "LIPSYNC_LOCAL"
                            ? "LIPSYNC_LOCAL"
                            : "ANIMATION_FLOW";
                      setNiveau(nextNiveau);
                      void runAction("mode", () =>
                        updateClipAction(plan.plan_id, {
                          fabrication_override: nextOverride,
                          niveau_fabrication: nextNiveau,
                          duree_cible_sec: nextNiveau === "KEN_BURNS_2D" ? "auto" : dureeCible,
                        }),
                      );
                    }}
                    onChange={(modeKey) => {
                      setNiveau(modeKey);
                      void runAction("mode", () =>
                        updateClipAction(plan.plan_id, {
                          niveau_fabrication: modeKey,
                          duree_cible_sec: modeKey === "KEN_BURNS_2D" ? "auto" : dureeCible,
                        }),
                      );
                    }}
                  />

                  {/* Durée cible */}
                  <div className="flex flex-col gap-1">
                    <label htmlFor="clip-duration" className="text-xs font-semibold text-[#A3A3AD]">
                      Durée cible du clip
                    </label>
                    {niveau === "KEN_BURNS_2D" ? (
                      <p className="rounded-md border border-[#38BDF8]/50 bg-[#121212] px-3 py-2 text-xs font-semibold text-[#38BDF8]">
                        Durée automatique (calée sur la voix en Image animée 2D)
                      </p>
                    ) : (
                      <select
                        id="clip-duration"
                        value={Math.max(3, Math.min(15, Math.round(dureeCible)))}
                        onChange={(e) => setDureeCible(Number(e.target.value))}
                        className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#121212] px-2.5 py-2 text-xs text-[#F2F2F2] md:min-h-0"
                      >
                        {[3, 4, 5, 6, 7, 8, 9, 10, 12, 15].map((sec) => (
                          <option key={sec} value={sec}>
                            {sec} secondes
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={busyAction !== null}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md bg-[#34D399] px-3 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-50 md:h-9 md:min-h-0"
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Enregistrer la fiche</span>
                  </button>
                </form>

                <MontagePlanClipControls
                  plan={plan}
                  scene={currentScene}
                  sceneIndex={currentSceneIndex}
                  isFirstActiveClipInScene={isFirstActiveClipInScene}
                  warnings={episodeDetail?.montage_plan_warnings ?? []}
                  disabled={readOnly}
                  onPatchMontagePlan={patchMontagePlanAction}
                />

                {/* Réglages créatifs du clip */}
                <div className="flex flex-col gap-3 rounded-lg border border-[#2C2C34] bg-[#1B1B20] p-3">
                  <h3 className="text-xs font-bold text-[#F2F2F2]">Réglages créatifs du clip</h3>

                  {/* 1. Visage qui parle */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#A3A3AD]">Visage qui parle</span>
                    <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Visage qui parle">
                      {(
                        [
                          ["left", "Gauche"],
                          ["center", "Centre"],
                          ["right", "Droite"],
                        ] as const
                      ).map(([pos, label]) => {
                        const active = faceSide === pos;
                        return (
                          <button
                            key={pos}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              setFaceSide(pos);
                              void runAction("face-side", () =>
                                updateClipAction(plan.plan_id, { face_side: pos }),
                              );
                            }}
                            className={`min-h-[44px] rounded-md border px-2 text-xs font-semibold md:h-8 md:min-h-0 ${
                              active
                                ? "border-[#38BDF8] bg-[#38BDF8] font-bold text-[#121212]"
                                : "border-[#7A7A7A] bg-[#121212] text-[#F2F2F2] hover:bg-[#24242A]"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. Son natif Google Flow (garde-fou plan parlé + anti-doublon SFX) */}
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="clip-ambient-volume"
                      className="flex items-center justify-between text-xs font-semibold text-[#A3A3AD]"
                    >
                      <span>Son natif Google Flow</span>
                      <span className="tabular-nums text-[#F2F2F2]">{effectiveAmbientPct} %</span>
                    </label>
                    <input
                      id="clip-ambient-volume"
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      disabled={readOnly || !plan.has_audio || isSpokenPlan}
                      value={effectiveAmbientPct}
                      onChange={(e) => {
                        if (isSpokenPlan) {
                          return;
                        }
                        const nextPct = Number(e.target.value);
                        setAmbientVolumePct(nextPct);
                        scheduleDebouncedSave(
                          `ambient-${plan.plan_id}`,
                          (valPct: number) => {
                            void runAction("ambient", () =>
                              updateClipAction(plan.plan_id, {
                                audio_natif_volume: Number((valPct / 100).toFixed(2)),
                              }),
                            );
                          },
                          nextPct,
                        );
                      }}
                      className="min-h-[44px] w-full accent-[#F59E0B] disabled:opacity-40 md:min-h-0"
                    />
                    {isSpokenPlan ? (
                      <span className="text-[11px] text-[#949494]">
                        Désactivé sur les plans parlés pour préserver la netteté de la voix.
                      </span>
                    ) : !plan.has_audio ? (
                      <span className="text-[11px] text-[#949494]">
                        Aucune piste sonore ambiante sur ce clip.
                      </span>
                    ) : null}
                    {!isSpokenPlan && effectiveAmbientPct > 0 && hasActiveSfxOnClip && (
                      <div
                        role="status"
                        className="rounded-md border border-[#F59E0B]/60 bg-[#F59E0B]/10 px-2.5 py-1.5 text-[11px] text-[#F59E0B]"
                      >
                        Attention : le son d&apos;origine de la vidéo et un bruitage ajouté sont tous deux actifs sur ce plan.
                      </div>
                    )}
                  </div>
                </div>

                {/* Écarter / Réintégrer ce clip */}
                <div className="pt-1">
                  {plan.is_cut ? (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        void runAction("restore", async () => {
                          await restoreClipAction(plan.plan_id);
                          onAfterRestore(plan.plan_id);
                        })
                      }
                      className="w-full min-h-[44px] rounded-md bg-[#34D399] px-3 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-50 md:h-9 md:min-h-0"
                    >
                      Réintégrer à sa place d'origine
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        void runAction("discard", async () => {
                          await discardClipAction(plan.plan_id);
                          onAfterDiscard();
                        })
                      }
                      className="inline-flex w-full min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-[#7A7A7A] bg-transparent px-3 text-xs font-semibold text-[#A3A3AD] hover:border-[#FB7185] hover:text-[#FB7185] disabled:opacity-50 md:h-9 md:min-h-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Écarter ce clip</span>
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </>
      )}
    </aside>
  );
}
