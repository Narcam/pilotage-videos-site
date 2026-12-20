import { AlertTriangle, Sliders } from "lucide-react";
import { useEffect, useState } from "react";
import type {
  AccentMusicalH,
  ChevauchementSonoreH,
  EpisodePlan,
  EpisodeScene,
  MontagePlanPatch,
  RespirationH,
  TransitionMontageH,
} from "../../contracts/companionSchemas";
import { formatMontagePlanConflict422Fr } from "../../lib/companionClient";
import {
  ACCENT_MUSICAL_OPTIONS_H,
  CHEVAUCHEMENT_SONORE_OPTIONS_H,
  compactMontagePlanWarnings,
  isFaceCameraPlanH,
  RESPIRATION_OPTIONS_H,
  sanitizeMontagePlanText,
  TRANSITION_OPTIONS_H,
  type MontageOptionItem,
} from "../../lib/montagePlanLabels";
import { MontagePlanSceneControls } from "./MontagePlanSceneControls";

interface MontagePlanClipControlsProps {
  plan: EpisodePlan;
  scene: EpisodeScene | null;
  sceneIndex: number;
  isFirstActiveClipInScene: boolean;
  warnings: string[];
  disabled?: boolean;
  onPatchMontagePlan: (patch: MontagePlanPatch) => Promise<unknown>;
}

const SELECT_CLS =
  "min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#121212] px-2.5 py-1.5 text-xs text-[#F2F2F2] disabled:opacity-45 md:min-h-0";

function MontageSelectRow<T extends string>({
  id,
  label,
  value,
  options,
  disabled,
  onChange,
  note,
}: {
  id: string;
  label: string;
  value: T;
  options: readonly MontageOptionItem<T>[];
  disabled: boolean;
  onChange: (val: T) => void;
  note?: string | null;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-[11px] font-semibold text-[#A3A3AD]">{label}</label>
      <select id={id} aria-label={label} disabled={disabled} value={value} onChange={(e) => onChange(e.target.value as T)} className={SELECT_CLS}>
        {options.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
      </select>
      {note && <span className="text-[11px] text-[#949494]">{note}</span>}
    </div>
  );
}

export function MontagePlanClipControls({
  plan,
  scene,
  sceneIndex,
  isFirstActiveClipInScene,
  warnings,
  disabled = false,
  onPatchMontagePlan,
}: MontagePlanClipControlsProps) {
  const [musicIntent, setMusicIntent] = useState(plan.intention_musicale ?? "");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setMusicIntent(plan.intention_musicale ?? "");
    setErrorMsg(null);
  }, [plan.plan_id, plan.intention_musicale]);

  const sceneIntensity = scene?.intensite_musicale ?? "normale";
  const clipTransition: TransitionMontageH = plan.transition_montage ?? "coupe_franche";
  const clipOverlap: ChevauchementSonoreH = plan.chevauchement_sonore ?? "aucun";
  const clipRespiration: RespirationH = plan.respiration ?? "normale";
  const clipAccent: AccentMusicalH =
    sceneIntensity === "silence" ? "heriter_scene" : (plan.accent_musical ?? "heriter_scene");
  const isSilenceSuspendu = clipAccent === "silence_suspendu";

  const isConflictCombination = (overlap: string, respiration: string): boolean =>
    overlap === "son_qui_deborde" &&
    (respiration === "silence_appuye" || respiration === "longue");

  const applyPatch = async (patch: MontagePlanPatch) => {
    if (disabled) return;
    const planPatch = patch.plans?.[0];
    if (planPatch) {
      const nextOverlap = planPatch.chevauchement_sonore ?? clipOverlap;
      const nextResp = planPatch.respiration ?? clipRespiration;
      if (isConflictCombination(nextOverlap, nextResp)) {
        setErrorMsg(formatMontagePlanConflict422Fr());
        return;
      }
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      await onPatchMontagePlan(patch);
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : "Réglage impossible.";
      if (/ERR_H_CONFLICT_CHEVAUCHEMENT_RESPIRATION/i.test(rawMsg)) {
        setErrorMsg(formatMontagePlanConflict422Fr(rawMsg));
      } else {
        setErrorMsg(sanitizeMontagePlanText(rawMsg));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Plan de montage" className="flex flex-col gap-3 rounded-lg border border-[#2C2C34] bg-[#1B1B20] p-3">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1.5">
          <Sliders className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
          <h3 className="text-xs font-bold text-[#F2F2F2]">Plan de montage</h3>
        </div>
        <p className="text-[11px] leading-snug text-[#949494]">
          Appliqué automatiquement au rendu final (transitions, pauses et dynamique musicale) — ne
          modifie pas l&apos;image ni la vidéo du clip.
        </p>
      </div>
      {scene && (
        <MontagePlanSceneControls
          scene={scene}
          sceneIndex={sceneIndex}
          disabled={disabled || busy}
          onPatchMontagePlan={(patch) => void applyPatch(patch)}
        />
      )}
      <div className="flex flex-col gap-2">
        <MontageSelectRow
          id="montage-clip-transition"
          label="Transition avec le clip précédent"
          value={isFirstActiveClipInScene ? "coupe_franche" : clipTransition}
          options={TRANSITION_OPTIONS_H}
          disabled={disabled || busy || isFirstActiveClipInScene}
          onChange={(val) => void applyPatch({ plans: [{ plan_id: plan.plan_id, transition_montage: val }] })}
          note={isFirstActiveClipInScene ? "Premier clip de la scène : piloté par la transition d'entrée de la scène." : null}
        />
        <MontageSelectRow
          id="montage-clip-overlap"
          label="Chevauchement sonore"
          value={clipOverlap}
          options={CHEVAUCHEMENT_SONORE_OPTIONS_H}
          disabled={disabled || busy}
          onChange={(val) => void applyPatch({ plans: [{ plan_id: plan.plan_id, chevauchement_sonore: val }] })}
        />
        {isFaceCameraPlanH(plan) && (
          <p className="rounded border border-[#F59E0B]/40 bg-[#241E12] px-2 py-1 text-[11px] text-[#F59E0B]">
            Clip face caméra : la synchro labiale reste préservée, le chevauchement s&apos;applique aux ambiances et bruitages.
          </p>
        )}
        <MontageSelectRow
          id="montage-clip-respiration"
          label="Respiration en fin de clip"
          value={clipRespiration}
          options={RESPIRATION_OPTIONS_H}
          disabled={disabled || busy}
          onChange={(val) => void applyPatch({ plans: [{ plan_id: plan.plan_id, respiration: val }] })}
        />
        <MontageSelectRow
          id="montage-clip-accent"
          label="Accent musical"
          value={clipAccent}
          options={ACCENT_MUSICAL_OPTIONS_H}
          disabled={disabled || busy || sceneIntensity === "silence"}
          onChange={(val) => {
            if (val === "silence_suspendu") setMusicIntent("");
            void applyPatch({
              plans: [{ plan_id: plan.plan_id, accent_musical: val, ...(val === "silence_suspendu" ? { intention_musicale: null } : {}) }],
            });
          }}
          note={sceneIntensity === "silence" ? "Scène en silence : l'accent musical reste hérité de la scène." : null}
        />

        <div className="flex flex-col gap-1">
          <label htmlFor="montage-clip-music-intent" className="text-[11px] font-semibold text-[#A3A3AD]">Intention musicale courte</label>
          <input
            id="montage-clip-music-intent"
            type="text"
            disabled={disabled || busy || isSilenceSuspendu}
            value={isSilenceSuspendu ? "" : musicIntent}
            onChange={(e) => setMusicIntent(e.target.value)}
            onBlur={() => {
              if (!isSilenceSuspendu && musicIntent.trim() !== (plan.intention_musicale ?? "").trim()) {
                void applyPatch({ plans: [{ plan_id: plan.plan_id, intention_musicale: musicIntent.trim() || null }] });
              }
            }}
            placeholder={isSilenceSuspendu ? "Désactivé en silence suspendu" : "Ex. Nappe grave retenue"}
            className={SELECT_CLS}
          />
        </div>
      </div>
      {warnings.length > 0 && (
        <div className="flex flex-col gap-1 rounded-md border border-[#F59E0B]/50 bg-[#241E12] p-2 text-[11px] text-[#F59E0B]">
          {compactMontagePlanWarnings(warnings).map((w) => (
            <p key={w} className="flex items-start gap-1.5">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{sanitizeMontagePlanText(w)}</span>
            </p>
          ))}
        </div>
      )}
      {errorMsg && (
        <p role="alert" className="rounded-md border border-[#FB7185] bg-[#261318] px-2.5 py-1.5 text-xs text-[#FB7185]">{errorMsg}</p>
      )}
    </section>
  );
}
