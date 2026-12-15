import { CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";
import type { EpisodePlan, EpisodeScene, UsedKeyframeInput } from "../../contracts/companionSchemas";
import {
  resolveClipKeyframeMediaUrl,
  resolveCompanionMediaUrl,
} from "../../lib/companionClient";
import { formatReadableRefLabel } from "../histoire/refFormatters";
import { MediaImagePreview } from "../MediaPreview";

interface KeyframeVersionNavigatorProps {
  projectId: string;
  episodeId: string;
  aspectRatio: string;
  plan: EpisodePlan;
  currentScene: EpisodeScene | null;
  isFixture: boolean;
  previewIndex: number;
  busyAction: string | null;
  usedInputs: UsedKeyframeInput[];
  onStepPreview: (nextIndex: number) => void;
  onSelectActiveKeyframe: (versionIndex: number) => Promise<void>;
}

export function KeyframeVersionNavigator({
  projectId,
  episodeId,
  aspectRatio,
  plan,
  currentScene,
  isFixture,
  previewIndex,
  busyAction,
  usedInputs,
  onStepPreview,
  onSelectActiveKeyframe,
}: KeyframeVersionNavigatorProps) {
  const kfSlot = plan.versions?.keyframe;
  const kfTotal = kfSlot?.total_versions ?? (plan.has_keyframe ? 1 : 0);
  const activeIndex = kfSlot?.active_index ?? 0;
  const previewEntry = kfSlot?.versions?.[previewIndex];
  const isCurrentPreviewActive = kfTotal > 0 && previewIndex === activeIndex;
  const previewSrc = isCurrentPreviewActive
    ? resolveClipKeyframeMediaUrl(plan, projectId, episodeId, {
        isFixture,
        canLoadCompanionMedia: true,
      })
    : previewEntry?.media_url
      ? resolveCompanionMediaUrl(previewEntry.media_url, projectId, episodeId)
      : resolveClipKeyframeMediaUrl(plan, projectId, episodeId, {
          isFixture,
          canLoadCompanionMedia: true,
        });
  const planMaitreSrc = currentScene?.plan_maitre_media_url
    ? resolveCompanionMediaUrl(currentScene.plan_maitre_media_url, projectId, episodeId)
    : null;

  return (
    <>
      {(currentScene?.has_plan_maitre || currentScene?.conditions_lumiere_fr) && (
        <div className="flex items-center gap-2.5 rounded-md border border-[#38BDF8]/40 bg-[#121212] p-2 text-[11px]">
          {planMaitreSrc && (
            <img
              src={planMaitreSrc}
              alt="Plan Maître de la scène"
              className="h-12 w-9 shrink-0 rounded object-cover"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-bold text-[#38BDF8]">
              {currentScene.has_plan_maitre ? "Plan Maître actif (2 passes)" : "Éclairage de la scène"}
            </p>
            {currentScene.conditions_lumiere_fr && (
              <p className="truncate text-[#A3A3AD]">{currentScene.conditions_lumiere_fr}</p>
            )}
          </div>
        </div>
      )}

      <div className="mx-auto w-full max-w-[180px]">
        <MediaImagePreview
          key={`${plan.plan_id}-${previewSrc ?? "empty"}-${previewIndex}`}
          src={previewSrc}
          alt={`${plan.clip_code} — Image clé`}
          aspectRatio={aspectRatio}
          fallbackTitle={`${plan.clip_code} · Image clé`}
          emptyMessage={
            !plan.has_keyframe || previewSrc === null
              ? "Aucune image clé générée pour ce clip"
              : undefined
          }
        />
      </div>

      {kfTotal > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 rounded-md border border-[#7A7A7A] bg-[#121212] px-1.5 py-0.5">
            <button
              type="button"
              aria-label="Image clé précédente"
              disabled={kfTotal <= 1 || busyAction !== null}
              onClick={() => onStepPreview((previewIndex - 1 + kfTotal) % kfTotal)}
              className="inline-flex h-7 w-7 items-center justify-center text-[#F2F2F2] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="px-1 text-xs font-bold tabular-nums text-[#F2F2F2]">
              Image {previewIndex + 1} / {kfTotal}
            </span>
            <button
              type="button"
              aria-label="Image clé suivante"
              disabled={kfTotal <= 1 || busyAction !== null}
              onClick={() => onStepPreview((previewIndex + 1) % kfTotal)}
              className="inline-flex h-7 w-7 items-center justify-center text-[#F2F2F2] disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {isCurrentPreviewActive ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#34D399]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#34D399]">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              <span>Prise active</span>
            </span>
          ) : (
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void onSelectActiveKeyframe(previewIndex)}
              className="inline-flex h-7 items-center rounded-md bg-[#34D399] px-2.5 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-40"
            >
              Utiliser cette prise
            </button>
          )}
        </div>
      )}

      {usedInputs.length > 0 && (
        <div className="rounded-md border border-[#2C2C34] bg-[#121212] p-2 text-[11px]">
          <p className="font-bold text-[#34D399]">Entrées transmises :</p>
          <ul className="mt-1 flex flex-col gap-0.5 text-[#A3A3AD]">
            {usedInputs.map((inp, idx) => (
              <li key={`${inp.kind}-${inp.id ?? idx}`}>
                Image {inp.index ?? idx + 1} :{" "}
                {formatReadableRefLabel(inp.id ?? inp.label, inp.label)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
