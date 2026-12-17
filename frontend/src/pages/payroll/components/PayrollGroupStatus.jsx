import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import PayrollService from "@/services/PayrollService";
import { groupStatus, groupLocked } from "../payrollSummaryFields";
import { statusOptions } from "../payrollFields";

export default function PayrollGroupStatus({ rows, month, sectorId, loading, onSuccess }) {
  const currentStatus = groupStatus(rows);
  const locked = groupLocked(rows);
  const [status, setStatus] = useState(currentStatus);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const running = useRef(false);
  useEffect(() => { setStatus(currentStatus); setError(""); }, [currentStatus, month, sectorId]);
  async function update() {
    if (running.current || loading || locked || !status || !rows.length || status === currentStatus) return;
    running.current = true; setSaving(true); setError("");
    try {
      await new PayrollService().updatePayrollsStatus(status, month, sectorId);
      toast.success("Payroll group status updated.");
      onSuccess?.();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Could not update payroll status.");
    } finally { running.current = false; setSaving(false); }
  }
  return <section className="payroll-status-panel" aria-label="Payroll group status update">
    <div className="payroll-status-controls">
      <div className="payroll-status-field">
        <label htmlFor="payroll-group-status" className="payroll-status-label">Status</label>
        <select id="payroll-group-status" className="payroll-status-select" value={status}
          disabled={locked || loading || saving || !rows.length} onChange={(event) => setStatus(event.target.value)}>
          <option value="">Select status</option>
          {statusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </div>
      <button type="button" className="employee-button primary" onClick={update}
        disabled={locked || loading || saving || !rows.length || !status || status === currentStatus}>
        {saving ? "Updating…" : "Update Status"}
      </button>
      {locked && <p className="employee-form-note">Approved payrolls are locked.</p>}
    </div>
    {error && <p role="alert" className="employee-error">{error}</p>}
  </section>;
}
