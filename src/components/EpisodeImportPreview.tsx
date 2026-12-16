import { AlertTriangle, CheckCircle2, FolderOpen, FolderSearch } from "lucide-react";
import type {
  EpisodeImportFileItem,
  EpisodeImportPreviewResponse,
} from "../contracts/companionSchemas";

interface EpisodeImportDetectedListProps {
  items: EpisodeImportFileItem[];
  configured: boolean;
  loading: boolean;
  selectedFilename: string | null;
  onSelect: (item: EpisodeImportFileItem) => void;
}

export function EpisodeImportDetectedList({
  items,
  configured,
  loading,
  selectedFilename,
  onSelect,
}: EpisodeImportDetectedListProps) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] p-3">
      <div className="flex items-center gap-2 text-xs font-bold text-[#F2F2F2]">
        <FolderSearch className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
        <span>Fichiers détectés pour ce projet</span>
      </div>
      {loading ? (
        <p className="text-xs text-[#A3A3AD]">Recherche des épisodes prêts à importer...</p>
      ) : items.length === 0 ? (
        <p className="text-xs text-[#A3A3AD]">
          {configured
            ? "Aucun nouvel épisode détecté dans le dossier configuré."
            : "Aucun dossier d'import automatique configuré pour ce projet."}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <li key={item.rel_path}>
              <button
                type="button"
                onClick={() => onSelect(item)}
                className={`flex min-h-[44px] w-full flex-col gap-1 rounded-md border px-3 py-2 text-left text-xs transition-colors ${
                  selectedFilename === item.filename
                    ? "border-[#F59E0B] bg-[#241E12]"
                    : "border-[#7A7A7A] bg-[#1B1B20] hover:bg-[#23232A]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#F2F2F2]">
                    {item.numero ? `Ép. ${item.numero} — ` : ""}
                    {item.titre}
                  </span>
                  <span className="text-[11px] text-[#A3A3AD]">
                    {item.scenes_count} scène(s) · {item.plans_count} plan(s)
                  </span>
                </div>
                {item.ratio_mismatch_warning && (
                  <span className="text-[11px] text-[#F59E0B]">
                    Format {item.ratio_indicatif} adapté au format du projet
                  </span>
                )}
                {item.already_imported && (
                  <span className="text-[11px] font-semibold text-[#FB7185]">
                    Déjà présent dans ce projet
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface EpisodeImportPreviewProps {
  preview: EpisodeImportPreviewResponse;
}

export function EpisodeImportPreview({ preview }: EpisodeImportPreviewProps) {
  const { summary } = preview;
  const isBlocked = preview.already_imported || Boolean(preview.conflict_reason);
  const nonRatioWarnings = (preview.warnings ?? []).filter(
    (w) => w && w !== preview.ratio_warning,
  );

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-[#2C2C34] bg-[#121212] p-3.5 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#2C2C34] pb-2.5">
        <div>
          <p className="text-sm font-bold text-[#F2F2F2]">
            Épisode {preview.numero} — {preview.titre}
          </p>
          <p className="mt-0.5 text-[11px] text-[#A3A3AD]">
            Format du projet (verrouillé) :{" "}
            <strong className="text-[#F2F2F2]">{preview.ratio_image}</strong>
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
            isBlocked
              ? "bg-[#FB7185] text-[#121212]"
              : "bg-[#34D399] text-[#121212]"
          }`}
        >
          {isBlocked ? (
            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          )}
          <span>{isBlocked ? "Import bloqué" : "Prêt à importer"}</span>
        </span>
      </div>

      <dl className="grid grid-cols-3 gap-2 text-[11px]">
        <div className="rounded-md border border-[#2C2C34] bg-[#1B1B20] px-2.5 py-1.5">
          <dt className="text-[#A3A3AD]">Scènes</dt>
          <dd className="font-bold text-[#F2F2F2]">{summary.scenes_count}</dd>
        </div>
        <div className="rounded-md border border-[#2C2C34] bg-[#1B1B20] px-2.5 py-1.5">
          <dt className="text-[#A3A3AD]">Plans</dt>
          <dd className="font-bold text-[#F2F2F2]">{summary.plans_count}</dd>
        </div>
        <div className="rounded-md border border-[#2C2C34] bg-[#1B1B20] px-2.5 py-1.5">
          <dt className="text-[#A3A3AD]">Musique</dt>
          <dd className="font-bold text-[#F2F2F2]">{summary.music_segments_count}</dd>
        </div>
        <div className="rounded-md border border-[#2C2C34] bg-[#1B1B20] px-2.5 py-1.5">
          <dt className="text-[#A3A3AD]">Personnages</dt>
          <dd className="font-bold text-[#F2F2F2]">{summary.personnages_count}</dd>
        </div>
        <div className="rounded-md border border-[#2C2C34] bg-[#1B1B20] px-2.5 py-1.5">
          <dt className="text-[#A3A3AD]">Décors</dt>
          <dd className="font-bold text-[#F2F2F2]">{summary.lieux_count}</dd>
        </div>
        <div className="rounded-md border border-[#2C2C34] bg-[#1B1B20] px-2.5 py-1.5">
          <dt className="text-[#A3A3AD]">Autres éléments</dt>
          <dd className="font-bold text-[#F2F2F2]">{summary.elements_count}</dd>
        </div>
        {typeof summary.inspirations_count === "number" && (
          <div className="rounded-md border border-[#2C2C34] bg-[#1B1B20] px-2.5 py-1.5">
            <dt className="text-[#A3A3AD]">Inspirations</dt>
            <dd className="font-bold text-[#F2F2F2]">{summary.inspirations_count}</dd>
          </div>
        )}
      </dl>

      {preview.ratio_warning && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-[#F59E0B] bg-[#241E12] p-2.5 text-[#F59E0B]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{preview.ratio_warning}</p>
        </div>
      )}

      {nonRatioWarnings.length > 0 && (
        <div
          role="status"
          className="flex flex-col gap-1 rounded-md border border-[#F59E0B]/70 bg-[#241E12] p-2.5 text-[#F59E0B]"
        >
          {nonRatioWarnings.map((warning, idx) => (
            <p key={idx}>{warning}</p>
          ))}
        </div>
      )}

      {isBlocked && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-[#FB7185] bg-[#24171B] p-2.5 text-[#F2F2F2]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FB7185]" aria-hidden="true" />
          <p>{preview.conflict_reason ?? "Un épisode identique existe déjà sur ce projet."}</p>
        </div>
      )}

      {preview.manual_draft_instructions.length > 0 &&
        (preview.mode === "manual" ? (
          <div className="flex flex-col gap-2 rounded-md border border-[#38BDF8] bg-[#101C24] p-3">
            <div className="flex items-center gap-1.5 font-bold text-[#38BDF8]">
              <FolderOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Images de brouillon à déposer après l'import</span>
            </div>
            <p className="text-[11px] text-[#A3A3AD]">
              Placez chaque image dans le dossier indiqué ci-dessous avec le nom exact attendu :
            </p>
            <ul className="flex flex-col gap-1.5">
              {preview.manual_draft_instructions.map((item) => (
                <li
                  key={`${item.entity_id}-${item.target_rel_path}`}
                  className="rounded border border-[#2C2C34] bg-[#121212] px-2.5 py-1.5 text-[11px]"
                >
                  <p className="font-semibold text-[#F2F2F2]">{item.nom}</p>
                  <p className="mt-0.5 text-[#A3A3AD]">
                    Dossier : <code className="text-[#38BDF8]">{item.target_dir}</code>
                  </p>
                  <p className="text-[#A3A3AD]">
                    Nom du fichier : <code className="text-[#F59E0B]">{item.target_filename}</code>
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-[11px] text-[#34D399]">
            {preview.manual_draft_instructions.length} image(s) de brouillon seront copiées
            automatiquement lors de l'import.
          </p>
        ))}
    </div>
  );
}
