import type { EpisodeReference, InspirationImageItem } from "../../contracts/companionSchemas";
import { formatReadableRefLabel } from "../histoire/refFormatters";

interface FlowExtraAttachmentsPickerProps {
  baseRefs: EpisodeReference[];
  episodeInspirations: InspirationImageItem[];
  extraRefs: string[];
  extraInsps: string[];
  busy: boolean;
  onUpdateExtras: (extraRefs: string[], extraInsps: string[]) => Promise<void>;
}

function toggleListItem(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function FlowExtraAttachmentsPicker({
  baseRefs,
  episodeInspirations,
  extraRefs,
  extraInsps,
  busy,
  onUpdateExtras,
}: FlowExtraAttachmentsPickerProps) {
  if (baseRefs.length === 0 && episodeInspirations.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-1.5 rounded border border-[#2C2C34] bg-[#1B1B20] p-2 text-[11px]">
      <span className="font-bold text-[#F2F2F2]">
        Images supplémentaires pour Flow (optionnel)
      </span>
      {baseRefs.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {baseRefs.map((ref) => (
            <label
              key={ref.ref_id}
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#2C2C34] bg-[#121212] px-2 py-0.5 text-[#F2F2F2]"
            >
              <input
                type="checkbox"
                checked={extraRefs.includes(ref.ref_id)}
                disabled={busy}
                onChange={() =>
                  void onUpdateExtras(toggleListItem(extraRefs, ref.ref_id), extraInsps)
                }
                className="h-3.5 w-3.5 accent-[#38BDF8]"
              />
              <span>{formatReadableRefLabel(ref.ref_id, ref.nom_lisible)}</span>
            </label>
          ))}
        </div>
      )}
      {episodeInspirations.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {episodeInspirations.map((insp) => (
            <label
              key={insp.id}
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#2C2C34] bg-[#121212] px-2 py-0.5 text-[#F2F2F2]"
            >
              <input
                type="checkbox"
                checked={extraInsps.includes(insp.id)}
                disabled={busy}
                onChange={() =>
                  void onUpdateExtras(extraRefs, toggleListItem(extraInsps, insp.id))
                }
                className="h-3.5 w-3.5 accent-[#A78BFA]"
              />
              <span className="max-w-[140px] truncate">{insp.note_fr || insp.filename}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
