export {
  text,
  defaults,
  employeeName,
  employeeLabel,
  leaveType,
  dateLabel,
  requestParams,
  validate,
  stockPagination,
} from "../new-leave-stock/stockFields.js";
import {
  text,
  employeeName,
  leaveType,
  dateLabel,
  loadAllStocks,
} from "../new-leave-stock/stockFields.js";
export async function loadAllLedgers(service, filters, signal) {
  try {
    return await loadAllStocks(service, filters, signal);
  } catch (error) {
    if (error.message)
      error.message = error.message.replaceAll("stock", "ledger");
    throw error;
  }
}
export const detailFields = [
  { key: "id", label: "Ledger ID", value: (row) => text(row.id) },
  {
    key: "date",
    label: "Transaction date",
    value: (row) => dateLabel(row.trxDate),
  },
  { key: "type", label: "Transaction type", value: (row) => text(row.trxType) },
  { key: "days", label: "Days", value: (row) => text(row.days) },
  {
    key: "refTable",
    label: "Reference table",
    value: (row) => text(row.refTable),
  },
  { key: "refId", label: "Reference ID", value: (row) => text(row.refId) },
  { key: "note", label: "Note", value: (row) => text(row.note) },
  { key: "creator", label: "Created by", value: (row) => text(row.crBy) },
];
export const pdfColumns = [
  {
    key: "employee",
    label: "Employee",
    width: "23%",
    lines: (row) => [
      employeeName(row),
      `Employee ID: ${text(row.employee?.emp_id)}`,
      `Ledger #: ${text(row.id)}`,
    ],
  },
  {
    key: "leave",
    label: "Year / Leave type",
    width: "20%",
    lines: (row) => [text(row.newLeaveYear?.year), leaveType(row)],
  },
  {
    key: "transaction",
    label: "Transaction",
    width: "20%",
    lines: (row) => [
      dateLabel(row.trxDate),
      text(row.trxType),
      `${text(row.days)} days`,
    ],
  },
  {
    key: "reference",
    label: "Reference",
    width: "15%",
    lines: (row) => [text(row.refTable), text(row.refId)],
  },
  {
    key: "note",
    label: "Note / Creator",
    width: "22%",
    lines: (row) => [text(row.note), `By ${text(row.crBy)}`],
  },
].map((column) => ({
  ...column,
  fontSize: 9,
  headerFontSize: 8,
  paddingHorizontal: 3,
  paddingVertical: 2,
}));
export const csvRows = (rows) =>
  rows.map((row) => ({
    "Ledger ID": row.id,
    Employee: employeeName(row),
    "Employee ID": row.employee?.emp_id,
    "Leave year": row.newLeaveYear?.year,
    "Leave type": leaveType(row),
    "Transaction date": row.trxDate,
    "Transaction type": row.trxType,
    Days: row.days,
    "Reference table": row.refTable,
    "Reference ID": row.refId,
    Note: row.note,
    "Created by": row.crBy,
  }));
export const totalDays = (rows) =>
  rows.reduce((sum, row) => sum + (Number(row.days) || 0), 0);
