import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";
import type {
  EpisodeScene,
  SceneVoiceRescueResponse,
} from "../../contracts/companionSchemas";
import type {
  UpdateSceneSettingsPayload,
  UpdateSceneVoiceRescuePayload,
} from "../../lib/companionClient";

interface SceneAudioRescueSectionProps {
  scene: EpisodeScene;
  readOnly: boolean;
  onUpdateSettings: (payload: UpdateSceneSettingsPayload) => Promise<void>;
  onUpdateVoiceRescue: (
    payload: UpdateSceneVoiceRescuePayload,
  ) => Promise<SceneVoiceRescueResponse | null>;
}

export function SceneAudioRescueSection({
  scene,
  readOnly,
  onUpdateSettings,
  onUpdateVoiceRescue,
}: SceneAudioRescueSectionProps) {
  const [nativeMusicPresent, setNativeMusicPresent] = useState(
    Boolean(scene.native_music_present),
  );
  const [audioVolume, setAudioVolume] = useState(scene.audio_volume ?? 1);
  const [audioMuted, setAudioMuted] = useState(Boolean(scene.audio_muted));

  const [rescueEnabled, setRescueEnabled] = useState(Boolean(scene.voice_rescue?.enabled));
  const [rescuePath, setRescuePath] = useState(scene.voice_rescue?.voice_rel_path ?? "");
  const [nativeDuckDb, setNativeDuckDb] = useState(scene.voice_rescue?.native_duck_db ?? -14);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setNativeMusicPresent(Boolean(scene.native_music_present));
    setAudioVolume(scene.audio_volume ?? 1);
    setAudioMuted(Boolean(scene.audio_muted));
    setRescueEnabled(Boolean(scene.voice_rescue?.enabled));
    setRescuePath(scene.voice_rescue?.voice_rel_path ?? "");
    setNativeDuckDb(scene.voice_rescue?.native_duck_db ?? -14);
  }, [scene]);

  const handleSaveRescue = async () => {
    if (readOnly) {
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      await onUpdateVoiceRescue({
        enabled: rescueEnabled,
        voice_rel_path: rescuePath.trim() || null,
        native_duck_db: nativeDuckDb,
      });
      setFeedback("Secours vocal enregistré.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Impossible d'enregistrer le secours vocal.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      aria-label="Audio de la scène"
      className="flex flex-col gap-3 rounded-lg border border-[#2C2C34] bg-[#121212] p-3.5 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold text-[#F2F2F2]">Audio de la scène</span>
        {readOnly && (
          <span className="text-[11px] text-[#A3A3AD]">
            {audioMuted ? "Muet" : `Volume ${Math.round(audioVolume * 100)} %`}
            {nativeMusicPresent ? " · Musique déjà présente" : ""}
          </span>
        )}
      </div>

      {!readOnly && (
        <div className="flex flex-col gap-2.5">
          <label className="inline-flex items-center gap-2 text-[#F2F2F2]">
            <input
              type="checkbox"
              checked={nativeMusicPresent}
              onChange={(e) => {
                const next = e.target.checked;
                setNativeMusicPresent(next);
                void onUpdateSettings({ native_music_present: next });
              }}
              className="h-4 w-4 accent-[#A78BFA]"
            />
            <span>Musique déjà présente dans le rush (coupe Lyria sur cette scène)</span>
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex min-w-[180px] flex-1 items-center gap-2 text-[11px] text-[#A3A3AD]">
              <span>Volume :</span>
              <input
                type="range"
                aria-label="Volume audio de la scène"
                min={0}
                max={2}
                step={0.05}
                value={audioVolume}
                onChange={(e) => setAudioVolume(Number(e.target.value))}
                onMouseUp={() => void onUpdateSettings({ audio_volume: audioVolume })}
                onTouchEnd={() => void onUpdateSettings({ audio_volume: audioVolume })}
                onBlur={() => void onUpdateSettings({ audio_volume: audioVolume })}
                className="flex-1 accent-[#38BDF8]"
              />
              <span className="w-10 text-right tabular-nums text-[#F2F2F2]">
                {Math.round(audioVolume * 100)}%
              </span>
            </label>

            <button
              type="button"
              onClick={() => {
                const next = !audioMuted;
                setAudioMuted(next);
                void onUpdateSettings({ audio_muted: next });
              }}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded border px-3 text-[11px] font-bold ${
                audioMuted
                  ? "border-[#FB7185] bg-[#261318] text-[#FB7185]"
                  : "border-[#7A7A7A] bg-[#1B1B20] text-[#F2F2F2]"
              }`}
            >
              {audioMuted ? (
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{audioMuted ? "Muet" : "Son actif"}</span>
            </button>
          </div>

          <details className="rounded border border-[#2C2C34] bg-[#1B1B20] p-2.5">
            <summary className="cursor-pointer font-semibold text-[#A3A3AD]">
              ⚙ Technique — Secours vocal
            </summary>
            <div className="mt-2.5 flex flex-col gap-2">
              <label className="inline-flex items-center gap-2 text-[#F2F2F2]">
                <input
                  type="checkbox"
                  checked={rescueEnabled}
                  onChange={(e) => setRescueEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[#F59E0B]"
                />
                <span>Activer le secours vocal sur cette scène</span>
              </label>

              <label className="flex flex-col gap-1 text-[11px] text-[#A3A3AD]">
                <span>Piste voix de secours (chemin relatif)</span>
                <input
                  type="text"
                  value={rescuePath}
                  onChange={(e) => setRescuePath(e.target.value)}
                  placeholder="03_AUDIO/voice_rescue/SC01_voix.wav"
                  className="rounded border border-[#7A7A7A] bg-[#121212] px-2 py-1.5 text-xs text-[#F2F2F2]"
                />
              </label>

              <label className="flex items-center gap-2 text-[11px] text-[#A3A3AD]">
                <span>Atténuation son natif (dB) :</span>
                <input
                  type="number"
                  min={-36}
                  max={0}
                  step={1}
                  value={nativeDuckDb}
                  onChange={(e) => setNativeDuckDb(Number(e.target.value))}
                  className="w-20 rounded border border-[#7A7A7A] bg-[#121212] px-2 py-1 text-xs text-[#F2F2F2]"
                />
              </label>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSaveRescue()}
                className="self-start rounded bg-[#F59E0B] px-3 py-1.5 text-[11px] font-bold text-[#121212] hover:opacity-90 disabled:opacity-45"
              >
                Enregistrer le secours vocal
              </button>
            </div>
          </details>
        </div>
      )}

      {feedback && (
        <p role="status" className="text-[11px] font-semibold text-[#34D399]">
          {feedback}
        </p>
      )}
      {errorMsg && (
        <p role="alert" className="text-[11px] font-semibold text-[#FB7185]">
          {errorMsg}
        </p>
      )}
    </section>
  );
}
