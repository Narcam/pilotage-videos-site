import { CheckCircle2, Clapperboard } from "lucide-react";
import { useEffect, useState } from "react";
import type {
  CartonCard,
  CartonsConfig,
  CartonStyle,
} from "../../contracts/companionSchemas";

interface FilmCartonsPanelProps {
  cartons: CartonsConfig | null | undefined;
  onSaveCartons: (payload: CartonsConfig) => Promise<CartonsConfig | null>;
}

interface CartonDraft {
  enabled: boolean;
  text: string;
  subtitle: string;
  duration_sec: number;
  style: CartonStyle;
}

function toDraft(card?: CartonCard | null): CartonDraft {
  const extraText =
    card && typeof (card as Record<string, unknown>).text_fr === "string"
      ? String((card as Record<string, unknown>).text_fr)
      : "";
  const extraSubtitle =
    card && typeof (card as Record<string, unknown>).subtitle_fr === "string"
      ? String((card as Record<string, unknown>).subtitle_fr)
      : "";
  return {
    enabled: Boolean(card?.enabled),
    text: card?.text ?? extraText,
    subtitle: card?.subtitle ?? extraSubtitle,
    duration_sec: card?.duration_sec ?? 3,
    style: card?.style ?? "solid_bg",
  };
}

function CartonCardEditor({
  idPrefix,
  title,
  value,
  onChange,
}: {
  idPrefix: string;
  title: string;
  value: CartonDraft;
  onChange: (next: CartonDraft) => void;
}) {
  return (
    <div className="flex flex-col gap-2.5 rounded-lg border border-[#2C2C34] bg-[#121212] p-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-[#F2F2F2]">{title}</span>
        <label className="inline-flex items-center gap-1.5 text-[11px] text-[#A3A3AD]">
          <input
            type="checkbox"
            aria-label={`Activer ${title}`}
            checked={value.enabled}
            onChange={(e) => onChange({ ...value, enabled: e.target.checked })}
            className="h-4 w-4 accent-[#F59E0B]"
          />
          <span>Activé</span>
        </label>
      </div>

      {value.enabled && (
        <div className="flex flex-col gap-2">
          <label className="flex flex-col gap-1 text-[11px] text-[#A3A3AD]">
            <span>Texte principal</span>
            <input
              id={`${idPrefix}-text`}
              type="text"
              aria-label={`Texte principal (${title})`}
              value={value.text}
              onChange={(e) => onChange({ ...value, text: e.target.value })}
              placeholder="Ex. Épisode 1 — La Brume"
              className="min-h-[38px] rounded border border-[#7A7A7A] bg-[#1B1B20] px-2.5 text-xs text-[#F2F2F2]"
            />
          </label>

          <label className="flex flex-col gap-1 text-[11px] text-[#A3A3AD]">
            <span>Sous-titre (optionnel)</span>
            <input
              id={`${idPrefix}-subtitle`}
              type="text"
              aria-label={`Sous-titre (${title})`}
              value={value.subtitle}
              onChange={(e) => onChange({ ...value, subtitle: e.target.value })}
              placeholder="Ex. Une histoire de..."
              className="min-h-[38px] rounded border border-[#7A7A7A] bg-[#1B1B20] px-2.5 text-xs text-[#F2F2F2]"
            />
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-[11px] text-[#A3A3AD]">
              <span>Durée (s) :</span>
              <input
                type="number"
                aria-label={`Durée en secondes (${title})`}
                min={1}
                max={15}
                step={0.5}
                value={value.duration_sec}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  onChange({
                    ...value,
                    duration_sec: Number.isFinite(n) ? Math.min(15, Math.max(1, n)) : 3,
                  });
                }}
                className="w-20 rounded border border-[#7A7A7A] bg-[#1B1B20] px-2 py-1 text-xs text-[#F2F2F2]"
              />
            </label>

            <label className="flex items-center gap-2 text-[11px] text-[#A3A3AD]">
              <span>Style :</span>
              <select
                aria-label={`Style (${title})`}
                value={value.style}
                onChange={(e) => onChange({ ...value, style: e.target.value as CartonStyle })}
                className="min-h-[34px] rounded border border-[#7A7A7A] bg-[#1B1B20] px-2 text-xs text-[#F2F2F2]"
              >
                <option value="solid_bg">Fond uni</option>
                <option value="fade_over_video">Fondu sur la vidéo</option>
              </select>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

export function FilmCartonsPanel({ cartons, onSaveCartons }: FilmCartonsPanelProps) {
  const [titleDraft, setTitleDraft] = useState<CartonDraft>(() => toDraft(cartons?.title_card));
  const [endDraft, setEndDraft] = useState<CartonDraft>(() => toDraft(cartons?.end_card));
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setTitleDraft(toDraft(cartons?.title_card));
    setEndDraft(toDraft(cartons?.end_card));
  }, [cartons]);

  const handleSave = async () => {
    setErrorMsg(null);
    setFeedback(null);
    if (titleDraft.enabled && !titleDraft.text.trim()) {
      setErrorMsg("Le texte principal du carton d'ouverture est requis lorsqu'il est activé.");
      return;
    }
    if (endDraft.enabled && !endDraft.text.trim()) {
      setErrorMsg("Le texte principal du carton de fin est requis lorsqu'il est activé.");
      return;
    }
    setBusy(true);
    try {
      await onSaveCartons({
        title_card: {
          enabled: titleDraft.enabled,
          text: titleDraft.text.trim(),
          subtitle: titleDraft.subtitle.trim() || null,
          duration_sec: titleDraft.duration_sec,
          style: titleDraft.style,
        },
        end_card: {
          enabled: endDraft.enabled,
          text: endDraft.text.trim(),
          subtitle: endDraft.subtitle.trim() || null,
          duration_sec: endDraft.duration_sec,
          style: endDraft.style,
        },
      });
      setFeedback("Cartons titre et fin enregistrés.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Impossible d'enregistrer les cartons.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <article
      aria-label="Cartons Titre et Fin"
      className="flex min-w-0 flex-col gap-3 rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5"
    >
      <div className="flex items-center gap-2">
        <Clapperboard className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
        <h2 className="text-base font-bold text-[#F2F2F2]">Cartons Titre &amp; Fin</h2>
      </div>

      <CartonCardEditor
        idPrefix="title-card"
        title="Carton d'ouverture"
        value={titleDraft}
        onChange={setTitleDraft}
      />

      <CartonCardEditor
        idPrefix="end-card"
        title="Carton de fin"
        value={endDraft}
        onChange={setEndDraft}
      />

      {errorMsg && (
        <p role="alert" className="rounded border border-[#FB7185] bg-[#261318] px-3 py-2 text-xs font-semibold text-[#FB7185]">
          {errorMsg}
        </p>
      )}
      {feedback && (
        <p role="status" className="flex items-center gap-1.5 rounded border border-[#34D399] bg-[#121212] px-3 py-2 text-xs font-semibold text-[#34D399]">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </p>
      )}

      <button
        type="button"
        disabled={busy}
        onClick={() => void handleSave()}
        className="self-start rounded-lg bg-[#A78BFA] px-4 py-2 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-45"
      >
        Enregistrer les cartons
      </button>
    </article>
  );
}
