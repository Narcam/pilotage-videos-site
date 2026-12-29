import {
  AlertTriangle,
  Archive,
  BookOpenCheck,
  CheckCircle2,
  ChevronDown,
  ClipboardCopy,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type {
  CleanupTempResponse,
  CloseWithBibleResponse,
  CloseWithoutBibleResponse,
  ClosureStateResponse,
  ReopenEpisodeResponse,
} from "../../contracts/companionSchemas";
import type {
  CleanupTempPayload,
  CloseWithBiblePayload,
  CloseWithoutBiblePayload,
  ReopenEpisodePayload,
} from "../../lib/companionClient";
import {
  TEMP_CATEGORY_DESCRIPTIONS,
  TEMP_CATEGORY_LABELS,
  TEMP_CATEGORY_ORDER,
  formatBytesFr,
  formatLockStatusFr,
  resolveCanReopen,
  resolveEffectiveLockStatus,
  type TempCategoryKey,
} from "./filmFormatters";
import { formatReadableRefLabel } from "../histoire/refFormatters";

interface FilmClosureSectionProps {
  episodeId: string;
  episodeStatus?: string | null;
  closureState: ClosureStateResponse | null;
  filmLockStatus?: string | null;
  filmLock?: { status?: string | null; episode_id?: string | null } | null;
  projectLock?: { status?: string | null; episode_id?: string | null } | null;
  lastBibleClosureResult: CloseWithBibleResponse | null;
  onCloseWithBible: (
    payload?: CloseWithBiblePayload,
  ) => Promise<CloseWithBibleResponse | null>;
  onCloseWithoutBible: (
    payload?: CloseWithoutBiblePayload,
  ) => Promise<CloseWithoutBibleResponse | null>;
  onCleanupTemp: (
    payload?: CleanupTempPayload,
  ) => Promise<CleanupTempResponse | null>;
  onReopenEpisode: (
    payload?: ReopenEpisodePayload,
  ) => Promise<ReopenEpisodeResponse | null>;
}

export function formatClosureNoteLabel(noteId: string): string {
  const trimmed = noteId.trim();
  if (!trimmed) {
    return "Note d'épisode";
  }
  if (/^REF_(PERSO|DECOR|AUTRE)_/i.test(trimmed)) {
    return formatReadableRefLabel(trimmed);
  }
  const normalized = trimmed
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  if (normalized.includes("casting_voix_officiel")) {
    return "Casting vocal officiel";
  }
  if (normalized.includes("charte_visuelle_officielle")) {
    return "Charte visuelle officielle";
  }
  if (normalized.includes("identite_sonore")) {
    return "Identité sonore";
  }
  if (normalized.includes("resume") || normalized.includes("synthese")) {
    return "Résumé de l'épisode";
  }
  const basename = trimmed.replace(/^.*[/\\]/, "");
  const withoutExt = basename.replace(/\.[a-z0-9]{1,6}$/i, "");
  const cleaned = withoutExt
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) {
    return "Note d'épisode";
  }
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

interface CandidateItem {
  id: string;
  label: string;
  groupLabel: string;
  validated: boolean;
  defaultSelected: boolean;
}

export function FilmClosureSection({
  episodeId,
  episodeStatus,
  closureState,
  filmLockStatus,
  filmLock,
  projectLock,
  lastBibleClosureResult,
  onCloseWithBible,
  onCloseWithoutBible,
  onCleanupTemp,
  onReopenEpisode,
}: FilmClosureSectionProps) {
  const candidates = useMemo<CandidateItem[]>(() => {
    if (!closureState) {
      return [];
    }
    const chars = closureState.candidates.characters.map((c) => ({
      id: c.ref_id,
      label: formatReadableRefLabel(c.ref_id, c.nom_lisible),
      groupLabel: "Personnage",
      validated: c.validated,
      defaultSelected: c.default_selected,
    }));
    const locs = closureState.candidates.locations.map((l) => ({
      id: l.ref_id,
      label: formatReadableRefLabel(l.ref_id, l.nom_lisible),
      groupLabel: "Décor",
      validated: l.validated,
      defaultSelected: l.default_selected,
    }));
    const elems = (closureState.candidates.elements ?? []).map((el) => ({
      id: el.ref_id,
      label: formatReadableRefLabel(el.ref_id, el.nom_lisible),
      groupLabel: "Élément",
      validated: el.validated,
      defaultSelected: el.default_selected,
    }));
    const notes = closureState.candidates.notes.map((n) => ({
      id: n.id,
      label: formatClosureNoteLabel(n.id),
      groupLabel: "Note d'épisode",
      validated: true,
      defaultSelected: n.default_selected,
    }));
    return [...chars, ...locs, ...elems, ...notes];
  }, [closureState]);

  const [selectedCandidateIds, setSelectedCandidateIds] = useState<string[]>([]);
  const [bibleNotes, setBibleNotes] = useState("");
  const [copiedRelay, setCopiedRelay] = useState(false);

  const [confirmWithoutBible, setConfirmWithoutBible] = useState(false);
  const [archiveTrial, setArchiveTrial] = useState(false);

const DEFAULT_TEMP_CATEGORIES: readonly TempCategoryKey[] = [
  "scenes_cache",
  "temp_backups",
];

function getDefaultNonEmptyTempCategories(
  inv: ClosureStateResponse["temp_inventory"] | null | undefined,
): TempCategoryKey[] {
  return DEFAULT_TEMP_CATEGORIES.filter(
    (cat) => (inv?.categories[cat]?.file_count ?? 0) > 0,
  );
}

  const [selectedTempCategories, setSelectedTempCategories] = useState<
    TempCategoryKey[]
  >(() => getDefaultNonEmptyTempCategories(closureState?.temp_inventory));
  const hasUserToggledTempRef = useRef(false);
  const [confirmTrash, setConfirmTrash] = useState(false);
  const [cleanupNotice, setCleanupNotice] = useState<string | null>(null);

  const [confirmReopenPostMerge, setConfirmReopenPostMerge] = useState(false);

  const [busyTask, setBusyTask] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const initialEffectiveStatus =
    closureState?.episode_status ?? episodeStatus ?? "En cours";
  const initialIsInProgress =
    initialEffectiveStatus === "En cours" ||
    initialEffectiveStatus.toUpperCase() === "IN_PROGRESS";
  const [closureExpanded, setClosureExpanded] = useState(!initialIsInProgress);

  useEffect(() => {
    setSelectedCandidateIds(
      candidates.filter((c) => c.defaultSelected).map((c) => c.id),
    );
    setConfirmWithoutBible(false);
    setConfirmTrash(false);
    setConfirmReopenPostMerge(false);
    setCleanupNotice(null);
    setFeedbackMsg(null);
    setErrorMsg(null);
    setCopiedRelay(false);
  }, [episodeId, candidates]);

  useEffect(() => {
    hasUserToggledTempRef.current = false;
    setSelectedTempCategories(
      getDefaultNonEmptyTempCategories(closureState?.temp_inventory),
    );
    const status = closureState?.episode_status ?? episodeStatus ?? "En cours";
    const inProgress =
      status === "En cours" || status.toUpperCase() === "IN_PROGRESS";
    setClosureExpanded(!inProgress);
    // Reset only when switching episode
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [episodeId]);

  useEffect(() => {
    const inv = closureState?.temp_inventory;
    if (!inv) {
      setSelectedTempCategories([]);
      return;
    }
    if (!hasUserToggledTempRef.current) {
      setSelectedTempCategories(getDefaultNonEmptyTempCategories(inv));
      return;
    }
    setSelectedTempCategories((prev) =>
      prev.filter((cat) => (inv.categories[cat]?.file_count ?? 0) > 0),
    );
  }, [closureState?.temp_inventory]);

  const toggleCandidate = (id: string) => {
    setSelectedCandidateIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleTempCategory = (cat: TempCategoryKey) => {
    if ((closureState?.temp_inventory?.categories[cat]?.file_count ?? 0) === 0) {
      return;
    }
    hasUserToggledTempRef.current = true;
    setSelectedTempCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  const handlePrepareBibleLot = async () => {
    setBusyTask("with-bible");
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      await onCloseWithBible({
        selected_ids: selectedCandidateIds,
        notes: bibleNotes.trim() || undefined,
      });
      setFeedbackMsg("Lot préparé et vérifié pour la Bible.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Impossible de préparer le lot pour la Bible.",
      );
    } finally {
      setBusyTask(null);
    }
  };

  const handleCopyRelayPrompt = async () => {
    if (!lastBibleClosureResult?.relay_prompt_fr) {
      return;
    }
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(lastBibleClosureResult.relay_prompt_fr);
      }
      setCopiedRelay(true);
      setTimeout(() => setCopiedRelay(false), 2500);
    } catch {
      setCopiedRelay(true);
    }
  };

  const handleCloseWithoutBible = async () => {
    setBusyTask("without-bible");
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      await onCloseWithoutBible({ archive_trial: archiveTrial });
      setConfirmWithoutBible(false);
      setFeedbackMsg(
        archiveTrial
          ? "Épisode archivé comme essai en veille."
          : "Épisode clôturé sans modification de la Bible.",
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Impossible de clôturer cet épisode.",
      );
    } finally {
      setBusyTask(null);
    }
  };

  const handleCleanupTemp = async () => {
    if (selectedTempCategories.length === 0) {
      return;
    }
    setBusyTask("cleanup");
    setErrorMsg(null);
    setCleanupNotice(null);
    try {
      const res = await onCleanupTemp({ categories: selectedTempCategories });
      setConfirmTrash(false);
      if (res) {
        setCleanupNotice(
          `${res.deleted_count} fichier(s) envoyé(s) dans la Corbeille (${formatBytesFr(res.freed_bytes)} libérés).`,
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Impossible de déplacer les fichiers temporaires dans la Corbeille.",
      );
    } finally {
      setBusyTask(null);
    }
  };

  const handleReopen = async () => {
    setBusyTask("reopen");
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      await onReopenEpisode({ reason: "Réouverture depuis Film final" });
      setConfirmReopenPostMerge(false);
      setFeedbackMsg("Épisode rouvert pour retouches.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Impossible de rouvrir l'épisode.",
      );
    } finally {
      setBusyTask(null);
    }
  };

  const tempInventory = closureState?.temp_inventory;
  const totalSelectedFiles = selectedTempCategories.reduce(
    (sum, cat) => sum + (tempInventory?.categories[cat]?.file_count ?? 0),
    0,
  );
  const totalSelectedBytes = selectedTempCategories.reduce(
    (sum, cat) => sum + (tempInventory?.categories[cat]?.total_bytes ?? 0),
    0,
  );

  const isLockedByOther = Boolean(closureState?.other_episode_locked);
  const effectiveEpisodeStatus = closureState?.episode_status ?? episodeStatus ?? "En cours";
  const isEpisodeInProgress =
    effectiveEpisodeStatus === "En cours" ||
    effectiveEpisodeStatus.toUpperCase() === "IN_PROGRESS";

  useEffect(() => {
    if (!isEpisodeInProgress) {
      setClosureExpanded(true);
    }
  }, [isEpisodeInProgress]);

  const effectiveLockStatus = resolveEffectiveLockStatus({
    closureLockStatus: closureState?.lock_status,
    closureLock: closureState?.lock,
    filmLockStatus,
    filmLock,
    projectLock,
    episodeId,
    episodeStatus: effectiveEpisodeStatus,
  });
  const canReopen = resolveCanReopen(
    closureState?.can_reopen,
    effectiveLockStatus,
    effectiveEpisodeStatus,
  );
  const isPostMergeReopen =
    closureState?.reopen_mode_candidate === "post_merge_technical";

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <article
        aria-label="Clôture de l'épisode"
        className="flex min-w-0 flex-col rounded-xl border border-[#2C2C34] bg-[#1B1B20]"
      >
        <button
          type="button"
          aria-expanded={closureExpanded}
          aria-controls="film-closure-body"
          onClick={() => setClosureExpanded((prev) => !prev)}
          className="flex min-h-[44px] w-full flex-wrap items-center justify-between gap-2 rounded-xl px-5 py-4 text-left hover:bg-[#24242A]/60"
        >
          <div>
            <h2 className="text-base font-bold text-[#F2F2F2]">
              Clôture de l&apos;épisode
            </h2>
            <p className="mt-0.5 text-xs text-[#A3A3AD]">
              Statut :{" "}
              <span className="font-semibold text-[#F2F2F2]">
                {effectiveEpisodeStatus}
              </span>{" "}
              · {formatLockStatusFr(effectiveLockStatus)}
            </p>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#A3A3AD] transition-transform ${
              closureExpanded ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        </button>

        {closureExpanded && (
          <div
            id="film-closure-body"
            className="flex min-w-0 flex-col gap-4 border-t border-[#2C2C34] p-5"
          >

        {isLockedByOther && (
          <p
            role="status"
            className="rounded-lg border border-[#F59E0B] bg-[#121212] p-3 text-xs text-[#F2F2F2]"
          >
            Un autre épisode est actuellement ouvert dans ce projet. Clôturez-le
            avant de modifier la Bible ou de rouvrir celui-ci.
          </p>
        )}

        {feedbackMsg && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-lg border border-[#34D399] bg-[#121212] px-3 py-2 text-xs font-semibold text-[#34D399]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{feedbackMsg}</span>
          </p>
        )}

        {errorMsg && (
          <p
            role="alert"
            className="rounded-lg border border-[#FB7185] bg-[#121212] px-3 py-2 text-xs text-[#FB7185]"
          >
            {errorMsg}
          </p>
        )}

        {/* Issue 1 — Clôturer avec mise à jour de la Bible */}
        <section
          aria-label="Clôturer avec mise à jour de la Bible"
          className="flex flex-col gap-3 rounded-lg border border-[#2C2C34] bg-[#121212] p-4"
        >
          <div className="flex items-center gap-2">
            <BookOpenCheck className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
            <h3 className="text-sm font-bold text-[#F2F2F2]">
              1. Clôturer avec mise à jour de la Bible
            </h3>
          </div>
          <p className="text-xs text-[#A3A3AD]">
            Sélectionnez les éléments validés à transmettre vers la file d&apos;attente
            de la Bible. La Bible officielle reste protégée jusqu&apos;au passage de
            l&apos;agent gardien.
          </p>

          {candidates.length === 0 ? (
            <p className="text-xs text-[#949494]">
              Aucun nouveau personnage, décor, élément ou note détecté sur cet épisode.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {candidates.map((item) => {
                const inputId = `bible-candidate-${item.id}`;
                const checked = selectedCandidateIds.includes(item.id);
                return (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded border border-[#2C2C34] bg-[#1B1B20] px-3 py-2"
                  >
                    <label
                      htmlFor={inputId}
                      className="flex min-h-[44px] flex-1 cursor-pointer items-center gap-2.5 text-xs md:min-h-0"
                    >
                      <input
                        id={inputId}
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCandidate(item.id)}
                        className="h-4 w-4 accent-[#A78BFA]"
                      />
                      <span className="font-semibold text-[#F2F2F2]">
                        {item.label}
                      </span>
                      <span className="text-[#A3A3AD]">· {item.groupLabel}</span>
                    </label>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        item.validated
                          ? "bg-[#34D399]/20 text-[#34D399]"
                          : "bg-[#24242A] text-[#A3A3AD]"
                      }`}
                    >
                      {item.validated ? "Validé" : "À confirmer"}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="bible-closure-notes"
              className="text-xs font-semibold text-[#A3A3AD]"
            >
              Notes complémentaires pour la Bible (facultatif)
            </label>
            <textarea
              id="bible-closure-notes"
              rows={2}
              value={bibleNotes}
              onChange={(e) => setBibleNotes(e.target.value)}
              placeholder="Précisez un nouveau lieu, trait de caractère ou objet récurrent…"
              className="w-full rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-3 py-2 text-xs text-[#F2F2F2] placeholder:text-[#7A7A7A]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busyTask !== null || isLockedByOther}
              onClick={() => void handlePrepareBibleLot()}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-lg bg-[#A78BFA] px-4 py-2 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-45 md:min-h-[38px] md:min-w-0"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Préparer le lot pour la Bible</span>
            </button>
          </div>

          {lastBibleClosureResult && (
            <div
              aria-label="Prompt relais pour @ag-bible-keeper"
              className="mt-1 flex flex-col gap-2.5 rounded-lg border border-[#34D399] bg-[#1B1B20] p-3.5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#34D399]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>
                    Vérification de la Bible réussie ({lastBibleClosureResult.bible_dry_run.errors.length}{" "}
                    erreur)
                  </span>
                </span>
                <span className="text-[11px] text-[#A3A3AD]">
                  Lot : {lastBibleClosureResult.lot_id}
                </span>
              </div>

              <p className="whitespace-pre-wrap rounded border border-[#2C2C34] bg-[#0B0B0D] p-3 text-xs leading-relaxed text-[#F2F2F2]">
                {lastBibleClosureResult.relay_prompt_fr}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyRelayPrompt()}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md bg-[#34D399] px-3 py-1.5 text-xs font-bold text-[#121212] hover:opacity-90 md:min-h-[34px] md:min-w-0"
                >
                  <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {copiedRelay ? "Prompt copié" : "Copier le prompt relais @ag-bible-keeper"}
                  </span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Issue 2 — Clôturer sans modifier la Bible */}
        <section
          aria-label="Clôturer sans modifier la Bible"
          className="flex flex-col gap-3 rounded-lg border border-[#2C2C34] bg-[#121212] p-4"
        >
          <div className="flex items-center gap-2">
            <Archive className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
            <h3 className="text-sm font-bold text-[#F2F2F2]">
              2. Clôturer sans modifier la Bible
            </h3>
          </div>
          <p className="text-xs text-[#A3A3AD]">
            Termine cet épisode et libère le projet sans préparer de mise à jour
            pour la Bible.
          </p>

          {!confirmWithoutBible ? (
            <div>
              <button
                type="button"
                disabled={busyTask !== null || isLockedByOther}
                onClick={() => setConfirmWithoutBible(true)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-lg border border-[#7A7A7A] bg-[#1B1B20] px-4 py-2 text-xs font-bold text-[#F2F2F2] hover:border-[#38BDF8] hover:bg-[#24242A] disabled:opacity-45 md:min-h-[38px] md:min-w-0"
              >
                <span>Clôturer sans modifier la Bible</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3 rounded border border-[#38BDF8]/60 bg-[#1B1B20] p-3 text-xs">
              <label
                htmlFor="archive-trial-checkbox"
                className="flex min-h-[44px] cursor-pointer items-center gap-2 text-[#F2F2F2] md:min-h-0"
              >
                <input
                  id="archive-trial-checkbox"
                  type="checkbox"
                  checked={archiveTrial}
                  onChange={(e) => setArchiveTrial(e.target.checked)}
                  className="h-4 w-4 accent-[#38BDF8]"
                />
                <span>Classer cet épisode comme essai en veille (archivé)</span>
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyTask !== null}
                  onClick={() => void handleCloseWithoutBible()}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md bg-[#38BDF8] px-3 py-1.5 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-45 md:min-h-[34px] md:min-w-0"
                >
                  Confirmer la clôture sans Bible
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmWithoutBible(false)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md border border-[#7A7A7A] px-3 py-1.5 text-xs font-semibold text-[#F2F2F2] hover:bg-[#24242A] md:min-h-[34px] md:min-w-0"
                >
                  Annuler
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Issue 3 — Libérer l'espace temporaire (Corbeille Windows) */}
        <section
          aria-label="Libérer l'espace temporaire"
          className="flex flex-col gap-3 rounded-lg border border-[#2C2C34] bg-[#121212] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trash2 className="h-4 w-4 text-[#FB7185]" aria-hidden="true" />
              <h3 className="text-sm font-bold text-[#F2F2F2]">
                3. Libérer l&apos;espace temporaire (Corbeille Windows)
              </h3>
            </div>
            <span className="text-xs font-semibold text-[#A3A3AD]">
              {tempInventory?.file_count ?? 0} fichier(s) ·{" "}
              {formatBytesFr(tempInventory?.total_bytes ?? 0)}
            </span>
          </div>

          <p className="text-xs text-[#A3A3AD]">
            Les fichiers sélectionnés sont déplacés dans la Corbeille de votre
            ordinateur, jamais supprimés définitivement. Vos films finaux et
            fichiers actifs sont conservés.
          </p>

          <ul className="flex flex-col gap-2">
            {TEMP_CATEGORY_ORDER.map((catKey) => {
              const stats = tempInventory?.categories[catKey] ?? {
                file_count: 0,
                total_bytes: 0,
              };
              const checkboxId = `temp-cat-${catKey}`;
              const isEmpty = stats.file_count === 0;
              const checked = !isEmpty && selectedTempCategories.includes(catKey);
              return (
                <li
                  key={catKey}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded border border-[#2C2C34] bg-[#1B1B20] px-3 py-2 text-xs ${
                    isEmpty ? "opacity-60" : ""
                  }`}
                >
                  <label
                    htmlFor={checkboxId}
                    className={`flex min-h-[44px] flex-1 items-start gap-2.5 md:min-h-0 ${
                      isEmpty ? "cursor-not-allowed" : "cursor-pointer"
                    }`}
                  >
                    <input
                      id={checkboxId}
                      type="checkbox"
                      checked={checked}
                      disabled={isEmpty}
                      onChange={() => toggleTempCategory(catKey)}
                      className="mt-0.5 h-4 w-4 accent-[#FB7185] disabled:cursor-not-allowed"
                    />
                    <span className="flex flex-col">
                      <span className="font-semibold text-[#F2F2F2]">
                        {TEMP_CATEGORY_LABELS[catKey]}
                      </span>
                      <span className="text-[11px] text-[#A3A3AD]">
                        {TEMP_CATEGORY_DESCRIPTIONS[catKey]}
                      </span>
                    </span>
                  </label>
                  <span className="shrink-0 font-semibold tabular-nums text-[#F2F2F2]">
                    {stats.file_count} fichier(s) · {formatBytesFr(stats.total_bytes)}
                  </span>
                </li>
              );
            })}
          </ul>

          {cleanupNotice && (
            <p
              role="status"
              className="rounded border border-[#34D399] bg-[#1B1B20] px-3 py-2 text-xs font-semibold text-[#34D399]"
            >
              {cleanupNotice}
            </p>
          )}

          {!confirmTrash ? (
            <div>
              <button
                type="button"
                disabled={busyTask !== null || totalSelectedFiles === 0}
                onClick={() => setConfirmTrash(true)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-lg border border-[#FB7185] bg-[#1B1B20] px-4 py-2 text-xs font-bold text-[#FB7185] hover:bg-[#FB7185]/10 disabled:opacity-40 md:min-h-[38px] md:min-w-0"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Déplacer dans la Corbeille ({totalSelectedFiles} fichier(s) ·{" "}
                  {formatBytesFr(totalSelectedBytes)})
                </span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 rounded border border-[#FB7185]/70 bg-[#1B1B20] p-3 text-xs">
              <span className="font-semibold text-[#F2F2F2]">
                Confirmer l&apos;envoi de {totalSelectedFiles} fichier(s) vers la
                Corbeille Windows ?
              </span>
              <button
                type="button"
                disabled={busyTask !== null}
                onClick={() => void handleCleanupTemp()}
                className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md bg-[#FB7185] px-3 py-1.5 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-45 md:min-h-[34px] md:min-w-0"
              >
                Confirmer l&apos;envoi dans la Corbeille
              </button>
              <button
                type="button"
                onClick={() => setConfirmTrash(false)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md border border-[#7A7A7A] px-3 py-1.5 text-xs font-semibold text-[#F2F2F2] hover:bg-[#24242A] md:min-h-[34px] md:min-w-0"
              >
                Annuler
              </button>
            </div>
          )}
        </section>
          </div>
        )}
      </article>

      {/* Réouverture Option A */}
      {canReopen && (
        <article
          aria-label="Réouverture de l'épisode"
          className="flex flex-col gap-3 rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5"
        >
          <div className="flex items-center gap-2">
            <RotateCcw className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[#F2F2F2]">
              Rouvrir l&apos;épisode pour retouches
            </h2>
          </div>

          {isPostMergeReopen ? (
            <div className="flex items-start gap-2 rounded-lg border border-[#F59E0B]/60 bg-[#121212] p-3 text-xs text-[#F2F2F2]">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
                aria-hidden="true"
              />
              <span>
                Attention : réouverture technique après clôture. Si la Bible a déjà
                intégré cet épisode, préparez ensuite une nouvelle mise à jour ou
                clôturez à nouveau proprement.
              </span>
            </div>
          ) : (
            <p className="text-xs text-[#A3A3AD]">
              Le lot Bible est encore en attente de fusion : vous pouvez rouvrir cet
              épisode pour corriger le montage avant l&apos;intégration finale.
            </p>
          )}

          {isPostMergeReopen && confirmReopenPostMerge ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busyTask !== null}
                onClick={() => void handleReopen()}
                className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-lg bg-[#F59E0B] px-4 py-2 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-45 md:min-h-[36px] md:min-w-0"
              >
                Confirmer la réouverture technique
              </button>
              <button
                type="button"
                onClick={() => setConfirmReopenPostMerge(false)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-lg border border-[#7A7A7A] px-3 py-2 text-xs font-semibold text-[#F2F2F2] hover:bg-[#24242A] md:min-h-[36px] md:min-w-0"
              >
                Annuler
              </button>
            </div>
          ) : (
            <div>
              <button
                type="button"
                disabled={busyTask !== null}
                onClick={() => {
                  if (isPostMergeReopen) {
                    setConfirmReopenPostMerge(true);
                  } else {
                    void handleReopen();
                  }
                }}
                className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-lg border border-[#F59E0B] bg-[#121212] px-4 py-2 text-xs font-bold text-[#F59E0B] hover:bg-[#F59E0B]/10 disabled:opacity-45 md:min-h-[38px] md:min-w-0"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rouvrir l&apos;épisode pour retouches</span>
              </button>
            </div>
          )}
        </article>
      )}
    </div>
  );
}
