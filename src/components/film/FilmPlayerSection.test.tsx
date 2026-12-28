import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type {
  EpisodeDetailResponse,
  FilmStateResponse,
} from "../../contracts/companionSchemas";
import {
  EP01_ID,
  FIXTURE_EPISODE_DETAILS,
  FIXTURE_FILM_STATES,
} from "../../lib/fixtureData";
import { FilmPlayerSection } from "./FilmPlayerSection";

function buildEmptyEpisodeAndFilm(): {
  episodeDetail: EpisodeDetailResponse;
  filmState: FilmStateResponse;
} {
  const baseDetail = FIXTURE_EPISODE_DETAILS[EP01_ID];
  const baseFilm = FIXTURE_FILM_STATES[EP01_ID];
  if (!baseDetail || !baseFilm) {
    throw new Error(`Fixtures manquantes pour ${EP01_ID}`);
  }
  return {
    episodeDetail: {
      ...baseDetail,
      final_video_versions: [],
      preview_video_rel_path: null,
    },
    filmState: {
      ...baseFilm,
      renders: [],
      preview: null,
      scene_previews: [],
    },
  };
}

describe("FilmPlayerSection — REX-PV-77 & REX-PV-89", () => {
  it("REX-PV-77: poste connecté sans rendu ni aperçu affiche le message dédié et jamais celui de déconnexion", () => {
    const { episodeDetail, filmState } = buildEmptyEpisodeAndFilm();

    render(
      <FilmPlayerSection
        projectId={episodeDetail.project_id}
        episodeId={episodeDetail.episode_id}
        episodeDetail={episodeDetail}
        filmState={filmState}
        isFixture={false}
        canStreamCompanion={true}
      />,
    );

    expect(
      screen.getByText("Aucun aperçu ni film assemblé pour le moment."),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Flux vidéo disponible lorsque le poste local est connecté/i),
    ).not.toBeInTheDocument();
  });

  it("REX-PV-77 (cas inverse): poste déconnecté conserve le message de connexion poste local", () => {
    const { episodeDetail, filmState } = buildEmptyEpisodeAndFilm();

    render(
      <FilmPlayerSection
        projectId={episodeDetail.project_id}
        episodeId={episodeDetail.episode_id}
        episodeDetail={episodeDetail}
        filmState={filmState}
        isFixture={false}
        canStreamCompanion={false}
      />,
    );

    expect(
      screen.getByText("Flux vidéo disponible lorsque le poste local est connecté."),
    ).toBeInTheDocument();
  });

  it("REX-PV-89: sélectionne automatiquement scene_previews[0] avec URL compagnon et cache-busting ?v=", async () => {
    const { episodeDetail, filmState } = buildEmptyEpisodeAndFilm();
    const withScenePreview: FilmStateResponse = {
      ...filmState,
      scene_previews: [
        {
          scene_id: "SC01",
          filename: "preview_SC01.mp4",
          rel_path: "04_FINAL/preview_SC01.mp4",
          media_url: "",
          size_bytes: 123456,
          updated_at: "2026-04-01T10:00:00Z",
        },
      ],
    };

    const { container } = render(
      <FilmPlayerSection
        projectId={episodeDetail.project_id}
        episodeId={episodeDetail.episode_id}
        episodeDetail={episodeDetail}
        filmState={withScenePreview}
        isFixture={false}
        canStreamCompanion={true}
      />,
    );

    await waitFor(() => {
      const versionSelect = screen.getByLabelText(/Version affichée/i) as HTMLSelectElement;
      expect(versionSelect.value).toBe("scene_preview:SC01");
    });

    const video = container.querySelector("video");
    expect(video).not.toBeNull();
    const src = video?.getAttribute("src") ?? "";
    expect(src).toContain("/api/media/");
    expect(src).toContain("preview_SC01.mp4");
    expect(src).toContain("v=");
  });

  it("REX-PV-89 (négatif): erreur de chargement <video> affiche un message d'erreur actionnable et se réinitialise quand src change", async () => {
    const { episodeDetail, filmState } = buildEmptyEpisodeAndFilm();
    const makeFilmWithUpdatedAt = (updatedAt: string): FilmStateResponse => ({
      ...filmState,
      scene_previews: [
        {
          scene_id: "SC01",
          filename: "preview_SC01.mp4",
          rel_path: "04_FINAL/preview_SC01.mp4",
          media_url: "",
          size_bytes: 123456,
          updated_at: updatedAt,
        },
      ],
    });

    const { container, rerender } = render(
      <FilmPlayerSection
        projectId={episodeDetail.project_id}
        episodeId={episodeDetail.episode_id}
        episodeDetail={episodeDetail}
        filmState={makeFilmWithUpdatedAt("2026-04-01T10:00:00Z")}
        isFixture={false}
        canStreamCompanion={true}
      />,
    );

    const video = await waitFor(() => {
      const el = container.querySelector("video");
      expect(el).not.toBeNull();
      return el as HTMLVideoElement;
    });

    fireEvent.error(video);

    expect(
      screen.getByText(
        "Impossible de charger cette vidéo depuis le poste local. Relancez l'aperçu ou vérifiez le fichier.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Flux vidéo disponible lorsque le poste local est connecté/i),
    ).not.toBeInTheDocument();

    rerender(
      <FilmPlayerSection
        projectId={episodeDetail.project_id}
        episodeId={episodeDetail.episode_id}
        episodeDetail={episodeDetail}
        filmState={makeFilmWithUpdatedAt("2026-04-01T10:05:00Z")}
        isFixture={false}
        canStreamCompanion={true}
      />,
    );

    await waitFor(() => {
      expect(container.querySelector("video")).not.toBeNull();
    });
    expect(
      screen.queryByText(/Impossible de charger cette vidéo depuis le poste local/i),
    ).not.toBeInTheDocument();
  });
});
