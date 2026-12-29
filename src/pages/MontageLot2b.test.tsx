import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { buildMobileNoteStorageKey } from "../components/montage/MobileClipNotesPanel";
import { ReadOnlyClipDetails } from "../components/montage/ReadOnlyClipDetails";
import fixtureDump from "../contracts/__fixtures__/companion_contract_dump.json";
import type { EpisodeDetailResponse } from "../contracts/companionSchemas";
import { StudioProvider } from "../hooks/useStudioStore";
import { UnifiedKeyframePanel } from "../components/montage/UnifiedKeyframePanel";
import type { EpisodePlan, EpisodeReference, EpisodeReferenceVariant, InspirationImageItem } from "../contracts/companionSchemas";
import type { UnifiedKeyframeGeneratePayload } from "../lib/companionClient";

function renderLot2bApp(initialRoute = "/montage") {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

describe("Lot 2b — Tests adversariaux & négatifs (REX-PV-30/37/39/47/48/49/50/54/56/57)", () => {
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState({}, "", "/?fixture=1#/montage");
    fetchSpy = vi.fn(() => Promise.reject(new Error("Network forbidden in fixture mode")));
    vi.stubGlobal("fetch", fetchSpy);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState({}, "", "/");
  });

  it("Panneau unifié max 8 & zéro attachement auto (REX-PV-49, 37) + payload retouch_current exact", async () => {
    const basePlan = (fixtureDump.episode_detail as unknown as EpisodeDetailResponse).plans[0]!;
    const plan = { ...basePlan, has_keyframe: true, variantes_personnages: [] } as EpisodePlan;
    const refs = Array.from({ length: 6 }, (_, i) => ({
      ref_id: `REF_AUTRE_Objet_${i + 1}`,
      ref_type: "AUTRE",
      nom_lisible: `Objet ${i + 1}`,
    })) as unknown as EpisodeReference[];
    const variants = [
      { ref_id: "REF_PERSO_Marc__cire_mouille", entity_type: "personnage", label: "Marc — Ciré mouillé" },
    ] as unknown as EpisodeReferenceVariant[];
    const insps = [
      { id: "insp_a", filename: "a.png", note_fr: "Brume dorée" },
      { id: "insp_b", filename: "b.png", note_fr: "Grain argentique" },
    ] as unknown as InspirationImageItem[];
    const onGenerate = vi.fn(async (_payload: UnifiedKeyframeGeneratePayload) => []);
    const noop = async () => undefined;

    render(
      <UnifiedKeyframePanel
        projectId="chasse-brume"
        episodeId="ep01"
        aspectRatio="9:16"
        plan={plan}
        currentScene={null}
        scenePlans={[plan]}
        isFixture={true}
        episodeReferences={refs}
        episodeVariants={variants}
        episodeInspirations={insps}
        defaultCharacter=""
        characterOptions={[]}
        locationOptions={[]}
        elementOptions={[]}
        busyAction={null}
        onGenerateUnified={onGenerate}
        onSelectActiveKeyframe={noop}
        onCreateVariant={noop}
      />,
    );

    // 1. Zéro attachement auto d'inspiration
    fireEvent.click(screen.getByRole("button", { name: /^Générer l'image clé$/i }));
    await waitFor(() => expect(onGenerate).toHaveBeenCalledTimes(1));
    expect(onGenerate.mock.calls[0]![0].inspiration_ids).toEqual([]);
    expect(onGenerate.mock.calls[0]![0].mode).toBe("from_scratch");

    // 2. Plafond strict 8 : la 9e case est bloquée
    const boxes = screen.getAllByRole("checkbox") as HTMLInputElement[];
    expect(boxes.length).toBe(9);
    for (let i = 0; i < 8; i += 1) {
      fireEvent.click(boxes[i]!);
    }
    expect(screen.getByText("8 / 8")).toBeInTheDocument();
    expect(boxes[8]).toBeDisabled();
    expect(screen.getByText(/Limite atteinte/i)).toBeInTheDocument();
    for (let i = 0; i < 8; i += 1) {
      fireEvent.click(boxes[i]!);
    }

    // 3. retouch_current + variante cochée -> payload exact
    fireEvent.click(screen.getByRole("button", { name: /Retoucher l'image clé actuelle/i }));
    expect(screen.getByText(/verrouillée en Image 1/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Consigne de retouche/i), {
      target: { value: "Éclaircir le phare." },
    });
    fireEvent.click(screen.getByLabelText(/Marc — Ciré mouillé/i));
    fireEvent.click(screen.getByRole("button", { name: /Appliquer la retouche/i }));
    await waitFor(() => expect(onGenerate).toHaveBeenCalledTimes(2));
    expect(onGenerate.mock.calls[1]![0]).toMatchObject({
      mode: "retouch_current",
      variant_ids: ["REF_PERSO_Marc__cire_mouille"],
      inspiration_ids: [],
      reference_ids: [],
      keyframe_clip_ids: [],
    });
  });
  it("Synchronisation ?v= & 'Utiliser cette prise' (REX-PV-50) + Layout pleine hauteur (REX-PV-56)", async () => {
    const { container } = renderLot2bApp("/montage");
    await screen.findByText(/Clip 1 \(C001\)/i);

    // Layout 2 colonnes desktop lg: avec inspecteur pleine hauteur
    const grid = container.querySelector(".lg\\:grid-cols-\\[minmax\\(0\\,1fr\\)_400px\\]");
    expect(grid).not.toBeNull();
    const inspectorCol = screen.getByRole("complementary", { name: /Inspecteur du clip/i });
    expect(inspectorCol.closest("[class*='lg:sticky']") ?? inspectorCol).toBeTruthy();
    expect(container.querySelector("[class*='lg:sticky']")).not.toBeNull();

    // C001 démarre avec 2 versions (active_index = 1 -> Image 2 / 2)
    fireEvent.click(screen.getByRole("tab", { name: /Image & Voix/i }));
    expect(screen.getByText("Image 2 / 2")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Utiliser cette prise/i })).not.toBeInTheDocument();

    // Retirer la validation initiale pour tester la bascule de prise active sur le moniteur
    const unvalBtn = screen.queryByRole("button", { name: /Retirer la validation/i });
    if (unvalBtn) {
      fireEvent.click(unvalBtn);
      await waitFor(() => {
        expect(screen.getByRole("button", { name: /Valider cette image/i })).toBeInTheDocument();
      });
    }

    const cinemaImgsBefore = screen.getAllByAltText(/C001 — Image clé/i) as HTMLImageElement[];
    const srcBefore = cinemaImgsBefore[0]!.getAttribute("src") ?? "";

    // Naviguer vers prise 1 -> affiche "Utiliser cette prise"
    fireEvent.click(screen.getByRole("button", { name: /Image clé précédente/i }));
    expect(screen.getByText("Image 1 / 2")).toBeInTheDocument();
    const useTakeBtn = screen.getByRole("button", { name: /Utiliser cette prise/i });
    fireEvent.click(useTakeBtn);

    await waitFor(() => {
      expect(screen.queryByRole("button", { name: /Utiliser cette prise/i })).not.toBeInTheDocument();
    });
    const cinemaImgsAfter = screen.getAllByAltText(/C001 — Image clé/i) as HTMLImageElement[];
    const srcAfter = cinemaImgsAfter[0]!.getAttribute("src") ?? "";
    expect(srcAfter).not.toBe(srcBefore);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("Prérequis désactivés avec raisons françaises & zéro jargon technique dans Montage (REX-PV-48, 39)", async () => {
    const { container } = renderLot2bApp("/montage");
    await screen.findByText(/Clip 1 \(C001\)/i);

    // C001 : can_extract_last_frame: false -> bouton désactivé + raison locale
    const extractBtn = screen.getByRole("button", {
      name: /Reprendre la dernière image du clip précédent/i,
    });
    expect(extractBtn).toBeDisabled();
    expect(
      screen.getByText(/Aucun clip actif précédent dans le montage pour reprendre une image\./i),
    ).toBeInTheDocument();

    // Zéro jargon technique brut dans toute la page Montage
    const fullText = container.textContent ?? "";
    for (const forbidden of [
      "REF_PERSO_",
      "REF_DECOR_",
      "REF_AUTRE_",
      "05_VIDEOS_GENEREES",
    ]) {
      expect(fullText).not.toContain(forbidden);
    }
    const inspectorHeading = screen.getByRole("complementary", { name: /Inspecteur du clip/i }).querySelector("h2");
    expect(inspectorHeading?.textContent ?? "").not.toContain("SC01_PL01");

  });

  it("Carte Flow numérotée + images supplémentaires (REX-PV-57) & Histoire sheet_mode PERSO vs DECOR", async () => {
    renderLot2bApp("/montage");
    await screen.findByText(/Clip 1 \(C001\)/i);

    // C002 a flow_attachments[] et entrees_en_cours_de_plan[]
    fireEvent.click(screen.getAllByRole("button", { name: /C002/i })[0]!);
    expect(screen.getByText(/Clip 2 \(C002\)/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Vidéo & Flow/i }));
    expect(screen.getByText(/Entrées en cours de plan/i)).toBeInTheDocument();
    expect(screen.getByText(/Pièces jointes Flow \(ordre exact\)/i)).toBeInTheDocument();
    expect(screen.getByText("Image 1")).toBeInTheDocument();

    // Ajouter une image supplémentaire pour Flow sur C002
    const extraFlowSection = screen
      .getByText(/Images supplémentaires pour Flow/i)
      .closest("div");
    expect(extraFlowSection).not.toBeNull();
    const extraRefCheckbox = within(extraFlowSection!).getAllByRole("checkbox")[0]!;
    fireEvent.click(extraRefCheckbox);
    await waitFor(() => {
      expect(extraRefCheckbox).toBeChecked();
    });

    // Basculer sur Histoire -> Planche de rotation (multi-vues) sur Personnage mais absente sur Décor
    window.history.replaceState({}, "", "/?fixture=1#/histoire");
    fireEvent.click(screen.getAllByRole("link", { name: /Histoire/i })[0]!);
    await screen.findByText(/Références visuelles/i, {}, { timeout: 8000 });

    const turnaroundButtons = screen.getAllByText(/Planche de rotation \(multi-vues\)/i);
    expect(turnaroundButtons.length).toBeGreaterThan(0);

    // Aucune carte Décor ne propose la planche de rotation
    const articles = Array.from(document.querySelectorAll("article"));
    const decorArticles = articles.filter((a) =>
      Array.from(a.querySelectorAll("span")).some((s) => s.textContent?.trim() === "Décor"),
    );
    expect(decorArticles.length).toBeGreaterThan(0);
    for (const art of decorArticles) {
      expect(within(art as HTMLElement).queryByText(/Planche de rotation \(multi-vues\)/i)).toBeNull();
    }  });

  it("Mode consultation_drive complet + Bloc-notes mobile localStorage & copie (REX-PV-30, DEC-15)", async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    const samplePlan = (fixtureDump.episode_detail as unknown as EpisodeDetailResponse).plans[0]!;
    render(
      <div>
        <ReadOnlyClipDetails
          projectId="chasse-brume"
          episodeId="ep01"
          plan={{
            ...samplePlan,
            dialogues: samplePlan.dialogues ?? [],
            emotion_vocale: "Inquiet, souffle court",
            bruitages_sfx: "Ressac et bois qui craque",
            intention_musicale: "Nappe grave de violoncelle",
            raccord_plan_precedent: "derniere_image_precedente",
          }}
          resolvedVoiceUrl={null}
          episodeReferenceVariants={[]}
        />
      </div>,
    );

    expect(screen.getByText(/Inquiet, souffle court/i)).toBeInTheDocument();
    expect(screen.getByText(/Ressac et bois qui craque/i)).toBeInTheDocument();
    expect(screen.getByText(/Nappe grave de violoncelle/i)).toBeInTheDocument();

    const noteArea = document.querySelector("textarea") as HTMLTextAreaElement;
    fireEvent.change(noteArea, { target: { value: "Raccourcir la brume de 1s." } });
    const key = buildMobileNoteStorageKey("chasse-brume", "ep01", samplePlan.clip_code);
    expect(window.localStorage.getItem(key)).toContain("Raccourcir la brume de 1s.");

    fireEvent.click(screen.getByRole("button", { name: /Copier mes notes/i }));
    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith(`[${samplePlan.clip_code}] Raccourcir la brume de 1s.`);
    });
  });
});
