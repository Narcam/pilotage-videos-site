import { AlertTriangle, Copy, Languages, Loader2 } from "lucide-react";
import { useState } from "react";
import { useStudioStore } from "../../hooks/useStudioStore";

interface VisualPromptTranslatorPanelProps {
  readOnly: boolean;
  bibleLocked?: boolean;
}

function copyToClipboard(text: string): void {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    void navigator.clipboard.writeText(text).catch(() => {});
  }
}

export function VisualPromptTranslatorPanel({
  readOnly,
  bibleLocked = false,
}: VisualPromptTranslatorPanelProps) {
  const { translateFrToEn } = useStudioStore();
  const [frInput, setFrInput] = useState("");
  const [frTarget, setFrTarget] = useState<"image" | "video">("image");
  const [enResult, setEnResult] = useState<string | null>(null);
  const [enCopied, setEnCopied] = useState(false);
  const [isTranslating, setTranslating] = useState(false);
  const [translateWarning, setTranslateWarning] = useState<string | null>(null);
  const [translateError, setTranslateError] = useState<string | null>(null);

  if (readOnly) {
    return null;
  }

  const handleTranslate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (bibleLocked || !frInput.trim()) {
      return;
    }
    setTranslating(true);
    setTranslateWarning(null);
    setTranslateError(null);
    setEnCopied(false);
    try {
      const res = await translateFrToEn(frInput.trim(), "", frTarget);
      setEnResult(res.prompt_en);
      if (res.used_fallback) {
        setTranslateWarning(
          res.warning?.trim() || "Traduction IA indisponible — texte de secours utilisé",
        );
      }
    } catch (err) {
      setTranslateError(
        err instanceof Error ? err.message : "Impossible de traduire cette consigne visuelle.",
      );
    } finally {
      setTranslating(false);
    }
  };

  return (
    <section
      aria-label="Traduire en consigne visuelle (FR vers EN)"
      className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5"
    >
      <div className="flex items-center gap-2">
        <Languages className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
        <h2 className="text-sm font-bold text-[#F2F2F2]">
          Traduire en consigne visuelle (FR → EN)
        </h2>
      </div>
      <p className="mt-1 text-xs text-[#A3A3AD]">
        Décrivez une scène ou une intention en français pour obtenir une consigne prête pour
        les générateurs d&apos;image ou de vidéo.
      </p>

      {bibleLocked && (
        <p className="mt-2 rounded-md border border-[#F59E0B]/50 bg-[#241E12] px-3 py-2 text-xs text-[#F59E0B]">
          Traduction générative verrouillée tant que la Bible canonique n&apos;est pas officialisée
          dans Antigravity (via le bandeau @ag-bible-keeper).
        </p>
      )}

      <form
        aria-busy={isTranslating}
        onSubmit={(e) => void handleTranslate(e)}
        className="mt-3 flex flex-col gap-2.5"
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="fr-en-input" className="sr-only">
            Description visuelle en français
          </label>
          <input
            id="fr-en-input"
            type="text"
            disabled={bibleLocked}
            value={frInput}
            onChange={(e) => setFrInput(e.target.value)}
            placeholder="Ex. Un gardien solitaire allume une lanterne sur la plage de galets noirs..."
            className="min-h-[44px] flex-1 rounded-md border border-[#7A7A7A] bg-[#121212] px-3 text-xs text-[#F2F2F2] disabled:opacity-50 md:h-9 md:min-h-0"
          />
          <label htmlFor="fr-en-target" className="sr-only">
            Cible visuelle
          </label>
          <select
            id="fr-en-target"
            disabled={bibleLocked}
            value={frTarget}
            onChange={(e) => setFrTarget(e.target.value === "video" ? "video" : "image")}
            className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#121212] px-2.5 text-xs text-[#F2F2F2] disabled:opacity-50 md:h-9 md:min-h-0"
          >
            <option value="image">Image clé</option>
            <option value="video">Mouvement vidéo</option>
          </select>
          <button
            type="submit"
            disabled={bibleLocked || isTranslating || !frInput.trim()}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-md bg-[#38BDF8] px-3.5 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-50 md:h-9 md:min-h-0 md:min-w-0"
          >
            {isTranslating && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            )}
            <span>{isTranslating ? "Traduction en cours…" : "Traduire en anglais"}</span>
          </button>
        </div>
      </form>

      {translateError && (
        <p role="alert" className="mt-2 text-xs text-[#FB7185]">
          {translateError}
        </p>
      )}

      {translateWarning && (
        <p
          role="status"
          className="mt-2 flex items-center gap-1.5 rounded-md border border-[#F59E0B] bg-[#241E12] px-3 py-2 text-xs font-semibold text-[#F59E0B]"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{translateWarning}</span>
        </p>
      )}

      {enResult && (
        <div className="mt-3 flex flex-col gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] p-3">
          <p className="text-xs text-[#F2F2F2]">{enResult}</p>
          <div>
            <button
              type="button"
              onClick={() => {
                copyToClipboard(enResult);
                setEnCopied(true);
              }}
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#24242A] px-2.5 text-xs font-semibold text-[#F2F2F2] md:h-7 md:min-h-0 md:min-w-0"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{enCopied ? "Consigne copiée" : "Copier le résultat"}</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
