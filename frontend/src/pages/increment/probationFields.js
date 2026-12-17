import dayjs from "dayjs";
import { value, money } from "./incrementFields.js";
export { value, money };
export const defaults = () => ({
  sector: "",
  duration: "6",
  lastCount: dayjs().format("YYYY-MM-DD"),
});
export const durations = Array.from({ length: 24 }, (_, i) => ({
  value: String(i + 1),
  label: `${i + 1} months`,
}));
export const proposalAmount = (input) =>
  Number.isFinite(Number(input)) ? Math.max(0, Number(input)) : 0;
export function proposalRows(rows, inputs) {
  return rows.map((row) => {
    const proposal = inputs[row.id] || {};
    const amount = proposalAmount(
      proposal.incrementProposal ?? row.incrementProposalInput ?? 0
    );
    return {
      ...row,
      proposedDesignationInput:
        proposal.proposedDesignation ?? row.proposedDesignationInput ?? "",
      incrementProposalInput: amount,
      totalSalaryInput:
        Math.round(((Number(row.joiningSalary) || 0) + amount) * 100) / 100,
    };
  });
}
export function totals(rows) {
  return rows.reduce(
    (sum, row) => ({
      joining: sum.joining + (Number(row.joiningSalary) || 0),
      proposal: sum.proposal + (Number(row.incrementProposalInput) || 0),
      salary: sum.salary + (Number(row.totalSalaryInput) || 0),
    }),
    { joining: 0, proposal: 0, salary: 0 }
  );
}
export function paginationOf(response, limit, page) {
  const p = response.pagination || {};
  const total = Number(p.total ?? response.totalCount ?? 0);
  return {
    total: Number.isFinite(total) ? total : 0,
    page: Number(p.current_page) || page,
    limit: Number(p.per_page) || limit,
  };
}
export const detailFields = [
  { key: "unit", label: "Unit", value: (row) => value(row.unit) },
  {
    key: "department",
    label: "Department",
    value: (row) => value(row.department?.name),
  },
  {
    key: "joining",
    label: "Joining date",
    value: (row) => value(row.joiningDate),
  },
  {
    key: "lastCount",
    label: "Last count date",
    value: (row) => value(row.lastCountDate),
  },
  {
    key: "serviceAge",
    label: "Service age",
    value: (row) => value(row.serviceAge),
  },
  { key: "remarks", label: "Remarks", value: (row) => value(row.remarks) },
];
export const pdfColumns = [
  {
    key: "employee",
    label: "Employee",
    width: "20%",
    lines: (row) => [value(row.nameWithCode)],
  },
  {
    key: "designation",
    label: "Designation",
    width: "17%",
    lines: (row) => [
      `Current: ${value(row.presentDesignation)}`,
      `Proposed: ${value(row.proposedDesignationInput)}`,
    ],
  },
  {
    key: "unit",
    label: "Unit / Department",
    width: "13%",
    lines: (row) => [value(row.unit), value(row.department?.name)],
  },
  {
    key: "schedule",
    label: "Service",
    width: "17%",
    lines: (row) => [
      `Joined ${value(row.joiningDate)}`,
      `Last count ${value(row.lastCountDate)}`,
      value(row.serviceAge),
    ],
  },
  {
    key: "joiningSalary",
    label: "Joining salary",
    width: "9%",
    lines: (row) => [money(row.joiningSalary)],
  },
  {
    key: "proposal",
    label: "Increment proposal",
    width: "9%",
    lines: (row) => [money(row.incrementProposalInput)],
  },
  {
    key: "salary",
    label: "New salary",
    width: "9%",
    lines: (row) => [money(row.totalSalaryInput)],
  },
  {
    key: "remarks",
    label: "Remarks",
    width: "6%",
    lines: (row) => [value(row.remarks)],
  },
].map((column) => ({
  ...column,
  fontSize: 7,
  paddingHorizontal: 4,
  paddingVertical: 5,
}));
