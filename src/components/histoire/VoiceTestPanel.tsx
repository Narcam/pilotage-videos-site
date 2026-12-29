import { Mic } from "lucide-react";
import { useStudioStore } from "../../hooks/useStudioStore";
import { VoiceCastingEditor } from "../audio/VoiceCastingEditor";

interface VoiceTestPanelProps {
  readOnly: boolean;
  bibleLocked?: boolean;
}

export function VoiceTestPanel({ readOnly, bibleLocked = false }: VoiceTestPanelProps) {
  const { episodeDetail } = useStudioStore();

  if (!episodeDetail) {
    return null;
  }

  return (
    <section
      aria-label="Casting vocal"
      className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5"
    >
      <div className="flex items-center gap-2 border-b border-[#2C2C34] pb-3">
        <Mic className="h-5 w-5 text-[#34D399]" aria-hidden="true" />
        <div>
          <h2 className="text-base font-bold text-[#F2F2F2]">Casting vocal</h2>
          <p className="text-xs text-[#A3A3AD]">
            Les vraies répliques se génèrent et s&apos;écoutent directement dans Montage.
          </p>
          <p className="mt-1 text-[11px] text-[#949494]">
            Les nouveaux personnages de l&apos;épisode apparaissent dans le casting vocal après le découpage (ou dans Montage). Les références validées rejoignent la Bible officielle lors de la clôture d&apos;épisode.
          </p>
        </div>
      </div>

      {bibleLocked && !readOnly && (
        <p className="mt-3 rounded-md border border-[#F59E0B]/50 bg-[#241E12] px-3 py-2 text-xs text-[#F59E0B]">
          Casting vocal verrouillé tant que la Bible canonique n&apos;est pas officialisée dans
          Antigravity (bandeau @ag-bible-keeper).
        </p>
      )}

      <div className="mt-4">
        <VoiceCastingEditor readOnly={readOnly || bibleLocked} compact />
      </div>
    </section>
  );
}
