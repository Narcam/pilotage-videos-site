import * as Dialog from "@radix-ui/react-dialog";
import * as Tabs from "@radix-ui/react-tabs";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Copy,
  Eye,
  Maximize2,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { AsyncStateView } from "../components/AsyncStateView";
import { DraftUniverseWorkspace } from "../components/histoire/DraftUniverseWorkspace";
import { EpisodeReferencesPanel } from "../components/histoire/EpisodeReferencesPanel";
import { GeneratedReportsAccordion } from "../components/histoire/GeneratedReportsAccordion";
import { InspirationLibraryPanel } from "../components/histoire/InspirationLibraryPanel";
import { formatReadableRefLabel } from "../components/histoire/refFormatters";
import { StoryDocumentsPanel } from "../components/histoire/StoryDocumentsPanel";
import { VoiceTestPanel } from "../components/histoire/VoiceTestPanel";
import { ImageLightboxDialog } from "../components/ui/ImageLightboxDialog";
import type { DefaultFabricationMode, EpisodeReference } from "../contracts/companionSchemas";
import { useStudioStore } from "../hooks/useStudioStore";
import { resolveCompanionMediaUrl } from "../lib/companionClient";

type EntityRefKind = "PERSO" | "DECOR" | "AUTRE";

interface BibleReaderModalState {
  title: string;
  subtitle: string;
  content: string;
  refId?: string | null;
  mediaUrl?: string | null;
  entityName?: string;
  refType?: EntityRefKind;
}

function entityDisplayName(id: string): string {
  return id.replace(/\s*\(.*$/, "").trim() || id;
}

export function formatBibleReaderContent(raw: string): string {
  const formatLinkText = (rawLabel: string, rawHref: string): string => {
    const label = rawLabel.replace(/`/g, "").trim();
    const href = rawHref.trim();
    if (/casting_voix_officiel\.json/i.test(label) || /casting_voix_officiel\.json/i.test(href)) {
      return "casting vocal officiel";
    }
    const looksTechnical =
      label.startsWith("..") ||
      label.includes("/") ||
      label.includes("\\") ||
      /\.(md|json|png|jpe?g|webp|wav|mp4)$/i.test(label);
    if (label && !looksTechnical) {
      return label;
    }
    const base = (label || href).split(/[\\/]/).pop() ?? "";
    return base
      .replace(/\.(md|json|png|jpe?g|webp|wav|mp4)$/i, "")
      .replace(/_/g, " ")
      .trim();
  };

  return raw
    .replace(/\r\n/g, "\n")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label: string, href: string) =>
      formatLinkText(label, href),
    )
    .replace(/`?casting_voix_officiel\.json`?/gi, "casting vocal officiel")
    .replace(/(?:\.\.\/)+[\w./-]+/g, "")
    .replace(/\b\d{2}_[\w-]+\/[\w./-]+\.(?:md|json|png|jpe?g|webp)\b/gi, "")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/`/g, "")
    .replace(/\*\*/g, "")
    .replace(/\bREF_(?:PERSO|DECOR|AUTRE)_[A-Za-z0-9_]+\b/g, (id) =>
      formatReadableRefLabel(id),
    )
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function resolveBibleEntityVisualBadge(
  entity: {
    id: string;
    ref_id?: string | null;
    image_rel_path?: string | null;
    media_url?: string | null;
  },
  episodeReferences: readonly EpisodeReference[],
): { label: string; className: string } | null {
  if (entity.media_url || entity.image_rel_path) {
    return null;
  }
  const targetName = entityDisplayName(entity.id).toLowerCase();
  const matchedRef = episodeReferences.find((ref) => {
    if (entity.ref_id && ref.ref_id === entity.ref_id) {
      return true;
    }
    return formatReadableRefLabel(ref.ref_id).toLowerCase() === targetName;
  });
  const isValidatedInEpisode = Boolean(
    matchedRef &&
      (matchedRef.validated || matchedRef.versions.some((version) => version.is_validated)),
  );
  if (isValidatedInEpisode) {
    return {
      label: "Prêt dans l'épisode",
      className:
        "shrink-0 rounded-full bg-[#34D399]/15 px-2 py-0.5 text-[10px] font-bold text-[#6EE7B7]",
    };
  }
  return {
    label: "À créer",
    className:
      "shrink-0 rounded-full bg-[#F59E0B]/15 px-2 py-0.5 text-[10px] font-bold text-[#FCD34D]",
  };
}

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
    episodeReferences,
    isFixture,
    bible,
    draftUniverse,
    validatedDraftBanner,
    dismissValidatedDraftBanner,
    updateEpisodeDefaultFabricationModeAction,
    setSettingsOpen,
  } = useStudioStore();

  const [keeperCopied, setKeeperCopied] = useState(false);
  const [isBibleCollapsed, setBibleCollapsed] = useState(false);
  const [activeReaderModal, setActiveReaderModal] = useState<BibleReaderModalState | null>(null);
  const [isBibleLightboxOpen, setBibleLightboxOpen] = useState(false);
  const [highlightedRefId, setHighlightedRefId] = useState<string | null>(null);
  const [refPrefill, setRefPrefill] = useState<{
    refType: EntityRefKind;
    name: string;
    nonce: number;
  } | null>(null);

  useEffect(() => {
    if (!highlightedRefId) {
      return;
    }
    const timer = window.setTimeout(() => {
      setHighlightedRefId(null);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [highlightedRefId]);

  const isReadOnly = connectionState !== "connected_pc";
  const bibleExists =
    episodeDetail?.bible_exists ?? bible?.bible_exists ?? selectedProject?.bible_exists ?? false;
  const isBibleLocked = !bibleExists;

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
  const availableRefIds = new Set(episodeReferences.map((item) => item.ref_id));
  const modalMatchingRefId =
    activeReaderModal?.refId && availableRefIds.has(activeReaderModal.refId)
      ? activeReaderModal.refId
      : null;

  const resolveEntityMedia = (raw: string | null | undefined): string | null => {
    if (!raw) {
      return null;
    }
    const isInline =
      raw.startsWith("data:") || raw.startsWith("blob:") || /^https?:\/\//.test(raw);
    if (isInline) {
      return raw;
    }
    if (isFixture || connectionState !== "connected_pc" || !episodeDetail) {
      return null;
    }
    return resolveCompanionMediaUrl(raw, selectedProject.project_id, episodeDetail.episode_id);
  };

  const handleOpenEntityModal = (
    entity: {
      id: string;
      rel_path?: string | null;
      content?: string | null;
      ref_id?: string | null;
      media_url?: string | null;
    },
    categoryLabel: string,
    refType: EntityRefKind,
  ) => {
    const matchedRef = entity.ref_id
      ? episodeReferences.find((item) => item.ref_id === entity.ref_id)
      : undefined;
    const mediaUrl =
      resolveEntityMedia(entity.media_url) ??
      resolveEntityMedia(matchedRef?.versions[matchedRef.active_index]?.media_url) ??
      resolveEntityMedia(matchedRef?.media_url);
    setActiveReaderModal({
      title: entity.id,
      subtitle: categoryLabel,
      content: entity.content?.trim() || "Fiche détaillée consultable sur le poste local.",
      refId: entity.ref_id ?? null,
      mediaUrl,
      entityName: entityDisplayName(entity.id),
      refType,
    });
  };

  const handleJumpToVisualRef = (refId: string) => {
    setActiveReaderModal(null);
    setHighlightedRefId(refId);
  };

  const handleGenerateVisuals = () => {
    if (!activeReaderModal) {
      return;
    }
    if (modalMatchingRefId) {
      handleJumpToVisualRef(modalMatchingRefId);
      return;
    }
    setRefPrefill({
      refType: activeReaderModal.refType ?? "PERSO",
      name: activeReaderModal.entityName ?? activeReaderModal.title,
      nonce: Date.now(),
    });
    setActiveReaderModal(null);
  };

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

      <section
        aria-label="Mémoire de l'univers (Bible)"
        className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2C2C34] pb-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-[#F59E0B]" aria-hidden="true" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-[#24242A] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#F59E0B]">
                  Bible
                </span>
                <h1 className="text-lg font-bold text-[#F2F2F2]">
                  Mémoire de l'univers (lecture seule)
                </h1>
              </div>
              <p className="text-xs text-[#A3A3AD]">
                {selectedProject.display_name} · Format {selectedProject.default_ratio}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {syncInfo && (
              <span
                className={`inline-flex h-7 items-center rounded-full px-3 text-xs font-bold ${syncInfo.style}`}
              >
                {syncInfo.label}
              </span>
            )}
            <button
              type="button"
              aria-expanded={!isBibleCollapsed}
              aria-controls="bible-memory-content"
              onClick={() => setBibleCollapsed((prev) => !prev)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#24242A] px-3 text-xs font-semibold text-[#F2F2F2] hover:border-[#F59E0B] md:h-8 md:min-h-0 md:min-w-0"
            >
              {isBibleCollapsed ? (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{isBibleCollapsed ? "Déplier" : "Replier"}</span>
            </button>
          </div>
        </div>

        {!isBibleCollapsed && (
          <div id="bible-memory-content">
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
                    Personnages, lieux &amp; éléments (
                    {bible.characters.length + bible.locations.length + bible.elements.length})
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
                      {bible.univers_docs.map((doc) => {
                        const fullText = doc.content ?? doc.preview ?? "Aperçu indisponible.";
                        return (
                          <article
                            key={doc.rel_path}
                            className="flex flex-col gap-2.5 rounded-lg border border-[#2C2C34] bg-[#121212] p-4"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <h2 className="text-sm font-bold text-[#F2F2F2]">{doc.filename}</h2>
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveReaderModal({
                                    title: doc.filename,
                                    subtitle: "Mémoire de l'univers",
                                    content: fullText,
                                    refId: null,
                                  })
                                }
                                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#24242A] px-2.5 text-xs font-semibold text-[#F2F2F2] hover:border-[#F59E0B] md:h-8 md:min-h-0 md:min-w-0"
                              >
                                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Lire en grand</span>
                              </button>
                            </div>
                            <div className="max-h-80 overflow-y-auto rounded-md border border-[#24242A] bg-[#17171B] p-3 text-xs leading-relaxed whitespace-pre-wrap text-[#D4D4DC]">
                              {fullText}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </Tabs.Content>

                <Tabs.Content value="entites" className="pt-4">
                  <div className="grid gap-4 md:grid-cols-3">
                    <div className="rounded-lg border border-[#2C2C34] bg-[#121212] p-4">
                      <h2 className="text-sm font-bold text-[#F2F2F2]">Personnages</h2>
                      {bible.characters.length === 0 ? (
                        <p className="mt-2 text-xs text-[#949494]">Aucun personnage indexé.</p>
                      ) : (
                        <ul className="mt-2 flex flex-col gap-1.5 text-xs text-[#A3A3AD]">
                          {bible.characters.map((ch) => {
                            const visualBadge = resolveBibleEntityVisualBadge(
                              ch,
                              episodeReferences,
                            );
                            return (
                              <li key={ch.id}>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEntityModal(ch, "Personnage", "PERSO")}
                                  className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded border border-[#2C2C34] bg-[#1B1B20] px-3 py-2 text-left font-medium text-[#F2F2F2] hover:border-[#F59E0B] hover:bg-[#24242A] md:min-h-[38px]"
                                >
                                  <span className="min-w-0 flex-1 truncate">{ch.id}</span>
                                  {visualBadge && (
                                    <span className={visualBadge.className}>
                                      {visualBadge.label}
                                    </span>
                                  )}
                                  <span className="shrink-0 text-[11px] font-semibold text-[#F59E0B]">
                                    Lire la fiche
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>

                    <div className="rounded-lg border border-[#2C2C34] bg-[#121212] p-4">
                      <h2 className="text-sm font-bold text-[#F2F2F2]">Lieux &amp; décors</h2>
                      {bible.locations.length === 0 ? (
                        <p className="mt-2 text-xs text-[#949494]">Aucun lieu indexé.</p>
                      ) : (
                        <ul className="mt-2 flex flex-col gap-1.5 text-xs text-[#A3A3AD]">
                          {bible.locations.map((loc) => {
                            const visualBadge = resolveBibleEntityVisualBadge(
                              loc,
                              episodeReferences,
                            );
                            return (
                              <li key={loc.id}>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEntityModal(loc, "Décor", "DECOR")}
                                  className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded border border-[#2C2C34] bg-[#1B1B20] px-3 py-2 text-left font-medium text-[#F2F2F2] hover:border-[#F59E0B] hover:bg-[#24242A] md:min-h-[38px]"
                                >
                                  <span className="min-w-0 flex-1 truncate">{loc.id}</span>
                                  {visualBadge && (
                                    <span className={visualBadge.className}>
                                      {visualBadge.label}
                                    </span>
                                  )}
                                  <span className="shrink-0 text-[11px] font-semibold text-[#F59E0B]">
                                    Lire la fiche
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>

                    <div className="rounded-lg border border-[#2C2C34] bg-[#121212] p-4">
                      <h2 className="text-sm font-bold text-[#F2F2F2]">
                        Autres éléments (objets, animaux…)
                      </h2>
                      {bible.elements.length === 0 ? (
                        <p className="mt-2 text-xs text-[#A3A3AD]">
                          Aucun autre élément répertorié dans l'univers pour le moment. Les objets
                          ou animaux récurrents apparaîtront ici dès leur ajout à la Bible.
                        </p>
                      ) : (
                        <ul className="mt-2 flex flex-col gap-1.5 text-xs text-[#A3A3AD]">
                          {bible.elements.map((elem) => {
                            const visualBadge = resolveBibleEntityVisualBadge(
                              elem,
                              episodeReferences,
                            );
                            return (
                              <li key={elem.ref_id ?? elem.id}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenEntityModal(elem, "Élément", "AUTRE")
                                  }
                                  className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded border border-[#2C2C34] bg-[#1B1B20] px-3 py-2 text-left font-medium text-[#F2F2F2] hover:border-[#F59E0B] hover:bg-[#24242A] md:min-h-[38px]"
                                >
                                  <span className="min-w-0 flex-1 truncate">{elem.id}</span>
                                  {visualBadge && (
                                    <span className={visualBadge.className}>
                                      {visualBadge.label}
                                    </span>
                                  )}
                                  <span className="shrink-0 text-[11px] font-semibold text-[#F59E0B]">
                                    Lire la fiche
                                  </span>
                                </button>
                              </li>
                            );
                          })}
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
                              {formatReadableRefLabel(key)}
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
          </div>
        )}
      </section>

      <div
        role="separator"
        aria-label="Séparation entre la Bible et l'épisode en cours"
        className="flex items-center gap-3 pt-1"
      >
        <div className="h-px flex-1 bg-[#2C2C34]" />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2C2C34] bg-[#1B1B20] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#38BDF8]">
          <Clapperboard className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Épisode en cours</span>
        </span>
        <div className="h-px flex-1 bg-[#2C2C34]" />
      </div>

      {!episodeDetail ? (
        <section className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5">
          <h2 className="text-base font-bold text-[#F2F2F2]">Aucun épisode actif</h2>
          <p className="mt-1 text-xs text-[#A3A3AD]">
            Créez votre premier épisode depuis le bouton « + Nouvel épisode » dans le bandeau
            supérieur pour commencer l'écriture et les références visuelles.
          </p>
        </section>
      ) : (
        <section aria-label="Épisode en cours" className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#2C2C34] bg-[#16161B] px-5 py-3.5">
            <div>
              <p className="text-sm font-bold text-[#F2F2F2]">{episodeDetail.title}</p>
              <p className="text-xs text-[#A3A3AD]">
                Documents créatifs, références visuelles et casting vocal de cet épisode
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!isReadOnly && (
                <label
                  htmlFor="histoire-episode-fabrication-mode"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#2C2C34] bg-[#1B1B20] px-2.5 text-xs text-[#A3A3AD] md:h-9 md:min-h-0"
                >
                  <span className="shrink-0 font-semibold">Fabrication :</span>
                  <select
                    id="histoire-episode-fabrication-mode"
                    aria-label="Mode de fabrication de l'épisode"
                    value={episodeDetail.default_fabrication_mode ?? "__inherit__"}
                    onChange={(e) => {
                      const val = e.target.value;
                      const nextMode: DefaultFabricationMode | null =
                        val === "__inherit__" ? null : (val as DefaultFabricationMode);
                      void updateEpisodeDefaultFabricationModeAction(nextMode);
                    }}
                    className="bg-transparent text-xs font-semibold text-[#F2F2F2] focus:outline-none"
                  >
                    <option value="__inherit__" className="bg-[#1B1B20]">
                      Hériter du projet
                    </option>
                    <option value="ANIMATION_FLOW" className="bg-[#1B1B20]">
                      Animation Google Flow
                    </option>
                    <option value="KEN_BURNS_2D" className="bg-[#1B1B20]">
                      Image animée (Ken Burns)
                    </option>
                    <option value="SCENE_COMPLETE_IA" className="bg-[#1B1B20]">
                      Scène complète (IA native)
                    </option>
                  </select>
                </label>
              )}
              <span className="rounded-full bg-[#24242A] px-3 py-1 text-xs font-semibold text-[#38BDF8]">
                {episodeDetail.episode_status}
              </span>
            </div>
          </div>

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

          {isBibleLocked && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-[#F59E0B] bg-[#241E12] p-4 text-xs text-[#F2F2F2]"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" aria-hidden="true" />
              <div>
                <p className="font-bold text-[#F59E0B]">
                  Bible canonique absente : actions génératives verrouillées
                </p>
                <p className="mt-1 text-[#A3A3AD]">
                  L&apos;édition brouillon des 4 documents créatifs reste ouverte. Officialisez
                  d&apos;abord la Bible dans Antigravity via le bandeau @ag-bible-keeper pour
                  débloquer le découpage IA, la traduction visuelle, les éléments visuels et le
                  casting vocal.
                </p>
              </div>
            </div>
          )}

          <StoryDocumentsPanel readOnly={isReadOnly} bibleLocked={isBibleLocked} />
          <InspirationLibraryPanel readOnly={isReadOnly} />
          <EpisodeReferencesPanel
            readOnly={isReadOnly}
            bibleLocked={isBibleLocked}
            highlightedRefId={highlightedRefId}
            prefill={refPrefill}
          />
          <VoiceTestPanel readOnly={isReadOnly} bibleLocked={isBibleLocked} />
          <GeneratedReportsAccordion />
        </section>
      )}

      <Dialog.Root
        open={Boolean(activeReaderModal)}
        onOpenChange={(open) => {
          if (!open) {
            setBibleLightboxOpen(false);
            setActiveReaderModal(null);
          }
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/75" />
          <Dialog.Content
            aria-describedby="bible-reader-subtitle"
            className="fixed top-1/2 left-1/2 z-50 flex w-[calc(100vw-24px)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5 text-[#F2F2F2] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#2C2C34] pb-3">
              <div className="min-w-0">
                <Dialog.Title className="text-base font-bold text-[#F2F2F2]">
                  {activeReaderModal?.title}
                </Dialog.Title>
                <Dialog.Description
                  id="bible-reader-subtitle"
                  className="mt-0.5 truncate text-xs text-[#A3A3AD]"
                >
                  {activeReaderModal?.subtitle}
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Fermer la fiche de la Bible"
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-[#7A7A7A] bg-[#24242A] text-[#F2F2F2] md:h-8 md:w-8 md:min-h-0 md:min-w-0"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>

            <div className="max-h-[70vh] overflow-y-auto rounded-lg border border-[#2C2C34] bg-[#121212] p-4 text-sm leading-relaxed text-[#F2F2F2]">
              {activeReaderModal?.mediaUrl && (
                <button
                  type="button"
                  aria-label={`Agrandir l'image de ${activeReaderModal.entityName ?? activeReaderModal.title}`}
                  onClick={() => setBibleLightboxOpen(true)}
                  className="group relative mx-auto mb-4 block w-full overflow-hidden rounded-md border border-[#2C2C34] bg-[#0B0B0D] transition-colors hover:border-[#F59E0B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                >
                  <img
                    src={activeReaderModal.mediaUrl}
                    alt={`Visuel canonique de ${activeReaderModal.entityName ?? activeReaderModal.title}`}
                    className="mx-auto block max-h-64 w-full max-w-full object-contain"
                  />
                  <span className="mt-1 inline-flex items-center gap-1 pb-1.5 text-[11px] font-semibold text-[#F59E0B]">
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Agrandir l'image</span>
                  </span>
                </button>
              )}
              <div className="whitespace-pre-wrap">
                {activeReaderModal ? formatBibleReaderContent(activeReaderModal.content) : ""}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              {!isReadOnly && activeReaderModal?.refType && episodeDetail && (
                <button
                  type="button"
                  onClick={handleGenerateVisuals}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md bg-[#F59E0B] px-3.5 text-xs font-bold text-[#121212] hover:bg-[#FBBF24] md:h-9 md:min-h-0 md:min-w-0"
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  <span>Voir / générer les visuels</span>
                </button>
              )}
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md border border-[#7A7A7A] bg-[#24242A] px-3.5 text-xs font-semibold text-[#F2F2F2] md:h-9 md:min-h-0 md:min-w-0"
                >
                  Fermer
                </button>
              </Dialog.Close>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <ImageLightboxDialog
        open={Boolean(activeReaderModal?.mediaUrl && isBibleLightboxOpen)}
        onOpenChange={setBibleLightboxOpen}
        title={activeReaderModal?.entityName ?? activeReaderModal?.title ?? "Aperçu"}
        subtitle={activeReaderModal?.subtitle}
        items={
          activeReaderModal?.mediaUrl
            ? [
                {
                  src: activeReaderModal.mediaUrl,
                  alt: `Visuel canonique de ${activeReaderModal.entityName ?? activeReaderModal.title}`,
                  label: activeReaderModal.title,
                },
              ]
            : []
        }
      />
    </div>
  );
}
