import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  EpisodeDetailResponse,
  EpisodePlan,
  EpisodeSfxItem,
  ProposeMontagePlanAiResponse,
} from "../../contracts/companionSchemas";
import { StudioProvider } from "../../hooks/useStudioStore";
import { EP01_ID, FIXTURE_EPISODE_DETAILS } from "../../lib/fixtureData";
import {
  AudioTracksPanel,
  formatMusicSegmentTitle,
  resolveMusicDurationNotice,
} from "./AudioTracksPanel";
import { MontageAiDiffPreview } from "./MontageAiDiffPreview";

function makeBaseDetail(): EpisodeDetailResponse {
  return FIXTURE_EPISODE_DETAILS[EP01_ID]!;
}

function makePlanWithSfx(
  base: EpisodePlan,
  overrides: Partial<EpisodePlan>,
): EpisodePlan {
  return {
    ...base,
    ...overrides,
  };
}

function renderAudioTracks(
  detail: EpisodeDetailResponse,
  plans: EpisodePlan[],
  readOnly = false,
) {
  return render(
    <StudioProvider>
      <AudioTracksPanel
        episodeDetail={detail}
        activePlans={plans}
        selectedPlanId={plans[0]?.plan_id ?? ""}
        activeTab="sfx"
        onTabChange={vi.fn()}
        readOnly={readOnly}
        canLoadCompanionMedia={false}
      />
    </StudioProvider>,
  );
}

describe("Lot 4B — REX-PV-83 & REX-PV-99", () => {
  let fetchSpy: { mockRestore: () => void };

  beforeEach(() => {
    window.history.replaceState(null, "", "/?fixture=1");
    localStorage.clear();
    fetchSpy = vi.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    fetchSpy.mockRestore();
    cleanup();
  });

  it("REX-PV-83 (nominal) : affiche les suggestions actives en statut « À ajouter », exclut le plan coupé et pré-sélectionne le clip sans appel réseau", () => {
    const baseDetail = makeBaseDetail();
    const p1 = baseDetail.plans[0]!;
    const p2 = baseDetail.plans[1]!;
    const p3 = baseDetail.plans[2]!;

    const plans: EpisodePlan[] = [
      makePlanWithSfx(p1, {
        is_cut: false,
        statut_sync: "SYNCHRO",
        bruitages_sfx: "Vent marin dans les cordages",
        continuite_sfx: "Reste en fond discret",
      }),
      makePlanWithSfx(p2, {
        is_cut: false,
        statut_sync: "SYNCHRO",
        bruitages_sfx: "Ressac doux sur galets",
        continuite_sfx: null,
      }),
      makePlanWithSfx(p3, {
        is_cut: true,
        statut_sync: "COUPE",
        bruitages_sfx: "Porte qui claque (plan coupé)",
        continuite_sfx: null,
      }),
    ];

    const detailNoSfx: EpisodeDetailResponse = {
      ...baseDetail,
      plans,
      sfx_items: [],
    };

    renderAudioTracks(detailNoSfx, plans);

    expect(screen.getByText("Aucun bruitage actif sur cet épisode.")).toBeInTheDocument();

    const suggestionsBox = screen.getByRole("region", {
      name: /Bruitages suggérés par le scénario \(2\)/i,
    });
    expect(within(suggestionsBox).getByText(`${p1.clip_code} · ${p1.scene_id}`)).toBeInTheDocument();
    expect(within(suggestionsBox).getByText("Vent marin dans les cordages")).toBeInTheDocument();
    expect(within(suggestionsBox).getByText(/Continuité : Reste en fond discret/i)).toBeInTheDocument();
    expect(within(suggestionsBox).getByText(`${p2.clip_code} · ${p2.scene_id}`)).toBeInTheDocument();
    expect(within(suggestionsBox).getByText("Ressac doux sur galets")).toBeInTheDocument();
    expect(within(suggestionsBox).queryByText(/Porte qui claque/i)).not.toBeInTheDocument();

    const statuses = within(suggestionsBox).getAllByText("À ajouter");
    expect(statuses).toHaveLength(2);
    expect(screen.getByRole("tab", { name: /Bruitages \(0\)/i })).toBeInTheDocument();

    const chooseButtons = within(suggestionsBox).getAllByRole("button", {
      name: "Choisir un bruitage",
    });
    fireEvent.click(chooseButtons[1]!);

    const scopeSelect = screen.getByLabelText("Portée") as HTMLSelectElement;
    const clipSelect = screen.getByLabelText("Clip ciblé") as HTMLSelectElement;
    expect(scopeSelect.value).toBe("clip");
    expect(clipSelect.value).toBe(p2.plan_id);
    expect(screen.getByRole("tab", { name: /Bruitages \(0\)/i })).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("REX-PV-83 (négatif / couvert) : passe un clip à « Couvert » quand un bruitage actif le vise, et masque la section sans suggestion", () => {
    const baseDetail = makeBaseDetail();
    const p1 = baseDetail.plans[0]!;
    const p2 = baseDetail.plans[1]!;

    const coveredSfx: EpisodeSfxItem = {
      id: "sfx_test_clip",
      family: "Eau_et_Mer",
      filename: "ressac_01.wav",
      label: "Ressac doux",
      scope: "clip",
      clip_id: p1.plan_id,
      target_clip_id: p1.plan_id,
      scene_ids: [p1.scene_id],
      start_scene_id: p1.scene_id,
      end_scene_id: p1.scene_id,
      variant_index: 0,
      volume: 65,
      removed: false,
      audio_rel_path: null,
      source: "manual",
    };

    const plansWithSfx: EpisodePlan[] = [
      makePlanWithSfx(p1, {
        is_cut: false,
        bruitages_sfx: "Ressac doux sur galets",
        continuite_sfx: null,
      }),
      makePlanWithSfx(p2, {
        is_cut: false,
        bruitages_sfx: "Cri de mouette lointain",
        continuite_sfx: null,
      }),
    ];

    renderAudioTracks(
      { ...baseDetail, plans: plansWithSfx, sfx_items: [coveredSfx] },
      plansWithSfx,
    );

    const suggestionsBox = screen.getByRole("region", {
      name: /Bruitages suggérés par le scénario \(2\)/i,
    });
    expect(within(suggestionsBox).getByText("Couvert")).toBeInTheDocument();
    expect(within(suggestionsBox).getByText("À ajouter")).toBeInTheDocument();

    cleanup();

    const plansWithoutSfx: EpisodePlan[] = [
      makePlanWithSfx(p1, {
        is_cut: false,
        bruitages_sfx: null,
        continuite_sfx: null,
      }),
      makePlanWithSfx(p2, {
        is_cut: false,
        bruitages_sfx: "   ",
        continuite_sfx: null,
      }),
    ];

    renderAudioTracks(
      { ...baseDetail, plans: plansWithoutSfx, sfx_items: [] },
      plansWithoutSfx,
    );

    expect(
      screen.queryByText(/Bruitages suggérés par le scénario/i),
    ).not.toBeInTheDocument();
  });

  it("REX-PV-99 : MontageAiDiffPreview affiche les bruitages proposés si présents et n'affiche aucun bloc vide sinon", () => {
    const baseProposal: ProposeMontagePlanAiResponse = {
      proposal_id: "prop_test_1",
      summary_fr: "Accentuer l'ambiance maritime.",
      patch: {},
      changes: [
        {
          scope: "scene",
          target_id: "SC01",
          target_label: "SC01",
          field: "transition_entree",
          field_label_fr: "Transition d'entrée de scène",
          before: "coupe_franche",
          before_label_fr: "Coupe franche",
          after: "fondu_au_noir",
          after_label_fr: "Fondu au noir",
        },
      ],
      warnings: [],
      sfx_items: [
        {
          label: "Ressac doux",
          family: "Eau_et_Mer",
          clip_code: "C002",
        },
        {
          family: "Vent",
          scene_id: "SC01",
        },
      ],
    };

    render(
      <MontageAiDiffPreview
        proposal={baseProposal}
        applying={false}
        onApply={vi.fn()}
        onIgnore={vi.fn()}
      />,
    );

    const sfxSection = screen.getByLabelText("Bruitages proposés (2)");
    expect(within(sfxSection).getByText("Ressac doux")).toBeInTheDocument();
    expect(within(sfxSection).getByText(/Famille : Eau et Mer/i)).toBeInTheDocument();
    expect(within(sfxSection).getByText(/Clip C002/i)).toBeInTheDocument();
    expect(within(sfxSection).getByText("Vent")).toBeInTheDocument();
    expect(within(sfxSection).getByText(/Scène SC01/i)).toBeInTheDocument();

    cleanup();

    render(
      <MontageAiDiffPreview
        proposal={{ ...baseProposal, sfx_items: [] }}
        applying={false}
        onApply={vi.fn()}
        onIgnore={vi.fn()}
      />,
    );
    expect(screen.queryByText(/Bruitages proposés/i)).not.toBeInTheDocument();

    cleanup();

    const withoutSfx: ProposeMontagePlanAiResponse = {
      proposal_id: baseProposal.proposal_id,
      summary_fr: baseProposal.summary_fr,
      patch: baseProposal.patch,
      changes: baseProposal.changes,
      warnings: baseProposal.warnings,
    };
    render(
      <MontageAiDiffPreview
        proposal={withoutSfx}
        applying={false}
        onApply={vi.fn()}
        onIgnore={vi.fn()}
      />,
    );
    expect(screen.queryByText(/Bruitages proposés/i)).not.toBeInTheDocument();
  });
});

describe("Lot 7 — Cartes Musique (durée informative vs alerte ambre, titre sans préfixe technique)", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/?fixture=1");
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("affiche une note informative sobre pour une piste plus longue (61 s / 14 s) et une alerte ambre pour une piste trop courte (8 s / 20 s)", () => {
    const baseDetail = makeBaseDetail();
    const firstSceneId = baseDetail.scenes[0]?.scene_id ?? "SC01";
    const longSeg = {
      id: "MUS_01",
      label: "MUS_01 — Nappe brumeuse",
      start_scene: firstSceneId,
      end_scene: firstSceneId,
      start_scene_id: firstSceneId,
      end_scene_id: firstSceneId,
      prompt_fr: "Nappe atmosphérique",
      prompt_en: "Atmospheric pad",
      volume: 60,
      target_duration_sec: 14,
      actual_duration_sec: 61,
      active_take_index: 0,
      takes: [
        {
          id: "take_long",
          version: 1,
          title: "Prise 1",
          mood: "atmospheric",
          sha256: "abc123",
          audio_rel_path: "03_ASSETS_AUDIO/03c_MUSIQUE_FLOW/mus_01.wav",
          media_url: "",
          created_at: "2026-12-29T12:00:00Z",
          duration_sec: 61,
        },
      ],
    };
    const shortSeg = {
      id: "MUS_02",
      label: "MUS_02 — Tension finale",
      start_scene: firstSceneId,
      end_scene: firstSceneId,
      start_scene_id: firstSceneId,
      end_scene_id: firstSceneId,
      prompt_fr: "Tension grave",
      prompt_en: "Dark tension",
      volume: 60,
      target_duration_sec: 20,
      actual_duration_sec: 8,
      active_take_index: 0,
      takes: [
        {
          id: "take_short",
          version: 1,
          title: "Prise 1",
          mood: "tense",
          sha256: "def456",
          audio_rel_path: "03_ASSETS_AUDIO/03c_MUSIQUE_FLOW/mus_02.wav",
          media_url: "",
          created_at: "2026-12-29T12:00:00Z",
          duration_sec: 8,
        },
      ],
    };

    expect(resolveMusicDurationNotice(longSeg, 61)?.kind).toBe("info");
    expect(resolveMusicDurationNotice(shortSeg, 8)?.kind).toBe("warning");
    expect(
      resolveMusicDurationNotice(
        { ...shortSeg, duration_mismatch_warning_fr: "Alerte durée personnalisée." },
        8,
      )?.text,
    ).toBe("Alerte durée personnalisée.");
    expect(
      resolveMusicDurationNotice(
        { ...shortSeg, duration_mismatch_warning_fr: "   " },
        8,
      )?.text,
    ).toMatch(/Piste trop courte/i);
    expect(formatMusicSegmentTitle(longSeg, 0)).toBe("Nappe brumeuse");
    expect(formatMusicSegmentTitle({ id: "MUS_03", label: "MUS_03" }, 2)).toBe("Musique 3");

    const detail: EpisodeDetailResponse = {
      ...baseDetail,
      music_segments: [longSeg, shortSeg],
    };

    render(
      <StudioProvider>
        <AudioTracksPanel
          episodeDetail={detail}
          activePlans={baseDetail.plans}
          selectedPlanId={baseDetail.plans[0]?.plan_id ?? ""}
          activeTab="music"
          onTabChange={vi.fn()}
          readOnly={false}
          canLoadCompanionMedia={false}
        />
      </StudioProvider>,
    );

    // Titres nettoyés sans préfixe MUS_01 / MUS_02
    expect(screen.getByRole("heading", { name: "Nappe brumeuse" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Tension finale" })).toBeInTheDocument();
    expect(screen.queryByText(/MUS_01/)).not.toBeInTheDocument();
    expect(screen.queryByText(/MUS_02/)).not.toBeInTheDocument();

    // Piste plus longue : note informative sobre (pas de bordure ambre)
    const infoNote = screen.getByRole("note");
    expect(infoNote).toHaveAttribute("data-duration-status", "info");
    expect(infoNote.textContent).toMatch(/fondu de fin/i);
    expect(infoNote.className).not.toContain("border-[#F59E0B]");

    // Test négatif : piste trop courte -> bandeau d'avertissement ambre (sans role="alert")
    const warnBanner = document.querySelector('[data-duration-status="warning"]');
    expect(warnBanner).toBeInTheDocument();
    expect(warnBanner).toHaveAttribute("data-duration-status", "warning");
    expect(warnBanner).not.toHaveAttribute("role", "alert");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(warnBanner?.textContent).toMatch(/Piste trop courte/i);
    expect(warnBanner?.className).toContain("border-[#F59E0B]");
  });
});
