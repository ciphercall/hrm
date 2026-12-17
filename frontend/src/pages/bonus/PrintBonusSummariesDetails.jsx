import { useSearchParams } from "react-router-dom";
import BonusReports from "./BonusReports";
export default function PrintBonusSummariesDetails() {
  const [params] = useSearchParams();
  const date = params.get("bonus_date"),
    sector = params.get("sectorId");
  if (!date || !sector)
    return <p role="alert">Choose a bonus group from Bonus Summaries.</p>;
  return (
    <BonusReports
      group={{ date, sector }}
      initialPrint
      initialFilters={{ to: "" }}
    />
  );
}
