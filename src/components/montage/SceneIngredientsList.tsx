import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Image as ImageIcon,
} from "lucide-react";
import { useState } from "react";
import type {
  EpisodeReference,
  EpisodeScene,
  ExportIngredientsPackResponse,
  IngredientRef,
} from "../../contracts/companionSchemas";
import { resolveCompanionMediaUrl } from "../../lib/companionClient";

interface SceneIngredientsListProps {
  projectId: string;
  episodeId: string;
  scene: EpisodeScene;
  episodeReferences: EpisodeReference[];
  readOnly: boolean;
  canLoadCompanionMedia: boolean;
  isFixture: boolean;
  onUpdateIngredients: (refs: IngredientRef[]) => Promise<void>;
  onExportPack: () => Promise<ExportIngredientsPackResponse | null>;
}

function normalizeIngredient(
  entry: IngredientRef | string,
  episodeReferences: EpisodeReference[],
): IngredientRef {
  if (typeof entry !== "string") {
    const matched = episodeReferences.find((r) => r.ref_id === entry.ref_id);
    return {
      ...entry,
      label_fr: entry.label_fr ?? entry.ref_id,
      ref_type: entry.ref_type ?? entry.kind ?? matched?.ref_type ?? "AUTRE",
      media_url: entry.media_url ?? matched?.media_url ?? null,
      rel_path: entry.rel_path ?? matched?.rel_path ?? null,
      included: entry.included !== false,
    };
  }
  const matched = episodeReferences.find((r) => r.ref_id === entry);
  return {
    ref_id: entry,
    label_fr: entry,
    ref_type: matched?.ref_type ?? "AUTRE",
    kind: matched?.ref_type ?? "AUTRE",
    rel_path: matched?.rel_path ?? null,
    media_url: matched?.media_url ?? null,
    included: true,
  };
}

export function SceneIngredientsList({
  projectId,
  episodeId,
  scene,
  episodeReferences,
  readOnly,
  canLoadCompanionMedia,
  isFixture,
  onUpdateIngredients,
  onExportPack,
}: SceneIngredientsListProps) {
  const items = (scene.ingredient_refs ?? []).map((entry) =>
    normalizeIngredient(entry, episodeReferences),
  );
  const includedCount = items.filter((i) => i.included !== false).length;
  const warningText =
    scene.recommended_ingredients_warning ??
    (includedCount > 5
      ? `Recommandé : 5 ingrédients maximum (${includedCount} sélectionnés).`
      : null);

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleMove = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (readOnly || target < 0 || target >= items.length) {
      return;
    }
    const next = [...items];
    const [moved] = next.splice(index, 1);
    if (!moved) {
      return;
    }
    next.splice(target, 0, moved);
    setBusy(true);
    setErrorMsg(null);
    try {
      await onUpdateIngredients(next);
      setFeedback("Ordre des ingrédients mis à jour.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Impossible de réordonner les ingrédients.");
    } finally {
      setBusy(false);
    }
  };

  const handleToggleIncluded = async (index: number) => {
    if (readOnly) {
      return;
    }
    const next = items.map((item, idx) =>
      idx === index ? { ...item, included: item.included === false } : item,
    );
    setBusy(true);
    setErrorMsg(null);
    try {
      await onUpdateIngredients(next);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Impossible de modifier cet ingrédient.");
    } finally {
      setBusy(false);
    }
  };

  const handleCopyImage = async (label: string, thumbUrl: string | null) => {
    setErrorMsg(null);
    try {
      if (thumbUrl && typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(thumbUrl);
      }
      setFeedback(`Image ${label} prête (copiée dans le presse-papiers).`);
    } catch {
      setFeedback(`Copie directe indisponible — utilisez le téléchargement pour ${label}.`);
    }
  };

  const handleExport = async () => {
    if (readOnly) {
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await onExportPack();
      const count = res?.ingredient_count ?? includedCount;
      setFeedback(
        res?.pack_rel_path
          ? `Pack d'ingrédients exporté (${count}) : ${res.pack_rel_path}`
          : `Pack d'ingrédients exporté (${count}).`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Impossible d'exporter le pack.");
    } finally {
      setBusy(false);
    }
  };

  let activeBadgeCounter = 0;

  return (
    <section
      aria-label="Ingrédients de la scène"
      className="flex flex-col gap-3 rounded-lg border border-[#2C2C34] bg-[#121212] p-3.5 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-bold text-[#F2F2F2]">
          <ImageIcon className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
          <span>Ingrédients ({includedCount} actifs)</span>
        </div>

        {!readOnly && (
          <button
            type="button"
            disabled={busy || items.length === 0}
            onClick={() => void handleExport()}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded border border-[#A78BFA] bg-[#1B1B20] px-2.5 text-[11px] font-bold text-[#C4B5FD] hover:bg-[#24242A] disabled:opacity-45"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Exporter le pack d&apos;ingrédients</span>
          </button>
        )}
      </div>

      {warningText && (
        <p
          role="note"
          className="flex items-center gap-2 rounded border border-[#F59E0B]/60 bg-[#261E10] px-2.5 py-2 text-[11px] text-[#FCD34D]"
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{warningText}</span>
        </p>
      )}

      {feedback && (
        <p role="status" className="text-[11px] font-semibold text-[#34D399]">
          {feedback}
        </p>
      )}
      {errorMsg && (
        <p role="alert" className="text-[11px] font-semibold text-[#FB7185]">
          {errorMsg}
        </p>
      )}

      {items.length === 0 ? (
        <p className="rounded border border-dashed border-[#7A7A7A]/60 px-3 py-3 text-center text-[#A3A3AD]">
          Aucun ingrédient lié pour le moment. Générez le prompt de scène pour proposer la liste.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {items.map((item, idx) => {
            const isIncluded = item.included !== false;
            const badge = isIncluded ? `@Image${++activeBadgeCounter}` : "Exclu";
            const rawUrl = canLoadCompanionMedia
              ? resolveCompanionMediaUrl(item.media_url ?? item.rel_path ?? null, projectId, episodeId)
              : item.media_url ?? null;
            const thumbSrc =
              rawUrl && !isFixture && !rawUrl.startsWith("data:") && !rawUrl.startsWith("blob:")
                ? `${rawUrl}${rawUrl.includes("?") ? "&" : "?"}v=${idx}`
                : rawUrl;

            return (
              <li
                key={`${item.ref_id}-${idx}`}
                className={`flex items-center gap-2.5 rounded-md border p-2 ${
                  isIncluded
                    ? "border-[#2C2C34] bg-[#1B1B20]"
                    : "border-dashed border-[#7A7A7A]/50 bg-[#151519] opacity-65"
                }`}
              >
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded bg-[#0B0B0D]">
                  {thumbSrc ? (
                    <img
                      key={thumbSrc}
                      src={thumbSrc}
                      alt={item.label_fr ?? item.ref_id}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[#7A7A7A]">
                      <ImageIcon className="h-4 w-4" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        isIncluded
                          ? "bg-[#A78BFA]/20 text-[#C4B5FD]"
                          : "bg-[#2C2C34] text-[#A3A3AD]"
                      }`}
                    >
                      {badge}
                    </span>
                    <span className="truncate text-[10px] text-[#A3A3AD]">
                      {item.ref_type ?? item.kind ?? "Référence"}
                    </span>
                  </div>
                  <span className="truncate font-semibold text-[#F2F2F2]">
                    {item.label_fr ?? item.ref_id}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Copier l'image ${badge} ${item.label_fr ?? item.ref_id}`}
                    onClick={() => void handleCopyImage(badge, thumbSrc)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#7A7A7A] text-[#F2F2F2] hover:bg-[#24242A]"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                  </button>
                  {!readOnly && (
                    <>
                      <button
                        type="button"
                        aria-label={`Monter l'ingrédient ${item.label_fr ?? item.ref_id}`}
                        disabled={busy || idx === 0}
                        onClick={() => void handleMove(idx, -1)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#7A7A7A] text-[#F2F2F2] disabled:opacity-35"
                      >
                        <ArrowUp className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Descendre l'ingrédient ${item.label_fr ?? item.ref_id}`}
                        disabled={busy || idx === items.length - 1}
                        onClick={() => void handleMove(idx, 1)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#7A7A7A] text-[#F2F2F2] disabled:opacity-35"
                      >
                        <ArrowDown className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <input
                        type="checkbox"
                        aria-label={`Inclure ${item.label_fr ?? item.ref_id}`}
                        checked={isIncluded}
                        disabled={busy}
                        onChange={() => void handleToggleIncluded(idx)}
                        className="h-4 w-4 accent-[#A78BFA]"
                      />
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
