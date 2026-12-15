import { Loader2, Upload } from "lucide-react";
import { useState } from "react";
import type { InspirationImageItem } from "../../contracts/companionSchemas";
import type { AddEpisodeInspirationPayload } from "../../lib/companionClient";

interface InspirationUploadFormProps {
  onAddInspiration: (payload: AddEpisodeInspirationPayload) => Promise<InspirationImageItem>;
  onError: (msg: string | null) => void;
}

const MAX_INSPIRATION_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXT_RE = /\.(png|jpe?g|webp)$/i;

const ROLE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "silhouette", label: "Silhouette" },
  { value: "tenue", label: "Tenue" },
  { value: "cadrage", label: "Cadrage" },
  { value: "decor", label: "Décor" },
  { value: "ambiance", label: "Ambiance" },
  { value: "autre", label: "Autre" },
];

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Impossible de lire ce fichier image."));
    reader.readAsDataURL(file);
  });
}

export function InspirationUploadForm({ onAddInspiration, onError }: InspirationUploadFormProps) {
  const [role, setRole] = useState("ambiance");
  const [noteFr, setNoteFr] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setUploading] = useState(false);

  const handleFilePick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    onError(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!ALLOWED_EXT_RE.test(file.name)) {
      setSelectedFile(null);
      event.target.value = "";
      onError("Format refusé : utilisez uniquement une image .png, .jpg, .jpeg ou .webp.");
      return;
    }
    if (file.size > MAX_INSPIRATION_BYTES) {
      setSelectedFile(null);
      event.target.value = "";
      onError("Image trop volumineuse : la taille maximale autorisée est de 10 Mo.");
      return;
    }
    setSelectedFile(file);
  };

  const handleUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedFile) {
      onError("Sélectionnez d'abord une image locale (.png, .jpg, .jpeg, .webp).");
      return;
    }
    setUploading(true);
    onError(null);
    try {
      const content_base64 = await fileToBase64(selectedFile);
      await onAddInspiration({
        filename: selectedFile.name,
        content_base64,
        role,
        note_fr: noteFr.trim(),
      });
      setSelectedFile(null);
      setNoteFr("");
    } catch (err) {
      onError(err instanceof Error ? err.message : "Impossible d'ajouter ce guide.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <form
      aria-busy={isUploading}
      onSubmit={(e) => void handleUpload(e)}
      className="mt-4 grid gap-3 rounded-lg border border-[#2C2C34] bg-[#121212] p-3.5 sm:grid-cols-[minmax(0,1fr)_140px_minmax(0,1fr)_auto]"
    >
      <div className="flex flex-col gap-1">
        <label htmlFor="insp-file-input" className="text-[11px] font-semibold text-[#A3A3AD]">
          Image locale (.png, .jpg, .jpeg, .webp ≤ 10 Mo)
        </label>
        <input
          id="insp-file-input"
          type="file"
          accept=".png,.jpg,.jpeg,.webp"
          onChange={handleFilePick}
          className="min-h-[44px] w-full rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2 py-1.5 text-xs text-[#F2F2F2] file:mr-2 file:rounded file:border-0 file:bg-[#38BDF8] file:px-2 file:py-1 file:text-[11px] file:font-bold file:text-[#121212] md:h-9 md:min-h-0"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="insp-role-select" className="text-[11px] font-semibold text-[#A3A3AD]">
          Rôle du guide
        </label>
        <select
          id="insp-role-select"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 text-xs text-[#F2F2F2] md:h-9 md:min-h-0"
        >
          {ROLE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="insp-note-input" className="text-[11px] font-semibold text-[#A3A3AD]">
          Note en français (optionnelle)
        </label>
        <input
          id="insp-note-input"
          type="text"
          value={noteFr}
          onChange={(e) => setNoteFr(e.target.value)}
          placeholder="Ex. Coupe de ciré ou éclairage ambré"
          className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-3 text-xs text-[#F2F2F2] md:h-9 md:min-h-0"
        />
      </div>
      <div className="flex items-end">
        <button
          type="submit"
          disabled={isUploading || !selectedFile}
          className="inline-flex min-h-[44px] min-w-[44px] w-full items-center justify-center gap-1.5 rounded-md bg-[#38BDF8] px-3.5 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-50 sm:w-auto md:h-9 md:min-h-0 md:min-w-0"
        >
          {isUploading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Upload className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{isUploading ? "Ajout en cours…" : "Ajouter un guide"}</span>
        </button>
      </div>
    </form>
  );
}
