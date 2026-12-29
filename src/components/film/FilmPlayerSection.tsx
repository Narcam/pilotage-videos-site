import { Film, HardDrive, Info, Layers } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type {
  EpisodeDetailResponse,
  FilmStateResponse,
  RenderFinal409Error,
} from "../../contracts/companionSchemas";
import type { FailedJobAlert } from "../../hooks/useStudioStore";
import {
  appendCacheBustParam,
  resolveClipKeyframeMediaUrl,
  resolveCompanionMediaUrl,
} from "../../lib/companionClient";
import { sanitizeMontageUiMessage } from "../histoire/refFormatters";
import { MediaVideoPreview } from "../MediaPreview";
import {
  formatBytesFr,
  formatDiagnosticPlanLabel,
  formatDurationFr,
  formatQcVerdictFr,
  formatShortDateFr,
  formatTimecodeMmSs,
  sanitizeFilmDiagnosticText,
} from "./filmFormatters";

interface FilmPlayerSectionProps {
  projectId: string;
  episodeId: string;
  episodeDetail: EpisodeDetailResponse;
  filmState: FilmStateResponse | null;
  isFixture: boolean;
  canStreamCompanion: boolean;
  lastFailedJobAlert?: FailedJobAlert | null;
  lastRenderBlockedError?: RenderFinal409Error | null;
}

const PREVIEW_OPTION_VALUE = "__preview__";
const SCENE_PREVIEW_PREFIX = "scene_preview:";

export function FilmPlayerSection({
  projectId,
  episodeId,
  episodeDetail,
  filmState,
  isFixture,
  canStreamCompanion,
  lastFailedJobAlert = null,
  lastRenderBlockedError = null,
}: FilmPlayerSectionProps) {
  const renders = useMemo(() => {
    if (filmState && filmState.renders.length > 0) {
      return filmState.renders;
    }
    return episodeDetail.final_video_versions.map((ver, idx) => ({
      version_label: ver.version_label,
      version_number:
        ver.version_number ?? Math.max(1, episodeDetail.final_video_versions.length - idx),
      filename: ver.filename ?? ver.rel_path.split("/").pop() ?? "film_final.mp4",
      rel_path: ver.rel_path,
      media_url: ver.media_url ?? "",
      size_bytes: 0,
      is_latest: ver.is_latest,
      drive_web_view_link: ver.drive_web_view_link ?? null,
      updated_at: null,
    }));
  }, [episodeDetail.final_video_versions, filmState]);

  const previewItem = useMemo(() => {
    if (filmState?.preview) {
      return filmState.preview;
    }
    if (episodeDetail.preview_video_rel_path) {
      return {
        filename: episodeDetail.preview_video_rel_path.split("/").pop() ?? "apercu.mp4",
        rel_path: episodeDetail.preview_video_rel_path,
        media_url: "",
        size_bytes: 0,
        updated_at: null,
      };
    }
    return null;
  }, [episodeDetail.preview_video_rel_path, filmState?.preview]);

  const scenePreviews = useMemo(
    () => filmState?.scene_previews ?? [],
    [filmState?.scene_previews],
  );

  const [selectedKey, setSelectedKey] = useState<string>("");

  useEffect(() => {
    setSelectedKey((prev) => {
      if (prev.startsWith(SCENE_PREVIEW_PREFIX)) {
        const sid = prev.slice(SCENE_PREVIEW_PREFIX.length);
        if (scenePreviews.some((sp) => sp.scene_id === sid)) {
          return prev;
        }
      }
      if (prev === PREVIEW_OPTION_VALUE && previewItem) {
        return prev;
      }
      if (prev && renders.some((r) => r.rel_path === prev)) {
        return prev;
      }
      return (
        renders.find((r) => r.is_latest)?.rel_path ??
        renders[0]?.rel_path ??
        (previewItem ? PREVIEW_OPTION_VALUE : null) ??
        (scenePreviews[0] ? `${SCENE_PREVIEW_PREFIX}${scenePreviews[0].scene_id}` : "")
      );
    });
  }, [episodeId, previewItem, renders, scenePreviews]);

  const isPreviewSelected = selectedKey === PREVIEW_OPTION_VALUE && Boolean(previewItem);
  const activeScenePreview = selectedKey.startsWith(SCENE_PREVIEW_PREFIX)
    ? scenePreviews.find((sp) => sp.scene_id === selectedKey.slice(SCENE_PREVIEW_PREFIX.length)) ??
      null
    : null;
  const activeRender =
    isPreviewSelected || activeScenePreview
      ? null
      : renders.find((r) => r.rel_path === selectedKey) ?? renders[0] ?? null;

  const activeMediaRef = isPreviewSelected
    ? previewItem?.media_url || previewItem?.rel_path || null
    : activeScenePreview
      ? activeScenePreview.media_url || activeScenePreview.rel_path || null
      : activeRender?.media_url || activeRender?.rel_path || null;

  const activeUpdatedAt = isPreviewSelected
    ? previewItem?.updated_at ?? null
    : activeScenePreview
      ? activeScenePreview.updated_at ?? null
      : activeRender?.updated_at ?? null;

  const rawVideoSrc =
    !isFixture && canStreamCompanion && activeMediaRef
      ? resolveCompanionMediaUrl(activeMediaRef, projectId, episodeId)
      : null;

  const videoSrc =
    rawVideoSrc && activeUpdatedAt && !/[?&]v=/.test(rawVideoSrc)
      ? appendCacheBustParam(rawVideoSrc, activeUpdatedAt)
      : rawVideoSrc;

  const emptyVideoMessage =
    !canStreamCompanion && !isFixture
      ? "Flux vidéo disponible lorsque le poste local est connecté."
      : !activeMediaRef
        ? "Aucun aperçu ni film assemblé pour le moment."
        : isFixture
          ? "Aperçu vidéo de démonstration — lecture locale disponible lorsque le poste est connecté."
          : "Aucun aperçu ni film assemblé pour le moment.";

  const playerLabel = isPreviewSelected
    ? "Aperçu rapide"
    : activeScenePreview
      ? `Aperçu scène ${activeScenePreview.scene_id}`
      : activeRender
        ? `Film final ${activeRender.version_label}`
        : episodeDetail.title;

  const isLandscape = (filmState?.ratio_image ?? episodeDetail.ratio_image) === "16:9";
  const aspectRatio = isLandscape ? "16 / 9" : "9 / 16";

  const activePlans = useMemo(
    () =>
      episodeDetail.plans.filter(
        (p) => !p.is_cut && p.statut_sync !== "COUPE",
      ),
    [episodeDetail.plans],
  );

  const posterSrc = useMemo(() => {
    const canLoadMedia = canStreamCompanion || isFixture;
    for (const plan of activePlans) {
      const kf = resolveClipKeyframeMediaUrl(plan, projectId, episodeId, {
        isFixture,
        canLoadCompanionMedia: canLoadMedia,
      });
      if (kf) {
        return kf;
      }
    }
    for (const ref of episodeDetail.references ?? []) {
      const rawRef = ref.media_url || ref.rel_path;
      if (rawRef) {
        const resolved = resolveCompanionMediaUrl(rawRef, projectId, episodeId);
        if (resolved) {
          return resolved;
        }
      }
    }
    return null;
  }, [activePlans, canStreamCompanion, episodeDetail.references, episodeId, isFixture, projectId]);
  const totalDurationSec = useMemo(() => {
    if (filmState && filmState.chapters.length > 0) {
      return filmState.chapters.reduce((sum, ch) => sum + ch.duration_sec, 0);
    }
    return activePlans.reduce(
      (sum, p) => sum + (p.duree_rush_reelle_sec ?? p.duree_cible_sec ?? p.duree_estimee_sec),
      0,
    );
  }, [activePlans, filmState]);

  const activeClipCount = useMemo(() => {
    if (filmState && filmState.chapters.length > 0) {
      return filmState.chapters.reduce((sum, ch) => sum + ch.active_clip_count, 0);
    }
    return activePlans.length;
  }, [activePlans.length, filmState]);

  const qcItems = useMemo(() => {
    if (filmState && filmState.qc_diagnostic.items.length > 0) {
      return filmState.qc_diagnostic.items;
    }
    return episodeDetail.qc_lipsync_diagnostics;
  }, [episodeDetail.qc_lipsync_diagnostics, filmState]);

  const mouthAlerts = useMemo(
    () => filmState?.qc_diagnostic.mouth_alerts ?? [],
    [filmState?.qc_diagnostic.mouth_alerts],
  );
  const luminanceWarnings = useMemo(
    () => filmState?.qc_diagnostic.luminance_warnings ?? [],
    [filmState?.qc_diagnostic.luminance_warnings],
  );
  const contactSheet = filmState?.qc_diagnostic.contact_sheet ?? null;
  const contactSheetSrc =
    !isFixture &&
    canStreamCompanion &&
    contactSheet?.present &&
    (contactSheet.media_url || contactSheet.rel_path)
      ? resolveCompanionMediaUrl(
          contactSheet.media_url || contactSheet.rel_path || "",
          projectId,
          episodeId,
        )
      : null;
  const luminanceCount = Math.max(
    luminanceWarnings.length,
    filmState?.qc_diagnostic.luminance_warning_count ?? 0,
  );
  const mouthCount = Math.max(
    mouthAlerts.length,
    filmState?.qc_diagnostic.mouth_alert_count ?? 0,
  );
  const interSceneWarnings = useMemo(
    () => filmState?.inter_scene_warnings ?? [],
    [filmState?.inter_scene_warnings],
  );

  const activeAlerts = useMemo(() => {
    const items: Array<{ key: string; title: string; detail: string }> = [];
    for (const blocker of episodeDetail.assembly_blockers_fr ?? []) {
      const clean = sanitizeMontageUiMessage(blocker);
      if (clean) {
        items.push({ key: `blocker-${items.length}`, title: "Point bloquant", detail: clean });
      }
    }
    for (const plan of activePlans) {
      if (plan.qc_blocker_reason_fr?.trim()) {
        items.push({
          key: `plan-qc-${plan.plan_id}`,
          title: `Clip ${plan.clip_code}`,
          detail: sanitizeMontageUiMessage(plan.qc_blocker_reason_fr),
        });
      }
    }
    if (lastRenderBlockedError?.message) {
      items.push({
        key: "render-409",
        title: "Assemblage bloqué",
        detail: sanitizeMontageUiMessage(lastRenderBlockedError.message),
      });
    }
    if (lastFailedJobAlert?.message) {
      items.push({
        key: `failed-${lastFailedJobAlert.jobId}`,
        title: lastFailedJobAlert.clipCode ? `Clip ${lastFailedJobAlert.clipCode}` : "Tâche en échec",
        detail: sanitizeMontageUiMessage(lastFailedJobAlert.message),
      });
    }
    return items;
  }, [activePlans, episodeDetail.assembly_blockers_fr, lastFailedJobAlert, lastRenderBlockedError]);

  const scenesCache = filmState?.scenes_cache;

  return (
    <section
      aria-label="Lecteur et versions du film"
      className="flex min-w-0 max-w-full flex-col gap-4"
    >
      <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Film className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
            <h1 className="text-sm font-bold text-[#F2F2F2]">Film final</h1>
          </div>
          <span className="rounded bg-[#24242A] px-2 py-0.5 text-xs font-semibold text-[#A3A3AD]">
            {filmState?.ratio_image ?? episodeDetail.ratio_image} ·{" "}
            {filmState?.fps ?? 25} i/s
          </span>
        </div>

        <MediaVideoPreview
          src={videoSrc}
          poster={posterSrc}
          label={playerLabel}
          aspectRatio={aspectRatio}
          driveWebViewLink={activeRender?.drive_web_view_link ?? null}
          emptyMessage={emptyVideoMessage}
        />

        {(renders.length > 0 || previewItem || scenePreviews.length > 0) && (
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="film-version-select"
              className="text-xs font-semibold text-[#A3A3AD]"
            >
              Version affichée
            </label>
            <select
              id="film-version-select"
              value={selectedKey}
              onChange={(e) => setSelectedKey(e.target.value)}
              className="min-h-[44px] min-w-[44px] w-full rounded-md border border-[#7A7A7A] bg-[#121212] px-3 text-xs font-medium text-[#F2F2F2] md:h-9 md:min-h-0 md:min-w-0"
            >
              {renders.map((ver) => {
                const dateLabel = formatShortDateFr(ver.updated_at);
                return (
                  <option key={ver.rel_path} value={ver.rel_path}>
                    Film final {ver.version_label}
                    {ver.is_latest ? " (Dernière)" : ""}
                    {dateLabel ? ` · ${dateLabel}` : ""}
                    {ver.size_bytes > 0 ? ` · ${formatBytesFr(ver.size_bytes)}` : ""}
                  </option>
                );
              })}
              {previewItem && (() => {
                const dateLabel = formatShortDateFr(previewItem.updated_at);
                return (
                  <option value={PREVIEW_OPTION_VALUE}>
                    Aperçu rapide
                    {dateLabel ? ` · ${dateLabel}` : ""}
                    {previewItem.size_bytes > 0
                      ? ` · ${formatBytesFr(previewItem.size_bytes)}`
                      : ""}
                  </option>
                );
              })()}
              {scenePreviews.map((sp) => {
                const dateLabel = formatShortDateFr(sp.updated_at);
                return (
                  <option key={sp.scene_id} value={`${SCENE_PREVIEW_PREFIX}${sp.scene_id}`}>
                    Aperçu scène {sp.scene_id}
                    {dateLabel ? ` · ${dateLabel}` : ""}
                    {sp.size_bytes > 0 ? ` · ${formatBytesFr(sp.size_bytes)}` : ""}
                  </option>
                );
              })}
            </select>
          </div>
        )}

        <dl className="grid grid-cols-2 gap-2 border-t border-[#2C2C34] pt-3 text-xs">
          <div className="rounded-lg border border-[#2C2C34] bg-[#121212] px-3 py-2">
            <dt className="text-[11px] text-[#A3A3AD]">Durée estimée</dt>
            <dd className="mt-0.5 font-bold text-[#F2F2F2]">
              {formatDurationFr(totalDurationSec)}
            </dd>
          </div>
          <div className="rounded-lg border border-[#2C2C34] bg-[#121212] px-3 py-2">
            <dt className="text-[11px] text-[#A3A3AD]">Plans actifs</dt>
            <dd className="mt-0.5 font-bold text-[#F2F2F2]">
              {activeClipCount} {activeClipCount > 1 ? "plans" : "plan"}
            </dd>
          </div>
          <div className="col-span-2 flex items-center justify-between gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] px-3 py-2">
            <dt className="flex items-center gap-1.5 text-[11px] text-[#A3A3AD]">
              <HardDrive className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
              <span>Cache par scène</span>
            </dt>
            <dd className="font-semibold text-[#F2F2F2]">
              {scenesCache && scenesCache.cached_scene_count > 0
                ? `${scenesCache.cached_scene_count} scène(s) · ${formatBytesFr(scenesCache.total_bytes)}`
                : "Aucun cache enregistré"}
            </dd>
          </div>
        </dl>

        {filmState && filmState.chapters.length > 0 && (
          <div className="flex flex-col gap-1.5 border-t border-[#2C2C34] pt-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#A3A3AD]">
              <Layers className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
              <span>Chapitres par scène</span>
            </div>
            <ul className="flex flex-col gap-1 text-xs">
              {filmState.chapters.map((ch) => (
                <li
                  key={ch.scene_id}
                  className="flex items-center justify-between gap-2 rounded border border-[#2C2C34] bg-[#121212] px-2.5 py-1.5"
                >
                  <span className="min-w-0 truncate font-medium text-[#F2F2F2]">
                    {ch.scene_id} · {ch.titre}
                  </span>
                  <span className="shrink-0 text-[11px] tabular-nums text-[#A3A3AD]">
                    {formatDurationFr(ch.duration_sec)} · {ch.active_clip_count} plan(s)
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {interSceneWarnings.length > 0 && (
        <article
          aria-label="Avertissements inter-scènes non bloquants"
          className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-4"
        >
          <div className="flex items-center gap-2 text-[#F59E0B]">
            <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[#F2F2F2]">
              Transitions inter-scènes (non bloquant)
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#A3A3AD]">
            Ces repères horodatés aident à relire les enchaînements sans jamais bloquer le rendu.
          </p>
          <ul className="mt-3 flex flex-col gap-2 text-xs">
            {interSceneWarnings.map((warn, idx) => (
              <li
                key={`${warn.scene_id ?? "inter"}-${warn.timecode_sec ?? idx}-${idx}`}
                className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-[#F59E0B]/40 bg-[#121212] px-3 py-2"
              >
                <span className="shrink-0 rounded bg-[#F59E0B]/20 px-2 py-0.5 font-mono text-[11px] font-bold text-[#F59E0B]">
                  {formatTimecodeMmSs(warn.timecode_sec, warn.timecode_label)}
                </span>
                <span className="min-w-0 flex-1 text-[#F2F2F2]">
                  {sanitizeFilmDiagnosticText(warn.message_fr)}
                </span>
              </li>
            ))}
          </ul>
        </article>
      )}

      <article
        aria-label="Contrôle qualité informatif"
        className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-4"
      >
        <div className="flex items-center gap-2 text-[#38BDF8]">
          <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
          <h2 className="text-sm font-bold text-[#F2F2F2]">
            Diagnostic visuel informatif (non bloquant)
          </h2>
        </div>
        <p className="mt-1 text-xs text-[#A3A3AD]">
          Contrôle 100 % local et purement indicatif : il n&apos;empêche jamais
          l&apos;assemblage du film final.
        </p>
        {qcItems.length === 0 &&
        activeAlerts.length === 0 &&
        luminanceCount === 0 &&
        mouthCount === 0 ? (
          <p className="mt-2 text-xs text-[#949494]">
            Aucun signalement visuel relevé sur cet épisode.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2 text-xs">
            {activeAlerts.map((alert) => (
              <li
                key={alert.key}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#F59E0B]/60 bg-[#121212] px-3 py-2"
              >
                <span className="font-bold text-[#F59E0B]">{alert.title}</span>
                <span className="text-[#F2F2F2]">{alert.detail}</span>
              </li>
            ))}
            {luminanceWarnings.map((lw, idx) => (
              <li
                key={`luma-${lw.clip_code ?? lw.plan_id ?? idx}-${idx}`}
                className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-[#F59E0B]/50 bg-[#121212] px-3 py-2"
              >
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-[#F59E0B]">Lumière / contraste</span>
                  {(typeof lw.timecode_sec === "number" || lw.timecode_label) && (
                    <span className="rounded bg-[#F59E0B]/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#F59E0B]">
                      {formatTimecodeMmSs(lw.timecode_sec, lw.timecode_label)}
                    </span>
                  )}
                </div>
                <span className="min-w-0 flex-1 text-[#F2F2F2]">
                  {sanitizeFilmDiagnosticText(
                    lw.message_fr ?? "Écart de luminosité détecté à vérifier à l'œil.",
                  )}
                </span>
              </li>
            ))}
            {mouthAlerts.length > 0
              ? mouthAlerts.map((ma, idx) => (
                  <li
                    key={`mouth-${ma.plan_id || ma.clip_code || idx}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] px-3 py-2"
                  >
                    <span className="font-bold text-[#F2F2F2]">
                      {ma.clip_code?.trim()
                        ? `Clip ${ma.clip_code.trim()}`
                        : formatDiagnosticPlanLabel(ma.plan_id, episodeDetail.plans)}
                    </span>
                    <span className="text-[#A3A3AD]">
                      {sanitizeFilmDiagnosticText(
                        ma.message_fr ?? formatQcVerdictFr(ma.verdict),
                      )}
                    </span>
                  </li>
                ))
              : qcItems.map((diag, idx) => (
                  <li
                    key={`${diag.plan_id ?? "plan"}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] px-3 py-2"
                  >
                    <span className="font-bold text-[#F2F2F2]">
                      {formatDiagnosticPlanLabel(diag.plan_id, episodeDetail.plans)}
                    </span>
                    <span className="text-[#A3A3AD]">
                      {formatQcVerdictFr(diag.verdict)}
                    </span>
                  </li>
                ))}
            {mouthAlerts.length === 0 && qcItems.length === 0 && mouthCount > 0 && (
              <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] px-3 py-2">
                <span className="font-bold text-[#F2F2F2]">Alerte bouche</span>
                <span className="text-[#A3A3AD]">
                  {mouthCount} vérification(s) labiale(s) à faire à l&apos;œil.
                </span>
              </li>
            )}
            {luminanceWarnings.length === 0 && luminanceCount > 0 && (
              <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#F59E0B]/50 bg-[#121212] px-3 py-2">
                <span className="font-bold text-[#F59E0B]">Lumière / contraste</span>
                <span className="text-[#F2F2F2]">
                  {luminanceCount} écart(s) de luminosité détecté(s) à vérifier à l&apos;œil.
                </span>
              </li>
            )}
          </ul>
        )}
        {contactSheet?.present && (
          <div className="mt-3 flex flex-col gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#F2F2F2]">
                Planche de contrôle locale
              </span>
              {contactSheetSrc ? (
                <a
                  href={contactSheetSrc}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-[#38BDF8] hover:underline"
                >
                  Ouvrir la planche
                </a>
              ) : (
                <span className="text-[11px] text-[#A3A3AD]">
                  Disponible sur le poste
                </span>
              )}
            </div>
            {contactSheetSrc && (
              <img
                src={contactSheetSrc}
                alt="Planche de contrôle locale de l'épisode"
                className="w-full rounded border border-[#2C2C34] object-cover"
              />
            )}
          </div>
        )}
      </article>
    </section>
  );
}
