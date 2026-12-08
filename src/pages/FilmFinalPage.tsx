import { CheckCircle2, Film, Info } from "lucide-react";
import { useEffect, useState } from "react";
import { AsyncStateView } from "../components/AsyncStateView";
import { MediaVideoPreview } from "../components/MediaPreview";
import { useStudioStore } from "../hooks/useStudioStore";
import { resolveCompanionMediaUrl } from "../lib/companionClient";

export function FilmFinalPage() {
  const { isFixture, connectionState, episodeDetail, setSettingsOpen } = useStudioStore();
  const [selectedRelPath, setSelectedRelPath] = useState<string>("");

  const versions = episodeDetail?.final_video_versions ?? [];

  useEffect(() => {
    const latest =
      versions.find((v) => v.is_latest)?.rel_path ??
      versions[0]?.rel_path ??
      episodeDetail?.final_video_rel_path ??
      "";
    setSelectedRelPath(latest);
  }, [episodeDetail?.episode_id, episodeDetail?.final_video_rel_path, versions]);

  if (!episodeDetail) {
    return (
      <AsyncStateView
        state="empty"
        title="Aucun film final sélectionné"
        description="Sélectionnez un épisode dans la barre supérieure pour consulter son rendu final."
        actionLabel="Ouvrir Paramètres"
        onAction={() => setSettingsOpen(true)}
      />
    );
  }

  const activeVersion = versions.find((v) => v.rel_path === selectedRelPath) ?? versions[0];
  const videoSrc =
    !isFixture && connectionState === "connected_pc" && selectedRelPath
      ? resolveCompanionMediaUrl(
          activeVersion?.media_url ?? selectedRelPath,
          episodeDetail.project_id,
          episodeDetail.episode_id,
        )
      : null;

  const isLandscape = episodeDetail.ratio_image === "16:9";
  const aspectRatio = isLandscape ? "16 / 9" : "9 / 16";

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-5 p-4 pb-20 md:p-6">
      <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,360px)_1fr]">
        <section
          aria-label="Lecteur du film final"
          className="flex min-w-0 flex-col gap-3 rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Film className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
              <h1 className="text-sm font-bold text-[#F2F2F2]">Film final</h1>
            </div>
            <span className="rounded bg-[#24242A] px-2 py-0.5 text-xs font-semibold text-[#A3A3AD]">
              {episodeDetail.ratio_image}
            </span>
          </div>

          <MediaVideoPreview
            src={videoSrc}
            label={activeVersion?.version_label ?? episodeDetail.title}
            aspectRatio={aspectRatio}
            driveWebViewLink={activeVersion?.drive_web_view_link}
          />

          {versions.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="final-version-select"
                className="text-xs font-semibold text-[#A3A3AD]"
              >
                Version du montage
              </label>
              <select
                id="final-version-select"
                value={selectedRelPath}
                onChange={(e) => setSelectedRelPath(e.target.value)}
                className="min-h-[44px] min-w-[44px] rounded-md border border-[#7A7A7A] bg-[#121212] px-3 text-xs font-medium text-[#F2F2F2] md:h-9 md:min-h-0 md:min-w-0"
              >
                {versions.map((ver) => (
                  <option key={ver.rel_path} value={ver.rel_path}>
                    {ver.version_label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </section>

        <section className="flex min-w-0 flex-col gap-4">
          <article className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5">
            <h2 className="text-base font-bold text-[#F2F2F2]">
              Statut de livraison & clôture
            </h2>
            <p className="mt-1 text-xs text-[#A3A3AD]">
              {episodeDetail.title} · {episodeDetail.episode_status}
            </p>

            {episodeDetail.local_media_missing ? (
              <p className="mt-3 rounded-lg border border-[#38BDF8] bg-[#121212] p-3 text-xs text-[#F2F2F2]">
                Les fichiers locaux de cet épisode publié ont été retirés du poste, mais son
                historique reste consultable.
              </p>
            ) : (
              <div className="mt-4 flex flex-col gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2
                    className={`h-4 w-4 ${
                      episodeDetail.can_assemble_final
                        ? "text-[#34D399]"
                        : "text-[#F59E0B]"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="font-semibold text-[#F2F2F2]">
                    {episodeDetail.can_assemble_final
                      ? "Toutes les synchronisations labiales attendues sont prêtes pour l'assemblage."
                      : `${episodeDetail.missing_lipsync_plan_ids.length} plan(s) attendent encore leur synchronisation labiale.`}
                  </span>
                </div>
                <p className="text-[#A3A3AD]">
                  Les actions de clôture et d'enrichissement de la Bible seront activées
                  lors de la phase suivante sur poste local.
                </p>
              </div>
            )}
          </article>

          {episodeDetail.qc_lipsync_diagnostics.length > 0 && (
            <article
              aria-label="Diagnostic informatif"
              className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5"
            >
              <div className="flex items-center gap-2 text-[#38BDF8]">
                <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                <h2 className="text-sm font-bold text-[#F2F2F2]">
                  Diagnostic visuel informatif (non bloquant)
                </h2>
              </div>
              <p className="mt-1 text-xs text-[#A3A3AD]">
                Ces repères automatiques sont purement indicatifs et n'empêchent jamais
                l'assemblage du film final.
              </p>
              <ul className="mt-3 flex flex-col gap-2 text-xs">
                {episodeDetail.qc_lipsync_diagnostics.map((diag, idx) => (
                  <li
                    key={`${diag.plan_id ?? "plan"}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] px-3 py-2"
                  >
                    <span className="font-bold text-[#F2F2F2]">
                      {diag.plan_id ?? "Plan"}
                    </span>
                    <span className="text-[#A3A3AD]">
                      {diag.verdict === "FAIL_VOICE_NO_LIP_MOTION"
                        ? "Mouvement labial discret à vérifier à l'œil"
                        : diag.verdict ?? "Contrôle enregistré"}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          )}
        </section>
      </div>
    </div>
  );
}
