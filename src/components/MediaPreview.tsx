import { useEffect, useRef, useState } from "react";
import { Film, Image as ImageIcon, Volume2 } from "lucide-react";
import { applyAudioElementVolume, useAudioTrackGain } from "../hooks/useAudioTrackGain";
import { useDriveMediaUrl } from "../hooks/useDriveMediaUrl";
import { COMPANION_BASE_URL } from "../lib/companionClient";
import { isFixtureModeEnabled } from "../lib/fixtureData";

function sanitizeMediaSrc(
  src: string | null | undefined,
  fixtureMode: boolean,
): string | null {
  if (!src) {
    return null;
  }
  if (
    fixtureMode &&
    (src.startsWith(COMPANION_BASE_URL) || src.includes("127.0.0.1:5185"))
  ) {
    return null;
  }
  return src;
}

interface MediaImagePreviewProps {
  src: string | null;
  driveFileId?: string | null;
  driveToken?: string | null;
  alt: string;
  aspectRatio?: string;
  fallbackTitle?: string;
  emptyMessage?: string;
}

export function MediaImagePreview({
  src,
  driveFileId,
  driveToken,
  alt,
  aspectRatio = "9 / 16",
  fallbackTitle = "Image clé",
  emptyMessage,
}: MediaImagePreviewProps) {
  const fixtureMode = isFixtureModeEnabled();
  const { objectUrl } = useDriveMediaUrl(driveFileId, driveToken);
  const [hasError, setHasError] = useState(false);
  const resolvedSrc = sanitizeMediaSrc(objectUrl ?? src, fixtureMode);

  useEffect(() => {
    setHasError(false);
  }, [resolvedSrc]);

  const hasExplicitAspectRatio = Boolean(aspectRatio && aspectRatio !== "auto");

  if (!resolvedSrc || hasError) {
    return (
      <div
        className={`flex max-h-full max-w-full flex-col items-center justify-center gap-2 rounded-lg border border-[#2C2C34] bg-[#0B0B0D] p-4 text-center text-[#A3A3AD]${
          hasExplicitAspectRatio ? "" : " h-full w-full"
        }`}
        style={hasExplicitAspectRatio ? { aspectRatio } : undefined}
      >
        <ImageIcon className="h-7 w-7 text-[#7A7A7A]" aria-hidden="true" />
        <span className="text-xs font-semibold text-[#F2F2F2]">{fallbackTitle}</span>
        <span className="text-xs text-[#949494]">
          {emptyMessage ?? "Aperçu visuel indisponible hors ligne"}
        </span>
      </div>
    );
  }

  return (
    <img
      key={resolvedSrc}
      src={resolvedSrc}
      alt={alt}
      onError={() => setHasError(true)}
      className="h-full max-h-full w-full max-w-full rounded-lg border border-[#2C2C34] bg-[#0B0B0D] object-contain"
      style={hasExplicitAspectRatio ? { aspectRatio } : undefined}
    />
  );
}

export function getActiveTrimRange(
  trimStartSec: number | null | undefined,
  trimEndSec: number | null | undefined,
): { start: number; end: number; duration: number } | null {
  if (
    typeof trimStartSec !== "number" ||
    typeof trimEndSec !== "number" ||
    !Number.isFinite(trimStartSec) ||
    !Number.isFinite(trimEndSec) ||
    trimEndSec <= trimStartSec
  ) {
    return null;
  }
  return {
    start: trimStartSec,
    end: trimEndSec,
    duration: trimEndSec - trimStartSec,
  };
}

export function formatBoundedTrimLabel(
  trimStartSec: number | null | undefined,
  trimEndSec: number | null | undefined,
): string | null {
  const range = getActiveTrimRange(trimStartSec, trimEndSec);
  if (!range) {
    return null;
  }
  const fmt = (n: number) => n.toFixed(1).replace(".", ",");
  return `Lecture bornée : ${fmt(range.start)} s – ${fmt(range.end)} s (${fmt(range.duration)} s)`;
}

interface MediaVideoPreviewProps {
  src: string | null;
  poster?: string | null;
  label: string;
  aspectRatio?: string;
  driveWebViewLink?: string | null;
  trimStartSec?: number | null;
  trimEndSec?: number | null;
  emptyMessage?: string;
}

export function MediaVideoPreview({
  src,
  poster,
  label,
  aspectRatio = "9 / 16",
  driveWebViewLink,
  trimStartSec = null,
  trimEndSec = null,
  emptyMessage,
}: MediaVideoPreviewProps) {
  const fixtureMode = isFixtureModeEnabled();
  const [hasError, setHasError] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const safeSrc = sanitizeMediaSrc(src, fixtureMode);
  const safePoster = sanitizeMediaSrc(poster, fixtureMode);
  const trimRange = getActiveTrimRange(trimStartSec, trimEndSec);
  const hasActiveTrim = trimRange !== null;
  const activeTrimStart = trimRange?.start ?? null;
  const activeTrimEnd = trimRange?.end ?? null;

  const clampTrimToStart = () => {
    const el = videoRef.current;
    if (!el || activeTrimStart === null || activeTrimEnd === null) {
      return;
    }
    if (el.currentTime < activeTrimStart || el.currentTime >= activeTrimEnd) {
      try {
        el.currentTime = activeTrimStart;
      } catch {
        // Ignore in environments where HTMLMediaElement seeking is unsupported
      }
    }
  };

  const enforceTrimEnd = () => {
    const el = videoRef.current;
    if (!el || activeTrimEnd === null) {
      return;
    }
    if (el.currentTime >= activeTrimEnd) {
      try {
        el.pause();
        el.currentTime = activeTrimEnd;
      } catch {
        // Ignore in environments where HTMLMediaElement playback APIs are unsupported
      }
    }
  };

  useEffect(() => {
    setHasError(false);
    const el = videoRef.current;
    if (el) {
      try {
        el.currentTime = activeTrimStart ?? 0;
        el.load();
      } catch {
        // Ignore in environments where HTMLMediaElement.load is not implemented
      }
    }
  }, [safeSrc]);

  useEffect(() => {
    clampTrimToStart();
  }, [hasActiveTrim, activeTrimStart, activeTrimEnd]);

  if (!safeSrc || hasError) {
    const isLoadError = hasError && Boolean(safeSrc);
    const fallbackMessage = isLoadError
      ? "Impossible de charger cette vidéo depuis le poste local. Relancez l'aperçu ou vérifiez le fichier."
      : (emptyMessage ??
        (fixtureMode
          ? "Aperçu vidéo de démonstration — lecture locale disponible lorsque le poste est connecté."
          : "Flux vidéo disponible lorsque le poste local est connecté."));
    return (
      <div
        className="flex max-h-full max-w-full flex-col items-center justify-center gap-3 rounded-lg border border-[#2C2C34] bg-[#0B0B0D] p-4 text-center"
        style={{ aspectRatio }}
      >
        <Film className="h-8 w-8 text-[#7A7A7A]" aria-hidden="true" />
        <p className="text-xs font-semibold text-[#F2F2F2]">{label}</p>
        {isLoadError && <p className="text-xs text-[#949494]">{fallbackMessage}</p>}
        {driveWebViewLink ? (
          <a
            href={driveWebViewLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-[#38BDF8] px-3 text-xs font-bold text-[#121212] hover:opacity-90 md:h-9 md:min-h-0 md:min-w-0"
          >
            Ouvrir la vidéo sur Google Drive
          </a>
        ) : (
          !isLoadError && <p className="text-xs text-[#949494]">{fallbackMessage}</p>
        )}
      </div>
    );
  }

  return (
    <video
      key={safeSrc}
      ref={videoRef}
      src={safeSrc}
      poster={safePoster ?? undefined}
      controls
      preload="metadata"
      aria-label={label}
      onLoadedMetadata={clampTrimToStart}
      onPlay={clampTrimToStart}
      onTimeUpdate={enforceTrimEnd}
      onError={() => setHasError(true)}
      className="h-full max-h-full w-full max-w-full rounded-lg border border-[#2C2C34] bg-[#0B0B0D] object-contain"
      style={{ aspectRatio }}
    />
  );
}

interface MediaAudioPreviewProps {
  src: string | null;
  label: string;
  volume?: number;
}

export function MediaAudioPreview({ src, label, volume }: MediaAudioPreviewProps) {
  const fixtureMode = isFixtureModeEnabled();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const safeSrc = sanitizeMediaSrc(src, fixtureMode);
  useAudioTrackGain(audioRef, volume);

  useEffect(() => {
    const el = audioRef.current;
    if (el) {
      try {
        el.currentTime = 0;
        el.load();
      } catch {
        // Ignore in environments where HTMLMediaElement.load is not implemented
      }
    }
  }, [safeSrc]);

  if (!safeSrc) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] px-3 py-2 text-xs text-[#949494]">
        <Volume2 className="h-4 w-4 text-[#7A7A7A]" aria-hidden="true" />
        <span>
          {fixtureMode
            ? `${label} — aperçu audio de démonstration (poste local requis)`
            : `${label} — écoute disponible sur le poste local`}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1 rounded-lg border border-[#2C2C34] bg-[#121212] p-2.5">
      <span className="text-xs font-semibold text-[#A3A3AD]">{label}</span>
      <audio
        key={safeSrc}
        ref={audioRef}
        src={safeSrc}
        controls
        preload="metadata"
        aria-label={label}
        onPlay={() => applyAudioElementVolume(audioRef.current, volume)}
        onLoadedMetadata={() => applyAudioElementVolume(audioRef.current, volume)}
        className="h-8 w-full"
      />
    </div>
  );
}
