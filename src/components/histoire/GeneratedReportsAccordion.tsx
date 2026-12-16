import { ChevronDown, ChevronRight, Lock } from "lucide-react";
import { useState } from "react";
import { useStudioStore } from "../../hooks/useStudioStore";

const READONLY_GENERATED_LABELS: Record<string, { label: string; docKey: string }> = {
  "BATCH_GENERATION_FLOW.md": { label: "Préparation des plans", docKey: "batch_generation_flow" },
  "QC_REPORT.md": { label: "Vérification finale", docKey: "qc_report" },
  "ADR_PLAN_DE_REVUE.md": { label: "Plan de revue des voix", docKey: "adr_plan_de_revue" },
  "charte_graphique.md": { label: "Ambiance visuelle générée", docKey: "charte_graphique" },
};

export function GeneratedReportsAccordion() {
  const { episodeDetail, episodeStory } = useStudioStore();
  const [isOpen, setIsOpen] = useState(false);

  if (!episodeDetail) {
    return null;
  }

  const readonlyArtefacts = episodeStory?.readonly_artefacts ?? [
    "BATCH_GENERATION_FLOW.md",
    "QC_REPORT.md",
    "ADR_PLAN_DE_REVUE.md",
    "charte_graphique.md",
  ];

  return (
    <section
      aria-label="Rapports de suivi générés (consultation)"
      className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-4"
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="generated-reports-panel"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg px-1 text-left text-xs font-bold text-[#A3A3AD] hover:text-[#F2F2F2] md:min-h-[38px]"
      >
        <span className="inline-flex items-center gap-2">
          <Lock className="h-4 w-4 shrink-0 text-[#949494]" aria-hidden="true" />
          <span>Rapports de suivi générés (consultation)</span>
        </span>
        {isOpen ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-[#A3A3AD]" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-[#A3A3AD]" aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <div
          id="generated-reports-panel"
          className="mt-3 border-t border-[#2C2C34] pt-3"
        >
          <p className="text-xs text-[#A3A3AD]">
            Fichiers de contrôle produits automatiquement par les outils de montage
            (préparation, contrôle qualité, revue des voix). Verrouillés ici pour éviter
            toute désynchronisation.
          </p>

          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {readonlyArtefacts.map((fname) => {
              const meta = READONLY_GENERATED_LABELS[fname];
              const present = meta ? Boolean(episodeDetail.docs_present[meta.docKey]) : false;
              return (
                <div
                  key={fname}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#F2F2F2]">
                      {meta?.label ?? fname}
                    </p>
                    <p className="truncate text-[11px] text-[#949494]">
                      Lecture seule · {present ? "Présent" : "Non généré"}
                    </p>
                  </div>
                  <Lock className="h-3.5 w-3.5 shrink-0 text-[#949494]" aria-hidden="true" />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
