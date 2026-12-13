import { Plus, UserCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { EpisodeReferenceVariant } from "../../contracts/companionSchemas";
import { resolveCompanionMediaUrl } from "../../lib/companionClient";
import { MediaImagePreview } from "../MediaPreview";

export interface CharacterVariantOption {
  value: string;
  label: string;
}

interface CharacterVariantsPanelProps {
  projectId: string;
  episodeId: string;
  isFixture: boolean;
  canLoadCompanionMedia: boolean;
  disabled: boolean;
  defaultCharacter: string;
  characterOptions: CharacterVariantOption[];
  variants: EpisodeReferenceVariant[];
  onCreateVariant: (payload: {
    character: string;
    variant: string;
    description_fr?: string;
  }) => Promise<void>;
}

export function CharacterVariantsPanel({
  projectId,
  episodeId,
  isFixture,
  canLoadCompanionMedia,
  disabled,
  defaultCharacter,
  characterOptions,
  variants,
  onCreateVariant,
}: CharacterVariantsPanelProps) {
  const [character, setCharacter] = useState(defaultCharacter || characterOptions[0]?.value || "");
  const [variantName, setVariantName] = useState("");
  const [descriptionFr, setDescriptionFr] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (defaultCharacter) {
      setCharacter(defaultCharacter);
    } else if (!character && characterOptions[0]?.value) {
      setCharacter(characterOptions[0].value);
    }
  }, [defaultCharacter, characterOptions]);

  const resolvedOptions = useMemo(() => {
    const trimmed = character.trim();
    if (!trimmed || characterOptions.some((opt) => opt.value === trimmed)) {
      return characterOptions;
    }
    return [...characterOptions, { value: trimmed, label: trimmed }];
  }, [character, characterOptions]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const charTrimmed = character.trim();
    const varTrimmed = variantName.trim();
    if (!charTrimmed || !varTrimmed) {
      setLocalError("Renseignez le personnage et le nom de la variante.");
      return;
    }
    setLocalError(null);
    await onCreateVariant({
      character: charTrimmed,
      variant: varTrimmed,
      description_fr: descriptionFr.trim() || undefined,
    });
    setVariantName("");
    setDescriptionFr("");
  };

  return (
    <div className="flex flex-col gap-2.5 rounded-lg border border-[#2C2C34] bg-[#121212] p-2.5">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F2F2F2]">
          <UserCheck className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
          <span>Variantes d&apos;état personnage ({variants.length})</span>
        </span>
        <span className="rounded-full bg-[#38BDF8]/15 px-2 py-0.5 text-[10px] font-semibold text-[#38BDF8]">
          Propre à cet épisode — la Bible reste intacte
        </span>
      </div>

      {variants.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {variants.map((v) => {
            const imgSrc = isFixture
              ? v.media_url
              : canLoadCompanionMedia
                ? resolveCompanionMediaUrl(v.media_url || v.rel_path, projectId, episodeId)
                : null;
            return (
              <li
                key={v.ref_id}
                className="flex items-center gap-2.5 rounded-md border border-[#2C2C34] bg-[#1B1B20] p-2 text-xs"
              >
                <div className="h-11 w-8 shrink-0 overflow-hidden rounded">
                  <MediaImagePreview
                    src={imgSrc}
                    alt={`${v.character_name} — ${v.variant}`}
                    aspectRatio="9 / 16"
                    fallbackTitle={v.variant}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-[#F2F2F2]">
                    {v.character_name} · {v.variant.replace(/_/g, " ")}
                  </p>
                  <p className="truncate text-[10px] text-[#A3A3AD]">{v.filename}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-2 border-t border-[#2C2C34] pt-2">
        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="variant-character-select" className="text-[11px] font-semibold text-[#A3A3AD]">
              Personnage
            </label>
            <select
              id="variant-character-select"
              aria-label="Personnage"
              value={character}
              onChange={(e) => {
                setCharacter(e.target.value);
                if (localError) setLocalError(null);
              }}
              className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 py-1.5 text-xs text-[#F2F2F2] md:min-h-0"
            >
              <option value="">Sélectionner un personnage…</option>
              {resolvedOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="variant-slug-input" className="text-[11px] font-semibold text-[#A3A3AD]">
              Nom de variante
            </label>
            <input
              id="variant-slug-input"
              type="text"
              value={variantName}
              onChange={(e) => {
                setVariantName(e.target.value);
                if (localError) setLocalError(null);
              }}
              placeholder="Ex. manteau_mouille"
              className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 py-1.5 text-xs text-[#F2F2F2] md:min-h-0"
            />
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="variant-desc-input" className="text-[11px] font-semibold text-[#A3A3AD]">
            Apparence pour cet épisode (français)
          </label>
          <input
            id="variant-desc-input"
            type="text"
            value={descriptionFr}
            onChange={(e) => setDescriptionFr(e.target.value)}
            placeholder="Ex. Manteau trempé par la pluie et cheveux collés"
            className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 py-1.5 text-xs text-[#F2F2F2] md:min-h-0"
          />
        </div>

        {localError && (
          <p className="text-xs text-[#FB7185]" role="alert">
            {localError}
          </p>
        )}

        <button
          type="submit"
          disabled={disabled}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-[#38BDF8] bg-[#1B1B20] px-3 text-xs font-bold text-[#38BDF8] hover:bg-[#24242A] disabled:opacity-40 md:h-8 md:min-h-0"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Créer la variante d&apos;état</span>
        </button>
      </form>
    </div>
  );
}
