import { ChevronDown, ChevronUp, Loader2, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { CreateEpisodeReferenceVariantPayload } from "../../lib/companionClient";
import type { CharacterVariantOption } from "./CharacterVariantsPanel";

interface StateVariantCreatorProps {
  disabled: boolean;
  isCreating?: boolean;
  defaultCharacter: string;
  characterOptions: CharacterVariantOption[];
  locationOptions: CharacterVariantOption[];
  elementOptions: CharacterVariantOption[];
  onCreateVariant: (payload: CreateEpisodeReferenceVariantPayload) => Promise<void>;
}

export function StateVariantCreator({
  disabled,
  isCreating = false,
  defaultCharacter,
  characterOptions,
  locationOptions,
  elementOptions,
  onCreateVariant,
}: StateVariantCreatorProps) {
  const [open, setOpen] = useState(false);
  const [entityType, setEntityType] = useState<"personnage" | "lieu" | "element">("personnage");
  const [entityTarget, setEntityTarget] = useState(defaultCharacter || characterOptions[0]?.value || "");
  const [variantName, setVariantName] = useState("");
  const [descriptionFr, setDescriptionFr] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const entityOptions = useMemo(() => {
    if (entityType === "lieu") return locationOptions;
    if (entityType === "element") return elementOptions;
    return characterOptions;
  }, [characterOptions, elementOptions, entityType, locationOptions]);

  useEffect(() => {
    if (entityType === "personnage" && defaultCharacter) {
      setEntityTarget(defaultCharacter);
      return;
    }
    setEntityTarget(entityOptions[0]?.value ?? "");
    // Réinitialise l'entité uniquement au changement de catégorie ou de personnage par défaut.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultCharacter, entityType]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const targetTrimmed = entityTarget.trim();
    const varTrimmed = variantName.trim();
    if (!targetTrimmed || !varTrimmed) {
      setLocalError("Sélectionnez une entité et saisissez un nom de variante.");
      return;
    }
    setLocalError(null);
    await onCreateVariant({
      entity_type: entityType,
      entity: targetTrimmed,
      character: targetTrimmed,
      variant: varTrimmed,
      description_fr: descriptionFr.trim() || undefined,
    });
    setVariantName("");
    setDescriptionFr("");
  };

  return (
    <div className="rounded-md border border-[#2C2C34] bg-[#121212] p-2">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-[36px] w-full items-center justify-between gap-2 px-1 text-left text-xs font-bold text-[#38BDF8]"
      >
        <span>+ Créer une variante d&apos;état (épisode)</span>
        {open ? (
          <ChevronUp className="h-4 w-4 text-[#A3A3AD]" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4 text-[#A3A3AD]" aria-hidden="true" />
        )}
      </button>

      {open && (
        <form
          aria-busy={isCreating}
          onSubmit={(e) => void handleSubmit(e)}
          className="mt-2 flex flex-col gap-2 border-t border-[#2C2C34] pt-2"
        >
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label htmlFor="variant-entity-type" className="text-[11px] font-semibold text-[#A3A3AD]">
                Catégorie
              </label>
              <select
                id="variant-entity-type"
                value={entityType}
                onChange={(e) =>
                  setEntityType(e.target.value as "personnage" | "lieu" | "element")
                }
                className="min-h-[38px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2 text-xs text-[#F2F2F2]"
              >
                <option value="personnage">Personnage</option>
                <option value="lieu">Lieu / Décor</option>
                <option value="element">Autre élément</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="variant-entity-select" className="text-[11px] font-semibold text-[#A3A3AD]">
                Entité
              </label>
              <select
                id="variant-entity-select"
                value={entityTarget}
                onChange={(e) => setEntityTarget(e.target.value)}
                className="min-h-[38px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2 text-xs text-[#F2F2F2]"
              >
                <option value="">Choisir…</option>
                {entityOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label htmlFor="variant-slug-input" className="text-[11px] font-semibold text-[#A3A3AD]">
                Nom de variante
              </label>
              <input
                id="variant-slug-input"
                type="text"
                value={variantName}
                onChange={(e) => setVariantName(e.target.value)}
                placeholder="Ex. Ciré mouillé"
                className="min-h-[38px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 text-xs text-[#F2F2F2]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="variant-desc-input" className="text-[11px] font-semibold text-[#A3A3AD]">
                Apparence (français)
              </label>
              <input
                id="variant-desc-input"
                type="text"
                value={descriptionFr}
                onChange={(e) => setDescriptionFr(e.target.value)}
                placeholder="Ex. Trempé par la pluie"
                className="min-h-[38px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 text-xs text-[#F2F2F2]"
              />
            </div>
          </div>

          {localError && (
            <p className="text-xs text-[#FB7185]" role="alert">
              {localError}
            </p>
          )}

          <button
            type="submit"
            disabled={disabled || isCreating}
            className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-md border border-[#38BDF8] bg-[#1B1B20] px-3 text-xs font-bold text-[#38BDF8] hover:bg-[#24242A] disabled:opacity-40"
          >
            {isCreating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {isCreating ? "Création de la variante en cours…" : "Créer la variante d'état"}
            </span>
          </button>
        </form>
      )}
    </div>
  );
}
