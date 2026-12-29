import type { InspirationImageItem } from "../../contracts/companionSchemas";

interface ReferenceInspirationPickerProps {
  idPrefix: string;
  inspirations: InspirationImageItem[];
  selectedIds: string[];
  disabled?: boolean;
  onChange: (nextIds: string[]) => void;
}

export function ReferenceInspirationPicker({
  idPrefix,
  inspirations,
  selectedIds,
  disabled = false,
  onChange,
}: ReferenceInspirationPickerProps) {
  if (inspirations.length === 0) {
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
        Guides d&apos;inspiration à joindre (optionnel · 0 par défaut)
      </legend>
      <div className="flex flex-wrap gap-2">
        {inspirations.map((item) => {
          const checked = selectedIds.includes(item.id);
          const note = item.note_fr?.trim();
          const fullTitle = note ? `${item.filename} — ${note}` : item.filename;
          return (
            <label
              key={item.id}
              htmlFor={`${idPrefix}-${item.id}`}
              title={fullTitle}
              className={`inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded border px-2 py-1 text-[11px] ${
                checked
                  ? "border-[#38BDF8] bg-[#101C24] text-[#F2F2F2]"
                  : "border-[#2C2C34] bg-[#121212] text-[#A3A3AD]"
              } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
            >
              <input
                id={`${idPrefix}-${item.id}`}
                type="checkbox"
                checked={checked}
                disabled={disabled}
                onChange={() => toggle(item.id)}
                className="h-3.5 w-3.5 accent-[#38BDF8]"
              />
              <span className="max-w-[140px] truncate font-medium">{item.filename}</span>
              {note && (
                <span className="max-w-[140px] truncate text-[10px] text-[#A3A3AD]">
                  ({note})
                </span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
