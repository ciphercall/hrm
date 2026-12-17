import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import PayrollService from "@/services/PayrollService";
import { payrollName, statusOptions } from "@/pages/payroll/payrollFields";
const update = (id, status) => new PayrollService().updateStatus(id, status);
export default function UpdatePayrollStatus(props) {
  return (
    <GlobalStatusUpdate
      {...props}
      title="Payroll status update"
      options={statusOptions}
      onUpdate={update}
      recordLabel={payrollName}
    />
  );
}
