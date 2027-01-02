import { ArrowDown, ArrowUp, Film, Pencil, Trash2, Upload, Volume2, VolumeX } from "lucide-react";
import { useState } from "react";
import type {
  EpisodePlan,
  EpisodeScene,
  FlowInboxResponse,
  SceneRush,
} from "../../contracts/companionSchemas";
import { resolveCompanionMediaUrl } from "../../lib/companionClient";
import type {
  ReorderSceneRushesPayload,
  UpdateSceneRushPayload,
  UploadSceneRushPayload,
} from "../../lib/companionClient";

interface SceneRushesSectionProps {
  projectId: string;
  episodeId: string;
  scene: EpisodeScene;
  scenePlans: EpisodePlan[];
  flowInbox: FlowInboxResponse | null;
  readOnly: boolean;
  canLoadCompanionMedia: boolean;
  isFixture: boolean;
  onUploadRush: (payload: UploadSceneRushPayload) => Promise<SceneRush[]>;
  onReorderRushes: (payload: ReorderSceneRushesPayload) => Promise<SceneRush[]>;
  onUpdateRush: (rushId: string, payload: UpdateSceneRushPayload) => Promise<SceneRush[]>;
  onDeleteRush: (rushId: string) => Promise<SceneRush[]>;
}

function appendCacheBust(url: string, token: string): string {
  if (!url || url.startsWith("data:") || url.startsWith("blob:")) {
    return url;
  }
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}v=${encodeURIComponent(token)}`;
}

export function SceneRushesSection({
  projectId,
  episodeId,
  scene,
  scenePlans,
  flowInbox,
  readOnly,
  canLoadCompanionMedia,
  isFixture,
  onUploadRush,
  onReorderRushes,
  onUpdateRush,
  onDeleteRush,
}: SceneRushesSectionProps) {
  const rushes = [...(scene.scene_rushes ?? [])].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0),
  );
  const inboxItems = flowInbox?.items ?? [];

  const [labelInput, setLabelInput] = useState("");
  const [selectedInboxFile, setSelectedInboxFile] = useState(inboxItems[0]?.filename ?? "");
  const [editingRushId, setEditingRushId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editClipIds, setEditClipIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileUpload = async (file: File | null) => {
    if (!file || readOnly) {
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      if (labelInput.trim()) {
        fd.append("label_fr", labelInput.trim());
      }
      await onUploadRush(fd);
      setLabelInput("");
      setFeedback(`Rush « ${file.name} » ajouté à la scène.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Impossible d'ajouter ce rush.");
    } finally {
      setBusy(false);
    }
  };

  const handleImportInbox = async () => {
    const filename = selectedInboxFile || inboxItems[0]?.filename;
    if (!filename || readOnly) {
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      await onUploadRush({
        inbox_filename: filename,
        label_fr: labelInput.trim() || undefined,
      });
      setLabelInput("");
      setFeedback(`Rush « ${filename} » importé depuis la boîte Flow.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Impossible d'importer ce rush.");
    } finally {
      setBusy(false);
    }
  };

  const handleMove = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (readOnly || target < 0 || target >= rushes.length) {
      return;
    }
    const ids = rushes.map((r) => r.rush_id);
    const [moved] = ids.splice(index, 1);
    if (!moved) {
      return;
    }
    ids.splice(target, 0, moved);
    setBusy(true);
    setErrorMsg(null);
    try {
      await onReorderRushes({ rush_ids: ids });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Impossible de réordonner les rushes.");
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (rush: SceneRush) => {
    setEditingRushId(rush.rush_id);
    setEditLabel(rush.label_fr ?? "");
    setEditClipIds(rush.clip_ids ?? []);
  };

  const saveEdit = async (rushId: string) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await onUpdateRush(rushId, { label_fr: editLabel.trim(), clip_ids: editClipIds });
      setEditingRushId(null);
      setFeedback("Partie de scène mise à jour.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Impossible de mettre à jour ce rush.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (rushId: string) => {
    if (readOnly) {
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      await onDeleteRush(rushId);
      setFeedback("Rush déplacé dans la Corbeille.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Impossible de supprimer ce rush.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      aria-label="Rushes de la scène"
      className="flex flex-col gap-3 rounded-lg border border-[#2C2C34] bg-[#121212] p-3.5 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-bold text-[#F2F2F2]">
          <Film className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
          <span>Rushes de la scène ({rushes.length})</span>
        </div>
        {scene.scene_rushes_total_duration_sec != null && rushes.length > 0 && (
          <span className="tabular-nums text-[11px] text-[#A3A3AD]">
            Durée totale : {scene.scene_rushes_total_duration_sec.toFixed(1)} s
          </span>
        )}
      </div>

      {!readOnly && (
        <div className="flex flex-col gap-2 rounded-md border border-[#2C2C34] bg-[#1B1B20] p-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              aria-label="Libellé de la partie de scène"
              placeholder="Libellé optionnel (ex. Partie 1 — Arrivée)"
              value={labelInput}
              onChange={(e) => setLabelInput(e.target.value)}
              className="min-h-[38px] min-w-[180px] flex-1 rounded border border-[#7A7A7A] bg-[#121212] px-2.5 text-xs text-[#F2F2F2]"
            />
            <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded border border-[#38BDF8] bg-[#121212] px-3 font-bold text-[#38BDF8] hover:bg-[#24242A]">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ajouter une vidéo</span>
              <input
                type="file"
                accept=".mp4,.mov,.webm"
                aria-label="Uploader un rush de scène"
                className="sr-only"
                disabled={busy}
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  void handleFileUpload(file);
                  e.target.value = "";
                }}
              />
            </label>
          </div>

          {inboxItems.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Fichier de la boîte Flow"
                value={selectedInboxFile || inboxItems[0]?.filename || ""}
                onChange={(e) => setSelectedInboxFile(e.target.value)}
                className="min-h-[36px] min-w-[180px] flex-1 rounded border border-[#7A7A7A] bg-[#121212] px-2 text-xs text-[#F2F2F2]"
              >
                {inboxItems.map((item) => (
                  <option key={item.filename} value={item.filename}>
                    {item.filename}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleImportInbox()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded bg-[#38BDF8] px-3 font-bold text-[#121212] hover:opacity-90 disabled:opacity-45"
              >
                <span>Importer depuis la boîte Flow</span>
              </button>
            </div>
          )}
        </div>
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

      {rushes.length === 0 ? (
        <p className="rounded border border-dashed border-[#7A7A7A]/60 px-3 py-3 text-center text-[#A3A3AD]">
          Aucun rush ajouté pour cette scène.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rushes.map((rush, idx) => {
            const rawUrl = canLoadCompanionMedia
              ? resolveCompanionMediaUrl(rush.media_url ?? rush.rel_path, projectId, episodeId)
              : rush.media_url || null;
            const resolvedSrc =
              rawUrl && !isFixture
                ? appendCacheBust(rawUrl, rush.sha256 ?? rush.created_at ?? String(rush.order ?? idx))
                : rawUrl;
            const isEditing = editingRushId === rush.rush_id;

            return (
              <li
                key={rush.rush_id}
                className="flex flex-col gap-2 rounded-md border border-[#2C2C34] bg-[#1B1B20] p-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#38BDF8]/20 px-2 py-0.5 text-[10px] font-bold text-[#38BDF8]">
                      Partie {rush.order ?? idx + 1}
                    </span>
                    <span className="font-bold text-[#F2F2F2]">
                      {rush.label_fr || rush.rel_path.split("/").pop() || rush.rush_id}
                    </span>
                    {rush.duration_sec != null && (
                      <span className="tabular-nums text-[11px] text-[#A3A3AD]">
                        {rush.duration_sec.toFixed(1)} s
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-[10px] text-[#A3A3AD]">
                      {rush.has_audio === false ? (
                        <VolumeX className="h-3 w-3 text-[#FB7185]" aria-hidden="true" />
                      ) : (
                        <Volume2 className="h-3 w-3 text-[#34D399]" aria-hidden="true" />
                      )}
                      <span>{rush.has_audio === false ? "Muet" : "Son présent"}</span>
                    </span>
                  </div>

                  {!readOnly && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Monter le rush ${rush.label_fr || idx + 1}`}
                        disabled={busy || idx === 0}
                        onClick={() => void handleMove(idx, -1)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#7A7A7A] text-[#F2F2F2] disabled:opacity-35"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Descendre le rush ${rush.label_fr || idx + 1}`}
                        disabled={busy || idx === rushes.length - 1}
                        onClick={() => void handleMove(idx, 1)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#7A7A7A] text-[#F2F2F2] disabled:opacity-35"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Modifier le rush ${rush.label_fr || idx + 1}`}
                        disabled={busy}
                        onClick={() => (isEditing ? setEditingRushId(null) : startEdit(rush))}
                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#7A7A7A] text-[#F2F2F2]"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Supprimer le rush ${rush.label_fr || idx + 1}`}
                        disabled={busy}
                        onClick={() => void handleDelete(rush.rush_id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#FB7185]/60 text-[#FB7185] hover:bg-[#261318]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>

                {resolvedSrc && (
                  <video
                    key={resolvedSrc}
                    src={resolvedSrc}
                    controls
                    preload="metadata"
                    className="max-h-[160px] w-full rounded bg-black object-contain"
                  />
                )}

                {rush.clip_ids && rush.clip_ids.length > 0 && !isEditing && (
                  <div className="flex flex-wrap items-center gap-1 text-[10px] text-[#A3A3AD]">
                    <span>Repères couverts :</span>
                    {rush.clip_ids.map((cid) => (
                      <span key={cid} className="rounded bg-[#24242A] px-1.5 py-0.5 text-[#F2F2F2]">
                        {cid}
                      </span>
                    ))}
                  </div>
                )}

                {!readOnly && isEditing && (
                  <div className="flex flex-col gap-2 rounded border border-[#2C2C34] bg-[#121212] p-2">
                    <input
                      type="text"
                      aria-label="Nouveau libellé du rush"
                      value={editLabel}
                      onChange={(e) => setEditLabel(e.target.value)}
                      className="rounded border border-[#7A7A7A] bg-[#1B1B20] px-2 py-1 text-xs text-[#F2F2F2]"
                    />
                    {scenePlans.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {scenePlans.map((pl) => {
                          const checked = editClipIds.includes(pl.clip_code) || editClipIds.includes(pl.plan_id);
                          return (
                            <label key={pl.plan_id} className="inline-flex items-center gap-1 text-[11px] text-[#F2F2F2]">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const key = pl.clip_code;
                                  setEditClipIds((prev) =>
                                    e.target.checked
                                      ? [...prev.filter((x) => x !== key), key]
                                      : prev.filter((x) => x !== key && x !== pl.plan_id),
                                  );
                                }}
                              />
                              <span>{pl.clip_code}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void saveEdit(rush.rush_id)}
                        className="rounded bg-[#34D399] px-2.5 py-1 text-[11px] font-bold text-[#121212]"
                      >
                        Enregistrer
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingRushId(null)}
                        className="rounded border border-[#7A7A7A] px-2.5 py-1 text-[11px] text-[#A3A3AD]"
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
