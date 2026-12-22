// Tests ciblés Lot v1.3.1-b : Import d'images (Histoire/Montage), Image de fin optionnelle, arbitrage Carte Flow & consultation_drive
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { FlowCardPanel } from "./components/montage/FlowCardPanel";
import { ReadOnlyClipDetails } from "./components/montage/ReadOnlyClipDetails";
import { StudioProvider } from "./hooks/useStudioStore";
import {
  buildFixtureFlowCard,
  EP01_ID,
  FIXTURE_EPISODE_DETAILS,
  FIXTURE_EPISODE_REFERENCES,
} from "./lib/fixtureData";
import { MAX_IMAGE_UPLOAD_BYTES } from "./lib/imageUploadUtils";

function renderFixtureApp(route: string) {
  window.history.replaceState({}, "", `/?fixture=1#${route}`);
  return render(
    <MemoryRouter initialEntries={[route]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

function makeFakeImageFile(name: string, type: string, sizeBytes?: number): File {
  const file = new File(["fake-image-bytes"], name, { type });
  if (sizeBytes !== undefined) {
    Object.defineProperty(file, "size", { value: sizeBytes });
  }
  return file;
}

function assertNoJargon(text: string) {
  expect(text).not.toMatch(/\bend_frame_source\b/i);
  expect(text).not.toMatch(/\bclip_end_keyframe\b/i);
  expect(text).not.toMatch(/\bcontent_base64\b/i);
}

describe("Lot v1.3.1-b — Import d'images Histoire/Montage & Image clé de fin par clip", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("Network forbidden in fixture mode"))));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    window.history.replaceState({}, "", "/");
  });

  it("Histoire : importe un PNG en essai versionné sans écraser les précédents et rejette .txt / > 15 Mo", async () => {
    renderFixtureApp("/histoire");

    await waitFor(() => {
      expect(document.querySelector("article[data-ref-id]")).not.toBeNull();
    });
    const card = document.querySelector("article[data-ref-id]") as HTMLElement;
    expect(card).not.toBeNull();

    const expandBtn = within(card).queryByRole("button", { name: /Modifier \/ Nouvel essai/i });
    if (expandBtn) {
      fireEvent.click(expandBtn);
    }

    const beforeCounter = within(card).getByText(/Essai \d+ \/ \d+/i).textContent ?? "";
    const beforeTotal = Number(beforeCounter.match(/\/ (\d+)/)?.[1] ?? "0");
    expect(beforeTotal).toBeGreaterThanOrEqual(1);

    const fileInput = card.querySelector('input[type="file"]') as HTMLInputElement | null;
    expect(fileInput).not.toBeNull();
    expect(within(card).getByRole("button", { name: /Importer une image/i })).toBeInTheDocument();

    // Cas négatif 1 : format .txt refusé
    fireEvent.change(fileInput!, {
      target: { files: [makeFakeImageFile("notes.txt", "text/plain", 128)] },
    });
    expect(await screen.findByRole("alert")).toHaveTextContent(/Format refusé/i);

    // Cas négatif 2 : taille > 15 Mo refusée
    fireEvent.change(fileInput!, {
      target: {
        files: [makeFakeImageFile("trop_lourd.png", "image/png", MAX_IMAGE_UPLOAD_BYTES + 1)],
      },
    });
    expect(await screen.findByRole("alert")).toHaveTextContent(/15 Mo/i);

    // Cas nominal : import PNG → incrémente le compteur sans écraser les essais existants
    fireEvent.change(fileInput!, {
      target: { files: [makeFakeImageFile("gardien_import.png", "image/png", 2048)] },
    });

    await waitFor(() => {
      const updatedText = within(card).getByText(/Essai \d+ \/ \d+/i).textContent ?? "";
      const afterTotal = Number(updatedText.match(/\/ (\d+)/)?.[1] ?? "0");
      expect(afterTotal).toBe(beforeTotal + 1);
    });

    assertNoJargon(document.body.textContent ?? "");
  });

  it("Montage : importe une image clé de début puis gère le cycle complet de l'image de fin (import, génération, validation, suppression jusqu'à 0)", async () => {
    renderFixtureApp("/montage");

    const mediaTab = await screen.findByRole("tab", { name: /Image & Voix/i });
    fireEvent.click(mediaTab);

    // 1. Import image clé de début
    const kfInput = await screen.findByLabelText(/Choisir une image clé de début à importer/i);
    expect(screen.getByRole("button", { name: /^Importer une image$/i })).toBeInTheDocument();
    fireEvent.change(kfInput, {
      target: { files: [makeFakeImageFile("debut_import.png", "image/png", 4096)] },
    });
    await waitFor(() => {
      expect(screen.getByText(/Import · Essai|Image clé importée/i)).toBeInTheDocument();
    });

    // 2. Sous-bloc Image de fin (optionnelle) : déplier puis importer un essai
    const endToggle = screen.getByRole("button", { name: /Image de fin \(optionnelle\)/i });
    expect(endToggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(endToggle);
    expect(endToggle).toHaveAttribute("aria-expanded", "true");

    const endFileInput = screen.getByLabelText(/Choisir une image de fin pour/i);
    fireEvent.change(endFileInput, {
      target: { files: [makeFakeImageFile("fin_import.webp", "image/webp", 3072)] },
    });

    const endSection = endToggle.parentElement!;
    await waitFor(() => {
      expect(within(endSection).getAllByText("Essai 1 / 1").length).toBeGreaterThanOrEqual(1);
    });

    // 3. Générer un 2e essai avec consigne courte
    const promptField = within(endSection).getByLabelText(/Consigne pour l'image de fin/i);
    fireEvent.change(promptField, { target: { value: "La brume se referme lentement." } });
    fireEvent.click(within(endSection).getByRole("button", { name: /Générer l'image de fin/i }));

    await waitFor(() => {
      expect(within(endSection).getAllByText("Essai 2 / 2").length).toBeGreaterThanOrEqual(1);
    });

    // 4. Valider l'image de fin
    fireEvent.click(within(endSection).getByRole("button", { name: /Valider l'image de fin/i }));
    await waitFor(() => {
      expect(within(endSection).getByRole("button", { name: /Retirer la validation/i })).toBeInTheDocument();
    });

    // 5. Supprimer jusqu'à 0 essai
    fireEvent.click(within(endSection).getByRole("button", { name: /Supprimer cet essai/i }));
    await waitFor(() => {
      expect(within(endSection).getAllByText("Essai 1 / 1").length).toBeGreaterThanOrEqual(1);
    });

    fireEvent.click(within(endSection).getByRole("button", { name: /Supprimer cet essai/i }));
    await waitFor(() => {
      expect(within(endSection).getByText("Aucune")).toBeInTheDocument();
    });

    assertNoJargon(document.body.textContent ?? "");
  });

  it("Arbitrage Carte Flow : image de fin dédiée prioritaire désactive la case plan suivant, puis la réactive après suppression", () => {
    const detail = FIXTURE_EPISODE_DETAILS[EP01_ID]!;
    const activePlans = detail.plans.filter((p) => !p.is_cut);
    const firstPlan = activePlans[0]!;
    const refs = FIXTURE_EPISODE_REFERENCES[EP01_ID] ?? [];

    const planWithEndFrame = {
      ...firstPlan,
      use_next_clip_end_frame: true,
      has_end_keyframe: true,
      end_keyframe_media_url: "data:image/png;base64,iVBORw0KGgo=",
    };
    const cardWithEndFrame = buildFixtureFlowCard(
      planWithEndFrame,
      detail.project_id,
      detail.episode_id,
      "9:16",
      { episodeReferences: refs, allPlans: activePlans },
    );
    expect(cardWithEndFrame.end_frame_source).toBe("clip_end_keyframe");
    expect(cardWithEndFrame.has_end_keyframe).toBe(true);

    const { rerender } = render(
      <FlowCardPanel
        projectId={detail.project_id}
        episodeId={detail.episode_id}
        plan={planWithEndFrame}
        flowCard={cardWithEndFrame}
        episodeReferences={refs}
        episodeInspirations={[]}
        copiedPrompt={false}
        busy={false}
        onCopyPrompt={() => {}}
        onUpdateExtras={async () => {}}
        onToggleEndFrame={async () => {}}
      />,
    );

    expect(
      screen.getByText(/Image de fin dédiée active : elle est utilisée en priorité/i),
    ).toBeInTheDocument();
    const checkbox = screen.getByRole("checkbox", {
      name: /Utiliser l'image du plan suivant en image de fin/i,
    });
    expect(checkbox).toBeDisabled();
    expect(
      screen.getByText(/Supprimez l'image de fin pour réactiver le raccord/i),
    ).toBeInTheDocument();
    assertNoJargon(document.body.textContent ?? "");

    // Suppression de l'image de fin dédiée → retour à la normale
    const planWithoutEndFrame = {
      ...firstPlan,
      use_next_clip_end_frame: false,
      has_end_keyframe: false,
      end_keyframe_media_url: null,
    };
    const cardWithoutEndFrame = buildFixtureFlowCard(
      planWithoutEndFrame,
      detail.project_id,
      detail.episode_id,
      "9:16",
      { episodeReferences: refs, allPlans: activePlans },
    );
    expect(cardWithoutEndFrame.end_frame_source).toBeNull();
    expect(cardWithoutEndFrame.has_end_keyframe).toBe(false);

    rerender(
      <FlowCardPanel
        projectId={detail.project_id}
        episodeId={detail.episode_id}
        plan={planWithoutEndFrame}
        flowCard={cardWithoutEndFrame}
        episodeReferences={refs}
        episodeInspirations={[]}
        copiedPrompt={false}
        busy={false}
        onCopyPrompt={() => {}}
        onUpdateExtras={async () => {}}
        onToggleEndFrame={async () => {}}
      />,
    );

    expect(
      screen.queryByText(/Image de fin dédiée active/i),
    ).not.toBeInTheDocument();
    const checkboxAfter = screen.getByRole("checkbox", {
      name: /Utiliser l'image du plan suivant en image de fin/i,
    });
    expect(checkboxAfter.hasAttribute("disabled")).toBe(!cardWithoutEndFrame.end_frame_available);
    assertNoJargon(document.body.textContent ?? "");
  });

  it("consultation_drive (readOnly) : masque tous les boutons d'import/génération/suppression mais affiche l'image de fin existante", () => {
    const detail = FIXTURE_EPISODE_DETAILS[EP01_ID]!;
    const firstPlan = detail.plans[0]!;
    const planWithEndFrame = {
      ...firstPlan,
      has_end_keyframe: true,
      end_keyframe_media_url: "data:image/png;base64,iVBORw0KGgo=",
    };

    render(
      <ReadOnlyClipDetails
        projectId={detail.project_id}
        episodeId={detail.episode_id}
        aspectRatio="9:16"
        plan={planWithEndFrame}
        resolvedVoiceUrl={null}
        episodeReferenceVariants={[]}
      />,
    );

    expect(screen.getByText(/Image de fin du clip/i)).toBeInTheDocument();
    expect(screen.getByAltText(new RegExp(`Image de fin du clip ${firstPlan.clip_code}`, "i"))).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Importer/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Générer/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Supprimer/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Valider/i })).not.toBeInTheDocument();
    assertNoJargon(document.body.textContent ?? "");
  });
});
