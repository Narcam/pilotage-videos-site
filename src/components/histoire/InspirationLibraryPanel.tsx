import { Image as ImageIcon, Trash2 } from "lucide-react";
import { useState } from "react";
import { useStudioStore } from "../../hooks/useStudioStore";
import { resolveCompanionMediaUrl } from "../../lib/companionClient";
import { MediaImagePreview } from "../MediaPreview";
import { ImageLightboxDialog, type LightboxImageItem } from "../ui/ImageLightboxDialog";
import { InspirationUploadForm } from "./InspirationUploadForm";

interface InspirationLibraryPanelProps {
  readOnly: boolean;
}

const ROLE_LABELS: Record<string, string> = {
  silhouette: "Silhouette",
  tenue: "Tenue",
  cadrage: "Cadrage",
  decor: "Décor",
  ambiance: "Ambiance",
  reference_ambiance: "Ambiance",
  autre: "Autre",
};

export function InspirationLibraryPanel({ readOnly }: InspirationLibraryPanelProps) {
  const { selectedProject, episodeDetail, episodeInspirations, addInspiration, deleteInspiration } =
    useStudioStore();

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  if (!episodeDetail) {
    return null;
  }

  const projectId = selectedProject?.project_id ?? episodeDetail.project_id;
  const resolvedItems = episodeInspirations.map((item) => ({
    ...item,
    resolvedSrc: resolveCompanionMediaUrl(item.media_url, projectId, episodeDetail.episode_id),
  }));

  const lightboxItems: LightboxImageItem[] = resolvedItems.map((item) => ({
    src: item.resolvedSrc,
    alt: item.note_fr || item.filename,
    label: `${ROLE_LABELS[item.role] ?? item.role} · ${item.filename}`,
  }));

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setErrorText(null);
    try {
      await deleteInspiration(id);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : "Impossible de supprimer ce guide.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section
      aria-label="Bibliothèque d'inspiration de l'épisode"
      className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5"
    >
      <div className="flex items-center gap-2 border-b border-[#2C2C34] pb-3">
        <ImageIcon className="h-5 w-5 text-[#38BDF8]" aria-hidden="true" />
        <div>
          <h2 className="text-base font-bold text-[#F2F2F2]">
            Bibliothèque d&apos;inspiration ({resolvedItems.length})
          </h2>
          <p className="mt-0.5 text-xs text-[#A3A3AD]">
            Guides d&apos;inspiration uniquement : jamais promus dans la Bible et toujours
            réinterprétés selon la charte graphique.
          </p>
        </div>
      </div>

      {!readOnly && (
        <InspirationUploadForm onAddInspiration={addInspiration} onError={setErrorText} />
      )}

      {errorText && (
        <p role="alert" className="mt-3 text-xs font-semibold text-[#FB7185]">
          {errorText}
        </p>
      )}

      {resolvedItems.length === 0 ? (
        <p className="mt-4 text-xs text-[#949494]">
          Aucune image d&apos;inspiration enregistrée pour cet épisode.
        </p>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {resolvedItems.map((item, idx) => (
            <article
              key={item.id}
              className="flex flex-col gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#24242A] px-2 py-0.5 text-[11px] font-bold text-[#38BDF8]">
                  {ROLE_LABELS[item.role] ?? item.role}
                </span>
                {!readOnly && (
                  <button
                    type="button"
                    aria-label={`Supprimer le guide ${item.filename}`}
                    disabled={deletingId === item.id}
                    onClick={() => void handleDelete(item.id)}
                    className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded border border-[#FB7185]/50 bg-[#24171B] text-[#FB7185] hover:bg-[#311B21] disabled:opacity-50 md:h-7 md:w-7 md:min-h-0 md:min-w-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
              <button
                type="button"
                aria-label={`Agrandir le guide ${item.filename}`}
                onClick={() => setLightboxIndex(idx)}
                className="block h-36 w-full overflow-hidden rounded-lg border border-[#2C2C34] bg-[#121212] hover:border-[#38BDF8]"
              >
                <MediaImagePreview
                  key={item.resolvedSrc ?? item.id}
                  src={item.resolvedSrc}
                  alt={item.note_fr || item.filename}
                  aspectRatio="auto"
                  fallbackTitle={item.filename}
                />
              </button>
              <p className="truncate text-xs font-semibold text-[#F2F2F2]">{item.filename}</p>
              {item.note_fr && (
                <p className="line-clamp-2 text-[11px] text-[#A3A3AD]">{item.note_fr}</p>
              )}
            </article>
          ))}
        </div>
      )}

      <ImageLightboxDialog
        open={lightboxIndex !== null}
        onOpenChange={(open) => {
          if (!open) setLightboxIndex(null);
        }}
        title="Bibliothèque d'inspiration"
        subtitle="Guide visuel réinterprété selon la charte graphique"
        items={lightboxItems}
        initialIndex={lightboxIndex ?? 0}
      />
    </section>
  );
}
