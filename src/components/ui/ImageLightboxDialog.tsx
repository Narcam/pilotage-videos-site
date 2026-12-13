import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, Image as ImageIcon, X } from "lucide-react";
import { useEffect, useState } from "react";

export interface LightboxImageItem {
  src: string | null;
  alt: string;
  label?: string | null;
}

interface ImageLightboxDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  items: LightboxImageItem[];
  initialIndex?: number;
}

export function ImageLightboxDialog({
  open,
  onOpenChange,
  title,
  subtitle,
  items,
  initialIndex = 0,
}: ImageLightboxDialogProps) {
  const [index, setIndex] = useState(initialIndex);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (open) {
      const clamped =
        items.length > 0 ? Math.max(0, Math.min(initialIndex, items.length - 1)) : 0;
      setIndex(clamped);
      setHasError(false);
    }
  }, [initialIndex, items.length, open]);

  const current = items[index] ?? items[0] ?? null;
  const total = items.length;

  useEffect(() => {
    setHasError(false);
  }, [index, current?.src]);

  const handleStep = (delta: number) => {
    if (total <= 1) {
      return;
    }
    setIndex((prev) => (prev + delta + total) % total);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/85" />
        <Dialog.Content
          aria-describedby="lightbox-description"
          onKeyDown={(event) => {
            if (total <= 1) {
              return;
            }
            if (event.key === "ArrowLeft") {
              event.preventDefault();
              handleStep(-1);
            } else if (event.key === "ArrowRight") {
              event.preventDefault();
              handleStep(1);
            }
          }}
          className="fixed top-1/2 left-1/2 z-[70] flex max-h-[92vh] w-[calc(100vw-24px)] max-w-4xl -translate-x-1/2 -translate-y-1/2 flex-col gap-3 rounded-xl border border-[#2C2C34] bg-[#141417] p-4 text-[#F2F2F2] shadow-2xl focus:outline-none"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[#2C2C34] pb-3">
            <div className="min-w-0">
              <Dialog.Title className="truncate text-base font-bold text-[#F2F2F2]">
                {title}
              </Dialog.Title>
              <Dialog.Description
                id="lightbox-description"
                className="mt-0.5 truncate text-xs text-[#A3A3AD]"
              >
                {subtitle ?? current?.label ?? "Aperçu plein écran"}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Fermer la visionneuse"
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-[#7A7A7A] bg-[#24242A] text-[#F2F2F2] hover:border-[#F59E0B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] md:h-9 md:w-9 md:min-h-0 md:min-w-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <div className="flex min-h-[260px] flex-1 items-center justify-center overflow-hidden rounded-lg border border-[#2C2C34] bg-[#0B0B0D] p-3">
            {!current?.src || hasError ? (
              <div className="flex flex-col items-center justify-center gap-2 p-6 text-center text-[#A3A3AD]">
                <ImageIcon className="h-8 w-8 text-[#7A7A7A]" aria-hidden="true" />
                <p className="text-sm font-semibold text-[#F2F2F2]">Aperçu visuel indisponible</p>
                <p className="text-xs text-[#A3A3AD]">
                  L'image n'a pas pu être chargée pour cet élément.
                </p>
              </div>
            ) : (
              <img
                src={current.src}
                alt={current.alt}
                onError={() => setHasError(true)}
                className="max-h-[70vh] w-auto max-w-full rounded object-contain"
              />
            )}
          </div>

          {total > 1 && (
            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                aria-label="Essai précédent dans la visionneuse"
                onClick={() => handleStep(-1)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[#7A7A7A] bg-[#24242A] text-[#F2F2F2] hover:border-[#F59E0B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] md:h-9 md:w-9 md:min-h-0 md:min-w-0"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="min-w-[96px] text-center text-xs font-bold tabular-nums text-[#F2F2F2]">
                Essai {index + 1} / {total}
              </span>
              <button
                type="button"
                aria-label="Essai suivant dans la visionneuse"
                onClick={() => handleStep(1)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[#7A7A7A] bg-[#24242A] text-[#F2F2F2] hover:border-[#F59E0B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] md:h-9 md:w-9 md:min-h-0 md:min-w-0"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
