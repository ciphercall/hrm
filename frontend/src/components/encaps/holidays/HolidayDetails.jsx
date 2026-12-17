import { HolidayDetailsContent } from "@/pages/holiday/HolidayDetails";
export default function HolidayDetails({ details }) {
  return details ? (
    <HolidayDetailsContent row={details} />
  ) : (
    <p role="status">Loading holiday details…</p>
  );
}
