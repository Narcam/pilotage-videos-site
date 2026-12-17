import { useEffect, type RefObject } from "react";

const DEFAULT_UI_VOLUME = 65;
const MIN_VOLUME_DB = -60;
const MAX_VOLUME_DB = 12;

export function uiVolumeToDb(volume: number): number {
  const v = Math.max(0, Math.min(100, Number.isFinite(volume) ? volume : DEFAULT_UI_VOLUME));
  if (v <= 0) {
    return MIN_VOLUME_DB;
  }
  const db = 20 * Math.log10(v / DEFAULT_UI_VOLUME);
  return Math.round(Math.max(MIN_VOLUME_DB, Math.min(MAX_VOLUME_DB, db)) * 100) / 100;
}

export function uiVolumeToLinearGain(volume: number): number {
  const v = Math.max(0, Math.min(100, Number.isFinite(volume) ? volume : DEFAULT_UI_VOLUME));
  if (v <= 0) {
    return 0;
  }
  const db = uiVolumeToDb(v);
  return Math.pow(10, db / 20);
}

export function uiVolumeToElementVolume(volume: number): number {
  const clampedVol = Math.max(
    0,
    Math.min(100, Number.isFinite(volume) ? volume : DEFAULT_UI_VOLUME),
  );
  if (clampedVol <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(1, Math.pow(clampedVol / 100, 1.6)));
}

export function applyAudioElementVolume(
  audioEl: HTMLAudioElement | null,
  volume?: number,
): void {
  if (!audioEl || volume === undefined) {
    return;
  }
  try {
    audioEl.muted = false;
    audioEl.volume = uiVolumeToElementVolume(volume);
  } catch {
    // Ignore in restricted environments
  }
}

export function useAudioTrackGain(
  audioRef: RefObject<HTMLAudioElement | null>,
  volume?: number,
): void {
  useEffect(() => {
    const audioEl = audioRef.current;
    if (!audioEl || volume === undefined) {
      return;
    }
    const syncVolume = () => applyAudioElementVolume(audioEl, volume);
    syncVolume();
    audioEl.addEventListener("loadedmetadata", syncVolume);
    audioEl.addEventListener("play", syncVolume);
    return () => {
      audioEl.removeEventListener("loadedmetadata", syncVolume);
      audioEl.removeEventListener("play", syncVolume);
    };
  }, [audioRef, volume]);
}
