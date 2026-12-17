import { LeaveDetailsContent } from "@/pages/leave/LeaveDetails";
export default function LeaveDetails({ details }) {
  return details ? (
    <LeaveDetailsContent row={details} />
  ) : (
    <p role="status">Loading leave details…</p>
  );
}
