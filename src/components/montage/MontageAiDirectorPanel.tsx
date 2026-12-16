import { Loader2, Sparkles, Undo2 } from "lucide-react";
import { useState } from "react";
import type {
  MontagePlanPatch,
  ProposeMontagePlanAiResponse,
} from "../../contracts/companionSchemas";
import { sanitizeMontagePlanText } from "../../lib/montagePlanLabels";
import { MontageAiDiffPreview } from "./MontageAiDiffPreview";

interface MontageAiDirectorPanelProps {
  canUndo: boolean;
  readOnly?: boolean;
  onPropose: (instructionFr: string) => Promise<ProposeMontagePlanAiResponse | null>;
  onApply: (patch: MontagePlanPatch, proposalId?: string) => Promise<unknown>;
  onUndo: () => Promise<unknown>;
}

export function MontageAiDirectorPanel({
  canUndo,
  readOnly = false,
  onPropose,
  onApply,
  onUndo,
}: MontageAiDirectorPanelProps) {
  const [instruction, setInstruction] = useState("");
  const [proposal, setProposal] = useState<ProposeMontagePlanAiResponse | null>(null);
  const [busyMode, setBusyMode] = useState<"propose" | "apply" | "undo" | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handlePropose = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (readOnly || !instruction.trim()) {
      return;
    }
    setBusyMode("propose");
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await onPropose(instruction.trim());
      if (res) {
        setProposal(res);
      }
    } catch (err) {
      setProposal(null);
      setErrorMsg(
        sanitizeMontagePlanText(
          err instanceof Error
            ? err.message
            : "Le monteur IA est momentanément indisponible. Utilisez les sélecteurs manuels sobres.",
        ),
      );
    } finally {
      setBusyMode(null);
    }
  };

  const handleApply = async () => {
    if (readOnly || !proposal) {
      return;
    }
    setBusyMode("apply");
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await onApply(proposal.patch, proposal.proposal_id);
      setProposal(null);
      setStatusMsg("Réglages du plan de montage appliqués.");
    } catch (err) {
      setErrorMsg(
        sanitizeMontagePlanText(
          err instanceof Error ? err.message : "Impossible d'appliquer ces réglages.",
        ),
      );
    } finally {
      setBusyMode(null);
    }
  };

  const handleUndo = async () => {
    if (readOnly || !canUndo) {
      return;
    }
    setBusyMode("undo");
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await onUndo();
      setProposal(null);
      setStatusMsg("Dernière modification du plan de montage annulée.");
    } catch (err) {
      setErrorMsg(
        sanitizeMontagePlanText(
          err instanceof Error ? err.message : "Impossible d'annuler cette modification.",
        ),
      );
    } finally {
      setBusyMode(null);
    }
  };

  return (
    <section
      aria-label="Consigne au monteur IA"
      className="flex flex-col gap-3 border-b border-[#2C2C34] bg-[#16161B] px-4 py-3 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
          <h2 className="text-xs font-bold text-[#F2F2F2]">Consigne au monteur IA</h2>
        </div>

        <button
          type="button"
          disabled={readOnly || !canUndo || busyMode !== null}
          onClick={() => void handleUndo()}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-3 py-1.5 text-xs font-semibold text-[#F2F2F2] hover:bg-[#24242A] disabled:opacity-40 md:h-8 md:min-h-0"
        >
          {busyMode === "undo" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Undo2 className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
          )}
          <span>Annuler la dernière modification</span>
        </button>
      </div>

      <form
        onSubmit={(e) => void handlePropose(e)}
        aria-busy={busyMode === "propose"}
        className="flex flex-col gap-2 md:flex-row md:items-end"
      >
        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor="montage-ai-instruction" className="text-[11px] font-semibold text-[#A3A3AD]">
            Décrivez l&apos;intention souhaitée en français
          </label>
          <textarea
            id="montage-ai-instruction"
            rows={2}
            disabled={readOnly || busyMode !== null}
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="Ex. « Ouvrir sur un fondu au noir », « Ralentir le rythme avec des respirations marquées », « Faire monter la musique sur la dernière scène »"
            className="w-full rounded-md border border-[#7A7A7A] bg-[#121212] px-3 py-2 text-xs text-[#F2F2F2]"
          />
        </div>

        <button
          type="submit"
          disabled={readOnly || busyMode !== null || !instruction.trim()}
          aria-busy={busyMode === "propose"}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-md bg-[#A78BFA] px-4 py-2 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-45 md:h-9 md:min-h-0"
        >
          {busyMode === "propose" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{busyMode === "propose" ? "Analyse en cours…" : "Proposer des réglages"}</span>
        </button>
      </form>

      {statusMsg && (
        <p role="status" className="rounded border border-[#34D399] bg-[#121212] px-3 py-1.5 text-xs font-semibold text-[#34D399]">
          {statusMsg}
        </p>
      )}

      {errorMsg && (
        <p role="alert" className="rounded border border-[#FB7185] bg-[#261318] px-3 py-2 text-xs font-semibold text-[#FB7185]">
          {errorMsg}
        </p>
      )}

      {proposal && (
        <MontageAiDiffPreview
          proposal={proposal}
          applying={busyMode === "apply"}
          onApply={() => void handleApply()}
          onIgnore={() => setProposal(null)}
        />
      )}
    </section>
  );
}
