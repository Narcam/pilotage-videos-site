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

interface AudioGainPipeline {
  ctx: AudioContext;
  gain: GainNode;
}

const elementGainNodes = new WeakMap<HTMLAudioElement, AudioGainPipeline>();
let sharedAudioContext: AudioContext | null = null;

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === "undefined") {
    return null;
  }
  const win = window as Window & {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

function getOrCreateGainPipeline(audioEl: HTMLAudioElement): AudioGainPipeline | null {
  const existing = elementGainNodes.get(audioEl);
  if (existing) {
    return existing;
  }
  const Ctor = getAudioContextConstructor();
  if (!Ctor) {
    return null;
  }
  try {
    if (!sharedAudioContext) {
      sharedAudioContext = new Ctor();
    }
    const source = sharedAudioContext.createMediaElementSource(audioEl);
    const gain = sharedAudioContext.createGain();
    source.connect(gain);
    gain.connect(sharedAudioContext.destination);
    const pipeline = { ctx: sharedAudioContext, gain };
    elementGainNodes.set(audioEl, pipeline);
    return pipeline;
  } catch {
    return null;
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
    const clampedVol = Math.max(0, Math.min(100, Number.isFinite(volume) ? volume : DEFAULT_UI_VOLUME));
    const linearGain = uiVolumeToLinearGain(clampedVol);
    const fallbackElementVolume = Math.max(0, Math.min(1, clampedVol / 100));

    const pipeline = getOrCreateGainPipeline(audioEl);
    if (pipeline) {
      try {
        pipeline.gain.gain.value = linearGain;
        if (pipeline.ctx.state === "suspended" && typeof pipeline.ctx.resume === "function") {
          void pipeline.ctx.resume().catch(() => {});
        }
      } catch {
        // Fallback below
      }
    }

    try {
      audioEl.volume = fallbackElementVolume;
    } catch {
      // Ignore in restricted environments
    }
  }, [audioRef, volume]);
}
