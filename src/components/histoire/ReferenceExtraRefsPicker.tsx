import type { EpisodeReference } from "../../contracts/companionSchemas";
import { formatReadableRefLabel } from "./refFormatters";

interface ReferenceExtraRefsPickerProps {
  idPrefix: string;
  references: EpisodeReference[];
  excludeRefId?: string;
  selectedIds: string[];
  disabled?: boolean;
  onChange: (nextIds: string[]) => void;
}

export function ReferenceExtraRefsPicker({
  idPrefix,
  references,
  excludeRefId,
  selectedIds,
  disabled = false,
  onChange,
}: ReferenceExtraRefsPickerProps) {
  const candidates = references.filter(
    (r) =>
      r.ref_id !== excludeRefId &&
      !r.ref_id.includes("__") &&
      r.status !== "to_generate" &&
      !r.is_missing,
  );
  if (candidates.length === 0) {
    return null;
  }

  const toggle = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  return (
    <fieldset className="flex flex-col gap-1.5 rounded-md border border-[#2C2C34] bg-[#17171B] p-2.5">
      <legend className="px-1 text-[11px] font-semibold text-[#A3A3AD]">
        Références existantes supplémentaires (optionnel · 0 par défaut)
      </legend>
      <div className="flex flex-wrap gap-2">
        {candidates.map((item) => {
          const checked = selectedIds.includes(item.ref_id);
          const label = formatReadableRefLabel(item.ref_id, item.nom_lisible);
          return (
            <label
              key={item.ref_id}
              htmlFor={`${idPrefix}-${item.ref_id}`}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-2 py-1 text-[11px] ${
                checked
                  ? "border-[#34D399] bg-[#13221D] text-[#F2F2F2]"
                  : "border-[#2C2C34] bg-[#121212] text-[#A3A3AD]"
              } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
            >
              <input
                id={`${idPrefix}-${item.ref_id}`}
                type="checkbox"
                checked={checked}
                disabled={disabled}
                onChange={() => toggle(item.ref_id)}
                className="h-3.5 w-3.5 accent-[#34D399]"
              />
              <span className="max-w-[160px] truncate">{label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
