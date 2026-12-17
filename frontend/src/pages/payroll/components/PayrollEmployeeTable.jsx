import React, { useId, useState, useEffect } from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import { employeeName, money, value, dateLabel, personName } from "../payrollFields";
const DEFAULT_EDITABLE_KEYS = ["tax", "serviceBill", "punishment", "others", "messDeposit", "adjustment"];
export default function PayrollEmployeeTable({ rows, visibleRows = rows, loading, saving, disabled = false, editable = false, editableKeys = DEFAULT_EDITABLE_KEYS, onChange, query = "", month = "", paymentView: controlledPaymentView, onPaymentViewChange }) {
  const instanceId = useId();
  const [localPaymentView, setLocalPaymentView] = useState("bank");
  const paymentView = controlledPaymentView ?? localPaymentView;
  const setPaymentView = onPaymentViewChange ?? setLocalPaymentView;
  const isBank = (row) => String(row.paymentMethod || row.payment_method || "").trim().toLowerCase() === "bank";
  const bankRows = visibleRows.filter(isBank);
  const otherRows = visibleRows.filter((row) => !isBank(row));
  const hasBank = bankRows.length > 0, hasOther = otherRows.length > 0;
  useEffect(() => {
    if (controlledPaymentView == null && (hasBank || hasOther)) setLocalPaymentView(hasBank ? "bank" : "other");
  }, [hasBank, hasOther, controlledPaymentView]);
  const selected = paymentView === "bank" ? bankRows : otherRows;
  const inputColumn = (key) => {
    const labels = {
      tax: ["Tax", "Tax", "72px"],
      serviceBill: ["S. Bill", "Service Bill", "78px"],
      punishment: ["Punish.", "Punishment", "76px"],
      others: ["O. Deductions", "Other Deductions", "94px"],
      messDeposit: ["Mess Dep.", "Mess Deposit", "82px"],
      adjustment: ["Adj.", "Adjustment", "76px"],
    }[key] || [key, key, "90px"];
    const [name, headerTitle, minWidth] = labels;
    if (!editable || !editableKeys.includes(key)) return {
      total: (row) => row[key], name, headerTitle, minWidth,
      cell: (row) => <span style={{ whiteSpace: "nowrap" }}>{money(row[key])}</span>,
    };
    return {
      total: (row) => row[key],
      name,
      headerTitle,
      minWidth,
      cell: (row) => (
        <input
          placeholder={`Enter ${key.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase()}`}
          type="number"
          className="payroll-adjustment-input"
          aria-label={`${key} for ${employeeName(row)}`}
          step="0.01"
          value={row[key] ?? 0}
          disabled={loading || saving || disabled}
          onChange={(event) =>
            onChange?.(row._draftId, key, event.target.value)
          }
        />
      ),
    };
  };
  const valueColumn = (key, name, minWidth = "72px", format = money) =>
    editable && editableKeys.includes(key)
      ? { ...inputColumn(key), name, minWidth }
      : { total: (row) => row[key], name, minWidth, cell: (row) => <span style={{ whiteSpace: "nowrap" }}>{format(row[key])}</span> };
  const cols = [
    {
      name: "SN",
      minWidth: "48px",
      sticky: true,
      stickyLeft: 0,
      selector: (row) => row._draftId + 1,
      cell: (row) => row._draftId + 1,
    },
    {
      name: "Employee Info",
      minWidth: "210px",
      sticky: true,
      stickyLeft: "48px",
      selector: employeeName,
      sortable: true,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{employeeName(row)}</strong>
          {(row.employee?.emp_id || row.employee?.employeeId || row.emp_id) && (
            <small>
              {value(
                row.employee?.emp_id || row.employee?.employeeId || row.emp_id
              )}
            </small>
          )}
          <small>{value(row.designation?.name || row.designation)} · {value(row.paymentMethod)}</small>
          <small>Joined {dateLabel(row.doj || row.jDate || row.employee?.doj)}</small>
        </div>
      ),
    },
    valueColumn("basics", "Basic"),
    valueColumn("houses", "House"),
    valueColumn("medicals", "Medical"),
    valueColumn("foods", "Food"),
    valueColumn("sGross", "Gross"),
    valueColumn("presentDays", "Present", "66px", value),
    valueColumn("leaves", "Leave", "60px", value),
    valueColumn("holidays", "Holiday", "65px", value),
    valueColumn("holidayDuty", "Holiday duty", "76px", value),
    valueColumn("absentDays", "Absent", "62px", value),
    valueColumn("absenceDeduction", "Abs. Deduction", "100px"),
    valueColumn("providentFund", "Provident Fund", "98px"),
    valueColumn("netSalary", "Net Salary", "85px"),
    inputColumn("tax"),
    inputColumn("serviceBill"),
    valueColumn("loan", "Loan", "62px"),
    inputColumn("punishment"),
    inputColumn("others"),
    inputColumn("messDeposit"),
    valueColumn("netPay", "Net Pay", "78px"),
    valueColumn("mess", "Meal Cost", "78px"),
    valueColumn("othersPayable", "Other Payable", "95px"),
    inputColumn("adjustment"),
    {
      name: "Net Receivable",
      minWidth: "100px",
      total: (row) => row.netReceivable,
      cell: (row) => money(row.netReceivable),
    },
    {
      name: "Created by / Approved by",
      minWidth: "160px",
      cell: (row) => (
        <div className="employee-cell payroll-generated-values">
          <small>Created by {personName(row.crBy)}</small>
          <small>Approved by {personName(row.appBy)}</small>
        </div>
      ),
    },
    {
      name: "Note",
      minWidth: "150px",
      cell: (row) => value(row.note),
    },
  ];

  return <div className="payroll-generate-page">
    <div className="payroll-generated-tables">
      <div className="payroll-payment-tabs" role="tablist" aria-label="Choose payroll payment group">
        {[["bank", "Salary By Bank", bankRows.length], ["other", "Salary By Cash & Others", otherRows.length]].map(([key, label, count]) =>
          <button key={key} id={`${instanceId}-${key}`} type="button" role="tab" aria-selected={paymentView === key}
            aria-controls={`${instanceId}-table`} className={paymentView === key ? "is-active" : ""} onClick={() => setPaymentView(key)}>
            {label} <span>{count}</span>
          </button>)}
      </div>
      <div id={`${instanceId}-table`} role="tabpanel" aria-labelledby={`${instanceId}-${paymentView}`}>
        <GlobalTable key={`${query}-${month}-${paymentView}`} title={paymentView === "bank" ? "Salary By Bank" : "Salary By Cash & Others"}
          columns={cols} data={selected} loading={loading} rowsPerPage={150} rowsPerPageOptions={[50,100,150,200]}
          showColumnTotals horizontalEdgeControl getRowLabel={employeeName}
          emptyMessage="No payroll records in this payment group."
          summary={<span><strong>{selected.length}</strong> employees · Net receivable <strong>{money(selected.reduce((sum, row) => sum + (Number(row.netReceivable) || 0), 0))}</strong></span>} />
      </div>
    </div>
  </div>;
}
