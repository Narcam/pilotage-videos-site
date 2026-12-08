import { useEffect, useId, useMemo, useState } from "react";
import { useStudioStore } from "../../hooks/useStudioStore";
import type { GetWaveformQuery } from "../../lib/companionClient";
import { buildDeterministicWaveform } from "../../lib/fixtureData";

interface WaveformTrackProps {
  label: string;
  peaks?: number[];
  seed?: string;
  waveformQuery?: GetWaveformQuery;
  color?: string;
  height?: number;
  buckets?: number;
  className?: string;
}

export function WaveformTrack({
  label,
  peaks,
  seed = "waveform",
  waveformQuery,
  color = "#34D399",
  height = 28,
  buckets = 36,
  className = "",
}: WaveformTrackProps) {
  const { isFixture, connectionState, loadWaveform } = useStudioStore();
  const [fetchedPeaks, setFetchedPeaks] = useState<number[] | null>(null);
  const clipTitleId = useId();

  const queryKey = waveformQuery
    ? waveformQuery.source === "sfx"
      ? `sfx:${waveformQuery.family}:${waveformQuery.filename}:${buckets}`
      : `ep:${waveformQuery.rel_path}:${buckets}`
    : "";

  useEffect(() => {
    if (!waveformQuery || (peaks && peaks.length > 0)) {
      return;
    }
    if (isFixture || connectionState !== "connected_pc") {
      return;
    }
    let cancelled = false;
    void loadWaveform({ ...waveformQuery, buckets })
      .then((res) => {
        if (!cancelled && res.peaks.length > 0) {
          setFetchedPeaks(res.peaks);
        }
      })
      .catch(() => {
        // Fallback to deterministic visual peaks
      });
    return () => {
      cancelled = true;
    };
  }, [buckets, connectionState, isFixture, loadWaveform, peaks, queryKey, waveformQuery]);

  const bars = useMemo(() => {
    if (peaks && peaks.length > 0) {
      return peaks;
    }
    if (fetchedPeaks && fetchedPeaks.length > 0) {
      return fetchedPeaks;
    }
    return buildDeterministicWaveform(queryKey || seed, buckets);
  }, [buckets, fetchedPeaks, peaks, queryKey, seed]);

  const viewWidth = Math.max(120, bars.length * 6);

  return (
    <svg
      role="img"
      aria-labelledby={clipTitleId}
      data-waveform="true"
      viewBox={`0 0 ${viewWidth} ${height}`}
      preserveAspectRatio="none"
      className={`block w-full select-none ${className}`}
      style={{ height: `${height}px` }}
    >
      <title id={clipTitleId}>{label}</title>
      {bars.map((amp, idx) => {
        const clamped = Math.max(0.1, Math.min(1, amp));
        const barHeight = Math.max(3, Math.round(height * clamped));
        const y = Math.round((height - barHeight) / 2);
        const x = idx * 6 + 1;
        return (
          <rect
            key={idx}
            x={x}
            y={y}
            width={4}
            height={barHeight}
            rx={1.5}
            fill={color}
            opacity={0.86}
          />
        );
      })}
    </svg>
  );
}
