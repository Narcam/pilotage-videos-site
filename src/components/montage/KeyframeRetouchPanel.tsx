import { ChevronDown, ChevronUp, Loader2, Wand2 } from "lucide-react";
import { useMemo, useState } from "react";
import type {
  EpisodeReference,
  EpisodeReferenceVariant,
} from "../../contracts/companionSchemas";

interface KeyframeRetouchPanelProps {
  hasKeyframe: boolean;
  disabled: boolean;
  isRetouching?: boolean;
  episodeReferences: EpisodeReference[];
  episodeVariants: EpisodeReferenceVariant[];
  onRetouch: (payload: {
    instruction_fr: string;
    reference_paths: string[];
    preserve_composition: boolean;
  }) => Promise<void>;
}

interface SelectableRefItem {
  relPath: string;
  label: string;
  badge: string;
  badgeClass: string;
}

export function KeyframeRetouchPanel({
  hasKeyframe,
  disabled,
  isRetouching = false,
  episodeReferences,
  episodeVariants,
  onRetouch,
}: KeyframeRetouchPanelProps) {
  const [open, setOpen] = useState(false);
  const [instructionFr, setInstructionFr] = useState("");
  const [selectedPaths, setSelectedPaths] = useState<string[]>([]);
  const [preserveComposition, setPreserveComposition] = useState(true);
  const [localRetouching, setLocalRetouching] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const busy = Boolean(isRetouching || localRetouching);

  const selectableRefs = useMemo<SelectableRefItem[]>(() => {
    const seen = new Set<string>();
    const out: SelectableRefItem[] = [];

    for (const variant of episodeVariants) {
      if (!variant.rel_path || seen.has(variant.rel_path)) {
        continue;
      }
      seen.add(variant.rel_path);
      const charLabel = variant.character_name
        .replace(/^REF_PERSO_/i, "")
        .replace(/_/g, " ")
        .trim();
      const varLabel = variant.variant.replace(/_/g, " ").trim();
      out.push({
        relPath: variant.rel_path,
        label: `${charLabel} · ${varLabel}`,
        badge: "Variante",
        badgeClass: "bg-[#38BDF8]/15 text-[#38BDF8]",
      });
    }

    for (const ref of episodeReferences) {
      if (!ref.rel_path || seen.has(ref.rel_path)) {
        continue;
      }
      seen.add(ref.rel_path);
      const variantMatch = ref.ref_id.match(/^REF_PERSO_(.+?)__(.+)$/i);
      if (variantMatch) {
        const charLabel = variantMatch[1]!.replace(/_/g, " ").trim();
        const varLabel = variantMatch[2]!.replace(/_/g, " ").trim();
        out.push({
          relPath: ref.rel_path,
          label: `${charLabel} · ${varLabel}`,
          badge: "Variante",
          badgeClass: "bg-[#38BDF8]/15 text-[#38BDF8]",
        });
        continue;
      }
      if (ref.ref_type === "AUTRE" || /^REF_AUTRE_/i.test(ref.ref_id)) {
        const cleanName = ref.ref_id
          .replace(/^REF_AUTRE_/i, "")
          .replace(/^REF\s+AUTRE\s+/i, "")
          .replace(/_/g, " ")
          .trim();
        out.push({
          relPath: ref.rel_path,
          label: cleanName,
          badge: "Autre",
          badgeClass: "bg-[#A78BFA]/20 text-[#C4B5FD]",
        });
        continue;
      }
      if (ref.ref_type === "PERSO" || /^REF_PERSO_/i.test(ref.ref_id)) {
        const cleanName = ref.ref_id
          .replace(/^REF_PERSO_/i, "")
          .replace(/_/g, " ")
          .trim();
        out.push({
          relPath: ref.rel_path,
          label: cleanName,
          badge: "Personnage",
          badgeClass: "bg-[#121212] text-[#A3A3AD]",
        });
        continue;
      }
      const cleanName = ref.ref_id
        .replace(/^REF_DECOR_/i, "")
        .replace(/_/g, " ")
        .trim();
      out.push({
        relPath: ref.rel_path,
        label: cleanName,
        badge: "Décor",
        badgeClass: "bg-[#121212] text-[#A3A3AD]",
      });
    }

    return out;
  }, [episodeReferences, episodeVariants]);

  const toggleRefPath = (relPath: string) => {
    setLocalError(null);
    setSelectedPaths((prev) => {
      if (prev.includes(relPath)) {
        return prev.filter((item) => item !== relPath);
      }
      if (prev.length >= 6) {
        setLocalError("Maximum 6 références visuelles sélectionnables.");
        return prev;
      }
      return [...prev, relPath];
    });
  };

  const handleApply = async () => {
    const trimmed = instructionFr.trim();
    if (!trimmed) {
      setLocalError("Saisissez une consigne de retouche en français.");
      return;
    }
    setLocalError(null);
    setLocalRetouching(true);
    try {
      await onRetouch({
        instruction_fr: trimmed,
        reference_paths: selectedPaths,
        preserve_composition: preserveComposition,
      });
      setInstructionFr("");
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : "Impossible d'appliquer la retouche.",
      );
    } finally {
      setLocalRetouching(false);
    }
  };

  return (
    <div
      aria-busy={busy}
      className="flex flex-col gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] p-2.5"
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded px-1 text-left text-xs font-bold text-[#F2F2F2] hover:bg-[#1B1B20] md:min-h-[34px]"
      >
        <span className="inline-flex items-center gap-1.5 text-[#A78BFA]">
          <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Retoucher l&apos;image</span>
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 text-[#A3A3AD]" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4 text-[#A3A3AD]" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div className="flex flex-col gap-2.5 border-t border-[#2C2C34] pt-2.5">
          <div className="flex flex-col gap-1">
            <label htmlFor="retouch-instruction-fr" className="text-[11px] font-semibold text-[#A3A3AD]">
              Consigne de retouche (français)
            </label>
            <textarea
              id="retouch-instruction-fr"
              rows={2}
              value={instructionFr}
              onChange={(e) => {
                setInstructionFr(e.target.value);
                if (localError) {
                  setLocalError(null);
                }
              }}
              placeholder="Ex. Ajouter une lueur ambrée sur la lanterne et intensifier la brume."
              className="rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 py-2 text-xs text-[#F2F2F2]"
            />
          </div>

          {selectableRefs.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold text-[#A3A3AD]">
                Références visuelles à combiner ({selectedPaths.length} / 6)
              </span>
              <div className="flex max-h-36 flex-col gap-1 overflow-y-auto rounded border border-[#2C2C34] bg-[#1B1B20] p-1.5">
                {selectableRefs.map((refItem) => {
                  const checked = selectedPaths.includes(refItem.relPath);
                  return (
                    <label
                      key={refItem.relPath}
                      className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded px-2 py-1 text-xs text-[#F2F2F2] hover:bg-[#24242A] md:min-h-[30px]"
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRefPath(refItem.relPath)}
                          className="h-4 w-4 accent-[#A78BFA]"
                        />
                        <span>{refItem.label}</span>
                      </span>
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${refItem.badgeClass}`}>
                        {refItem.badge}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-xs text-[#F2F2F2] md:min-h-[30px]">
            <input
              type="checkbox"
              checked={preserveComposition}
              onChange={(e) => setPreserveComposition(e.target.checked)}
              className="h-4 w-4 accent-[#A78BFA]"
            />
            <span>Préserver la composition</span>
          </label>

          {localError && (
            <p className="text-xs text-[#FB7185]" role="alert">
              {localError}
            </p>
          )}

          <button
            type="button"
            disabled={disabled || busy || !hasKeyframe}
            onClick={() => void handleApply()}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md bg-[#A78BFA] px-3 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-40 md:h-8 md:min-h-0"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{busy ? "Retouche en cours…" : "Appliquer la retouche"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
