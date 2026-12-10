import * as Tabs from "@radix-ui/react-tabs";
import { AlertTriangle, BookOpen, CheckCircle2, Copy, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { AsyncStateView } from "../components/AsyncStateView";
import { DraftUniverseWorkspace } from "../components/histoire/DraftUniverseWorkspace";
import { EpisodeReferencesPanel } from "../components/histoire/EpisodeReferencesPanel";
import {
  GeneratedReportsAccordion,
  StoryDocumentsPanel,
} from "../components/histoire/StoryDocumentsPanel";
import { VoiceTestPanel } from "../components/histoire/VoiceTestPanel";
import { useStudioStore } from "../hooks/useStudioStore";

function mirrorStatusBadge(status: string): { label: string; style: string } {
  switch (status) {
    case "SYNCED":
      return { label: "Miroir Drive synchronisé", style: "bg-[#34D399] text-[#121212]" };
    case "DRIFT":
      return { label: "Écart Hub / Drive détecté", style: "bg-[#F59E0B] text-[#121212]" };
    case "MISSING":
      return { label: "Miroir Drive manquant", style: "bg-[#FB7185] text-[#121212]" };
    default:
      return { label: "Synchronisation non vérifiée", style: "bg-[#24242A] text-[#A3A3AD]" };
  }
}

export function HistoirePage() {
  const {
    connectionState,
    selectedProject,
    episodesMeta,
    episodeDetail,
    bible,
    draftUniverse,
    validatedDraftBanner,
    dismissValidatedDraftBanner,
    setSettingsOpen,
  } = useStudioStore();

  const [keeperCopied, setKeeperCopied] = useState(false);

  const isReadOnly = connectionState !== "connected_pc";

  if (!selectedProject) {
    return (
      <AsyncStateView
        state="empty"
        title="Aucun projet sélectionné"
        description="Choisissez un projet ou connectez Google Drive dans Paramètres."
        actionLabel="Ouvrir Paramètres"
        onAction={() => setSettingsOpen(true)}
      />
    );
  }

  if (selectedProject.is_draft) {
    return (
      <DraftUniverseWorkspace
        project={selectedProject}
        draft={draftUniverse}
        readOnly={isReadOnly}
      />
    );
  }

  const syncInfo = bible ? mirrorStatusBadge(bible.mirror_sync.status) : null;
  const castingEntries = bible ? Object.entries(bible.casting_voix) : [];

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-5 p-4 pb-20 md:p-6">
      {validatedDraftBanner && (
        <section
          role="status"
          aria-label="Univers validé pour la production"
          className="flex flex-col gap-3 rounded-xl border border-[#34D399] bg-[#13221D] p-4 text-sm text-[#F2F2F2]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#34D399]" aria-hidden="true" />
              <div>
                <p className="font-bold">
                  Univers « {validatedDraftBanner.project.display_name} » validé pour la production
                </p>
                <p className="mt-1 text-xs text-[#A3A3AD]">
                  Le dossier de production et le lot initial sont prêts. Copiez la consigne ci-dessous
                  pour que le gardien de la Bible officialise la Bible dans Antigravity.
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Fermer l'avis de validation"
              onClick={dismissValidatedDraftBanner}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-[#2C2C34] bg-[#121212] text-[#F2F2F2] md:h-8 md:w-8 md:min-h-0 md:min-w-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
                  void navigator.clipboard
                    .writeText(validatedDraftBanner.relay_prompt)
                    .catch(() => {});
                }
                setKeeperCopied(true);
              }}
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md bg-[#34D399] px-3.5 text-xs font-bold text-[#121212] hover:opacity-90 md:h-9 md:min-h-0 md:min-w-0"
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
              <span>
                {keeperCopied
                  ? "Consigne copiée"
                  : "Copier la consigne pour le gardien de la Bible"}
              </span>
            </button>
          </div>
        </section>
      )}

      {episodesMeta?.orphan_lock && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[#FB7185] bg-[#24171B] p-4 text-sm text-[#F2F2F2]"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#FB7185]" aria-hidden="true" />
          <div>
            <p className="font-bold">Verrou orphelin détecté sur ce projet</p>
            <p className="mt-1 text-xs text-[#A3A3AD]">
              Le dossier d'épisode verrouillé ({episodesMeta.orphan_lock_episode_dir}) est
              introuvable sur le poste local.
            </p>
          </div>
        </div>
      )}

      <section className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2C2C34] pb-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-[#F59E0B]" aria-hidden="true" />
            <div>
              <h1 className="text-lg font-bold text-[#F2F2F2]">
                Mémoire de l'univers (lecture seule)
              </h1>
              <p className="text-xs text-[#A3A3AD]">
                {selectedProject.display_name} · Format {selectedProject.default_ratio}
              </p>
            </div>
          </div>

          {syncInfo && (
            <span
              className={`inline-flex h-7 items-center rounded-full px-3 text-xs font-bold ${syncInfo.style}`}
            >
              {syncInfo.label}
            </span>
          )}
        </div>

        {!bible || !bible.bible_exists ? (
          <p className="mt-4 text-sm text-[#A3A3AD]">
            Aucune Bible canonique reliée ou détectée pour ce projet.
          </p>
        ) : (
          <Tabs.Root defaultValue="univers" className="mt-4">
            <Tabs.List
              aria-label="Sections de la mémoire de l'univers"
              className="flex flex-wrap gap-1.5 border-b border-[#2C2C34] pb-3"
            >
              <Tabs.Trigger
                value="univers"
                className="min-h-[44px] min-w-[44px] rounded-md border border-[#2C2C34] bg-[#121212] px-3 text-xs font-semibold text-[#A3A3AD] data-[state=active]:border-[#F59E0B] data-[state=active]:bg-[#F59E0B] data-[state=active]:font-bold data-[state=active]:text-[#121212] md:h-8 md:min-h-0 md:min-w-0"
              >
                Résumé &amp; règles ({bible.univers_docs.length})
              </Tabs.Trigger>
              <Tabs.Trigger
                value="entites"
                className="min-h-[44px] min-w-[44px] rounded-md border border-[#2C2C34] bg-[#121212] px-3 text-xs font-semibold text-[#A3A3AD] data-[state=active]:border-[#F59E0B] data-[state=active]:bg-[#F59E0B] data-[state=active]:font-bold data-[state=active]:text-[#121212] md:h-8 md:min-h-0 md:min-w-0"
              >
                Personnages &amp; lieux ({bible.characters.length + bible.locations.length})
              </Tabs.Trigger>
              <Tabs.Trigger
                value="casting"
                className="min-h-[44px] min-w-[44px] rounded-md border border-[#2C2C34] bg-[#121212] px-3 text-xs font-semibold text-[#A3A3AD] data-[state=active]:border-[#F59E0B] data-[state=active]:bg-[#F59E0B] data-[state=active]:font-bold data-[state=active]:text-[#121212] md:h-8 md:min-h-0 md:min-w-0"
              >
                Casting vocal ({castingEntries.length})
              </Tabs.Trigger>
              <Tabs.Trigger
                value="episodes"
                className="min-h-[44px] min-w-[44px] rounded-md border border-[#2C2C34] bg-[#121212] px-3 text-xs font-semibold text-[#A3A3AD] data-[state=active]:border-[#F59E0B] data-[state=active]:bg-[#F59E0B] data-[state=active]:font-bold data-[state=active]:text-[#121212] md:h-8 md:min-h-0 md:min-w-0"
              >
                Épisodes publiés ({bible.episodes_index.length})
              </Tabs.Trigger>
            </Tabs.List>

            <Tabs.Content value="univers" className="pt-4">
              {bible.univers_docs.length === 0 ? (
                <p className="text-sm text-[#A3A3AD]">
                  Consultez les textes complets depuis votre poste local connecté.
                </p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {bible.univers_docs.map((doc) => (
                    <article
                      key={doc.rel_path}
                      className="rounded-lg border border-[#2C2C34] bg-[#121212] p-4"
                    >
                      <h2 className="text-sm font-bold text-[#F2F2F2]">{doc.filename}</h2>
                      <p className="mt-2 whitespace-pre-line text-xs text-[#A3A3AD]">
                        {doc.preview ?? "Aperçu indisponible."}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </Tabs.Content>

            <Tabs.Content value="entites" className="pt-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-[#2C2C34] bg-[#121212] p-4">
                  <h2 className="text-sm font-bold text-[#F2F2F2]">Personnages</h2>
                  {bible.characters.length === 0 ? (
                    <p className="mt-2 text-xs text-[#949494]">Aucun personnage indexé.</p>
                  ) : (
                    <ul className="mt-2 flex flex-col gap-1.5 text-xs text-[#A3A3AD]">
                      {bible.characters.map((ch) => (
                        <li
                          key={ch.id}
                          className="rounded bg-[#1B1B20] px-2.5 py-1.5 text-[#F2F2F2]"
                        >
                          {ch.id}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-lg border border-[#2C2C34] bg-[#121212] p-4">
                  <h2 className="text-sm font-bold text-[#F2F2F2]">Lieux &amp; décors</h2>
                  {bible.locations.length === 0 ? (
                    <p className="mt-2 text-xs text-[#949494]">Aucun lieu indexé.</p>
                  ) : (
                    <ul className="mt-2 flex flex-col gap-1.5 text-xs text-[#A3A3AD]">
                      {bible.locations.map((loc) => (
                        <li
                          key={loc.id}
                          className="rounded bg-[#1B1B20] px-2.5 py-1.5 text-[#F2F2F2]"
                        >
                          {loc.id}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </Tabs.Content>

            <Tabs.Content value="casting" className="pt-4">
              {castingEntries.length === 0 ? (
                <p className="text-sm text-[#A3A3AD]">Aucune voix configurée dans la Bible.</p>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {castingEntries.map(([key, val]) => {
                    const info =
                      typeof val === "object" && val !== null
                        ? (val as Record<string, unknown>)
                        : {};
                    const voiceName = String(info.nom_voix ?? info.voice_id ?? "Voix assignée");
                    const genre = info.genre ? ` · ${String(info.genre)}` : "";
                    return (
                      <div
                        key={key}
                        className="rounded-lg border border-[#2C2C34] bg-[#121212] p-3 text-xs"
                      >
                        <p className="font-bold text-[#F2F2F2]">
                          {key.replace("REF_PERSO_", "")}
                        </p>
                        <p className="mt-1 text-[#A3A3AD]">
                          {voiceName}
                          {genre}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </Tabs.Content>

            <Tabs.Content value="episodes" className="pt-4">
              {bible.episodes_index.length === 0 ? (
                <p className="text-sm text-[#A3A3AD]">Aucun épisode répertorié dans la Bible.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {bible.episodes_index.map((item, idx) => (
                    <li
                      key={`${String(item.id ?? idx)}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-bold text-[#F2F2F2]">
                        {String(item.titre ?? item.id ?? `Épisode ${idx + 1}`)}
                      </span>
                      <span className="rounded-full bg-[#24242A] px-2.5 py-0.5 font-semibold text-[#34D399]">
                        {String(item.statut ?? "Répertorié")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Tabs.Content>
          </Tabs.Root>
        )}
      </section>

      {!episodeDetail ? (
        <section className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5">
          <h2 className="text-base font-bold text-[#F2F2F2]">Aucun épisode actif</h2>
          <p className="mt-1 text-xs text-[#A3A3AD]">
            Créez votre premier épisode depuis le bouton « + Nouvel épisode » dans le bandeau
            supérieur pour commencer l'écriture et les références visuelles.
          </p>
        </section>
      ) : (
        <>
          {episodeDetail.local_media_missing && (
            <div
              role="status"
              className="rounded-lg border border-[#38BDF8] bg-[#121212] p-3 text-xs text-[#F2F2F2]"
            >
              Cet épisode est archivé en mémoire : ses fichiers vidéo locaux ont été retirés du
              disque.
            </div>
          )}

          {episodeDetail.is_legacy_without_bible_draft && (
            <div className="flex items-center gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] p-3 text-xs text-[#A3A3AD]">
              <Sparkles className="h-4 w-4 shrink-0 text-[#F59E0B]" aria-hidden="true" />
              <span>
                Épisode historique prêt à être consulté : le dossier de clôture sera préparé
                automatiquement si nécessaire.
              </span>
            </div>
          )}

          <StoryDocumentsPanel readOnly={isReadOnly} />
          <EpisodeReferencesPanel readOnly={isReadOnly} />
          <VoiceTestPanel readOnly={isReadOnly} />
          <GeneratedReportsAccordion />
        </>
      )}
    </div>
  );
}
