import type { EpisodePlan } from "../../contracts/companionSchemas";

export type FabricationStyle = "ANIMATION_FLOW" | "KEN_BURNS_2D";

interface FabricationModeControlProps {
  idPrefix: string;
  value: EpisodePlan["niveau_fabrication"];
  disabled?: boolean;
  onChange: (next: EpisodePlan["niveau_fabrication"]) => void;
}

export function FabricationModeControl({
  idPrefix,
  value,
  disabled = false,
  onChange,
}: FabricationModeControlProps) {
  const animationStyle: FabricationStyle =
    value === "KEN_BURNS_2D" ? "KEN_BURNS_2D" : "ANIMATION_FLOW";
  const lipsyncChecked = value === "LIPSYNC_LOCAL";

  const handleStyleChange = (nextStyle: FabricationStyle) => {
    if (nextStyle === "KEN_BURNS_2D") {
      onChange("KEN_BURNS_2D");
      return;
    }
    onChange(lipsyncChecked ? "LIPSYNC_LOCAL" : "ANIMATION_FLOW");
  };

  const handleLipsyncToggle = (checked: boolean) => {
    if (animationStyle === "KEN_BURNS_2D") {
      return;
    }
    onChange(checked ? "LIPSYNC_LOCAL" : "ANIMATION_FLOW");
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-1">
        <label
          htmlFor={`${idPrefix}-style`}
          className="text-xs font-semibold text-[#A3A3AD]"
        >
          Style d&apos;animation
        </label>
        <select
          id={`${idPrefix}-style`}
          aria-label="Style d'animation"
          disabled={disabled}
          value={animationStyle}
          onChange={(e) => handleStyleChange(e.target.value as FabricationStyle)}
          className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#121212] px-2.5 py-1.5 text-xs text-[#F2F2F2] disabled:opacity-45 md:min-h-0"
        >
          <option value="ANIMATION_FLOW">Animation Google Flow</option>
          <option value="KEN_BURNS_2D">Image animée 2D</option>
        </select>
      </div>

      <label
        htmlFor={`${idPrefix}-lipsync`}
        className={`flex items-start gap-2 rounded-md border border-[#2C2C34] bg-[#121212] p-2 text-xs ${
          animationStyle === "KEN_BURNS_2D" || disabled
            ? "cursor-not-allowed opacity-50"
            : "cursor-pointer"
        }`}
      >
        <input
          id={`${idPrefix}-lipsync`}
          type="checkbox"
          checked={lipsyncChecked}
          disabled={disabled || animationStyle === "KEN_BURNS_2D"}
          onChange={(e) => handleLipsyncToggle(e.target.checked)}
          className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#A78BFA]"
        />
        <span className="flex flex-col gap-0.5">
          <span className="font-semibold text-[#F2F2F2]">
            Synchronisation labiale PC (visage parlant face caméra)
          </span>
          <span className="text-[11px] leading-snug text-[#949494]">
            Applique la synchro des lèvres par-dessus la vidéo du clip et verrouille la bouche
            fermée dans le prompt.
          </span>
        </span>
      </label>
    </div>
  );
}
