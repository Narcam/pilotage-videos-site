import { Loader2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Job } from "../contracts/companionSchemas";
import { sanitizeJobTextForDisplay } from "../hooks/useStudioStore";

interface JobProgressCardProps {
  job: Job;
  title: string;
  accent?: "violet" | "sky" | "amber";
  onCancel?: (jobId: string) => void;
}

function formatElapsedMmSs(startIso: string | null | undefined, nowMs: number): string {
  const startMs = startIso ? Date.parse(startIso) : Number.NaN;
  const elapsedSec = Number.isFinite(startMs)
    ? Math.max(0, Math.floor((nowMs - startMs) / 1000))
    : 0;
  const mins = Math.floor(elapsedSec / 60);
  const secs = elapsedSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function clampPct(raw: unknown): number | null {
  if (typeof raw !== "number" || !Number.isFinite(raw)) {
    return null;
  }
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function JobProgressCard({
  job,
  title,
  accent = "sky",
  onCancel,
}: JobProgressCardProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const monotonicRef = useRef<{ jobId: string; maxPct: number }>({
    jobId: job.job_id,
    maxPct: 0,
  });

  useEffect(() => {
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, [job.job_id]);

  const elapsed = formatElapsedMmSs(job.started_at ?? job.created_at, nowMs);
  const rawPct = clampPct(job.metadata?.progress_pct);
  const isActive = job.status === "QUEUED" || job.status === "RUNNING";
  const effectiveRawPct =
    rawPct !== null ? rawPct : isActive ? (job.status === "QUEUED" ? 0 : 5) : null;
  if (monotonicRef.current.jobId !== job.job_id) {
    monotonicRef.current = { jobId: job.job_id, maxPct: effectiveRawPct ?? 0 };
  } else if (effectiveRawPct !== null && effectiveRawPct > monotonicRef.current.maxPct) {
    monotonicRef.current.maxPct = effectiveRawPct;
  }
  const progressPct =
    effectiveRawPct !== null ? Math.max(effectiveRawPct, monotonicRef.current.maxPct) : null;

  const rawStage = job.metadata?.stage_label;
  const stageLabel =
    typeof rawStage === "string" ? sanitizeJobTextForDisplay(rawStage) : null;

  const subProgressPct = clampPct(job.metadata?.sub_progress_pct);
  const rawSubStage = job.metadata?.sub_stage_label;
  const subStageLabel =
    typeof rawSubStage === "string" ? sanitizeJobTextForDisplay(rawSubStage) : null;
  const hasSubProgress = subProgressPct !== null || Boolean(subStageLabel);

  const lastLineRaw = job.lines[job.lines.length - 1];
  const lastLine =
    sanitizeJobTextForDisplay(job.summary_fr) ??
    (lastLineRaw ? sanitizeJobTextForDisplay(lastLineRaw) : null);

  const palette =
    accent === "violet"
      ? {
          border: "border-[#A78BFA]",
          text: "text-[#A78BFA]",
          bar: "bg-[#A78BFA]",
          subBar: "bg-[#A78BFA]/75",
        }
      : accent === "amber"
        ? {
            border: "border-[#F59E0B]",
            text: "text-[#F59E0B]",
            bar: "bg-[#F59E0B]",
            subBar: "bg-[#F59E0B]/75",
          }
        : {
            border: "border-[#38BDF8]",
            text: "text-[#38BDF8]",
            bar: "bg-[#38BDF8]",
            subBar: "bg-[#38BDF8]/75",
          };

  return (
    <div
      role="status"
      className={`flex min-w-0 flex-col gap-2 rounded-lg border ${palette.border} bg-[#121212] px-3 py-2.5 text-xs`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`inline-flex items-center gap-1.5 font-semibold ${palette.text}`}>
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
          <span>{title}</span>
        </span>
        <div className="flex items-center gap-2">
          <span className="rounded bg-[#1B1B20] px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#F2F2F2]">
            {elapsed}
          </span>
          {progressPct !== null && (
            <span className={`font-bold tabular-nums ${palette.text}`}>{progressPct} %</span>
          )}
          {job.cancellable && onCancel && (
            <button
              type="button"
              onClick={() => onCancel(job.job_id)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded border border-[#FB7185] px-2.5 text-xs font-bold text-[#FB7185] hover:bg-[#24242A] md:h-7 md:min-h-0 md:min-w-0"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Annuler</span>
            </button>
          )}
        </div>
      </div>

      {progressPct !== null && (
        <div
          role="progressbar"
          aria-label={stageLabel ?? title}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPct}
          className="h-1.5 w-full overflow-hidden rounded-full bg-[#24242A]"
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${palette.bar}`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      {(stageLabel || lastLine) && (
        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#A3A3AD]">
          {stageLabel && <span className="font-semibold text-[#F2F2F2]">{stageLabel}</span>}
          {lastLine && <span className="truncate">{lastLine}</span>}
        </div>
      )}

      {hasSubProgress && (
        <div className="flex min-w-0 flex-col gap-1 border-t border-[#2C2C34]/70 pt-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A3A3AD]">
            <span className="min-w-0 truncate">
              {subStageLabel ?? "Sous-traitement en cours"}
            </span>
            {subProgressPct !== null && (
              <span className="shrink-0 font-semibold tabular-nums text-[#F2F2F2]">
                {subProgressPct} %
              </span>
            )}
          </div>
          {subProgressPct !== null && (
            <div
              role="progressbar"
              aria-label={subStageLabel ?? "Avancement de la sous-étape"}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={subProgressPct}
              className="h-1 w-full overflow-hidden rounded-full bg-[#24242A]"
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${palette.subBar}`}
                style={{ width: `${subProgressPct}%` }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
