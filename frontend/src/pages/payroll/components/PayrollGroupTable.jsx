import PayrollEmployeeTable from "./PayrollEmployeeTable";
import { bulkEditable } from "../payrollSummaryFields";
export default function PayrollGroupTable({ rows, visible, loading, saving, readOnly = true, canEdit, onChange, query }) {
  return <PayrollEmployeeTable rows={rows} visibleRows={visible} loading={loading} saving={saving}
    editable={!readOnly} editableKeys={bulkEditable.map(([key]) => key)} disabled={!readOnly && !canEdit}
    onChange={onChange} query={query} />;
}
