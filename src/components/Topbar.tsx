import * as Tooltip from "@radix-ui/react-tooltip";
import { Clapperboard, Plus, Settings } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { NavLink } from "react-router-dom";
import { useStudioStore } from "../hooks/useStudioStore";

const NewProjectDialog = lazy(() =>
  import("./ProjectEpisodeModals").then((m) => ({ default: m.NewProjectDialog })),
);
const NewEpisodeDialog = lazy(() =>
  import("./ProjectEpisodeModals").then((m) => ({ default: m.NewEpisodeDialog })),
);

function formatTimestamp(iso: string | null): string {
  if (!iso) {
    return "à l'instant";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getEpisodePillStyle(status: string): string {
  if (status.startsWith("Publié")) {
    return "bg-[#34D399] text-[#121212]";
  }
  if (status.startsWith("Terminé")) {
    return "bg-[#A78BFA] text-[#121212]";
  }
  if (status.includes("archivé")) {
    return "bg-[#24242A] text-[#F2F2F2] border border-[#7A7A7A]";
  }
  return "bg-[#F59E0B] text-[#121212]";
}

export function Topbar() {
  const {
    connectionState,
    projects,
    showArchivedProjects,
    selectedProjectId,
    selectedProject,
    episodes,
    selectedEpisodeId,
    episodeDetail,
    driveSnapshotAt,
    isSettingsOpen,
    setSettingsOpen,
    selectProject,
    selectEpisode,
    retryLocalConnection,
  } = useStudioStore();

  const [isNewProjectOpen, setNewProjectOpen] = useState(false);
  const [isNewEpisodeOpen, setNewEpisodeOpen] = useState(false);

  const visibleProjects = projects.filter(
    (p) => showArchivedProjects || !p.archived || p.project_id === selectedProjectId,
  );
  const formatProjectOptionLabel = (project: (typeof visibleProjects)[number]): string =>
    `${project.display_name}${project.is_draft ? " (En préparation)" : project.archived ? " (Archivé)" : ""}`;
  const selectedProjectTitle = selectedProject
    ? formatProjectOptionLabel(selectedProject)
    : undefined;
  const seenEpisodeIds = new Set<string>();
  const uniqueEpisodes = episodes.filter((ep) => {
    if (seenEpisodeIds.has(ep.episode_id)) {
      return false;
    }
    seenEpisodeIds.add(ep.episode_id);
    return true;
  });
  const canWrite = connectionState === "connected_pc";
  const canCreateEpisode = canWrite && Boolean(selectedProject && !selectedProject.is_draft);

  const currentEpisodeSummary = uniqueEpisodes.find(
    (e) => e.episode_id === selectedEpisodeId,
  );
  const episodeStatus =
    episodeDetail?.episode_status ??
    currentEpisodeSummary?.episode_status ??
    "En cours";

  const workshops = [
    { to: "/histoire", label: "Histoire" },
    { to: "/montage", label: "Montage" },
    { to: "/film", label: "Film final" },
  ];

  return (
    <>
      <header
        role="banner"
        className="flex min-h-[48px] min-w-0 max-w-full flex-wrap items-center justify-between gap-2 border-b border-[#2C2C34] bg-[#121212] px-3 py-1.5"
      >
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 border-r border-[#2C2C34] pr-3">
            <Clapperboard className="h-5 w-5 text-[#F59E0B]" aria-hidden="true" />
            <span className="text-sm font-bold tracking-wide text-[#F2F2F2]">
              Studio Vidéo
            </span>
          </div>

          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5">
            <label className="sr-only" htmlFor="project-select">
              Projet actif
            </label>
            <select
              id="project-select"
              aria-label="Projet actif"
              title={selectedProjectTitle}
              value={selectedProjectId}
              onChange={(e) => selectProject(e.target.value)}
              className="min-h-[44px] min-w-[44px] max-w-[300px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 text-xs font-medium text-[#F2F2F2] sm:max-w-[360px] md:h-8 md:min-h-0 md:min-w-0"
            >
              {visibleProjects.length === 0 && <option value="">Aucun projet</option>}
              {visibleProjects.map((p) => {
                const optionLabel = formatProjectOptionLabel(p);
                return (
                  <option key={p.project_id} value={p.project_id} title={optionLabel}>
                    {optionLabel}
                  </option>
                );
              })}
            </select>

            {canWrite && (
              <button
                type="button"
                onClick={() => setNewProjectOpen(true)}
                aria-label="Créer ou relier un projet"
                className="touch-target inline-flex min-h-[44px] min-w-[44px] items-center gap-1 rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 text-xs font-bold text-[#F2F2F2] hover:border-[#F59E0B] hover:bg-[#24242A] md:h-8 md:min-h-0 md:min-w-0"
              >
                <Plus className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                <span>Projet</span>
              </button>
            )}

            <span aria-hidden="true" className="text-sm font-bold text-[#949494]">
              ›
            </span>

            <label className="sr-only" htmlFor="episode-select">
              Épisode actif
            </label>
            <select
              id="episode-select"
              aria-label="Épisode actif"
              value={selectedEpisodeId}
              disabled={uniqueEpisodes.length === 0}
              onChange={(e) => selectEpisode(e.target.value)}
              className="min-h-[44px] min-w-[44px] max-w-full rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 text-xs font-medium text-[#F2F2F2] disabled:opacity-50 sm:max-w-[240px] md:h-8 md:min-h-0 md:min-w-0"
            >
              {uniqueEpisodes.length === 0 && <option value="">Aucun épisode</option>}
              {uniqueEpisodes.map((ep) => (
                <option key={ep.episode_id} value={ep.episode_id}>
                  {ep.title}
                </option>
              ))}
            </select>

            {canCreateEpisode && (
              <button
                type="button"
                onClick={() => setNewEpisodeOpen(true)}
                aria-label="Créer un nouvel épisode"
                className="touch-target inline-flex min-h-[44px] min-w-[44px] items-center gap-1 rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 text-xs font-bold text-[#F2F2F2] hover:border-[#F59E0B] hover:bg-[#24242A] md:h-8 md:min-h-0 md:min-w-0"
              >
                <Plus className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                <span>Nouvel épisode</span>
              </button>
            )}

            {uniqueEpisodes.length > 0 && (
              <span
                className={`inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-bold ${getEpisodePillStyle(episodeStatus)}`}
              >
                {episodeStatus}
              </span>
            )}
          </div>
        </div>

        <nav
          aria-label="Ateliers créatifs"
          className="hidden items-center gap-1 rounded-lg border border-[#2C2C34] bg-[#0B0B0D] p-1 md:flex"
        >
          {workshops.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `inline-flex h-7 items-center rounded-md px-3 text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-[#F59E0B] font-bold text-[#121212]"
                    : "text-[#A3A3AD] hover:bg-[#24242A] hover:text-[#F2F2F2]"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          {connectionState === "connected_pc" && (
            <Tooltip.Provider delayDuration={250}>
              <Tooltip.Root>
                <Tooltip.Trigger asChild>
                  <span
                    tabIndex={0}
                    role="status"
                    aria-label="État de liaison : Connecté au PC"
                    className="inline-flex min-h-[44px] min-w-[44px] cursor-default items-center gap-2 rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 text-xs font-semibold text-[#F2F2F2] md:h-8 md:min-h-0 md:min-w-0"
                  >
                    <span
                      className="h-2 w-2 rounded-full bg-[#34D399]"
                      aria-hidden="true"
                    />
                    <span>Connecté au PC</span>
                  </span>
                </Tooltip.Trigger>
                <Tooltip.Portal>
                  <Tooltip.Content
                    sideOffset={6}
                    className="z-50 max-w-xs rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-3 py-2 text-xs text-[#F2F2F2] shadow-lg"
                  >
                    Liaison directe active avec votre ordinateur pour lire les médias et contrôler le matériel.
                  </Tooltip.Content>
                </Tooltip.Portal>
              </Tooltip.Root>
            </Tooltip.Provider>
          )}

          {connectionState === "lna_permission_required" && (
            <button
              type="button"
              onClick={() => void retryLocalConnection()}
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-md border border-[#FB7185] bg-[#1B1B20] px-2.5 text-xs font-bold text-[#F2F2F2] hover:bg-[#24242A] md:h-8 md:min-h-0 md:min-w-0"
            >
              <span
                className="h-2 w-2 rounded-full bg-[#FB7185]"
                aria-hidden="true"
              />
              <span>Autorisation navigateur requise</span>
            </button>
          )}

          {connectionState === "consultation_drive" && (
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-md border border-[#38BDF8] bg-[#1B1B20] px-2.5 text-xs font-bold text-[#F2F2F2] hover:bg-[#24242A] md:h-8 md:min-h-0 md:min-w-0"
            >
              <span
                className="h-2 w-2 rounded-full bg-[#38BDF8]"
                aria-hidden="true"
              />
              <span>Mode Consultation</span>
            </button>
          )}

          <button
            type="button"
            aria-label="Paramètres"
            aria-expanded={isSettingsOpen}
            aria-controls="settings-drawer"
            onClick={() => setSettingsOpen(true)}
            className="touch-target inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 text-xs font-semibold text-[#F2F2F2] hover:bg-[#24242A] md:h-8 md:min-h-0 md:min-w-0"
          >
            <Settings className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Paramètres</span>
          </button>
        </div>
      </header>

      {connectionState === "consultation_drive" && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 bg-[#38BDF8] px-4 py-1.5 text-xs font-bold text-[#121212]"
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#121212]" aria-hidden="true" />
          <span>
            Mode consultation (Mobile / PC éteint) — Lecture seule · Dernière mise à jour{" "}
            {formatTimestamp(driveSnapshotAt)}
          </span>
        </div>
      )}

      <nav
        aria-label="Navigation mobile des ateliers"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#2C2C34] bg-[#121212] px-2 py-1 md:hidden"
      >
        {workshops.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `touch-target inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md px-3 text-xs font-bold ${
                isActive
                  ? "bg-[#F59E0B] text-[#121212]"
                  : "text-[#A3A3AD] hover:bg-[#24242A] hover:text-[#F2F2F2]"
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      {isNewProjectOpen && (
        <Suspense fallback={null}>
          <NewProjectDialog open={isNewProjectOpen} onOpenChange={setNewProjectOpen} />
        </Suspense>
      )}
      {isNewEpisodeOpen && (
        <Suspense fallback={null}>
          <NewEpisodeDialog open={isNewEpisodeOpen} onOpenChange={setNewEpisodeOpen} />
        </Suspense>
      )}
    </>
  );
}
