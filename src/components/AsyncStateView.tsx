import { AlertTriangle, FolderOpen, RefreshCw } from "lucide-react";

interface AsyncStateViewProps {
  state: "loading" | "empty" | "error";
  title?: string;
  description?: string;
  onRetry?: () => void;
  actionLabel?: string;
  onAction?: () => void;
}

export function AsyncStateView({
  state,
  title,
  description,
  onRetry,
  actionLabel,
  onAction,
}: AsyncStateViewProps) {
  if (state === "loading") {
    return (
      <section
        aria-label="Chargement en cours"
        aria-busy="true"
        className="mx-auto flex w-full max-w-5xl flex-col gap-4 p-6"
      >
        <div className="skeleton-pulse h-8 w-56 rounded-lg bg-[#1B1B20]" />
        <div className="grid gap-4 md:grid-cols-3">
          <div className="skeleton-pulse h-44 rounded-xl bg-[#1B1B20]" />
          <div className="skeleton-pulse h-44 rounded-xl bg-[#1B1B20]" />
          <div className="skeleton-pulse h-44 rounded-xl bg-[#1B1B20]" />
        </div>
        <div className="skeleton-pulse h-32 rounded-xl bg-[#1B1B20]" />
      </section>
    );
  }

  if (state === "error") {
    return (
      <section
        role="alert"
        className="mx-auto my-8 flex w-full max-w-xl flex-col items-start gap-4 rounded-xl border border-[#7A7A7A] bg-[#1B1B20] p-6"
      >
        <div className="flex items-center gap-3 text-[#FB7185]">
          <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#F2F2F2]">
            {title ?? "Impossible de charger cet espace"}
          </h2>
        </div>
        <p className="text-sm text-[#A3A3AD]">
          {description ??
            "Vérifiez que votre poste local est allumé ou configurez le mode consultation Google Drive dans Paramètres."}
        </p>
        <div className="flex flex-wrap gap-3">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-lg bg-[#F59E0B] px-4 text-sm font-bold text-[#121212] hover:bg-[#FBBF24] md:h-9 md:min-h-0 md:min-w-0"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Réessayer</span>
            </button>
          )}
          {onAction && actionLabel && (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-lg border border-[#7A7A7A] bg-[#24242A] px-4 text-sm font-semibold text-[#F2F2F2] hover:bg-[#2C2C34] md:h-9 md:min-h-0 md:min-w-0"
            >
              <span>{actionLabel}</span>
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      role="status"
      className="mx-auto my-8 flex w-full max-w-xl flex-col items-start gap-4 rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-6"
    >
      <div className="flex items-center gap-3 text-[#38BDF8]">
        <FolderOpen className="h-5 w-5 shrink-0" aria-hidden="true" />
        <h2 className="text-base font-bold text-[#F2F2F2]">
          {title ?? "Aucun contenu prêt à afficher"}
        </h2>
      </div>
      <p className="text-sm text-[#A3A3AD]">
        {description ??
          "Sélectionnez un projet ou connectez votre dossier Google Drive en lecture seule depuis Paramètres."}
      </p>
      {onAction && actionLabel && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-lg bg-[#F59E0B] px-4 text-sm font-bold text-[#121212] hover:bg-[#FBBF24] md:h-9 md:min-h-0 md:min-w-0"
        >
          <span>{actionLabel}</span>
        </button>
      )}
    </section>
  );
}
