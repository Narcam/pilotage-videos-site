import * as Dialog from "@radix-ui/react-dialog";
import * as Tabs from "@radix-ui/react-tabs";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Music,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  Volume2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type {
  EpisodeDetailResponse,
  EpisodePlan,
  EpisodeSfxItem,
  MusicSegment,
  SfxCategory,
  SfxScope,
} from "../../contracts/companionSchemas";
import { useKeyedDebounce } from "../../hooks/useDebouncedCallback";
import { uiVolumeToDb } from "../../hooks/useAudioTrackGain";
import { useStudioStore } from "../../hooks/useStudioStore";
import {
  resolveCompanionMediaUrl,
  resolveSfxMediaUrl,
} from "../../lib/companionClient";
import { MediaAudioPreview } from "../MediaPreview";
import { WaveformTrack } from "./WaveformTrack";

export const MUSIC_DURATION_ALERT_THRESHOLD_SEC = 5;

export function resolveSfxCategory(
  sfx: Pick<EpisodeSfxItem, "sfx_category" | "scope">,
): SfxCategory {
  return sfx.sfx_category ?? (sfx.scope === "clip" ? "ponctuel" : "ambiance");
}

function formatSfxCategoryLabel(category: SfxCategory): string {
  return category === "ambiance" ? "Ambiance continue" : "Bruitage ponctuel";
}

export function resolveMusicDurationWarningFr(
  seg: Pick<
    MusicSegment,
    | "target_duration_sec"
    | "actual_duration_sec"
    | "duration_sec"
    | "duration_mismatch_warning_fr"
  >,
  activeTakeDurationSec?: number | null,
): string | null {
  const targetSec = seg.target_duration_sec ?? seg.duration_sec ?? null;
  const actualSec = activeTakeDurationSec ?? seg.actual_duration_sec ?? null;
  if (targetSec != null && actualSec != null) {
    const delta = Math.abs(actualSec - targetSec);
    if (delta <= MUSIC_DURATION_ALERT_THRESHOLD_SEC) {
      return null;
    }
    return (
      seg.duration_mismatch_warning_fr ||
      `Écart de durée musicale : ${Math.round(actualSec)} s générés pour ${Math.round(targetSec)} s cibles (écart ${Math.round(delta)} s).`
    );
  }
  return seg.duration_mismatch_warning_fr ?? null;
}

export interface MusicDurationNotice {
  kind: "warning" | "info";
  text: string;
}

export function resolveMusicDurationNotice(
  seg: Pick<
    MusicSegment,
    | "target_duration_sec"
    | "actual_duration_sec"
    | "duration_sec"
    | "duration_mismatch_warning_fr"
  >,
  activeTakeDurationSec?: number | null,
): MusicDurationNotice | null {
  const targetSec = seg.target_duration_sec ?? seg.duration_sec ?? null;
  const actualSec = activeTakeDurationSec ?? seg.actual_duration_sec ?? null;
  if (actualSec != null && targetSec != null && actualSec > 0 && targetSec > 0) {
    if (actualSec < targetSec - 1) {
      const customWarning = seg.duration_mismatch_warning_fr?.trim();
      return {
        kind: "warning",
        text:
          customWarning ||
          `Piste trop courte : ${Math.round(actualSec)} s générés pour ${Math.round(targetSec)} s cibles.`,
      };
    }
    if (actualSec > targetSec + 1) {
      return {
        kind: "info",
        text: `Piste de ${Math.round(actualSec)} s pour ${Math.round(targetSec)} s cibles — recoupée proprement avec fondu de fin à l'assemblage.`,
      };
    }
    return null;
  }
  if (seg.duration_mismatch_warning_fr) {
    return {
      kind: "warning",
      text: seg.duration_mismatch_warning_fr,
    };
  }
  return null;
}

export function formatMusicSegmentTitle(
  seg: Pick<MusicSegment, "id" | "label">,
  index: number,
): string {
  const rawLabel = (seg.label ?? "").trim();
  const stripped = rawLabel.replace(/^MUS_\d+\s*(?:[—–\-:·]\s*)?/i, "").trim();
  if (!stripped || stripped.toLowerCase() === seg.id.trim().toLowerCase()) {
    return `Musique ${index + 1}`;
  }
  return stripped;
}

interface AudioTracksPanelProps {
  episodeDetail: EpisodeDetailResponse;
  activePlans: EpisodePlan[];
  selectedPlanId: string;
  activeTab: "music" | "sfx";
  onTabChange: (tab: "music" | "sfx") => void;
  readOnly: boolean;
  canLoadCompanionMedia: boolean;
}

const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
const ALLOWED_AUDIO_EXT = /\.(wav|mp3|ogg|flac)$/i;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function readFileAsBase64(file: File): Promise<string> {
  if (typeof file.arrayBuffer === "function") {
    const buf = await file.arrayBuffer();
    return arrayBufferToBase64(buf);
  }
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(reader.error ?? new Error("Lecture du fichier impossible."));
    reader.readAsDataURL(file);
  });
}

export function AudioTracksPanel({
  episodeDetail,
  activePlans,
  selectedPlanId,
  activeTab,
  onTabChange,
  readOnly,
  canLoadCompanionMedia,
}: AudioTracksPanelProps) {
  const {
    isFixture,
    sfxLibrary,
    createMusicSegmentAction,
    updateMusicSegmentAction,
    generateMusicTakeAction,
    deleteMusicSegmentAction,
    createEpisodeSfxAction,
    updateEpisodeSfxAction,
    deleteEpisodeSfxAction,
    addSfxToLibraryAction,
  } = useStudioStore();

  const scenes = episodeDetail.scenes;
  const firstSceneId = scenes[0]?.scene_id ?? "SC01";
  const lastSceneId = scenes[scenes.length - 1]?.scene_id ?? firstSceneId;

  // New music segment form
  const [newMusLabel, setNewMusLabel] = useState("");
  const [newMusStart, setNewMusStart] = useState(firstSceneId);
  const [newMusEnd, setNewMusEnd] = useState(lastSceneId);
  const [newMusPrompt, setNewMusPrompt] = useState("");
  const [musicPromptsDraft, setMusicPromptsDraft] = useState<Record<string, string>>({});
  const [musicVolumesDraft, setMusicVolumesDraft] = useState<Record<string, number>>({});
  const [sfxVolumesDraft, setSfxVolumesDraft] = useState<Record<string, number>>({});
  const [sfxOffsetsDraft, setSfxOffsetsDraft] = useState<Record<string, string>>({});
  const { schedule: scheduleAudioPatch } = useKeyedDebounce(350);

  // New episode SFX form
  const families = sfxLibrary?.families ?? [];
  const [newSfxScope, setNewSfxScope] = useState<SfxScope>("multi_scenes");
  const [newSfxCategory, setNewSfxCategory] = useState<SfxCategory>("ambiance");
  const [newSfxOffsetSec, setNewSfxOffsetSec] = useState<string>("0");
  const [newSfxFamily, setNewSfxFamily] = useState(families[0]?.id ?? "Eau_et_Mer");
  const [newSfxStartScene, setNewSfxStartScene] = useState(firstSceneId);
  const [newSfxEndScene, setNewSfxEndScene] = useState(lastSceneId);
  const [newSfxClipId, setNewSfxClipId] = useState(selectedPlanId || activePlans[0]?.plan_id || "");
  const newSfxFamilyRef = useRef<HTMLSelectElement | null>(null);

  // Modal + Ajouter un bruitage à la bibliothèque
  const [addLibOpen, setAddLibOpen] = useState(false);
  const [uploadFamily, setUploadFamily] = useState(families[0]?.id ?? "Eau_et_Mer");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadFeedback, setUploadFeedback] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);

  useEffect(() => {
    if (families.length > 0 && !families.some((f) => f.id === newSfxFamily)) {
      setNewSfxFamily(families[0]!.id);
      setUploadFamily(families[0]!.id);
    }
  }, [families, newSfxFamily]);

  useEffect(() => {
    if (selectedPlanId) {
      setNewSfxClipId(selectedPlanId);
    }
  }, [selectedPlanId]);

  const activeSfxItems = useMemo(
    () => episodeDetail.sfx_items.filter((item) => !item.removed),
    [episodeDetail.sfx_items],
  );

  const suggestedStoryboardSfx = useMemo(() => {
    const coveredKeys = new Set<string>();
    for (const item of activeSfxItems) {
      if (item.clip_id) {
        coveredKeys.add(item.clip_id);
      }
      if (item.target_clip_id) {
        coveredKeys.add(item.target_clip_id);
      }
    }
    return activePlans
      .filter((p) => {
        if (p.is_cut || p.statut_sync === "COUPE") {
          return false;
        }
        return Boolean(p.bruitages_sfx?.trim() || p.continuite_sfx?.trim());
      })
      .map((plan) => ({
        plan,
        sfxText: plan.bruitages_sfx?.trim() ?? "",
        continuityText: plan.continuite_sfx?.trim() ?? "",
        isCovered: coveredKeys.has(plan.plan_id) || coveredKeys.has(plan.clip_code),
      }));
  }, [activePlans, activeSfxItems]);

  const handleChooseSuggestedSfx = (plan: EpisodePlan) => {
    setNewSfxScope("clip");
    setNewSfxCategory("ponctuel");
    setNewSfxClipId(plan.plan_id);
    setNewSfxStartScene(plan.scene_id);
    setNewSfxEndScene(plan.scene_id);
    newSfxFamilyRef.current?.focus();
  };

  const runBusy = async (key: string, fn: () => Promise<void>) => {
    if (readOnly) {
      return;
    }
    setBusyKey(key);
    setAudioError(null);
    try {
      await fn();
    } catch (err) {
      setAudioError(err instanceof Error ? err.message : "Opération audio impossible.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleCreateMusicSegment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await runBusy("create-music", async () => {
      await createMusicSegmentAction({
        label: newMusLabel.trim() || `Musique ${newMusStart} → ${newMusEnd}`,
        start_scene: newMusStart,
        end_scene: newMusEnd,
        prompt_fr: newMusPrompt.trim() || "Nappe atmosphérique instrumentale",
        volume: 60,
      });
      setNewMusLabel("");
      setNewMusPrompt("");
    });
  };

  const handleAddEpisodeSfx = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await runBusy("create-sfx", async () => {
      const targetClip = newSfxScope === "clip" ? newSfxClipId || activePlans[0]?.plan_id : null;
      const parsedOffset = Number(newSfxOffsetSec);
      const safeOffset =
        newSfxScope === "clip" && Number.isFinite(parsedOffset) && parsedOffset >= 0
          ? Number(parsedOffset.toFixed(2))
          : 0;
      await createEpisodeSfxAction({
        family: newSfxFamily,
        scope: newSfxScope,
        sfx_category: newSfxCategory,
        offset_sec: safeOffset,
        clip_id: targetClip,
        target_clip_id: targetClip,
        start_scene_id: newSfxStartScene,
        end_scene_id: newSfxScope === "multi_scenes" ? newSfxEndScene : newSfxStartScene,
        scene_ids:
          newSfxScope === "multi_scenes" && newSfxEndScene !== newSfxStartScene
            ? [newSfxStartScene, newSfxEndScene]
            : [newSfxStartScene],
        variant_index: 0,
        volume: 65,
      });
    });
  };

  const handleUploadSfxToLibrary = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (readOnly || !uploadFile) {
      setUploadError("Sélectionnez un fichier audio (.wav, .mp3, .ogg ou .flac).");
      return;
    }
    if (!ALLOWED_AUDIO_EXT.test(uploadFile.name)) {
      setUploadError("Format non pris en charge : utilisez .wav, .mp3, .ogg ou .flac.");
      return;
    }
    if (uploadFile.size <= 0 || uploadFile.size > MAX_UPLOAD_BYTES) {
      setUploadError("Le fichier doit faire entre 1 octet et 20 Mo.");
      return;
    }

    setBusyKey("upload-sfx");
    setUploadError(null);
    setUploadFeedback(null);
    try {
      const b64 = await readFileAsBase64(uploadFile);
      const res = await addSfxToLibraryAction({
        family: uploadFamily,
        filename: uploadFile.name.replace(/[^A-Za-z0-9._-]/g, "_"),
        content_base64: b64,
        title: uploadTitle.trim() || undefined,
      });
      setUploadFeedback(`Bruitage « ${res.filename} » ajouté (${res.index.total_files} fichiers).`);
      setUploadFile(null);
      setUploadTitle("");
      setAddLibOpen(false);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Impossible d'ajouter ce bruitage.");
    } finally {
      setBusyKey(null);
    }
  };

  const isSceneCompleteMode =
    (episodeDetail.default_fabrication_mode ??
      episodeDetail.project_default_fabrication_mode) === "SCENE_COMPLETE_IA";
  const effectiveTab = isSceneCompleteMode ? "music" : activeTab;

  return (
    <section
      aria-label="Musiques multi-scènes et bruitages"
      className="min-w-0 max-w-full border-t border-[#2C2C34] bg-[#0B0B0D] p-4"
    >
      <Tabs.Root value={effectiveTab} onValueChange={(v) => onTabChange(v as "music" | "sfx")}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2C2C34] pb-3">
          <Tabs.List className="flex flex-wrap gap-2" aria-label="Pistes sonores de l'épisode">
            <Tabs.Trigger
              value="music"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-3 text-xs font-bold text-[#F2F2F2] data-[state=active]:border-[#A78BFA] data-[state=active]:bg-[#A78BFA] data-[state=active]:text-[#121212] md:h-9 md:min-h-0"
            >
              <Music className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Musiques multi-scènes ({episodeDetail.music_segments.length})</span>
            </Tabs.Trigger>
            {!isSceneCompleteMode && (
              <Tabs.Trigger
                value="sfx"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-3 text-xs font-bold text-[#F2F2F2] data-[state=active]:border-[#38BDF8] data-[state=active]:bg-[#38BDF8] data-[state=active]:text-[#121212] md:h-9 md:min-h-0"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Bruitages ({activeSfxItems.length})</span>
              </Tabs.Trigger>
            )}
          </Tabs.List>

          {!isSceneCompleteMode && !readOnly && (
            <button
              type="button"
              onClick={() => {
                setUploadError(null);
                setAddLibOpen(true);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#38BDF8] bg-[#1B1B20] px-3 text-xs font-bold text-[#38BDF8] hover:bg-[#24242A] md:h-9 md:min-h-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>+ Ajouter un bruitage</span>
            </button>
          )}
        </div>

        {uploadFeedback && (
          <p className="mt-3 rounded-md border border-[#34D399] bg-[#1B1B20] px-3 py-2 text-xs font-semibold text-[#34D399]" role="status">
            {uploadFeedback}
          </p>
        )}
        {audioError && (
          <p className="mt-3 rounded-md border border-[#FB7185] bg-[#1B1B20] px-3 py-2 text-xs text-[#FB7185]" role="alert">
            {audioError}
          </p>
        )}

        {/* Onglet Musiques multi-scènes */}
        <Tabs.Content value="music" className="mt-4 flex flex-col gap-4">
          {episodeDetail.music_segments.length === 0 ? (
            <p className="rounded-lg border border-[#2C2C34] bg-[#121212] p-4 text-xs text-[#A3A3AD]">
              Aucun segment musical sur cet épisode.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {episodeDetail.music_segments.map((seg, segIdx) => {
                const takesCount = seg.takes.length;
                const activeTake = seg.takes[seg.active_take_index] ?? seg.takes[0] ?? null;
                const promptDraft = musicPromptsDraft[seg.id] ?? seg.prompt_fr;
                const displayTitle = formatMusicSegmentTitle(seg, segIdx);
                const durationNotice = resolveMusicDurationNotice(
                  seg,
                  activeTake?.duration_sec ?? null,
                );
                const musicSrc = activeTake
                  ? isFixture
                    ? activeTake.media_url
                    : canLoadCompanionMedia
                      ? resolveCompanionMediaUrl(
                          activeTake.media_url || activeTake.audio_rel_path,
                          episodeDetail.project_id,
                          episodeDetail.episode_id,
                        )
                      : activeTake.media_url &&
                          (activeTake.media_url.startsWith("https://") ||
                            activeTake.media_url.startsWith("data:") ||
                            activeTake.media_url.startsWith("blob:"))
                        ? activeTake.media_url
                        : null
                  : null;

                const isGeneratingTake = busyKey === `mus-gen-${seg.id}`;

                return (
                  <article
                    key={seg.id}
                    aria-busy={isGeneratingTake}
                    className="flex flex-col gap-3 rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-[#F2F2F2]">{displayTitle}</h3>
                          {(seg.target_duration_sec ?? seg.duration_sec) != null && (
                            <span className="rounded-full border border-[#A78BFA]/50 bg-[#A78BFA]/15 px-2 py-0.5 text-[10px] font-bold tabular-nums text-[#C4B5FD]">
                              Durée cible : {Math.round(seg.target_duration_sec ?? seg.duration_sec ?? 0)} s
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#A78BFA]">
                          De la scène {seg.start_scene} à la scène {seg.end_scene}
                        </p>
                      </div>

                      {takesCount > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="inline-flex items-center gap-1 rounded-md border border-[#7A7A7A] bg-[#121212] px-1.5 py-0.5">
                            {!readOnly && (
                              <button
                                type="button"
                                aria-label={`Prise précédente pour ${displayTitle}`}
                                disabled={takesCount <= 1 || busyKey !== null}
                                onClick={() =>
                                  void runBusy(`mus-step-${seg.id}`, () =>
                                    updateMusicSegmentAction(seg.id, {
                                      active_take_index:
                                        (seg.active_take_index - 1 + takesCount) % takesCount,
                                    }),
                                  )
                                }
                                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#F2F2F2] disabled:opacity-40 md:h-7 md:w-7 md:min-h-0 md:min-w-0"
                              >
                                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                              </button>
                            )}
                            <span className="px-1 text-xs font-bold tabular-nums text-[#F2F2F2]">
                              Prise {seg.active_take_index + 1} / {takesCount}
                            </span>
                            {!readOnly && (
                              <button
                                type="button"
                                aria-label={`Prise suivante pour ${displayTitle}`}
                                disabled={takesCount <= 1 || busyKey !== null}
                                onClick={() =>
                                  void runBusy(`mus-step-${seg.id}`, () =>
                                    updateMusicSegmentAction(seg.id, {
                                      active_take_index: (seg.active_take_index + 1) % takesCount,
                                    }),
                                  )
                                }
                                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#F2F2F2] disabled:opacity-40 md:h-7 md:w-7 md:min-h-0 md:min-w-0"
                              >
                                <ChevronRight className="h-4 w-4" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    <WaveformTrack
                      label={`Forme d'onde musique ${displayTitle}`}
                      waveformQuery={
                        activeTake?.audio_rel_path
                          ? { source: "episode", rel_path: activeTake.audio_rel_path, buckets: 48 }
                          : undefined
                      }
                      seed={`panel-mus-${seg.id}-${seg.active_take_index}`}
                      color="#A78BFA"
                      height={30}
                      buckets={48}
                    />

                    {musicSrc && (
                      <MediaAudioPreview
                        key={musicSrc}
                        src={musicSrc}
                        label={`${displayTitle} — ${activeTake?.title ?? "Prise"}`}
                        volume={musicVolumesDraft[seg.id] ?? seg.volume}
                      />
                    )}

                    {durationNotice && (
                      durationNotice.kind === "warning" ? (
                        <p
                          role="status"
                          data-duration-status="warning"
                          className="rounded-md border border-[#F59E0B]/50 bg-[#241E12] px-3 py-2 text-[11px] text-[#FCD34D]"
                        >
                          {durationNotice.text}
                        </p>
                      ) : (
                        <p
                          role="note"
                          data-duration-status="info"
                          className="rounded-md border border-[#2C2C34] bg-[#121212] px-3 py-2 text-[11px] text-[#A3A3AD]"
                        >
                          {durationNotice.text}
                        </p>
                      )
                    )}

                    {!readOnly && (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="flex flex-col gap-1">
                            <label htmlFor={`mus-start-${seg.id}`} className="text-[11px] font-semibold text-[#A3A3AD]">
                              De la scène
                            </label>
                            <select
                              id={`mus-start-${seg.id}`}
                              value={seg.start_scene}
                              onChange={(e) =>
                                void runBusy(`mus-range-${seg.id}`, () =>
                                  updateMusicSegmentAction(seg.id, {
                                    start_scene: e.target.value,
                                  }),
                                )
                              }
                              className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#121212] px-2 py-1 text-xs text-[#F2F2F2] md:min-h-0"
                            >
                              {scenes.map((sc) => (
                                <option key={sc.scene_id} value={sc.scene_id}>
                                  {sc.scene_id} · {sc.titre}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="flex flex-col gap-1">
                            <label htmlFor={`mus-end-${seg.id}`} className="text-[11px] font-semibold text-[#A3A3AD]">
                              À la scène
                            </label>
                            <select
                              id={`mus-end-${seg.id}`}
                              value={seg.end_scene}
                              onChange={(e) =>
                                void runBusy(`mus-range-${seg.id}`, () =>
                                  updateMusicSegmentAction(seg.id, {
                                    end_scene: e.target.value,
                                  }),
                                )
                              }
                              className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#121212] px-2 py-1 text-xs text-[#F2F2F2] md:min-h-0"
                            >
                              {scenes.map((sc) => (
                                <option key={sc.scene_id} value={sc.scene_id}>
                                  {sc.scene_id} · {sc.titre}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="flex flex-col gap-1">
                          <label htmlFor={`mus-prompt-${seg.id}`} className="text-[11px] font-semibold text-[#A3A3AD]">
                            Consigne musicale envoyée à l&apos;IA
                          </label>
                          <textarea
                            id={`mus-prompt-${seg.id}`}
                            rows={2}
                            value={promptDraft}
                            onChange={(e) =>
                              setMusicPromptsDraft((prev) => ({
                                ...prev,
                                [seg.id]: e.target.value,
                              }))
                            }
                            className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#121212] px-2.5 py-1.5 text-xs text-[#F2F2F2] md:min-h-0"
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label htmlFor={`mus-vol-${seg.id}`} className="flex justify-between text-[11px] font-semibold text-[#A3A3AD]">
                            <span>Volume musique</span>
                            <span className="tabular-nums text-[#F2F2F2]">
                              {musicVolumesDraft[seg.id] ?? seg.volume} %
                            </span>
                          </label>
                          <input
                            id={`mus-vol-${seg.id}`}
                            type="range"
                            min={0}
                            max={100}
                            value={musicVolumesDraft[seg.id] ?? seg.volume}
                            onChange={(e) => {
                              const nextVol = Number(e.target.value);
                              setMusicVolumesDraft((prev) => ({ ...prev, [seg.id]: nextVol }));
                              scheduleAudioPatch(
                                `mus-vol-${seg.id}`,
                                (vol: number) => {
                                  void runBusy(`mus-vol-${seg.id}`, () =>
                                    updateMusicSegmentAction(seg.id, {
                                      volume: vol,
                                      volume_db: uiVolumeToDb(vol),
                                    }),
                                  );
                                },
                                nextVol,
                              );
                            }}
                            className="min-h-[44px] w-full accent-[#A78BFA] md:min-h-0"
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <button
                            type="button"
                            disabled={busyKey !== null}
                            onClick={() =>
                              void runBusy(`mus-gen-${seg.id}`, () =>
                                generateMusicTakeAction(seg.id, {
                                  prompt_fr: promptDraft,
                                }),
                              )
                            }
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[#A78BFA] px-3 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-50 md:h-8 md:min-h-0"
                          >
                            {isGeneratingTake ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>
                              {isGeneratingTake
                                ? "Génération en cours…"
                                : "Générer une nouvelle prise"}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={busyKey !== null}
                            onClick={() =>
                              void runBusy(`mus-del-${seg.id}`, () =>
                                deleteMusicSegmentAction(seg.id),
                              )
                            }
                            className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-[#7A7A7A] px-2.5 text-xs text-[#A3A3AD] hover:border-[#FB7185] hover:text-[#FB7185] md:h-8 md:min-h-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Retirer</span>
                          </button>
                        </div>
                      </>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {!readOnly && (
            <form
              onSubmit={(e) => void handleCreateMusicSegment(e)}
              className="grid grid-cols-1 gap-2 rounded-xl border border-[#2C2C34] bg-[#121212] p-3 md:grid-cols-5 md:items-end"
            >
              <div className="flex flex-col gap-1">
                <label htmlFor="new-mus-label" className="text-[11px] font-semibold text-[#A3A3AD]">
                  Nom du segment
                </label>
                <input
                  id="new-mus-label"
                  type="text"
                  value={newMusLabel}
                  onChange={(e) => setNewMusLabel(e.target.value)}
                  placeholder="Ex. Montée vers le phare"
                  className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 py-1.5 text-xs text-[#F2F2F2] md:min-h-0"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="new-mus-start" className="text-[11px] font-semibold text-[#A3A3AD]">
                  De la scène
                </label>
                <select
                  id="new-mus-start"
                  value={newMusStart}
                  onChange={(e) => setNewMusStart(e.target.value)}
                  className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2 py-1.5 text-xs text-[#F2F2F2] md:min-h-0"
                >
                  {scenes.map((sc) => (
                    <option key={sc.scene_id} value={sc.scene_id}>
                      {sc.scene_id}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="new-mus-end" className="text-[11px] font-semibold text-[#A3A3AD]">
                  À la scène
                </label>
                <select
                  id="new-mus-end"
                  value={newMusEnd}
                  onChange={(e) => setNewMusEnd(e.target.value)}
                  className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2 py-1.5 text-xs text-[#F2F2F2] md:min-h-0"
                >
                  {scenes.map((sc) => (
                    <option key={sc.scene_id} value={sc.scene_id}>
                      {sc.scene_id}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="new-mus-prompt" className="text-[11px] font-semibold text-[#A3A3AD]">
                  Consigne musicale envoyée à l&apos;IA
                </label>
                <textarea
                  id="new-mus-prompt"
                  rows={2}
                  value={newMusPrompt}
                  onChange={(e) => setNewMusPrompt(e.target.value)}
                  placeholder="Ex. Cordes graves et vent"
                  className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 py-1.5 text-xs text-[#F2F2F2] md:min-h-0"
                />
              </div>
              <button
                type="submit"
                disabled={busyKey !== null}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md bg-[#A78BFA] px-3 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-50 md:h-9 md:min-h-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ajouter une musique</span>
              </button>
            </form>
          )}
        </Tabs.Content>

        {/* Onglet Bruitages */}
        {!isSceneCompleteMode && (
        <Tabs.Content value="sfx" className="mt-4 flex flex-col gap-4">
          {activeSfxItems.length === 0 ? (
            <p className="rounded-lg border border-[#2C2C34] bg-[#121212] p-4 text-xs text-[#A3A3AD]">
              Aucun bruitage actif sur cet épisode.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {activeSfxItems.map((sfx) => {
                const fam = families.find(
                  (f) => f.id === sfx.family || f.name === sfx.family || f.family === sfx.family,
                );
                const variantsCount = fam?.items.length ?? 1;
                const matchedIdx =
                  fam && sfx.filename
                    ? fam.items.findIndex((it) => it.filename === sfx.filename)
                    : -1;
                const currentVariantIdx =
                  matchedIdx >= 0
                    ? matchedIdx
                    : Math.max(0, Math.min(sfx.variant_index, Math.max(0, variantsCount - 1)));
                const currentVariant = fam?.items[currentVariantIdx] ?? fam?.items[0];
                const rawSfxUrl = sfx.media_url ?? sfx.url ?? null;
                const sfxSrc = isFixture
                  ? rawSfxUrl ?? currentVariant?.media_url ?? currentVariant?.url ?? null
                  : canLoadCompanionMedia
                    ? rawSfxUrl
                      ? resolveCompanionMediaUrl(
                          rawSfxUrl,
                          episodeDetail.project_id,
                          episodeDetail.episode_id,
                        )
                      : resolveSfxMediaUrl(
                          sfx.audio_rel_path ?? sfx.rel_path ?? sfx.file_rel_path,
                          sfx.family,
                          sfx.filename,
                        )
                    : null;

                const stepSfxVariant = (nextIdx: number) => {
                  const nextItem = fam?.items[nextIdx];
                  return updateEpisodeSfxAction(sfx.id, {
                    family: fam?.id ?? sfx.family,
                    variant_index: nextIdx,
                    ...(nextItem
                      ? {
                          filename: nextItem.filename,
                          library_rel_path: nextItem.rel_path,
                          source_rel_path: nextItem.rel_path,
                          label: nextItem.title,
                        }
                      : {}),
                  });
                };

                const switchSfxScope = (nextScope: SfxScope) => {
                  const targetClipId =
                    sfx.clip_id ??
                    sfx.target_clip_id ??
                    (selectedPlanId || activePlans[0]?.plan_id || null);
                  const targetPlan = activePlans.find(
                    (p) => p.plan_id === targetClipId || p.clip_code === targetClipId,
                  );
                  const targetStartScene =
                    targetPlan?.scene_id ?? sfx.start_scene_id ?? firstSceneId;
                  const targetEndScene =
                    sfx.end_scene_id && sfx.end_scene_id !== targetStartScene
                      ? sfx.end_scene_id
                      : lastSceneId;
                  if (nextScope === "clip") {
                    return updateEpisodeSfxAction(sfx.id, {
                      scope: "clip",
                      clip_id: targetClipId,
                      target_clip_id: targetClipId,
                      clip_code: targetPlan?.clip_code ?? null,
                      scene_id: targetStartScene,
                      start_scene_id: targetStartScene,
                      end_scene_id: targetStartScene,
                      scene_start: targetStartScene,
                      scene_end: targetStartScene,
                      scene_ids: [targetStartScene],
                    });
                  }
                  if (nextScope === "scene") {
                    return updateEpisodeSfxAction(sfx.id, {
                      scope: "scene",
                      clip_id: null,
                      target_clip_id: null,
                      clip_code: null,
                      scene_id: targetStartScene,
                      start_scene_id: targetStartScene,
                      end_scene_id: targetStartScene,
                      scene_start: targetStartScene,
                      scene_end: targetStartScene,
                      scene_ids: [targetStartScene],
                    });
                  }
                  return updateEpisodeSfxAction(sfx.id, {
                    scope: "multi_scenes",
                    clip_id: null,
                    target_clip_id: null,
                    clip_code: null,
                    scene_id: targetStartScene,
                    start_scene_id: targetStartScene,
                    end_scene_id: targetEndScene,
                    scene_start: targetStartScene,
                    scene_end: targetEndScene,
                    scene_ids:
                      targetEndScene !== targetStartScene
                        ? [targetStartScene, targetEndScene]
                        : [targetStartScene],
                  });
                };

                return (
                  <article
                    key={sfx.id}
                    className="flex flex-col gap-3 rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-[#F2F2F2]">{sfx.label}</h3>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                              resolveSfxCategory(sfx) === "ambiance"
                                ? "border-[#34D399]/50 bg-[#34D399]/15 text-[#34D399]"
                                : "border-[#F59E0B]/50 bg-[#F59E0B]/15 text-[#F59E0B]"
                            }`}
                          >
                            {formatSfxCategoryLabel(resolveSfxCategory(sfx))}
                          </span>
                          {sfx.source === "auto_suggested" && (
                            <span className="rounded-full border border-[#38BDF8]/50 bg-[#38BDF8]/15 px-2 py-0.5 text-[10px] font-bold text-[#38BDF8]">
                              Suggéré
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#38BDF8]">
                          Famille : {fam?.label ?? sfx.family} ·{" "}
                          {sfx.scope === "clip"
                            ? `Clip ${
                                activePlans.find(
                                  (p) => p.plan_id === sfx.clip_id || p.clip_code === sfx.clip_id,
                                )?.clip_code ?? ""
                              }${
                                (sfx.offset_sec ?? 0) > 0
                                  ? ` · Décalage ${(sfx.offset_sec ?? 0).toFixed(1)} s`
                                  : ""
                              }`
                            : sfx.scope === "scene"
                              ? `Scène ${sfx.start_scene_id}`
                              : `Scènes ${sfx.start_scene_id} → ${sfx.end_scene_id}`}
                        </p>
                      </div>

                      <div className="inline-flex items-center gap-1 rounded-md border border-[#7A7A7A] bg-[#121212] px-1.5 py-0.5">
                        {!readOnly && (
                          <button
                            type="button"
                            aria-label={`Variante précédente pour ${sfx.label}`}
                            disabled={variantsCount <= 1 || busyKey !== null}
                            onClick={() =>
                              void runBusy(`sfx-var-${sfx.id}`, () =>
                                stepSfxVariant(
                                  (currentVariantIdx - 1 + variantsCount) % variantsCount,
                                ),
                              )
                            }
                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#F2F2F2] disabled:opacity-40 md:h-7 md:w-7 md:min-h-0 md:min-w-0"
                          >
                            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                        <span className="px-1 text-xs font-bold tabular-nums text-[#F2F2F2]">
                          Variante {currentVariantIdx + 1} / {variantsCount}
                        </span>
                        {!readOnly && (
                          <button
                            type="button"
                            aria-label={`Variante suivante pour ${sfx.label}`}
                            disabled={variantsCount <= 1 || busyKey !== null}
                            onClick={() =>
                              void runBusy(`sfx-var-${sfx.id}`, () =>
                                stepSfxVariant((currentVariantIdx + 1) % variantsCount),
                              )
                            }
                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#F2F2F2] disabled:opacity-40 md:h-7 md:w-7 md:min-h-0 md:min-w-0"
                          >
                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    <WaveformTrack
                      label={`Forme d'onde bruitage ${sfx.label}`}
                      waveformQuery={
                        fam && sfx.filename
                          ? {
                              source: "sfx",
                              family: sfx.family,
                              filename: sfx.filename,
                              buckets: 40,
                            }
                          : sfx.audio_rel_path
                            ? {
                                source: "episode",
                                rel_path: sfx.audio_rel_path,
                                buckets: 40,
                              }
                            : undefined
                      }
                      seed={`panel-sfx-${sfx.id}-${sfx.family}-${sfx.variant_index}`}
                      color="#38BDF8"
                      height={26}
                      buckets={40}
                    />

                    {sfxSrc && (
                      <MediaAudioPreview
                        key={sfxSrc}
                        src={sfxSrc}
                        label={currentVariant?.title ?? sfx.label}
                        volume={sfxVolumesDraft[sfx.id] ?? sfx.volume}
                      />
                    )}

                    {!readOnly && (
                      <>
                        {families.length > 0 && (
                          <div className="flex flex-col gap-1">
                            <label
                              htmlFor={`sfx-family-${sfx.id}`}
                              className="text-[11px] font-semibold text-[#A3A3AD]"
                            >
                              Famille
                            </label>
                            <select
                              id={`sfx-family-${sfx.id}`}
                              aria-label={`Famille pour ${sfx.label}`}
                              value={fam?.id ?? sfx.family}
                              disabled={busyKey !== null}
                              onChange={(e) => {
                                const nextFamId = e.target.value;
                                const chosenFam = families.find((f) => f.id === nextFamId);
                                const firstItem = chosenFam?.items[0];
                                void runBusy(`sfx-fam-${sfx.id}`, () =>
                                  updateEpisodeSfxAction(sfx.id, {
                                    family: chosenFam?.id ?? nextFamId,
                                    variant_index: 0,
                                    filename: firstItem?.filename ?? null,
                                    library_rel_path: firstItem?.rel_path ?? null,
                                    source_rel_path: firstItem?.rel_path ?? null,
                                    label: firstItem?.title ?? chosenFam?.label ?? nextFamId,
                                  }),
                                );
                              }}
                              className="min-h-[44px] w-full rounded-md border border-[#7A7A7A] bg-[#121212] px-2.5 py-1 text-xs text-[#F2F2F2] md:h-8 md:min-h-0"
                            >
                              {!fam && (
                                <option value={sfx.family}>
                                  {sfx.family} (actuelle)
                                </option>
                              )}
                              {families.map((f) => (
                                <option key={f.id} value={f.id}>
                                  {f.label} ({f.count})
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={`Portée de ${sfx.label}`}>
                          {(
                            [
                              ["clip", "Ce clip"],
                              ["scene", "Cette scène"],
                              ["multi_scenes", "Plusieurs scènes"],
                            ] as const
                          ).map(([scKey, scLabel]) => (
                            <button
                              key={scKey}
                              type="button"
                              aria-pressed={sfx.scope === scKey}
                              disabled={busyKey !== null}
                              onClick={() =>
                                void runBusy(`sfx-scope-${sfx.id}`, () => switchSfxScope(scKey))
                              }
                              className={`min-h-[44px] rounded-md border px-2 text-[11px] font-semibold disabled:opacity-50 md:h-8 md:min-h-0 ${
                                sfx.scope === scKey
                                  ? "border-[#38BDF8] bg-[#38BDF8] font-bold text-[#121212]"
                                  : "border-[#7A7A7A] bg-[#121212] text-[#F2F2F2]"
                              }`}
                            >
                              {scLabel}
                            </button>
                          ))}
                        </div>

                        <div className="flex flex-col gap-1">
                          <div
                            className="grid grid-cols-2 gap-1.5"
                            role="group"
                            aria-label={`Type sonore de ${sfx.label}`}
                          >
                            {(
                              [
                                ["ambiance", "Ambiance continue"],
                                ["ponctuel", "Bruitage ponctuel"],
                              ] as const
                            ).map(([catKey, catLabel]) => {
                              const isActive = resolveSfxCategory(sfx) === catKey;
                              return (
                                <button
                                  key={catKey}
                                  type="button"
                                  aria-pressed={isActive}
                                  disabled={busyKey !== null}
                                  onClick={() =>
                                    void runBusy(`sfx-cat-${sfx.id}`, () =>
                                      updateEpisodeSfxAction(sfx.id, {
                                        sfx_category: catKey,
                                      }),
                                    )
                                  }
                                  className={`min-h-[44px] rounded-md border px-2 text-[11px] font-semibold disabled:opacity-50 md:h-8 md:min-h-0 ${
                                    isActive
                                      ? catKey === "ambiance"
                                        ? "border-[#34D399] bg-[#34D399] font-bold text-[#121212]"
                                        : "border-[#F59E0B] bg-[#F59E0B] font-bold text-[#121212]"
                                      : "border-[#7A7A7A] bg-[#121212] text-[#F2F2F2]"
                                  }`}
                                >
                                  {catLabel}
                                </button>
                              );
                            })}
                          </div>
                          <p className="text-[11px] text-[#949494]">
                            L&apos;ambiance s&apos;adoucit sous les voix ; le bruitage ponctuel reste net.
                          </p>
                        </div>

                        {sfx.scope === "clip" && (
                          <div className="flex flex-col gap-1">
                            <label
                              htmlFor={`sfx-offset-${sfx.id}`}
                              className="text-[11px] font-semibold text-[#A3A3AD]"
                            >
                              Décalage (s)
                            </label>
                            <input
                              id={`sfx-offset-${sfx.id}`}
                              type="number"
                              min={0}
                              step={0.1}
                              value={
                                sfxOffsetsDraft[sfx.id] ?? String(sfx.offset_sec ?? 0)
                              }
                              onChange={(e) => {
                                const rawVal = e.target.value;
                                setSfxOffsetsDraft((prev) => ({
                                  ...prev,
                                  [sfx.id]: rawVal,
                                }));
                                const parsed = Number(rawVal);
                                if (rawVal !== "" && Number.isFinite(parsed) && parsed >= 0) {
                                  const nextOffset = Number(parsed.toFixed(2));
                                  void runBusy(`sfx-offset-${sfx.id}`, () =>
                                    updateEpisodeSfxAction(sfx.id, {
                                      offset_sec: nextOffset,
                                    }),
                                  );
                                }
                              }}
                              className="min-h-[44px] w-32 rounded-md border border-[#7A7A7A] bg-[#121212] px-2.5 py-1 text-xs tabular-nums text-[#F2F2F2] md:min-h-0"
                            />
                          </div>
                        )}

                        <div className="flex flex-col gap-1">
                          <label htmlFor={`sfx-vol-${sfx.id}`} className="flex justify-between text-[11px] font-semibold text-[#A3A3AD]">
                            <span>Volume bruitage</span>
                            <span className="tabular-nums text-[#F2F2F2]">
                              {sfxVolumesDraft[sfx.id] ?? sfx.volume} %
                            </span>
                          </label>
                          <input
                            id={`sfx-vol-${sfx.id}`}
                            type="range"
                            min={0}
                            max={100}
                            value={sfxVolumesDraft[sfx.id] ?? sfx.volume}
                            onChange={(e) => {
                              const nextVol = Number(e.target.value);
                              setSfxVolumesDraft((prev) => ({ ...prev, [sfx.id]: nextVol }));
                              scheduleAudioPatch(
                                `sfx-vol-${sfx.id}`,
                                (vol: number) => {
                                  void runBusy(`sfx-vol-${sfx.id}`, () =>
                                    updateEpisodeSfxAction(sfx.id, {
                                      volume: vol,
                                      volume_db: uiVolumeToDb(vol),
                                    }),
                                  );
                                },
                                nextVol,
                              );
                            }}
                            className="min-h-[44px] w-full accent-[#38BDF8] md:min-h-0"
                          />
                        </div>

                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={busyKey !== null}
                            onClick={() =>
                              void runBusy(`sfx-del-${sfx.id}`, () =>
                                deleteEpisodeSfxAction(sfx.id),
                              )
                            }
                            className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-[#7A7A7A] px-2.5 text-xs text-[#A3A3AD] hover:border-[#FB7185] hover:text-[#FB7185] md:h-8 md:min-h-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Retirer ce bruitage</span>
                          </button>
                        </div>
                      </>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {suggestedStoryboardSfx.length > 0 && (
            <section
              aria-label={`Bruitages suggérés par le scénario (${suggestedStoryboardSfx.length})`}
              className="flex flex-col gap-2 rounded-xl border border-[#38BDF8]/35 bg-[#121212] p-3"
            >
              <h3 className="text-xs font-bold text-[#38BDF8]">
                Bruitages suggérés par le scénario ({suggestedStoryboardSfx.length})
              </h3>
              <ul className="flex flex-col gap-2">
                {suggestedStoryboardSfx.map(({ plan, sfxText, continuityText, isCovered }) => (
                  <li
                    key={plan.plan_id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2C2C34] bg-[#1B1B20] px-3 py-2 text-xs"
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[#F2F2F2]">
                          {plan.clip_code} · {plan.scene_id}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                            isCovered
                              ? "border-[#34D399]/50 bg-[#34D399]/15 text-[#34D399]"
                              : "border-[#F59E0B]/50 bg-[#F59E0B]/15 text-[#F59E0B]"
                          }`}
                        >
                          {isCovered ? "Couvert" : "À ajouter"}
                        </span>
                      </div>
                      {sfxText && <p className="text-[11px] text-[#E5E5E5]">{sfxText}</p>}
                      {continuityText && (
                        <p className="text-[11px] text-[#A3A3AD]">
                          Continuité : {continuityText}
                        </p>
                      )}
                    </div>
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => handleChooseSuggestedSfx(plan)}
                        className="inline-flex min-h-[44px] shrink-0 items-center rounded-md border border-[#38BDF8]/60 bg-[#121212] px-2.5 text-[11px] font-semibold text-[#38BDF8] hover:bg-[#24242A] md:h-8 md:min-h-0"
                      >
                        Choisir un bruitage
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {!readOnly && (
            <form
              onSubmit={(e) => void handleAddEpisodeSfx(e)}
              className="grid grid-cols-1 gap-2 rounded-xl border border-[#2C2C34] bg-[#121212] p-3 md:grid-cols-5 md:items-end"
            >
              <div className="flex flex-col gap-1">
                <label htmlFor="new-sfx-family" className="text-[11px] font-semibold text-[#A3A3AD]">
                  Famille sonore ({families.length})
                </label>
                <select
                  ref={newSfxFamilyRef}
                  id="new-sfx-family"
                  value={newSfxFamily}
                  onChange={(e) => setNewSfxFamily(e.target.value)}
                  className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2 py-1.5 text-xs text-[#F2F2F2] md:min-h-0"
                >
                  {families.map((fam) => (
                    <option key={fam.id} value={fam.id}>
                      {fam.label} ({fam.count})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="new-sfx-scope" className="text-[11px] font-semibold text-[#A3A3AD]">
                  Portée
                </label>
                <select
                  id="new-sfx-scope"
                  value={newSfxScope}
                  onChange={(e) => {
                    const nextScope = e.target.value as SfxScope;
                    setNewSfxScope(nextScope);
                    setNewSfxCategory(nextScope === "clip" ? "ponctuel" : "ambiance");
                  }}
                  className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2 py-1.5 text-xs text-[#F2F2F2] md:min-h-0"
                >
                  <option value="clip">Ce clip</option>
                  <option value="scene">Cette scène</option>
                  <option value="multi_scenes">Plusieurs scènes</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="new-sfx-category" className="text-[11px] font-semibold text-[#A3A3AD]">
                  Type sonore
                </label>
                <select
                  id="new-sfx-category"
                  value={newSfxCategory}
                  onChange={(e) => setNewSfxCategory(e.target.value as SfxCategory)}
                  className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2 py-1.5 text-xs text-[#F2F2F2] md:min-h-0"
                >
                  <option value="ambiance">Ambiance continue</option>
                  <option value="ponctuel">Bruitage ponctuel</option>
                </select>
              </div>

              {newSfxScope === "clip" ? (
                <>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="new-sfx-clip" className="text-[11px] font-semibold text-[#A3A3AD]">
                      Clip ciblé
                    </label>
                    <select
                      id="new-sfx-clip"
                      value={newSfxClipId}
                      onChange={(e) => setNewSfxClipId(e.target.value)}
                      className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2 py-1.5 text-xs text-[#F2F2F2] md:min-h-0"
                    >
                      {activePlans.map((p) => (
                        <option key={p.plan_id} value={p.plan_id}>
                          {p.clip_code} · {p.scene_id}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="new-sfx-offset" className="text-[11px] font-semibold text-[#A3A3AD]">
                      Décalage (s)
                    </label>
                    <input
                      id="new-sfx-offset"
                      type="number"
                      min={0}
                      step={0.1}
                      value={newSfxOffsetSec}
                      onChange={(e) => setNewSfxOffsetSec(e.target.value)}
                      className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2 py-1.5 text-xs tabular-nums text-[#F2F2F2] md:min-h-0"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="new-sfx-start" className="text-[11px] font-semibold text-[#A3A3AD]">
                      Scène de début
                    </label>
                    <select
                      id="new-sfx-start"
                      value={newSfxStartScene}
                      onChange={(e) => setNewSfxStartScene(e.target.value)}
                      className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2 py-1.5 text-xs text-[#F2F2F2] md:min-h-0"
                    >
                      {scenes.map((sc) => (
                        <option key={sc.scene_id} value={sc.scene_id}>
                          {sc.scene_id}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="new-sfx-end" className="text-[11px] font-semibold text-[#A3A3AD]">
                      Scène de fin
                    </label>
                    <select
                      id="new-sfx-end"
                      disabled={newSfxScope !== "multi_scenes"}
                      value={newSfxScope === "multi_scenes" ? newSfxEndScene : newSfxStartScene}
                      onChange={(e) => setNewSfxEndScene(e.target.value)}
                      className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2 py-1.5 text-xs text-[#F2F2F2] disabled:opacity-40 md:min-h-0"
                    >
                      {scenes.map((sc) => (
                        <option key={sc.scene_id} value={sc.scene_id}>
                          {sc.scene_id}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={busyKey !== null || families.length === 0}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md bg-[#38BDF8] px-3 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-50 md:h-9 md:min-h-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Placer sur l'épisode</span>
              </button>
            </form>
          )}
        </Tabs.Content>
        )}
      </Tabs.Root>

      {/* Modale + Ajouter un bruitage à la bibliothèque locale */}
      <Dialog.Root open={addLibOpen} onOpenChange={setAddLibOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/70" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5 text-[#F2F2F2] shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#2C2C34] pb-3">
              <div>
                <Dialog.Title className="text-base font-bold">
                  Ajouter un bruitage à la bibliothèque
                </Dialog.Title>
                <Dialog.Description className="text-xs text-[#A3A3AD]">
                  Importez un fichier audio (.wav, .mp3, .ogg ou .flac, max 20 Mo) dans l'une des 8 familles.
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Fermer l'ajout de bruitage"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[#7A7A7A] bg-[#24242A] md:h-8 md:w-8 md:min-h-0 md:min-w-0"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>

            <form onSubmit={(e) => void handleUploadSfxToLibrary(e)} className="mt-4 flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="upload-sfx-family" className="text-xs font-semibold">
                  Famille cible
                </label>
                <select
                  id="upload-sfx-family"
                  value={uploadFamily}
                  onChange={(e) => setUploadFamily(e.target.value)}
                  className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#121212] px-3 py-2 text-xs text-[#F2F2F2] md:min-h-0"
                >
                  {families.map((fam) => (
                    <option key={fam.id} value={fam.id}>
                      {fam.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="upload-sfx-title" className="text-xs font-semibold">
                  Libellé lisible (optionnel)
                </label>
                <input
                  id="upload-sfx-title"
                  type="text"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="Ex. Ressac sur galets"
                  className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#121212] px-3 py-2 text-xs text-[#F2F2F2] md:min-h-0"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="upload-sfx-file" className="text-xs font-semibold">
                  Fichier audio (.wav, .mp3, .ogg, .flac)
                </label>
                <input
                  id="upload-sfx-file"
                  type="file"
                  accept=".wav,.mp3,.ogg,.flac,audio/wav,audio/mpeg,audio/ogg,audio/flac"
                  onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
                  className="min-h-[44px] w-full py-2 text-xs text-[#A3A3AD] file:mr-3 file:rounded-md file:border file:border-[#7A7A7A] file:bg-[#24242A] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#F2F2F2]"
                />
              </div>

              {uploadError && (
                <p className="text-xs text-[#FB7185]" role="alert">
                  {uploadError}
                </p>
              )}

              <div className="mt-2 flex justify-end gap-2">
                <Dialog.Close asChild>
                  <button
                    type="button"
                    className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#24242A] px-3 text-xs font-semibold md:h-9 md:min-h-0"
                  >
                    Annuler
                  </button>
                </Dialog.Close>
                <button
                  type="submit"
                  disabled={busyKey !== null}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[#38BDF8] px-4 text-xs font-bold text-[#121212] disabled:opacity-50 md:h-9 md:min-h-0"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{busyKey === "upload-sfx" ? "Envoi..." : "Enregistrer le bruitage"}</span>
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
}
