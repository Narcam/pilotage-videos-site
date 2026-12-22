import { Loader2, RefreshCw, Sparkles, Upload, Wand2 } from "lucide-react";
import { useRef, useState } from "react";
import { IMAGE_UPLOAD_ACCEPT, validateLocalImageFile } from "../../lib/imageUploadUtils";

export type KeyframeMode = "from_scratch" | "retouch_current";

interface KeyframeModeToggleProps {
  mode: KeyframeMode;
  hasKeyframe: boolean;
  promptFr: string;
  onModeChange: (mode: KeyframeMode) => void;
  onPromptChange: (value: string) => void;
}

export function KeyframeModeToggle({
  mode,
  hasKeyframe,
  promptFr,
  onModeChange,
  onPromptChange,
}: KeyframeModeToggleProps) {
  return (
    <>
      <div
        className="grid grid-cols-2 gap-1.5 rounded-md border border-[#2C2C34] bg-[#121212] p-1"
        role="group"
        aria-label="Mode de génération d'image clé"
      >
        <button
          type="button"
          aria-pressed={mode === "from_scratch"}
          onClick={() => onModeChange("from_scratch")}
          className={`min-h-[34px] rounded px-2 text-[11px] font-bold ${mode === "from_scratch" ? "bg-[#F59E0B] text-[#121212]" : "text-[#A3A3AD] hover:text-[#F2F2F2]"}`}
        >
          Partir de zéro
        </button>
        <button
          type="button"
          disabled={!hasKeyframe}
          aria-pressed={mode === "retouch_current"}
          onClick={() => onModeChange("retouch_current")}
          className={`min-h-[34px] rounded px-2 text-[11px] font-bold disabled:opacity-40 ${mode === "retouch_current" ? "bg-[#A78BFA] text-[#121212]" : "text-[#A3A3AD] hover:text-[#F2F2F2]"}`}
        >
          Retoucher l&apos;image clé actuelle
        </button>
      </div>

      {mode === "retouch_current" && (
        <p className="rounded border border-[#A78BFA]/40 bg-[#121212] px-2.5 py-1 text-[11px] font-semibold text-[#C4B5FD]">
          L&apos;image actuelle est verrouillée en Image 1 (composition et visages préservés).
        </p>
      )}

      <div className="flex flex-col gap-1">
        <label htmlFor="unified-kf-prompt" className="text-[11px] font-semibold text-[#A3A3AD]">
          {mode === "retouch_current"
            ? "Consigne de retouche (français)"
            : "Consigne visuelle (français)"}
        </label>
        <textarea
          id="unified-kf-prompt"
          rows={2}
          value={promptFr}
          onChange={(e) => onPromptChange(e.target.value)}
          placeholder={
            mode === "retouch_current"
              ? "Ex. Ajouter une lueur ambrée sur la lanterne."
              : "Description visuelle du plan…"
          }
          className="rounded-md border border-[#7A7A7A] bg-[#121212] px-2.5 py-1.5 text-xs text-[#F2F2F2]"
        />
      </div>
    </>
  );
}

interface KeyframeActionButtonsProps {
  mode: KeyframeMode;
  promptFr: string;
  busyAction: string | null;
  isBusy: boolean;
  onGenerate: (count: 1 | 3) => void;
  onUploadKeyframe?: (file: File) => Promise<void>;
}

export function KeyframeActionButtons({
  mode,
  promptFr,
  busyAction,
  isBusy,
  onGenerate,
  onUploadKeyframe,
}: KeyframeActionButtonsProps) {
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFilePick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    setUploadError(null);
    if (!file || !onUploadKeyframe) {
      return;
    }
    const validationErr = validateLocalImageFile(file);
    if (validationErr) {
      setUploadError(validationErr);
      return;
    }
    void onUploadKeyframe(file);
  };

  return (
    <>
      {onUploadKeyframe && (
        <input
          ref={uploadInputRef}
          type="file"
          accept={IMAGE_UPLOAD_ACCEPT}
          aria-label="Choisir une image clé de début à importer"
          className="hidden"
          onChange={handleFilePick}
        />
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={busyAction !== null || (mode === "retouch_current" && !promptFr.trim())}
          onClick={() => onGenerate(1)}
          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#F59E0B] px-3 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-50"
        >
          {busyAction === "regen-kf" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : mode === "retouch_current" ? (
            <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>
            {mode === "retouch_current" ? "Appliquer la retouche" : "Générer l'image clé"}
          </span>
        </button>
        {mode === "from_scratch" && (
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => onGenerate(3)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#F59E0B] bg-[#121212] px-2.5 text-xs font-bold text-[#F59E0B] hover:bg-[#24242A] disabled:opacity-50"
          >
            {busyAction === "regen-kf-batch" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Générer 3 propositions</span>
          </button>
        )}
        {onUploadKeyframe && (
          <button
            type="button"
            aria-busy={busyAction === "upload-kf"}
            disabled={busyAction !== null}
            onClick={() => uploadInputRef.current?.click()}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#24242A] px-2.5 text-xs font-semibold text-[#F2F2F2] hover:bg-[#2C2C34] disabled:opacity-50"
          >
            {busyAction === "upload-kf" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Importer une image</span>
          </button>
        )}
      </div>

      {uploadError && (
        <p role="alert" className="text-xs font-semibold text-[#FB7185]">
          {uploadError}
        </p>
      )}

      {isBusy && (
        <p
          role="status"
          aria-live="polite"
          className="flex items-center gap-1.5 rounded-md border border-[#F59E0B]/60 bg-[#121212] px-2.5 py-1.5 text-xs font-semibold text-[#F59E0B]"
        >
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
          <span>
            {busyAction === "upload-kf"
              ? "Import en cours…"
              : mode === "retouch_current"
                ? "Retouche en cours…"
                : "Génération en cours…"}
          </span>
        </p>
      )}
    </>
  );
}
