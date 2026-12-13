import { Loader2, Plus, UserCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { EpisodeReferenceVariant } from "../../contracts/companionSchemas";
import { resolveCompanionMediaUrl } from "../../lib/companionClient";
import { MediaImagePreview } from "../MediaPreview";
import { ImageLightboxDialog, type LightboxImageItem } from "../ui/ImageLightboxDialog";

export interface CharacterVariantOption {
  value: string;
  label: string;
}

export function extractVariantBaseRefId(refId: string): string {
  const idx = refId.indexOf("__");
  return (idx >= 0 ? refId.slice(0, idx) : refId).toLowerCase();
}

export function formatVariantRefIdLabel(refId: string): string {
  const idx = refId.indexOf("__");
  if (idx >= 0) {
    const basePart = refId
      .slice(0, idx)
      .replace(/^REF_PERSO_/i, "")
      .replace(/_/g, " ")
      .trim();
    const variantPart = refId
      .slice(idx + 2)
      .replace(/_/g, " ")
      .trim();
    return `${basePart} · ${variantPart}`;
  }
  return refId.replace(/^REF_PERSO_/i, "").replace(/_/g, " ").trim();
}

export function toggleClipCharacterVariant(
  currentVariants: readonly string[],
  variantRefId: string,
  baseRefId?: string,
): string[] {
  if (currentVariants.includes(variantRefId)) {
    return currentVariants.filter((id) => id !== variantRefId);
  }
  const targetBase = (baseRefId || extractVariantBaseRefId(variantRefId)).toLowerCase();
  const withoutSameCharacter = currentVariants.filter(
    (id) => extractVariantBaseRefId(id) !== targetBase,
  );
  return [...withoutSameCharacter, variantRefId];
}

interface CharacterVariantsPanelProps {
  projectId: string;
  episodeId: string;
  isFixture: boolean;
  canLoadCompanionMedia: boolean;
  disabled: boolean;
  readOnly?: boolean;
  isCreating?: boolean;
  defaultCharacter: string;
  characterOptions: CharacterVariantOption[];
  variants: EpisodeReferenceVariant[];
  activeVariantRefIds?: readonly string[];
  onToggleClipVariant?: (nextVariants: string[]) => Promise<void>;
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
  readOnly = false,
  isCreating = false,
  defaultCharacter,
  characterOptions,
  variants,
  activeVariantRefIds = [],
  onToggleClipVariant,
  onCreateVariant,
}: CharacterVariantsPanelProps) {
  const [character, setCharacter] = useState(defaultCharacter || characterOptions[0]?.value || "");
  const [variantName, setVariantName] = useState("");
  const [descriptionFr, setDescriptionFr] = useState("");
  const [localCreating, setLocalCreating] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [lightboxState, setLightboxState] = useState<{
    title: string;
    subtitle: string;
    items: LightboxImageItem[];
    initialIndex: number;
  } | null>(null);
  const creating = Boolean(isCreating || localCreating);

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
    if (readOnly) {
      return;
    }
    const charTrimmed = character.trim();
    const varTrimmed = variantName.trim();
    if (!charTrimmed || !varTrimmed) {
      setLocalError("Renseignez le personnage et le nom de la variante.");
      return;
    }
    setLocalError(null);
    setLocalCreating(true);
    try {
      await onCreateVariant({
        character: charTrimmed,
        variant: varTrimmed,
        description_fr: descriptionFr.trim() || undefined,
      });
      setVariantName("");
      setDescriptionFr("");
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : "Impossible de créer la variante d'état.",
      );
    } finally {
      setLocalCreating(false);
    }
  };

  const resolveVariantUrl = (urlOrRel: string | null | undefined): string | null => {
    if (!urlOrRel) {
      return null;
    }
    if (isFixture) {
      return urlOrRel;
    }
    if (canLoadCompanionMedia) {
      return resolveCompanionMediaUrl(urlOrRel, projectId, episodeId);
    }
    if (
      urlOrRel.startsWith("https://") ||
      urlOrRel.startsWith("data:") ||
      urlOrRel.startsWith("blob:")
    ) {
      return urlOrRel;
    }
    return null;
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
            const imgSrc = resolveVariantUrl(v.media_url || v.rel_path);
            const cleanChar = v.character_name
              .replace(/^REF_PERSO_/i, "")
              .replace(/_/g, " ")
              .trim();
            const cleanVar = v.variant.replace(/_/g, " ").trim();
            const displayName = `${cleanChar} · ${cleanVar}`;
            const isActiveOnClip = activeVariantRefIds.includes(v.ref_id);
            const lightboxItems: LightboxImageItem[] =
              v.versions.length > 0
                ? v.versions.map((ver, idx) => ({
                    src: resolveVariantUrl(ver.media_url ?? ver.rel_path),
                    alt: `${displayName} — ${ver.label || `Essai ${idx + 1}`}`,
                    label: ver.label || `Essai ${idx + 1}`,
                  }))
                : [
                    {
                      src: imgSrc,
                      alt: displayName,
                      label: v.filename,
                    },
                  ];
            return (
              <li
                key={v.ref_id}
                className={`flex flex-wrap items-center gap-2.5 rounded-md border bg-[#1B1B20] p-2 text-xs ${
                  isActiveOnClip ? "border-[#38BDF8]" : "border-[#2C2C34]"
                }`}
              >
                <button
                  type="button"
                  aria-label={`Agrandir la variante (${cleanChar} - ${cleanVar})`}
                  onClick={() =>
                    setLightboxState({
                      title: displayName,
                      subtitle: `Variante d'état · ${v.filename}`,
                      items: lightboxItems,
                      initialIndex: Math.max(0, v.active_version - 1),
                    })
                  }
                  className="h-11 w-8 shrink-0 overflow-hidden rounded border border-transparent transition-colors hover:border-[#F59E0B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                >
                  <MediaImagePreview
                    src={imgSrc}
                    alt={`${v.character_name} — ${v.variant}`}
                    aspectRatio="9 / 16"
                    fallbackTitle={v.variant}
                  />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-[#F2F2F2]">{displayName}</p>
                  <p className="truncate text-[10px] text-[#A3A3AD]">{v.filename}</p>
                  {!readOnly && onToggleClipVariant ? (
                    <label className="mt-1 inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-[#F2F2F2] md:min-h-0">
                      <input
                        type="checkbox"
                        aria-label={`Utiliser sur ce clip (${cleanVar})`}
                        checked={isActiveOnClip}
                        disabled={disabled || creating}
                        onChange={() =>
                          void onToggleClipVariant(
                            toggleClipCharacterVariant(
                              activeVariantRefIds,
                              v.ref_id,
                              v.base_ref_id,
                            ),
                          )
                        }
                        className="h-3.5 w-3.5 accent-[#38BDF8]"
                      />
                      <span>Utiliser sur ce clip</span>
                    </label>
                  ) : (
                    isActiveOnClip && (
                      <span className="mt-1 inline-block rounded bg-[#38BDF8]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#38BDF8]">
                        Active sur ce clip
                      </span>
                    )
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!readOnly && (
        <form
          aria-busy={creating}
          onSubmit={(e) => void handleSubmit(e)}
          className="flex flex-col gap-2 border-t border-[#2C2C34] pt-2"
        >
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
              placeholder="Ex. Manteau mouillé"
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
          disabled={disabled || creating}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-[#38BDF8] bg-[#1B1B20] px-3 text-xs font-bold text-[#38BDF8] hover:bg-[#24242A] disabled:opacity-40 md:h-8 md:min-h-0"
        >
          {creating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>
            {creating ? "Création de la variante en cours…" : "Créer la variante d'état"}
          </span>
        </button>
      </form>
      )}

      <ImageLightboxDialog
        open={Boolean(lightboxState)}
        onOpenChange={(open) => {
          if (!open) {
            setLightboxState(null);
          }
        }}
        title={lightboxState?.title ?? ""}
        subtitle={lightboxState?.subtitle}
        items={lightboxState?.items ?? []}
        initialIndex={lightboxState?.initialIndex ?? 0}
      />
    </div>
  );
}
