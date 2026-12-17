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

  if (!resolvedSrc || hasError) {
    return (
      <div
        className="flex max-h-full max-w-full flex-col items-center justify-center gap-2 rounded-lg border border-[#2C2C34] bg-[#0B0B0D] p-4 text-center text-[#A3A3AD]"
        style={{ aspectRatio }}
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
      style={{ aspectRatio }}
    />
  );
}

interface MediaVideoPreviewProps {
  src: string | null;
  poster?: string | null;
  label: string;
  aspectRatio?: string;
  driveWebViewLink?: string | null;
}

export function MediaVideoPreview({
  src,
  poster,
  label,
  aspectRatio = "9 / 16",
  driveWebViewLink,
}: MediaVideoPreviewProps) {
  const fixtureMode = isFixtureModeEnabled();
  const [hasError, setHasError] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const safeSrc = sanitizeMediaSrc(src, fixtureMode);
  const safePoster = sanitizeMediaSrc(poster, fixtureMode);

  useEffect(() => {
    setHasError(false);
    const el = videoRef.current;
    if (el) {
      try {
        el.currentTime = 0;
        el.load();
      } catch {
        // Ignore in environments where HTMLMediaElement.load is not implemented
      }
    }
  }, [safeSrc]);

  if (!safeSrc || hasError) {
    return (
      <div
        className="flex max-h-full max-w-full flex-col items-center justify-center gap-3 rounded-lg border border-[#2C2C34] bg-[#0B0B0D] p-4 text-center"
        style={{ aspectRatio }}
      >
        <Film className="h-8 w-8 text-[#7A7A7A]" aria-hidden="true" />
        <p className="text-xs font-semibold text-[#F2F2F2]">{label}</p>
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
          <p className="text-xs text-[#949494]">
            {fixtureMode
              ? "Aperçu vidéo de démonstration — lecture locale disponible lorsque le poste est connecté."
              : "Flux vidéo disponible lorsque le poste local est connecté."}
          </p>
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
