// Tests ciblés Lot 3b : Continuité, Carte Google Flow cadrée, Linter ambre, End frame & Guide repliable (REX-PV-64, REX-PV-66, REX-PV-12 / T-31, T-37)
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { ClipVideoPanel } from "./components/montage/ClipVideoPanel";
import { FlowCardPanel } from "./components/montage/FlowCardPanel";
import { StudioProvider } from "./hooks/useStudioStore";
import {
  buildFixtureFlowCard,
  EP01_ID,
  FIXTURE_EPISODE_DETAILS,
  FIXTURE_EPISODE_REFERENCES,
} from "./lib/fixtureData";

function renderMontageFixtureApp(initialEntry = "/montage") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

describe("Lot 3b — Carte Google Flow cadrée, linter ambre, End frame & Guide repliable", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/?fixture=1#/montage");
    window.localStorage.clear();
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("Network forbidden in fixture mode"))));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    window.history.replaceState({}, "", "/");
  });

  it("affiche le mode conseillé, les pièces jointes ordonnées avec rôles positifs, le linter ambre sans code brut et permet l'ajustement local avant copie", async () => {
    const detail = FIXTURE_EPISODE_DETAILS[EP01_ID]!;
    const activePlans = detail.plans.filter((p) => !p.is_cut);
    const firstPlan = activePlans[0]!;
    const refs = FIXTURE_EPISODE_REFERENCES[EP01_ID] ?? [];
    const extraRef = refs.find((r) => !r.ref_id.includes("__"))?.ref_id;
    const planWithLint = {
      ...firstPlan,
      use_next_clip_end_frame: true,
      prompt_video_en: "Slow cinematic push-in on the hero holding a brass lantern.",
      flow_extra_reference_ids: extraRef ? [extraRef] : [],
    };
    const flowCard = buildFixtureFlowCard(planWithLint, detail.project_id, detail.episode_id, "9:16", {
      episodeReferences: refs,
      allPlans: activePlans,
    });
    const onCopyPrompt = vi.fn();

    render(
      <FlowCardPanel
        projectId={detail.project_id}
        episodeId={detail.episode_id}
        plan={planWithLint}
        flowCard={flowCard}
        episodeReferences={refs}
        episodeInspirations={[]}
        copiedPrompt={false}
        busy={false}
        onCopyPrompt={onCopyPrompt}
        onUpdateExtras={async () => {}}
        onToggleEndFrame={async () => {}}
      />,
    );

    expect(screen.getByText(/Mode conseillé :/i)).toBeInTheDocument();
    expect(
      screen.getByText(extraRef ? /Ingredients to Video/i : /Frames to Video/i),
    ).toBeInTheDocument();

    // Rôles positifs lisibles sur pièces jointes ordonnées
    expect(screen.getByText(/^Image de départ$/i)).toBeInTheDocument();
    if (flowCard.end_frame_active) {
      expect(screen.getByText(/^Image de fin$/i)).toBeInTheDocument();
    }
    if (extraRef) {
      expect(screen.getByText(/^Planche de référence$/i)).toBeInTheDocument();
    }

    // Linter ambre non bloquant en français naturel, 0 code interne brut
    const warningBanner = screen.getByRole("status");
    expect(warningBanner).toHaveTextContent(/Points d'attention avant génération/i);
    expect(warningBanner).toHaveTextContent(/Adjectifs trop vagues/i);
    const bodyText = document.body.textContent ?? "";
    expect(bodyText).not.toMatch(
      /\b(HOLLOW_ADJECTIVES|CAMERA_ACTION_CONFLICT|ACTION_DENSITY_HIGH|UNCHECKED_ENTITY|PREFER_LAST_FRAME_LINK|SINGLE_KEYFRAME_RECOMMENDED|use_next_clip_end_frame)\b/,
    );

    // La copie 1 clic reste active même avec un avertissement linter
    const copyBtn = screen.getByRole("button", { name: /Copier la consigne Flow/i });
    expect(copyBtn).not.toBeDisabled();

    // Accordéon d'ajustement local fermé par défaut, puis dépliable
    const editorToggle = screen.getByRole("button", {
      name: /Aperçu et ajustement du texte Flow/i,
    });
    expect(editorToggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(editorToggle);
    expect(editorToggle).toHaveAttribute("aria-expanded", "true");

    const textarea = screen.getByLabelText(/Ajuster localement le texte Flow avant copie/i);
    fireEvent.change(textarea, { target: { value: "Slow steady tracking shot on the lantern." } });
    fireEvent.click(copyBtn);
    expect(onCopyPrompt).toHaveBeenCalledWith("Slow steady tracking shot on the lantern.");
  });

  it("gère l'option 1 clic End frame : active si le clip suivant a une image clé validée, désactivée sur le dernier clip actif", async () => {
    const detail = FIXTURE_EPISODE_DETAILS[EP01_ID]!;
    const activePlans = detail.plans.filter((p) => !p.is_cut);
    const firstPlan = activePlans[0]!;
    const lastPlan = activePlans[activePlans.length - 1]!;
    const onToggleEndFrame = vi.fn().mockResolvedValue(undefined);

    const firstCard = buildFixtureFlowCard(firstPlan, detail.project_id, detail.episode_id, "9:16", {
      allPlans: activePlans,
    });
    expect(firstCard.end_frame_available).toBe(true);

    const { rerender } = render(
      <FlowCardPanel
        projectId={detail.project_id}
        episodeId={detail.episode_id}
        plan={firstPlan}
        flowCard={firstCard}
        episodeReferences={[]}
        episodeInspirations={[]}
        copiedPrompt={false}
        busy={false}
        onCopyPrompt={() => {}}
        onUpdateExtras={async () => {}}
        onToggleEndFrame={onToggleEndFrame}
      />,
    );

    const activeCheckbox = screen.getByLabelText(
      /Utiliser l'image du plan suivant en image de fin/i,
    ) as HTMLInputElement;
    expect(activeCheckbox).not.toBeDisabled();
    fireEvent.click(activeCheckbox);
    await waitFor(() => {
      expect(onToggleEndFrame).toHaveBeenCalledWith(true);
    });

    // Cas négatif : dernier clip actif sans suivant
    const lastCard = buildFixtureFlowCard(lastPlan, detail.project_id, detail.episode_id, "9:16", {
      allPlans: activePlans,
    });
    expect(lastCard.end_frame_available).toBe(false);

    rerender(
      <FlowCardPanel
        projectId={detail.project_id}
        episodeId={detail.episode_id}
        plan={lastPlan}
        flowCard={lastCard}
        episodeReferences={[]}
        episodeInspirations={[]}
        copiedPrompt={false}
        busy={false}
        onCopyPrompt={() => {}}
        onUpdateExtras={async () => {}}
        onToggleEndFrame={onToggleEndFrame}
      />,
    );

    const disabledCheckbox = screen.getByLabelText(
      /Utiliser l'image du plan suivant en image de fin/i,
    ) as HTMLInputElement;
    expect(disabledCheckbox).toBeDisabled();
    expect(screen.getByText(/Dernier clip de l'épisode/i)).toBeInTheDocument();
  });

  it("affiche l'encart Aide Google Flow replié par défaut dans Vidéo & Flow puis dépliable avec arbitrage, table symptôme → correctif et réflexe 1 point", async () => {
    renderMontageFixtureApp("/montage");

    fireEvent.click((await screen.findAllByRole("button", { name: /C001/i }))[0]!);
    fireEvent.click(screen.getByRole("tab", { name: /Vidéo & Flow/i }));

    const guideBtn = await screen.findByRole("button", { name: /Aide Google Flow/i });
    expect(guideBtn).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText(/Quel mode choisir/i)).not.toBeInTheDocument();

    fireEvent.click(guideBtn);
    expect(guideBtn).toHaveAttribute("aria-expanded", "true");
    const guideContainer = guideBtn.parentElement!;
    expect(within(guideContainer).getByText(/Quel mode choisir/i)).toBeInTheDocument();
    expect(within(guideContainer).getByText(/Frames to Video/i)).toBeInTheDocument();
    expect(within(guideContainer).getByText(/Ingredients to Video/i)).toBeInTheDocument();
    expect(within(guideContainer).getByText(/Symptôme/i)).toBeInTheDocument();
    expect(within(guideContainer).getByText(/1 correctif/i)).toBeInTheDocument();
    expect(within(guideContainer).getByText(/1 seul point à contrôler par essai/i)).toBeInTheDocument();
  });

  it("masque le toggle End frame et tout contrôle d'édition/ajustement en mode consultation_drive (readOnly = true)", () => {
    const detail = FIXTURE_EPISODE_DETAILS[EP01_ID]!;
    const activePlans = detail.plans.filter((p) => !p.is_cut);
    const plan = activePlans[0]!;
    const flowCard = buildFixtureFlowCard(plan, detail.project_id, detail.episode_id, "9:16", {
      allPlans: activePlans,
    });

    render(
      <MemoryRouter>
        <StudioProvider>
          <FlowCardPanel
            projectId={detail.project_id}
            episodeId={detail.episode_id}
            plan={plan}
            flowCard={flowCard}
            episodeReferences={[]}
            episodeInspirations={[]}
            copiedPrompt={false}
            busy={false}
            readOnly={true}
            onCopyPrompt={() => {}}
            onUpdateExtras={async () => {}}
            onToggleEndFrame={async () => {}}
          />
          <ClipVideoPanel
            projectId={detail.project_id}
            episodeId={detail.episode_id}
            aspectRatio="9:16"
            plan={plan}
            readOnly={true}
            canLoadCompanionMedia={false}
          />
        </StudioProvider>
      </MemoryRouter>,
    );

    expect(
      screen.queryByLabelText(/Utiliser l'image du plan suivant en image de fin/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Aperçu et ajustement du texte Flow/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText(/Ajuster localement le texte Flow avant copie/i),
    ).not.toBeInTheDocument();
  });
});
