export interface KeyframeCheckOption {
  id: string;
  label: string;
  badge?: string;
  accentClass?: string;
  badgeClass?: string;
}

interface KeyframeInputCheckListProps {
  legend: string;
  legendClassName?: string;
  options: KeyframeCheckOption[];
  selectedIds: string[];
  disabled: boolean;
  limitReached: boolean;
  onToggle: (id: string) => void;
}

export function KeyframeInputCheckList({
  legend,
  legendClassName = "text-[11px] font-semibold text-[#A3A3AD]",
  options,
  selectedIds,
  disabled,
  limitReached,
  onToggle,
}: KeyframeInputCheckListProps) {
  if (options.length === 0) {
    return null;
  }

  return (
    <fieldset className="flex flex-col gap-1">
      <legend className={legendClassName}>{legend}</legend>
      <div className="flex max-h-28 flex-col gap-1 overflow-y-auto rounded border border-[#2C2C34] bg-[#1B1B20] p-1.5">
        {options.map((opt) => {
          const checked = selectedIds.includes(opt.id);
          return (
            <label
              key={opt.id}
              className="flex min-h-[32px] cursor-pointer items-center justify-between gap-2 rounded px-1.5 py-0.5 text-xs text-[#F2F2F2] hover:bg-[#24242A]"
            >
              <span className="flex min-w-0 items-center gap-2">
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={disabled || (!checked && limitReached)}
                  onChange={() => onToggle(opt.id)}
                  className={`h-3.5 w-3.5 ${opt.accentClass ?? "accent-[#F59E0B]"}`}
                />
                <span className="truncate">{opt.label}</span>
              </span>
              {opt.badge && (
                <span
                  className={
                    opt.badgeClass ??
                    "rounded bg-[#121212] px-1.5 py-0.5 text-[10px] font-semibold text-[#A3A3AD]"
                  }
                >
                  {opt.badge}
                </span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
