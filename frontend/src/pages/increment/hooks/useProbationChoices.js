import { useEffect, useState } from "react";
import SectorService, { sectorLabel } from "@/services/SectorService";

// Sector filter options আনে এবং প্রথম available sector-কে default করে।
export default function useProbationChoices(choiceRetry, setForm) {
  const [sectors, setSectors] = useState([]);
  const [choiceError, setChoiceError] = useState("");

  // Retry হলে choices reload করে; unmount-এর পরে state update বন্ধ রাখে।
  useEffect(() => {
    let active = true;
    new SectorService()
      .getAll()
      .then((list) => {
        if (!active) return;
        const choices = (list || []).map((row) => ({
          value: String(row.id),
          label: sectorLabel(row, {
            name: row.name || row.nameEn || row.sectorName,
          }),
          code: row.sectorCode,
        }));
        setSectors(choices);
        setChoiceError("");
        setForm((current) => ({
          ...current,
          sector: current.sector || choices[0]?.value || "",
        }));
      })
      .catch(() => {
        if (active) setChoiceError("Unable to load sectors.");
      });
    return () => {
      active = false;
    };
  }, [choiceRetry, setForm]);

  return { sectors, choiceError };
}
