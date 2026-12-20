import { BookOpen, ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";

const SYMPTOM_ROWS: ReadonlyArray<{ symptom: string; fix: string }> = [
  {
    symptom: "Dérive du décor ou du personnage",
    fix: "Revenir à une seule image de départ validée et réduire la description aux éléments fixes essentiels.",
  },
  {
    symptom: "Geste trop chargé ou mouvement saccadé",
    fix: "Ne garder qu'une seule action simple et un seul mouvement de caméra lent.",
  },
  {
    symptom: "Saut de raccord entre deux plans",
    fix: "Activer l'image de fin vers le plan suivant validé, ou repartir de la dernière image du plan précédent.",
  },
];

export function FlowGuideAccordion() {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-md border border-[#2C2C34] bg-[#121212]">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 px-2.5 py-2 text-left text-xs font-semibold text-[#F2F2F2] hover:bg-[#1B1B20] md:min-h-[34px]"
      >
        <span className="inline-flex items-center gap-1.5">
          <BookOpen className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
          <span>Aide Google Flow</span>
        </span>
        {open ? (
          <ChevronDown className="h-3.5 w-3.5 text-[#A3A3AD]" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 text-[#A3A3AD]" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div className="flex flex-col gap-2.5 border-t border-[#2C2C34] p-2.5 text-[11px] leading-relaxed text-[#D4D4D8]">
          <div className="rounded border border-[#2C2C34] bg-[#1B1B20] p-2">
            <p className="font-bold text-[#F2F2F2]">Quel mode choisir ?</p>
            <ul className="mt-1 flex flex-col gap-1 text-[#A3A3AD]">
              <li>
                <span className="font-semibold text-[#F2F2F2]">Frames to Video :</span> à
                privilégier quand vous partez d&apos;une image clé validée (et éventuellement
                d&apos;une image de fin vers le plan suivant).
              </li>
              <li>
                <span className="font-semibold text-[#F2F2F2]">Ingredients to Video :</span>{" "}
                utile lorsqu&apos;un personnage, une variante ou un objet entre en cours de plan
                et doit être fourni en référence séparée.
              </li>
            </ul>
          </div>

          <div className="overflow-hidden rounded border border-[#2C2C34]">
            <table className="w-full border-collapse text-left text-[11px]">
              <thead className="bg-[#1B1B20] text-[#F2F2F2]">
                <tr>
                  <th className="px-2 py-1.5 font-semibold">Symptôme</th>
                  <th className="px-2 py-1.5 font-semibold">1 correctif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2C2C34] bg-[#0B0B0D]">
                {SYMPTOM_ROWS.map((row) => (
                  <tr key={row.symptom}>
                    <td className="px-2 py-1.5 font-medium text-[#F59E0B]">{row.symptom}</td>
                    <td className="px-2 py-1.5 text-[#D4D4D8]">{row.fix}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="rounded border border-[#34D399]/40 bg-[#13221D] px-2.5 py-1.5 font-medium text-[#34D399]">
            Réflexe qualité : 1 seul point à contrôler par essai (en 360p), puis ne changez
            qu&apos;un seul élément à la fois avant de passer en 1080p.
          </p>
        </div>
      )}
    </div>
  );
}
