import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  ClosureStateResponseSchema,
  type CloseWithBibleResponse,
  type ClosureStateResponse,
} from "../../contracts/companionSchemas";
import type { CloseWithBiblePayload } from "../../lib/companionClient";
import { EP01_ID, FIXTURE_CLOSURE_STATES } from "../../lib/fixtureData";
import { FilmClosureSection } from "./FilmClosureSection";

function buildClosureStateWithElement(
  overrides: Partial<{
    validated: boolean;
    default_selected: boolean;
  }> = {},
): ClosureStateResponse {
  const base = FIXTURE_CLOSURE_STATES[EP01_ID];
  if (!base) {
    throw new Error(`Fixture manquante pour ${EP01_ID}`);
  }
  return ClosureStateResponseSchema.parse({
    ...base,
    candidates: {
      ...base.candidates,
      elements: [
        {
          ref_id: "REF_AUTRE_GrosCadeau",
          ref_type: "AUTRE",
          rel_path: "00_BRIEF_ET_LORE/references/REF_AUTRE_GrosCadeau.png",
          media_url: "",
          validated: overrides.validated ?? true,
          default_selected: overrides.default_selected ?? true,
          sha256: "9999aaaa8888bbbb7777cccc6666dddd",
        },
      ],
    },
  });
}

function renderSection(
  closureState: ClosureStateResponse,
  onCloseWithBible = vi.fn<
    (payload?: CloseWithBiblePayload) => Promise<CloseWithBibleResponse | null>
  >(async () => null),
) {
  render(
    <FilmClosureSection
      episodeId={closureState.episode_id}
      episodeStatus={closureState.episode_status}
      closureState={closureState}
      lastBibleClosureResult={null}
      onCloseWithBible={onCloseWithBible}
      onCloseWithoutBible={vi.fn(async () => null)}
      onCleanupTemp={vi.fn(async () => null)}
      onReopenEpisode={vi.fn(async () => null)}
    />,
  );
  return { onCloseWithBible };
}

describe("FilmClosureSection — éléments visuels REF_AUTRE_* (REX-PV-100)", () => {
  it("affiche REF_AUTRE_GrosCadeau dans le groupe Élément, coché par défaut, et l'inclut dans selected_ids", async () => {
    const closureState = buildClosureStateWithElement({
      validated: true,
      default_selected: true,
    });
    const { onCloseWithBible } = renderSection(closureState);

    const checkbox = screen.getByRole("checkbox", {
      name: /Gros Cadeau.*Élément/i,
    });
    expect(checkbox).toBeChecked();

    fireEvent.click(
      screen.getByRole("button", { name: /Préparer le lot pour la Bible/i }),
    );

    await waitFor(() => {
      expect(onCloseWithBible).toHaveBeenCalledTimes(1);
    });
    expect(onCloseWithBible).toHaveBeenCalledWith({
      selected_ids: expect.arrayContaining(["REF_AUTRE_GrosCadeau"]),
      notes: undefined,
    });
  });

  it("exclut REF_AUTRE_GrosCadeau de selected_ids lorsque l'utilisateur le décoche", async () => {
    const closureState = buildClosureStateWithElement({
      validated: true,
      default_selected: true,
    });
    const { onCloseWithBible } = renderSection(closureState);

    const checkbox = screen.getByRole("checkbox", {
      name: /Gros Cadeau.*Élément/i,
    });
    expect(checkbox).toBeChecked();

    fireEvent.click(checkbox);
    expect(checkbox).not.toBeChecked();

    fireEvent.click(
      screen.getByRole("button", { name: /Préparer le lot pour la Bible/i }),
    );

    await waitFor(() => {
      expect(onCloseWithBible).toHaveBeenCalledTimes(1);
    });
    const callPayload = onCloseWithBible.mock.calls[0]?.[0];
    expect(callPayload?.selected_ids).not.toContain("REF_AUTRE_GrosCadeau");
  });

  it("laisse REF_AUTRE_GrosCadeau décoché et exclu de selected_ids si default_selected est false", async () => {
    const closureState = buildClosureStateWithElement({
      validated: true,
      default_selected: false,
    });
    const { onCloseWithBible } = renderSection(closureState);

    const checkbox = screen.getByRole("checkbox", {
      name: /Gros Cadeau.*Élément/i,
    });
    expect(checkbox).not.toBeChecked();

    fireEvent.click(
      screen.getByRole("button", { name: /Préparer le lot pour la Bible/i }),
    );

    await waitFor(() => {
      expect(onCloseWithBible).toHaveBeenCalledTimes(1);
    });
    const callPayload = onCloseWithBible.mock.calls[0]?.[0];
    expect(callPayload?.selected_ids).not.toContain("REF_AUTRE_GrosCadeau");
  });

  it("accepte un closureState sans champ elements (rétrocompatibilité schéma)", () => {
    const base = FIXTURE_CLOSURE_STATES[EP01_ID];
    if (!base) {
      throw new Error(`Fixture manquante pour ${EP01_ID}`);
    }
    const parsed = ClosureStateResponseSchema.parse(base);
    expect(parsed.candidates.elements).toEqual([]);
  });
});
