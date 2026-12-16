import { Check, ClipboardCopy, StickyNote } from "lucide-react";
import { useEffect, useState } from "react";

interface MobileClipNotesPanelProps {
  projectId: string;
  episodeId: string;
  clipCode: string;
  readOnly: boolean;
  onReconcileNote?: (noteText: string) => Promise<void>;
}

export function buildMobileNoteStorageKey(
  projectId: string,
  episodeId: string,
  clipCode: string,
): string {
  return `studio_video_mobile_note:${projectId}:${episodeId}:${clipCode}`;
}

function readStoredNote(key: string): string {
  if (typeof window === "undefined") {
    return "";
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return "";
    }
    const parsed = JSON.parse(raw) as { note_fr?: unknown };
    return typeof parsed.note_fr === "string" ? parsed.note_fr : raw;
  } catch {
    return "";
  }
}

export function MobileClipNotesPanel({
  projectId,
  episodeId,
  clipCode,
  readOnly,
  onReconcileNote,
}: MobileClipNotesPanelProps) {
  const storageKey = buildMobileNoteStorageKey(projectId, episodeId, clipCode);
  const [noteText, setNoteText] = useState<string>(() => readStoredNote(storageKey));
  const [copied, setCopied] = useState(false);
  const [reconciling, setReconciling] = useState(false);
  const [reconcileDone, setReconcileDone] = useState(false);

  useEffect(() => {
    setNoteText(readStoredNote(storageKey));
    setCopied(false);
    setReconcileDone(false);
  }, [storageKey]);

  const handleChange = (val: string) => {
    setNoteText(val);
    if (typeof window === "undefined") {
      return;
    }
    try {
      if (!val.trim()) {
        window.localStorage.removeItem(storageKey);
      } else {
        window.localStorage.setItem(
          storageKey,
          JSON.stringify({
            project_id: projectId,
            episode_id: episodeId,
            clip_code: clipCode,
            note_fr: val,
            updated_at: new Date().toISOString(),
          }),
        );
      }
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleCopy = async () => {
    if (!noteText.trim()) {
      return;
    }
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`[${clipCode}] ${noteText}`);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
    }
  };

  const handleReconcile = async () => {
    if (!onReconcileNote || !noteText.trim()) {
      return;
    }
    setReconciling(true);
    try {
      await onReconcileNote(noteText.trim());
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(storageKey);
      }
      setNoteText("");
      setReconcileDone(true);
    } finally {
      setReconciling(false);
    }
  };

  if (!readOnly) {
    if (!noteText.trim() && !reconcileDone) {
      return null;
    }
    return (
      <div className="rounded-lg border border-[#38BDF8]/50 bg-[#101C24] p-2.5 text-xs">
        <p className="flex items-center gap-1.5 font-bold text-[#38BDF8]">
          <StickyNote className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Note mobile détectée pour {clipCode}</span>
        </p>
        {reconcileDone ? (
          <p className="mt-1 text-[#34D399]">Note importée dans la fiche du clip.</p>
        ) : (
          <>
            <p className="mt-1 whitespace-pre-wrap text-[#F2F2F2]">{noteText}</p>
            <button
              type="button"
              disabled={reconciling}
              onClick={() => void handleReconcile()}
              className="mt-2 inline-flex h-7 items-center rounded bg-[#38BDF8] px-2.5 text-[11px] font-bold text-[#121212] hover:opacity-90 disabled:opacity-50"
            >
              {reconciling ? "Importation…" : "Réconcilier / importer mes notes"}
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-[#2C2C34] bg-[#1B1B20] p-3">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={`mobile-note-${clipCode}`} className="flex items-center gap-1.5 text-xs font-bold text-[#38BDF8]">
          <StickyNote className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Bloc-notes local ({clipCode})</span>
        </label>
        <button
          type="button"
          disabled={!noteText.trim()}
          onClick={() => void handleCopy()}
          className="inline-flex h-7 items-center gap-1 rounded border border-[#7A7A7A] bg-[#121212] px-2 text-[11px] font-semibold text-[#F2F2F2] disabled:opacity-40"
        >
          {copied ? <Check className="h-3 w-3 text-[#34D399]" aria-hidden="true" /> : <ClipboardCopy className="h-3 w-3" aria-hidden="true" />}
          <span>{copied ? "Notes copiées" : "Copier mes notes"}</span>
        </button>
      </div>
      <textarea
        id={`mobile-note-${clipCode}`}
        rows={3}
        value={noteText}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="Vos notes de visionnage hors ligne (sauvegardées sur cet appareil)…"
        className="w-full rounded-md border border-[#7A7A7A] bg-[#121212] p-2 text-xs text-[#F2F2F2]"
      />
    </div>
  );
}
