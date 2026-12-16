import { AlertTriangle, FileUp, Film } from "lucide-react";
import { useEffect, useState } from "react";
import type {
  EpisodeImportFileItem,
  EpisodeImportPreviewResponse,
  EpisodeImportsListResponse,
} from "../contracts/companionSchemas";
import { useStudioStore } from "../hooks/useStudioStore";
import { CompanionHttpError } from "../lib/companionClient";
import { EpisodeImportDetectedList, EpisodeImportPreview } from "./EpisodeImportPreview";

interface EpisodeImportTabProps {
  onImported: () => void;
  onCancel: () => void;
}

function readLocalFileText(file: File): Promise<string> {
  if (typeof file.text === "function") return file.text();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(new Error("Lecture impossible."));
    reader.readAsText(file);
  });
}

export function EpisodeImportTab({ onImported, onCancel }: EpisodeImportTabProps) {
  const { selectedProjectId, listEpisodeImports, importEpisode } = useStudioStore();
  const [importsList, setImportsList] = useState<EpisodeImportsListResponse | null>(null);
  const [loadingList, setLoadingList] = useState(false);
  const [selectedAutoFile, setSelectedAutoFile] = useState<string | null>(null);
  const [manualPayload, setManualPayload] = useState<Record<string, unknown> | null>(null);
  const [manualFilename, setManualFilename] = useState<string | null>(null);
  const [preview, setPreview] = useState<EpisodeImportPreviewResponse | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingList(true);
    setErrorMsg(null);
    setPreview(null);
    setSelectedAutoFile(null);
    setManualPayload(null);
    setManualFilename(null);
    void listEpisodeImports()
      .then((res) => { if (active) setImportsList(res); })
      .catch((err: unknown) => {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : "Impossible de lire les fichiers disponibles.");
        }
      })
      .finally(() => { if (active) setLoadingList(false); });
    return () => { active = false; };
  }, [listEpisodeImports, selectedProjectId]);

  const handleSelectAutoFile = async (item: EpisodeImportFileItem) => {
    if (!item.valid) {
      setErrorMsg(item.validation_error ?? "Ce fichier contient des erreurs de structure.");
      return;
    }
    setSelectedAutoFile(item.filename);
    setManualPayload(null);
    setManualFilename(null);
    setErrorMsg(null);
    setLoadingPreview(true);
    try {
      const res = await importEpisode({ mode: "auto", filename: item.filename, dry_run: true });
      if ("dry_run" in res) setPreview(res);
    } catch (err) {
      setPreview(null);
      setErrorMsg(err instanceof Error ? err.message : "Impossible d'analyser ce fichier.");
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleManualFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setSelectedAutoFile(null);
    setManualFilename(file.name);
    setPreview(null);
    setErrorMsg(null);

    let parsed: unknown;
    try {
      const text = await readLocalFileText(file);
      parsed = JSON.parse(text);
    } catch {
      setManualPayload(null);
      setErrorMsg("Le fichier choisi n'est pas lisible. Vérifiez qu'il s'agit bien d'un fichier d'épisode valide.");
      return;
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      setManualPayload(null);
      setErrorMsg("Le contenu du fichier est invalide pour un import d'épisode.");
      return;
    }

    const payloadObj = parsed as Record<string, unknown>;
    setManualPayload(payloadObj);
    setLoadingPreview(true);
    try {
      const res = await importEpisode({ mode: "manual", payload: payloadObj, dry_run: true });
      if ("dry_run" in res) setPreview(res);
    } catch (err) {
      setManualPayload(null);
      setErrorMsg(err instanceof Error ? err.message : "Le fichier d'épisode est invalide.");
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!preview || preview.already_imported || preview.conflict_reason) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      if (preview.mode === "auto" && selectedAutoFile) {
        await importEpisode({ mode: "auto", filename: selectedAutoFile });
      } else if (preview.mode === "manual" && manualPayload) {
        await importEpisode({ mode: "manual", payload: manualPayload });
      }
      onImported();
    } catch (err) {
      if (err instanceof CompanionHttpError && (err.status === 409 || err.status === 400)) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg(err instanceof Error ? err.message : "Impossible d'importer cet épisode.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const items = importsList?.files ?? [];
  const canConfirm = Boolean(preview) && !loadingPreview && !submitting && !preview?.already_imported && !preview?.conflict_reason;

  return (
    <div className="flex flex-col gap-3.5">
      <EpisodeImportDetectedList
        items={items}
        configured={Boolean(importsList?.configured)}
        loading={loadingList}
        selectedFilename={selectedAutoFile}
        onSelect={(item) => void handleSelectAutoFile(item)}
      />

      <div className="flex flex-col gap-1.5 rounded-lg border border-[#2C2C34] bg-[#121212] p-3">
        <label htmlFor="episode-import-manual-file" className="inline-flex items-center gap-2 text-xs font-bold text-[#F2F2F2]">
          <FileUp className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
          <span>Ou choisir un fichier .studio.json (v1.1) sur cet ordinateur</span>
        </label>
        <p className="text-[11px] text-[#949494]">
          Format attendu : <code className="text-[#38BDF8]">studio-video-episode-import v1.1</code> (les fichiers v1.0 sont refusés).
        </p>
        <input
          id="episode-import-manual-file"
          type="file"
          accept=".json,.studio.json"
          onChange={(e) => void handleManualFileChange(e)}
          className="min-h-[44px] w-full cursor-pointer rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 py-2 text-xs text-[#F2F2F2] file:mr-3 file:rounded file:border-0 file:bg-[#F59E0B] file:px-2.5 file:py-1 file:text-xs file:font-bold file:text-[#121212]"
        />
        {manualFilename && <p className="text-[11px] text-[#A3A3AD]">Fichier sélectionné : {manualFilename}</p>}
      </div>

      {loadingPreview && <p className="text-xs text-[#A3A3AD]">Vérification du contenu de l'épisode...</p>}
      {preview && <EpisodeImportPreview preview={preview} />}

      {errorMsg && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-[#FB7185] bg-[#24171B] p-3 text-xs text-[#F2F2F2]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FB7185]" aria-hidden="true" />
          <p>{errorMsg}</p>
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md border border-[#7A7A7A] bg-[#24242A] px-3 text-xs font-semibold text-[#F2F2F2] hover:bg-[#2C2C34] md:h-9 md:min-h-0 md:min-w-0"
        >
          Annuler
        </button>
        <button
          type="button"
          disabled={!canConfirm}
          onClick={() => void handleConfirmImport()}
          className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md bg-[#F59E0B] px-4 text-xs font-bold text-[#121212] hover:bg-[#FBBF24] disabled:opacity-50 md:h-9 md:min-h-0 md:min-w-0"
        >
          <Film className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{submitting ? "Import en cours..." : "Importer cet épisode"}</span>
        </button>
      </div>
    </div>
  );
}
