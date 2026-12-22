import { Film } from "lucide-react";
import type { EpisodePlan, EpisodeReferenceVariant } from "../../contracts/companionSchemas";
import { appendCacheBustParam, resolveCompanionMediaUrl } from "../../lib/companionClient";
import {
  labelAccentMusicalH,
  labelChevauchementH,
  labelRespirationH,
  labelTransitionH,
} from "../../lib/montagePlanLabels";
import { formatReadableRefLabel } from "../histoire/refFormatters";
import { MediaAudioPreview, MediaImagePreview } from "../MediaPreview";
import { MobileClipNotesPanel } from "./MobileClipNotesPanel";

interface ReadOnlyClipDetailsProps {
  projectId: string;
  episodeId: string;
  aspectRatio?: string;
  plan: EpisodePlan;
  resolvedVoiceUrl: string | null;
  episodeReferenceVariants: EpisodeReferenceVariant[];
}

export function ReadOnlyClipDetails({
  projectId,
  episodeId,
  aspectRatio = "9:16",
  plan,
  resolvedVoiceUrl,
  episodeReferenceVariants,
}: ReadOnlyClipDetailsProps) {
  const activeVariants = (plan.variantes_personnages ?? []).map((vid) => {
    const match = episodeReferenceVariants.find((v) => v.ref_id === vid);
    return match?.label || formatReadableRefLabel(vid);
  });
  const entrees = plan.entrees_en_cours_de_plan ?? [];
  const rawEndKfUrl = plan.has_end_keyframe ? (plan.end_keyframe_media_url ?? null) : null;
  const resolvedEndKfUrl = rawEndKfUrl
    ? resolveCompanionMediaUrl(rawEndKfUrl, projectId, episodeId)
    : null;
  const endKfCacheToken = plan.versions?.end_keyframe?.sha256 ?? "";
  const endKfDisplayUrl =
    resolvedEndKfUrl && endKfCacheToken
      ? appendCacheBustParam(resolvedEndKfUrl, endKfCacheToken)
      : resolvedEndKfUrl;

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-lg border border-[#2C2C34] bg-[#1B1B20] p-3">
        <h3 className="text-xs font-bold text-[#F2F2F2]">Description visuelle</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[#A3A3AD]">
          {plan.description_visuelle || "Aucune description renseignée."}
        </p>
        {(plan.camera || plan.cadrage_lip_sync || plan.humeur) && (
          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-[#A3A3AD]">
            {plan.camera && <span className="rounded bg-[#121212] px-2 py-0.5">Caméra : {plan.camera}</span>}
            {plan.humeur && <span className="rounded bg-[#121212] px-2 py-0.5">Humeur : {plan.humeur}</span>}
            {plan.raccord_plan_precedent && (
              <span className="rounded bg-[#121212] px-2 py-0.5">Raccord : {plan.raccord_plan_precedent.replace(/_/g, " ")}</span>
            )}
          </div>
        )}
      </div>

      {(plan.dialogues.length > 0 || plan.voix_off || plan.emotion_vocale) && (
        <div className="flex flex-col gap-2 rounded-lg border border-[#2C2C34] bg-[#1B1B20] p-3">
          <h3 className="text-xs font-bold text-[#F2F2F2]">Dialogue / Voix</h3>
          {plan.emotion_vocale && (
            <p className="text-[11px] text-[#38BDF8]">Émotion vocale : {plan.emotion_vocale}</p>
          )}
          {plan.dialogues.map((d) => (
            <div key={`${d.ordre}-${d.locuteur}`} className="text-xs">
              <span className="font-bold text-[#34D399]">
                {formatReadableRefLabel(d.locuteur)} :{" "}
              </span>
              <span className="text-[#F2F2F2]">« {d.replique} »</span>
            </div>
          ))}
          {plan.voix_off && (
            <div className="text-xs">
              <span className="font-bold text-[#34D399]">Voix-off : </span>
              <span className="text-[#F2F2F2]">« {plan.voix_off} »</span>
            </div>
          )}
          {resolvedVoiceUrl && (
            <MediaAudioPreview key={resolvedVoiceUrl} src={resolvedVoiceUrl} label="Voix du clip" />
          )}
        </div>
      )}

      {(plan.bruitages_sfx || plan.continuite_sfx || plan.intention_musicale) && (
        <div className="flex flex-col gap-1.5 rounded-lg border border-[#2C2C34] bg-[#1B1B20] p-3 text-xs">
          <h3 className="font-bold text-[#F2F2F2]">Intentions sonores &amp; musique</h3>
          {plan.bruitages_sfx && (
            <p className="text-[#A3A3AD]">
              <span className="font-semibold text-[#38BDF8]">Bruitages : </span>
              {plan.bruitages_sfx}
            </p>
          )}
          {plan.continuite_sfx && (
            <p className="text-[#A3A3AD]">
              <span className="font-semibold text-[#38BDF8]">Continuité SFX : </span>
              {plan.continuite_sfx.replace(/_/g, " ")}
            </p>
          )}
          {plan.intention_musicale && (
            <p className="text-[#A3A3AD]">
              <span className="font-semibold text-[#A78BFA]">Musique : </span>
              {plan.intention_musicale}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col gap-1.5 rounded-lg border border-[#2C2C34] bg-[#1B1B20] p-3 text-xs">
        <h3 className="font-bold text-[#F2F2F2]">Plan de montage</h3>
        <p className="text-[#A3A3AD]">
          <span className="font-semibold text-[#F59E0B]">Transition : </span>
          {labelTransitionH(plan.transition_montage)}
        </p>
        <p className="text-[#A3A3AD]">
          <span className="font-semibold text-[#F59E0B]">Chevauchement sonore : </span>
          {labelChevauchementH(plan.chevauchement_sonore)}
        </p>
        <p className="text-[#A3A3AD]">
          <span className="font-semibold text-[#F59E0B]">Respiration : </span>
          {labelRespirationH(plan.respiration)}
        </p>
        <p className="text-[#A3A3AD]">
          <span className="font-semibold text-[#F59E0B]">Accent musical : </span>
          {labelAccentMusicalH(plan.accent_musical)}
        </p>
      </div>

      {(activeVariants.length > 0 || entrees.length > 0) && (
        <div className="flex flex-col gap-1.5 rounded-lg border border-[#2C2C34] bg-[#1B1B20] p-3 text-xs">
          <h3 className="font-bold text-[#F2F2F2]">Variantes &amp; entrées</h3>
          {activeVariants.length > 0 && (
            <p className="text-[#38BDF8]">Variantes actives : {activeVariants.join(" · ")}</p>
          )}
          {entrees.length > 0 && (
            <p className="text-[#A3A3AD]">
              Entrées en cours de plan :{" "}
              {entrees
                .map((e) => formatReadableRefLabel(e.ref_id || e.entite_id || e.label || "", e.label))
                .join(" · ")}
            </p>
          )}
        </div>
      )}

      {plan.has_flow_rush && (
        <div className="rounded-lg border border-[#2C2C34] bg-[#1B1B20] p-3 text-xs">
          <div className="flex items-center gap-2 font-bold text-[#F2F2F2]">
            <Film className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
            <span>Média source associé</span>
          </div>
          <p className="mt-1 text-[#A3A3AD]">
            {plan.versions?.rush?.versions?.[plan.versions.rush.active_index]?.label ?? "Vidéo source prête"}
          </p>
        </div>
      )}

      {endKfDisplayUrl && (
        <div className="flex flex-col gap-2 rounded-lg border border-[#2C2C34] bg-[#1B1B20] p-3">
          <h3 className="text-xs font-bold text-[#F2F2F2]">Image de fin du clip</h3>
          <div className="overflow-hidden rounded-md border border-[#2C2C34] bg-[#121212]">
            <MediaImagePreview
              key={endKfDisplayUrl}
              src={endKfDisplayUrl}
              alt={`Image de fin du clip ${plan.clip_code}`}
              aspectRatio={aspectRatio}
            />
          </div>
        </div>
      )}

      <MobileClipNotesPanel
        projectId={projectId}
        episodeId={episodeId}
        clipCode={plan.clip_code}
        readOnly={true}
      />
    </div>
  );
}
