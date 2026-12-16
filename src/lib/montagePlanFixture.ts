import type {
  AccentMusicalH,
  ChevauchementSonoreH,
  EpisodeDetailResponse,
  EpisodePlan,
  EpisodeScene,
  IntensiteMusicaleH,
  MontagePlanChangeItem,
  MontagePlanPatch,
  MontagePlanState,
  ProposeMontagePlanAiResponse,
  RespirationH,
  TransitionMontageH,
  UpdateMontagePlanResponse,
} from "../contracts/companionSchemas";
import { CompanionHttpError } from "./companionClient";
import {
  isFaceCameraPlanH,
  labelAccentMusicalH,
  labelChevauchementH,
  labelIntensiteMusicaleH,
  labelMontageFieldH,
  labelRespirationH,
  labelTransitionH,
} from "./montagePlanLabels";

function cloneEpisodeDetail(detail: EpisodeDetailResponse): EpisodeDetailResponse {
  return JSON.parse(JSON.stringify(detail)) as EpisodeDetailResponse;
}

function resolveSceneNumber(scene: EpisodeScene, fallbackIdx: number): number {
  if (typeof scene.acte === "number" && scene.acte > 0) {
    return scene.acte;
  }
  const match = /^SC(\d+)$/i.exec(scene.scene_id);
  return match ? Number(match[1]) : fallbackIdx;
}

function validateAndCollectWarnings(
  scenes: EpisodeScene[],
  plans: EpisodePlan[],
): string[] {
  const warnings: string[] = [];
  const sceneIntensityById = new Map<string, IntensiteMusicaleH>();
  const sceneNumById = new Map<string, number>();

  scenes.forEach((sc, idx) => {
    const scNum = resolveSceneNumber(sc, idx + 1);
    sceneNumById.set(sc.scene_id, scNum);
    const tr = sc.transition_entree ?? sc.transition_scene ?? "coupe_franche";
    if (idx === 0 && tr !== "coupe_franche" && tr !== "fondu_au_noir") {
      throw new CompanionHttpError(
        400,
        "Scène 1 : seule la coupe franche ou le fondu au noir est autorisé en ouverture.",
        "validation_error",
      );
    }
    const intensite = sc.intensite_musicale ?? "normale";
    sceneIntensityById.set(sc.scene_id, intensite);
  });

  const firstActiveSeen = new Set<string>();
  plans.forEach((pl) => {
    if (pl.is_cut || pl.statut_sync === "COUPE") {
      return;
    }
    const scNum = sceneNumById.get(pl.scene_id) ?? pl.acte ?? 1;
    const clipLabel = `Clip ${pl.index_1based}`;
    const tr = pl.transition_montage ?? "coupe_franche";
    if (!firstActiveSeen.has(pl.scene_id)) {
      firstActiveSeen.add(pl.scene_id);
      if (tr !== "coupe_franche") {
        throw new CompanionHttpError(
          400,
          `${clipLabel} (1er clip de la Scène ${scNum}) : la transition est pilotée par la scène.`,
          "validation_error",
        );
      }
    }
    const accent = pl.accent_musical ?? "heriter_scene";
    if (sceneIntensityById.get(pl.scene_id) === "silence" && accent !== "heriter_scene") {
      throw new CompanionHttpError(
        400,
        `${clipLabel} (Scène ${scNum} silencieuse) : l'accent musical reste hérité de la scène.`,
        "validation_error",
      );
    }
    if (accent === "silence_suspendu" && Boolean(pl.intention_musicale?.trim())) {
      throw new CompanionHttpError(
        400,
        `${clipLabel} (Scène ${scNum}) : l'intention musicale doit rester vide en silence suspendu.`,
        "validation_error",
      );
    }
    const chev = pl.chevauchement_sonore ?? "aucun";
    if (isFaceCameraPlanH(pl) && chev !== "aucun") {
      warnings.push(
        `${clipLabel} (Scène ${scNum}, face caméra) : le chevauchement sonore s'applique aux ambiances et bruitages, la synchro labiale reste préservée.`,
      );
    }
  });

  return warnings;
}

export function buildFixtureMontagePlanState(
  detail: EpisodeDetailResponse,
  warnings: string[],
  canUndo: boolean,
): MontagePlanState {
  return {
    intention_montage_fr: detail.intention_montage_fr ?? "",
    scenes: detail.scenes.map((sc) => ({
      scene_id: sc.scene_id,
      titre: sc.titre,
      transition_entree: sc.transition_entree ?? sc.transition_scene ?? "coupe_franche",
      intensite_musicale: sc.intensite_musicale ?? "normale",
    })),
    plans: detail.plans.map((pl) => ({
      plan_id: pl.plan_id,
      clip_code: pl.clip_code,
      scene_id: pl.scene_id,
      titre: pl.titre ?? `Clip ${pl.index_1based}`,
      transition_montage: pl.transition_montage ?? "coupe_franche",
      chevauchement_sonore: pl.chevauchement_sonore ?? "aucun",
      respiration: pl.respiration ?? "normale",
      accent_musical: pl.accent_musical ?? "heriter_scene",
      intention_musicale: pl.intention_musicale ?? null,
    })),
    can_undo_montage_plan: canUndo,
    warnings,
  };
}

export function applyFixtureMontagePlanPatch(
  detail: EpisodeDetailResponse,
  patch: MontagePlanPatch,
  canUndoAfter: boolean,
): {
  nextDetail: EpisodeDetailResponse;
  response: UpdateMontagePlanResponse;
} {
  const updated = cloneEpisodeDetail(detail);
  const changes: MontagePlanChangeItem[] = [];

  if (patch.intention_montage_fr !== undefined) {
    const nextIntent = patch.intention_montage_fr.trim();
    const prevIntent = updated.intention_montage_fr ?? "";
    if (nextIntent !== prevIntent) {
      updated.intention_montage_fr = nextIntent;
      changes.push({
        scope: "episode",
        target_id: "episode",
        target_label: "Épisode complet",
        field: "intention_montage_fr",
        field_label_fr: labelMontageFieldH("intention_montage_fr"),
        before: prevIntent,
        before_label_fr: prevIntent || "Aucune",
        after: nextIntent,
        after_label_fr: nextIntent || "Aucune",
      });
    }
  }

  for (const sp of patch.scenes ?? []) {
    const scIdx = updated.scenes.findIndex((s) => s.scene_id === sp.scene_id);
    if (scIdx < 0) {
      throw new CompanionHttpError(400, "Scène introuvable dans ce plan de montage.", "validation_error");
    }
    const sc = updated.scenes[scIdx]!;
    const scNum = resolveSceneNumber(sc, scIdx + 1);
    const scLabel = `Scène ${scNum}${sc.titre ? ` · ${sc.titre}` : ""}`;
    const nextTr = sp.transition_entree ?? sp.transition_scene;
    if (nextTr !== undefined) {
      const oldTr: TransitionMontageH = sc.transition_entree ?? sc.transition_scene ?? "coupe_franche";
      if (nextTr !== oldTr) {
        sc.transition_entree = nextTr;
        sc.transition_scene = nextTr;
        changes.push({
          scope: "scene",
          target_id: sc.scene_id,
          target_label: scLabel,
          field: "transition_entree",
          field_label_fr: labelMontageFieldH("transition_entree"),
          before: oldTr,
          before_label_fr: labelTransitionH(oldTr),
          after: nextTr,
          after_label_fr: labelTransitionH(nextTr),
        });
      }
    }
    if (sp.intensite_musicale !== undefined) {
      const oldInt: IntensiteMusicaleH = sc.intensite_musicale ?? "normale";
      if (sp.intensite_musicale !== oldInt) {
        sc.intensite_musicale = sp.intensite_musicale;
        changes.push({
          scope: "scene",
          target_id: sc.scene_id,
          target_label: scLabel,
          field: "intensite_musicale",
          field_label_fr: labelMontageFieldH("intensite_musicale"),
          before: oldInt,
          before_label_fr: labelIntensiteMusicaleH(oldInt),
          after: sp.intensite_musicale,
          after_label_fr: labelIntensiteMusicaleH(sp.intensite_musicale),
        });
      }
    }
  }

  for (const pp of patch.plans ?? []) {
    const pl = updated.plans.find(
      (item) => (pp.plan_id && item.plan_id === pp.plan_id) || (pp.clip_code && item.clip_code === pp.clip_code),
    );
    if (!pl) {
      throw new CompanionHttpError(400, "Clip introuvable dans ce plan de montage.", "validation_error");
    }
    const plLabel = `Clip ${pl.index_1based}`;
    if (pp.transition_montage !== undefined) {
      const oldVal: TransitionMontageH = pl.transition_montage ?? "coupe_franche";
      if (pp.transition_montage !== oldVal) {
        pl.transition_montage = pp.transition_montage;
        changes.push({
          scope: "plan",
          target_id: pl.plan_id,
          target_label: plLabel,
          field: "transition_montage",
          field_label_fr: labelMontageFieldH("transition_montage"),
          before: oldVal,
          before_label_fr: labelTransitionH(oldVal),
          after: pp.transition_montage,
          after_label_fr: labelTransitionH(pp.transition_montage),
        });
      }
    }
    if (pp.chevauchement_sonore !== undefined) {
      const oldVal: ChevauchementSonoreH = pl.chevauchement_sonore ?? "aucun";
      if (pp.chevauchement_sonore !== oldVal) {
        pl.chevauchement_sonore = pp.chevauchement_sonore;
        changes.push({
          scope: "plan",
          target_id: pl.plan_id,
          target_label: plLabel,
          field: "chevauchement_sonore",
          field_label_fr: labelMontageFieldH("chevauchement_sonore"),
          before: oldVal,
          before_label_fr: labelChevauchementH(oldVal),
          after: pp.chevauchement_sonore,
          after_label_fr: labelChevauchementH(pp.chevauchement_sonore),
        });
      }
    }
    if (pp.respiration !== undefined) {
      const oldVal: RespirationH = pl.respiration ?? "normale";
      if (pp.respiration !== oldVal) {
        pl.respiration = pp.respiration;
        changes.push({
          scope: "plan",
          target_id: pl.plan_id,
          target_label: plLabel,
          field: "respiration",
          field_label_fr: labelMontageFieldH("respiration"),
          before: oldVal,
          before_label_fr: labelRespirationH(oldVal),
          after: pp.respiration,
          after_label_fr: labelRespirationH(pp.respiration),
        });
      }
    }
    if (pp.accent_musical !== undefined) {
      const oldVal: AccentMusicalH = pl.accent_musical ?? "heriter_scene";
      if (pp.accent_musical !== oldVal) {
        pl.accent_musical = pp.accent_musical;
        changes.push({
          scope: "plan",
          target_id: pl.plan_id,
          target_label: plLabel,
          field: "accent_musical",
          field_label_fr: labelMontageFieldH("accent_musical"),
          before: oldVal,
          before_label_fr: labelAccentMusicalH(oldVal),
          after: pp.accent_musical,
          after_label_fr: labelAccentMusicalH(pp.accent_musical),
        });
      }
    }
    if (pp.intention_musicale !== undefined) {
      const oldStr = (pl.intention_musicale ?? "").trim();
      const newStr = (pp.intention_musicale ?? "").trim();
      if (newStr !== oldStr) {
        pl.intention_musicale = newStr || null;
        changes.push({
          scope: "plan",
          target_id: pl.plan_id,
          target_label: plLabel,
          field: "intention_musicale",
          field_label_fr: labelMontageFieldH("intention_musicale"),
          before: oldStr || null,
          before_label_fr: oldStr || "Aucune",
          after: newStr || null,
          after_label_fr: newStr || "Aucune",
        });
      }
    }
  }

  const warnings = validateAndCollectWarnings(updated.scenes, updated.plans);
  updated.can_undo_montage_plan = canUndoAfter;
  updated.montage_plan_warnings = warnings;
  const montagePlan = buildFixtureMontagePlanState(updated, warnings, canUndoAfter);

  return {
    nextDetail: updated,
    response: {
      status: "ok",
      episode_id: updated.episode_id,
      montage_plan: montagePlan,
      changes,
      can_undo_montage_plan: canUndoAfter,
      warnings,
    },
  };
}

export function buildFixtureMontagePlanProposal(
  detail: EpisodeDetailResponse,
  instructionFr: string,
): ProposeMontagePlanAiResponse {
  const cleanInstruction = instructionFr.trim();
  if (!cleanInstruction) {
    throw new CompanionHttpError(
      400,
      "Indiquez une consigne en français au monteur IA.",
      "validation_error",
    );
  }
  const firstScene = detail.scenes[0];
  const activePlans = detail.plans.filter((p) => !p.is_cut && p.statut_sync !== "COUPE");
  const secondActivePlan = activePlans[1] ?? activePlans[0];

  const patch: MontagePlanPatch = {};
  if (firstScene) {
    const curTr = firstScene.transition_entree ?? "coupe_franche";
    patch.scenes = [
      {
        scene_id: firstScene.scene_id,
        transition_entree: curTr === "fondu_au_noir" ? "coupe_franche" : "fondu_au_noir",
      },
    ];
  }
  if (secondActivePlan) {
    const curResp = secondActivePlan.respiration ?? "normale";
    patch.plans = [
      {
        plan_id: secondActivePlan.plan_id,
        respiration: curResp === "silence_appuye" ? "pause_courte" : "silence_appuye",
      },
    ];
  }

  const { response } = applyFixtureMontagePlanPatch(detail, patch, detail.can_undo_montage_plan ?? false);
  return {
    proposal_id: `prop_fixture_${Date.now()}`,
    summary_fr: `Proposition selon votre consigne : « ${cleanInstruction} ».`,
    patch,
    changes: response.changes,
    warnings: response.warnings,
    model: "fixture-director",
    mock_ai: true,
  };
}
