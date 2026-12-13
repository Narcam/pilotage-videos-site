import * as Dialog from "@radix-ui/react-dialog";
import { Trash2, X } from "lucide-react";

export interface DeleteReferenceTarget {
  refId: string;
  displayLabel: string;
  activeIndex: number;
  totalVersions: number;
  trialOnly?: boolean;
}

interface DeleteReferenceDialogProps {
  target: DeleteReferenceTarget | null;
  busy: boolean;
  onClose: () => void;
  onConfirm: (versionIndex?: number) => Promise<void> | void;
}

export function DeleteReferenceDialog({
  target,
  busy,
  onClose,
  onConfirm,
}: DeleteReferenceDialogProps) {
  const hasMultipleTrials = Boolean(target && target.totalVersions > 1);
  const isTrialOnly = Boolean(target?.trialOnly);

  return (
    <Dialog.Root
      open={Boolean(target)}
      onOpenChange={(open) => {
        if (!open && !busy) {
          onClose();
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75" />
        <Dialog.Content
          aria-describedby="delete-ref-description"
          className="fixed top-1/2 left-1/2 z-[60] flex w-[calc(100vw-24px)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5 text-[#F2F2F2] shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[#2C2C34] pb-3">
            <div className="flex items-center gap-2">
              <Trash2 className="h-5 w-5 shrink-0 text-[#FB7185]" aria-hidden="true" />
              <Dialog.Title className="text-base font-bold text-[#F2F2F2]">
                Déplacer dans la Corbeille
              </Dialog.Title>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Annuler et fermer"
                disabled={busy}
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-[#7A7A7A] bg-[#24242A] text-[#F2F2F2] disabled:opacity-50 md:h-8 md:w-8 md:min-h-0 md:min-w-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <Dialog.Description id="delete-ref-description" className="text-sm leading-relaxed text-[#D4D4DC]">
            {target && isTrialOnly
              ? `Voulez-vous déplacer uniquement cet essai épisode (Essai ${target.activeIndex + 1} / ${target.totalVersions}) de « ${target.displayLabel} » vers la Corbeille Windows ?`
              : target && hasMultipleTrials
                ? `Voulez-vous déplacer l'essai affiché (Essai ${target.activeIndex + 1} / ${target.totalVersions}) ou l'ensemble de la référence « ${target.displayLabel} » vers la Corbeille Windows ?`
                : `Voulez-vous déplacer la référence « ${target?.displayLabel ?? ""} » vers la Corbeille Windows ?`}
            <span className="mt-2 block text-xs text-[#A3A3AD]">
              Les éléments officiels de la Bible restent toujours protégés et inchangés.
            </span>
          </Dialog.Description>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md border border-[#7A7A7A] bg-[#24242A] px-3.5 text-xs font-semibold text-[#F2F2F2] disabled:opacity-50 md:h-9 md:min-h-0 md:min-w-0"
            >
              Annuler
            </button>
            {target && (hasMultipleTrials || isTrialOnly) && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void onConfirm(target.activeIndex)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md border border-[#FB7185] bg-[#24171B] px-3.5 text-xs font-bold text-[#FB7185] hover:bg-[#311B21] disabled:opacity-50 md:h-9 md:min-h-0 md:min-w-0"
              >
                {busy
                  ? "Suppression..."
                  : `Supprimer cet essai (${target.activeIndex + 1} / ${target.totalVersions})`}
              </button>
            )}
            {!isTrialOnly && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void onConfirm(undefined)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md bg-[#FB7185] px-3.5 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-50 md:h-9 md:min-h-0 md:min-w-0"
              >
                {busy
                  ? "Suppression..."
                  : hasMultipleTrials
                    ? "Supprimer toute la référence"
                    : "Déplacer dans la Corbeille"}
              </button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
