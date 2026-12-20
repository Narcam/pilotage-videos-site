// Tests unitaires ciblés Lot 1b-1 : Socle de confiance v1.3.0 (CD-17, CD-18, CD-19, REX-PV-68/69)
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  formatLockStatusFr,
  resolveCanReopen,
  resolveEffectiveLockStatus,
} from "./components/film/filmFormatters";
import { FilmPlayerSection } from "./components/film/FilmPlayerSection";
import { sanitizeMontageUiMessage } from "./components/histoire/refFormatters";
import {
  formatFabricationModeLabelFr,
  resolveEffectiveFabricationMode,
} from "./components/montage/FabricationModeControl";
import { KeyframeVersionNavigator } from "./components/montage/KeyframeVersionNavigator";
import {
  CompanionHttpError,
  deleteClipLipsyncVersion,
  patchEpisodeMontagePlan,
} from "./lib/companionClient";
import { FIXTURE_EPISODE_DETAILS, EP01_ID } from "./lib/fixtureData";
import {
  sanitizeJobTextForDisplay,
  shouldClearFailedJobAlert,
} from "./hooks/useStudioStore";
import type { Job } from "./contracts/companionSchemas";

function makeJsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function makeJob(overrides: Partial<Job> & Pick<Job, "job_id" | "action" | "status">): Job {
  return {
    resumable: false,
    cancellable: false,
    exit_code: null,
    created_at: "2026-12-20T12:00:00Z",
    started_at: "2026-12-20T12:00:01Z",
    finished_at: null,
    lines: [],
    next_line: 0,
    result: null,
    error: null,
    metadata: {},
    ...overrides,
  };
}

describe("Lot 1b-1 — Socle de confiance v1.3.0", () => {
  it("CD-19 : intercepte HTTP 422 ERR_H_CONFLICT_CHEVAUCHEMENT_RESPIRATION et renvoie un message français sans code brut", async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValueOnce(
      makeJsonResponse(
        {
          error: "validation_error",
          code: "ERR_H_CONFLICT_CHEVAUCHEMENT_RESPIRATION",
          message:
            "Plan 1 (Scène 1) : combinaison contradictoire ('chevauchement_sonore=son_qui_deborde' + 'respiration=silence_appuye') [ERR_H_CONFLICT_CHEVAUCHEMENT_RESPIRATION]",
        },
        422,
      ),
    );

    await expect(
      patchEpisodeMontagePlan(
        "chasse-brume",
        EP01_ID,
        {
          plans: [
            {
              plan_id: "SC01_PL01",
              chevauchement_sonore: "son_qui_deborde",
              respiration: "silence_appuye",
            },
          ],
        },
        mockFetch,
      ),
    ).rejects.toMatchObject({
      status: 422,
      code: "ERR_H_CONFLICT_CHEVAUCHEMENT_RESPIRATION",
    });

    const err = await patchEpisodeMontagePlan(
      "chasse-brume",
      EP01_ID,
      { plans: [{ plan_id: "SC01_PL01" }] },
      vi.fn<typeof fetch>().mockResolvedValueOnce(
        makeJsonResponse(
          {
            error: "validation_error",
            code: "ERR_H_CONFLICT_CHEVAUCHEMENT_RESPIRATION",
            message: "son_qui_deborde + longue [ERR_H_CONFLICT_CHEVAUCHEMENT_RESPIRATION]",
          },
          422,
        ),
      ),
    ).catch((e: unknown) => e as CompanionHttpError);

    expect(err).toBeInstanceOf(CompanionHttpError);
    expect(err).toBeInstanceOf(Error);
    if (!(err instanceof Error)) throw new Error("Expected Error");
    expect(err.message).toContain("Combinaison impossible");
    expect(err.message).not.toContain("ERR_H_CONFLICT_CHEVAUCHEMENT_RESPIRATION");
    expect(err.message).not.toContain("silence_appuye");
    expect(err.message).not.toContain("son_qui_deborde");
  });

  it("CD-18 : supprime une prise lipsync en index 0-based jusqu'à remaining_count === 0 (needs_lipsync: true) et rejette un 404", async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValueOnce(
      makeJsonResponse({
        deleted: true,
        deleted_version: 0,
        remaining_count: 0,
        was_active: true,
        needs_lipsync: true,
        versions: null,
        clip: null,
      }),
    );

    const res = await deleteClipLipsyncVersion("chasse-brume", EP01_ID, "SC01_PL01", 0, mockFetch);
    expect(res.deleted).toBe(true);
    expect(res.remaining_count).toBe(0);
    expect(res.was_active).toBe(true);
    expect(res.needs_lipsync).toBe(true);
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/plans/SC01_PL01/lipsync-versions/0"),
      expect.objectContaining({ method: "DELETE" }),
    );

    // Cas négatif : 404 index inconnu
    const notFoundFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(makeJsonResponse({ error: "not_found", message: "Prise absente." }, 404));
    await expect(
      deleteClipLipsyncVersion("chasse-brume", EP01_ID, "SC01_PL01", 99, notFoundFetch),
    ).rejects.toMatchObject({ status: 404 });
  });

  it("CD-17 : respecte la hiérarchie fabrication_override > episode > project > ANIMATION_FLOW", () => {
    expect(resolveEffectiveFabricationMode("ANIMATION_FLOW", "KEN_BURNS_2D", "KEN_BURNS_2D")).toBe(
      "ANIMATION_FLOW",
    );
    expect(resolveEffectiveFabricationMode(null, "KEN_BURNS_2D", "ANIMATION_FLOW")).toBe(
      "KEN_BURNS_2D",
    );
    expect(resolveEffectiveFabricationMode(null, null, "KEN_BURNS_2D")).toBe("KEN_BURNS_2D");
    expect(resolveEffectiveFabricationMode(null, null, null)).toBe("ANIMATION_FLOW");
    expect(formatFabricationModeLabelFr("KEN_BURNS_2D")).toBe("Image animée (Ken Burns)");
    expect(formatFabricationModeLabelFr("ANIMATION_FLOW")).toBe("Animation Google Flow");
  });

  it("REX-PV-69 : verrou IN_PROGRESS -> jamais 'Verrou libre' et canReopen === false (y compris si closureState est absent ou IDLE sur épisode En cours)", () => {
    const lockFromInProgress = resolveEffectiveLockStatus({
      closureLockStatus: "IDLE",
      closureLock: { status: "IN_PROGRESS", episode_id: EP01_ID },
      episodeId: EP01_ID,
      episodeStatus: "En cours",
    });
    expect(lockFromInProgress).toBe("IN_PROGRESS");
    expect(formatLockStatusFr(lockFromInProgress)).toBe("Édition en cours");
    expect(formatLockStatusFr(lockFromInProgress)).not.toBe("Verrou libre");
    expect(resolveCanReopen(true, lockFromInProgress, "En cours")).toBe(false);

    const lockFallbackFromEpisode = resolveEffectiveLockStatus({
      closureLockStatus: null,
      filmLockStatus: null,
      projectLock: null,
      episodeId: EP01_ID,
      episodeStatus: "En cours",
    });
    expect(lockFallbackFromEpisode).toBe("IN_PROGRESS");
    expect(resolveCanReopen(true, lockFallbackFromEpisode, "En cours")).toBe(false);

    // Cas positif : épisode clôturé READY_FOR_BIBLE_MERGE -> réouverture autorisée
    expect(resolveCanReopen(true, "READY_FOR_BIBLE_MERGE", "Publié (synchronisé Bible)")).toBe(true);
  });

  it("REX-PV-69 : efface le bandeau FAILED dès transition RUNNING ou SUCCEEDED et purge [BLOQUE]", () => {
    const alert = {
      jobId: "job-1",
      action: "lipsync_local",
      planId: "SC01_PL01",
      clipCode: "C001",
      message: "Échec temporaire",
    };

    // Ne s'efface pas si toujours FAILED
    expect(
      shouldClearFailedJobAlert(alert, [
        makeJob({ job_id: "job-1", action: "lipsync_local", status: "FAILED" }),
      ]),
    ).toBe(false);

    // S'efface dès que la même ou nouvelle tâche passe RUNNING / SUCCEEDED sur le même clip
    expect(
      shouldClearFailedJobAlert(alert, [
        makeJob({
          job_id: "job-2",
          action: "lipsync_local",
          status: "RUNNING",
          metadata: { plan_id: "SC01_PL01" },
        }),
      ]),
    ).toBe(true);
    expect(
      shouldClearFailedJobAlert(alert, [
        makeJob({
          job_id: "job-2",
          action: "lipsync_local",
          status: "SUCCEEDED",
          metadata: { plan_id: "SC01_PL01" },
        }),
      ]),
    ).toBe(true);

    // Purge [BLOQUE] et codes internes
    expect(sanitizeJobTextForDisplay("[BLOQUE] Synchronisation terminée")).toBe(
      "Synchronisation terminée",
    );
    expect(sanitizeMontageUiMessage("[BLOQUE] [ERR_H_CONFLICT_CHEVAUCHEMENT_RESPIRATION] Conflit")).toBe(
      "Conflit",
    );
  });

  it("REX-PV-69 : FilmPlayerSection n'affiche jamais 'Aucun signalement visuel' lorsqu'un blocage ou échec actif existe", () => {
    const baseDetail = FIXTURE_EPISODE_DETAILS[EP01_ID]!;
    const detailWithBlocker = {
      ...baseDetail,
      qc_lipsync_diagnostics: [],
      assembly_blockers_fr: ["[BLOQUE] Voix parlante manquante sur ce clip"],
    };

    render(
      <FilmPlayerSection
        projectId="chasse-brume"
        episodeId={EP01_ID}
        episodeDetail={detailWithBlocker}
        filmState={null}
        isFixture
        canStreamCompanion={false}
      />,
    );

    expect(
      screen.queryByText(/Aucun signalement visuel relevé sur cet épisode/i),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/Voix parlante manquante sur ce clip/i)).toBeInTheDocument();
    expect(screen.queryByText(/\[BLOQUE\]/i)).not.toBeInTheDocument();
  });

  it("REX-PV-69 : KeyframeVersionNavigator affiche un seul badge d'état non contradictoire (sans doublon 'Prise active')", () => {
    const detail = FIXTURE_EPISODE_DETAILS[EP01_ID]!;
    const plan = detail.plans[0]!;
    render(
      <KeyframeVersionNavigator
        projectId="chasse-brume"
        episodeId={EP01_ID}
        aspectRatio="9 / 16"
        plan={plan}
        currentScene={detail.scenes[0] ?? null}
        isFixture
        previewIndex={plan.versions?.keyframe?.active_index ?? 0}
        busyAction={null}
        usedInputs={[]}
        onStepPreview={() => undefined}
        onSelectActiveKeyframe={async () => undefined}
      />,
    );

    expect(screen.queryByText("Prise active")).not.toBeInTheDocument();
  });
});
