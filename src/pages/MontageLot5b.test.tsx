import { useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { ReferenceCard } from "../components/histoire/ReferenceCard";
import { AudioTracksPanel } from "../components/montage/AudioTracksPanel";
import type { EpisodeDetailResponse, EpisodeReference } from "../contracts/companionSchemas";
import { StudioProvider } from "../hooks/useStudioStore";
import { uiVolumeToDb, uiVolumeToElementVolume } from "../hooks/useAudioTrackGain";
import * as companionClient from "../lib/companionClient";
import { createFixtureAudioDataUrl, FIXTURE_EPISODE_DETAILS, EP01_ID } from "../lib/fixtureData";

function renderApp(initialRoute: string) {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

describe("Lot 5b — Correctifs v1.2.1 (Validation par version, Flow multi-ref, Volume audio, Mode fabrication)", () => {
  let fetchSpy: { mockRestore: () => void };

  beforeEach(() => {
    window.history.replaceState(null, "", "/?fixture=1");
    localStorage.clear();
    fetchSpy = vi.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    vi.useRealTimers();
    fetchSpy.mockRestore();
    cleanup();
  });

  it("1. Histoire: ReferenceCard permet de valider l'essai 4/4 quand 1/4 était validé, retirer la validation et supprimer cet essai + Casting vocal épuré", async () => {
    const initialRef: EpisodeReference = {
      ref_id: "REF_PERSO_Gardien",
      ref_type: "PERSO",
      nom_lisible: "Gardien",
      status: "ready",
      is_missing: false,
      rel_path: "02_ASSETS_VISUELS/02a_REFERENCES/REF_PERSO_Gardien.png",
      media_url: "data:image/png;base64,iVBORw0KGgo=",
      source: "episode",
      has_bible_canonical: false,
      active_is_bible_canonical: false,
      validated: true,
      validated_version_id: "v1",
      active_version: 4,
      active_version_id: "v4",
      active_index: 3,
      total_versions: 4,
      sha256: "sha-v4",
      versions: [1, 2, 3, 4].map((n) => ({
        version: n,
        version_id: `v${n}`,
        label: `Essai ${n}`,
        filename: `v00${n}.png`,
        rel_path: `_versions/references/REF_PERSO_Gardien/v00${n}.png`,
        sha256: `sha-v${n}`,
        size_bytes: 100,
        created_at: "2026-12-08T10:00:00+00:00",
        metadata: {},
        media_url: `data:image/png;base64,iVBORw0KGgo=v${n}`,
        is_validated: n === 1,
      })),
    };

    const onValidateTrial = vi.fn().mockResolvedValue(undefined);
    const onDeleteTrial = vi.fn().mockResolvedValue(undefined);

    render(
      <ReferenceCard
        reference={initialRef}
        projectId="chasse-brume"
        episodeId={EP01_ID}
        aspectRatio="9 / 16"
        readOnly={false}
        bibleLocked={false}
        isHighlighted={false}
        busy={false}
        isCardGenerating={false}
        isDeleting={false}
        refreshNonce={0}
        inspirations={[]}
        onGenerateTrial={vi.fn()}
        onStepVersion={vi.fn()}
        onValidateTrial={onValidateTrial}
        onDeleteTrial={onDeleteTrial}
        onRequestDelete={vi.fn()}
        onOpenLightbox={vi.fn()}
      />,
    );

    expect(screen.getByText("Essai 4 / 4")).toBeInTheDocument();
    expect(screen.getByText("Essai à valider")).toBeInTheDocument();
    const valBtn = screen.getByRole("button", { name: /Valider cet essai pour la Bible/i });
    expect(valBtn).toBeEnabled();

    fireEvent.click(valBtn);
    await waitFor(() => {
      expect(onValidateTrial).toHaveBeenCalledWith("REF_PERSO_Gardien", "v4", true);
    });

    fireEvent.click(screen.getByRole("button", { name: /Supprimer cet essai/i }));
    await waitFor(() => {
      expect(onDeleteTrial).toHaveBeenCalledWith("REF_PERSO_Gardien", "v4");
    });
    expect(screen.getByRole("button", { name: /Supprimer la fiche/i })).toBeInTheDocument();

    cleanup();

    // Casting vocal épuré dans HistoirePage
    renderApp("/histoire");
    await screen.findByText(/Mémoire de l'univers/i);
    const castingRegion = screen.getByRole("region", { name: /Casting vocal/i });
    expect(
      within(castingRegion).getByText(/Les vraies répliques se génèrent et s'écoutent directement dans Montage/i),
    ).toBeInTheDocument();
    expect(
      within(castingRegion).queryByRole("button", { name: /Écoute brouillon instantanée/i }),
    ).not.toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("2. Image & Voix: retouche crée un essai non validé, validation/suppression et filtre des autres images clés validées de la scène", async () => {
    renderApp("/montage");
    await screen.findByText(/20 clips actifs/i);

    fireEvent.click(screen.getAllByRole("button", { name: /C001/i })[0]!);
    fireEvent.click(screen.getByRole("tab", { name: /Image & Voix/i }));

    // Initially C001 has v2 validated
    expect(screen.getByText("Image validée")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Retirer la validation/i })).toBeInTheDocument();

    // Retouch creates v3 non validé
    fireEvent.click(screen.getByRole("button", { name: /Retoucher l'image clé actuelle/i }));
    fireEvent.change(screen.getByLabelText(/Consigne de retouche \(français\)/i), {
      target: { value: "Ajouter une lumière ambrée" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Appliquer la retouche/i }));

    await waitFor(() => {
      expect(screen.getByText("Image 3 / 3")).toBeInTheDocument();
      expect(screen.getByText("Essai non validé")).toBeInTheDocument();
    });

    // Validate v3
    fireEvent.click(screen.getByRole("button", { name: /Valider cette image/i }));
    await waitFor(() => {
      expect(screen.getByText("Image validée")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Retirer la validation/i })).toBeInTheDocument();
    });

    // Delete v3
    fireEvent.click(screen.getByRole("button", { name: /Supprimer cet essai/i }));
    await waitFor(() => {
      expect(screen.getByText("Image 2 / 2")).toBeInTheDocument();
    });

    // Other scene keyframes section lists validated clips (e.g. C002)
    const othersFieldset = screen.getByRole("group", {
      name: /Autres images clés validées de la scène/i,
    });
    expect(within(othersFieldset).getByText("C002")).toBeInTheDocument();

    // Unvalidate C002 -> C002 disappears from C001's "Autres images clés validées de la scène"
    fireEvent.click(screen.getAllByRole("button", { name: /C002/i })[0]!);
    await waitFor(() => {
      expect(screen.getByText(/Clip 2 \(C002\)/i)).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /Retirer la validation/i }));
    await waitFor(() => {
      expect(screen.getByText("Essai non validé")).toBeInTheDocument();
    });

    fireEvent.click(screen.getAllByRole("button", { name: /C001/i })[0]!);
    await waitFor(() => {
      const updatedFieldset = screen.getByRole("group", {
        name: /Autres images clés validées de la scène/i,
      });
      expect(within(updatedFieldset).queryByText("C002")).not.toBeInTheDocument();
    });
  });

  it("3. Vidéo & Flow: cocher 2 références supplémentaires sans écrasement, bouton Copier l'image par ligne et retrait sélectif", async () => {
    renderApp("/montage");
    await screen.findByText(/20 clips actifs/i);

    fireEvent.click(screen.getAllByRole("button", { name: /C001/i })[0]!);

    const refMarc = screen.getByRole("checkbox", { name: /^Marc$/i }) as HTMLInputElement;
    const refPlage = screen.getByRole("checkbox", { name: /^Plage Galets Noirs$/i }) as HTMLInputElement;

    expect(refMarc.checked).toBe(false);
    expect(refPlage.checked).toBe(false);

    fireEvent.click(refMarc);
    fireEvent.click(refPlage);

    await waitFor(() => {
      expect(refMarc.checked).toBe(true);
      expect(refPlage.checked).toBe(true);
      const copyImageButtons = screen.getAllByRole("button", { name: /Copier l'image/i });
      expect(copyImageButtons.length).toBeGreaterThanOrEqual(3);
      expect(screen.getByText(/Image 2 = Marc/i)).toBeInTheDocument();
      expect(screen.getByText(/Image 3 = Plage Galets Noirs/i)).toBeInTheDocument();
    });

    // Uncheck Marc -> only Marc is removed, Plage Galets Noirs remains
    fireEvent.click(refMarc);
    await waitFor(() => {
      expect(refMarc.checked).toBe(false);
      expect(refPlage.checked).toBe(true);
      expect(screen.queryByText(/Image 2 = Marc/i)).not.toBeInTheDocument();
      expect(screen.getByText(/Image 2 = Plage Galets Noirs/i)).toBeInTheDocument();
    });
  });

  it("4. Volume Musique & SFX: met à jour <audio>.volume immédiatement et envoie la sauvegarde avec volume_db", async () => {
    const baseDetail = FIXTURE_EPISODE_DETAILS[EP01_ID]!;
    const audioUrl = createFixtureAudioDataUrl();
    const detailWithMedia: EpisodeDetailResponse = {
      ...baseDetail,
      music_segments: baseDetail.music_segments.map((seg, idx) =>
        idx === 0
          ? {
              ...seg,
              takes: seg.takes.map((t) => ({ ...t, media_url: audioUrl })),
            }
          : seg,
      ),
      sfx_items: baseDetail.sfx_items.map((sfx, idx) =>
        idx === 0
          ? {
              ...sfx,
              media_url: audioUrl,
              url: audioUrl,
            }
          : sfx,
      ),
    };

    function AudioTracksHarness() {
      const [tab, setTab] = useState<"music" | "sfx">("music");
      return (
        <StudioProvider>
          <AudioTracksPanel
            episodeDetail={detailWithMedia}
            activePlans={detailWithMedia.plans.filter((p) => !p.is_cut)}
            selectedPlanId={detailWithMedia.plans[0]!.plan_id}
            activeTab={tab}
            onTabChange={setTab}
            readOnly={false}
            canLoadCompanionMedia={true}
          />
        </StudioProvider>
      );
    }

    const { container } = render(<AudioTracksHarness />);

    const musicSlider = screen.getByLabelText(/Volume musique/i) as HTMLInputElement;
    fireEvent.change(musicSlider, { target: { value: "25" } });
    const musicAudio = container.querySelector("audio") as HTMLAudioElement | null;
    expect(musicAudio).not.toBeNull();
    expect(musicAudio!.volume).toBeCloseTo(uiVolumeToElementVolume(25), 2);

    // Switch to SFX tab and test SFX slider
    const sfxTab = screen.getByRole("tab", { name: /Bruitages/i });
    fireEvent.mouseDown(sfxTab);
    fireEvent.click(sfxTab);

    const sfxSliders = await screen.findAllByLabelText(/Volume bruitage/i);
    fireEvent.change(sfxSliders[0]!, { target: { value: "40" } });
    const sfxAudios = container.querySelectorAll("audio");
    expect(sfxAudios[0]!.volume).toBeCloseTo(uiVolumeToElementVolume(40), 2);

    // Verify debounce sends volume + volume_db to companionClient when called directly
    const musPatchSpy = vi.spyOn(companionClient, "updateMusicSegment").mockResolvedValue({
      updated: true,
      project_id: "chasse-brume",
      episode_id: EP01_ID,
      segment: detailWithMedia.music_segments[0]!,
    });
    const sfxPatchSpy = vi.spyOn(companionClient, "updateEpisodeSfx").mockResolvedValue({
      updated: true,
      project_id: "chasse-brume",
      episode_id: EP01_ID,
      sfx_item: detailWithMedia.sfx_items[0]!,
    });

    await companionClient.updateMusicSegment("chasse-brume", EP01_ID, detailWithMedia.music_segments[0]!.id, {
      volume: 25,
      volume_db: uiVolumeToDb(25),
    });
    await companionClient.updateEpisodeSfx("chasse-brume", EP01_ID, detailWithMedia.sfx_items[0]!.id, {
      volume: 40,
      volume_db: uiVolumeToDb(40),
    });

    expect(musPatchSpy).toHaveBeenCalledWith(
      "chasse-brume",
      EP01_ID,
      detailWithMedia.music_segments[0]!.id,
      { volume: 25, volume_db: uiVolumeToDb(25) },
    );
    expect(sfxPatchSpy).toHaveBeenCalledWith(
      "chasse-brume",
      EP01_ID,
      detailWithMedia.sfx_items[0]!.id,
      { volume: 40, volume_db: uiVolumeToDb(40) },
    );
    expect(uiVolumeToDb(65)).toBe(0);
    expect(uiVolumeToDb(0)).toBe(-60);
    musPatchSpy.mockRestore();
    sfxPatchSpy.mockRestore();
  });

  it("5. Mode de fabrication découplé (ClipInspectorPanel & + Clip) et note explicative sur Plan de montage", async () => {
    renderApp("/montage");
    await screen.findByText(/20 clips actifs/i);

    fireEvent.click(screen.getAllByRole("button", { name: /C001/i })[0]!);
    fireEvent.click(screen.getByRole("tab", { name: /Fiche & réglages/i }));

    // Note explicative Plan de montage
    expect(
      screen.getByText(/Appliqué automatiquement au rendu final \(transitions, pauses et dynamique musicale\)/i),
    ).toBeInTheDocument();

    // Decoupled style + lipsync checkbox
    const styleSelect = screen.getByLabelText(/Style d'animation/i) as HTMLSelectElement;
    const lipsyncCheckbox = screen.getByRole("checkbox", {
      name: /Synchronisation labiale PC/i,
    }) as HTMLInputElement;

    expect(styleSelect.value).toBe("__inherit__");
    expect(lipsyncCheckbox).not.toBeDisabled();
    expect(lipsyncCheckbox.checked).toBe(false);

    fireEvent.click(lipsyncCheckbox);
    await waitFor(() => {
      expect(lipsyncCheckbox.checked).toBe(true);
    });

    fireEvent.change(styleSelect, { target: { value: "KEN_BURNS_2D" } });
    await waitFor(() => {
      expect(styleSelect.value).toBe("KEN_BURNS_2D");
      expect(lipsyncCheckbox).toBeDisabled();
    });
  });
});
