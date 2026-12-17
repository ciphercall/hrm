import { TransferDetailsContent } from "@/pages/employee-transfer/EmployeeTransferDetails";
export default function EmployeeTransferDetails({ details }) {
  return details ? (
    <TransferDetailsContent row={details} />
  ) : (
    <p role="status">Loading transfer details…</p>
  );
}
