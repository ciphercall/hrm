import dayjs from "dayjs";
import { sectorLabelOf } from "../../utils/sectorDisplay.js";
export const value = (input) =>
  input == null || input === "" ? "—" : String(input);
export const actorName = (actor) => {
  if (actor == null || actor === "") return "";
  if (typeof actor !== "object") return String(actor);
  return (
    actor.name ||
    actor.fullName ||
    actor.full_name ||
    actor.employeeName ||
    [actor.first_name, actor.last_name].filter(Boolean).join(" ") ||
    actor.username ||
    actor.email ||
    ""
  );
};
export const enabled = (input) =>
  ["yes", "true", "1"].includes(String(input ?? "").toLowerCase());
export const yesNo = (input) => (enabled(input) ? "Yes" : "No");
export const employeeName = (row) =>
  row.employeeName ||
  [row.employee?.first_name, row.employee?.last_name]
    .filter(Boolean)
    .join(" ") ||
  "Employee";
export const dateLabel = (input) =>
  input && dayjs(input).isValid() ? dayjs(input).format("DD MMM YYYY") : "—";
export const statusOptions = [
  "approved",
  "authorized",
  "declined",
  "pending",
  "inactive",
].map((value) => ({
  value,
  label: value[0].toUpperCase() + value.slice(1),
}));
export const money = (input) =>
  input == null || input === ""
    ? "—"
    : Number.isFinite(Number(input))
      ? Number(input).toLocaleString("en-BD", {
          maximumFractionDigits: 2,
        })
      : String(input);
export const detailFields = [
  ["zoneName", "Zone"],
  ["basics", "Basic"],
  ["houses", "House"],
  ["medicals", "Medical"],
  ["foods", "Food"],
  ["mobileBill", "Mobile bill"],
  ["tadaBill", "TADA Bill"],
  ["pf", "Provident fund"],
  ["mess", "Mess"],
  ["quarter", "Quarter"],
  ["serviceBill", "Service bill"],
  ["loanF", "Loan available"],
  ["isFromFarm", "From farm"],
  ["probationPeriod", "Probation period"],
  ["tax", "Tax"],
  ["others", "Other deductions"],
  ["othersPayable", "Other payable"],
].map(([key, label]) => ({
  key,
  label,
  width: key === "note" ? "10%" : "6%",
  paddingHorizontal: 4,
  paddingVertical: 4,
  fontSize: 9,
  value: (row) =>
    ["pf", "mess", "quarter", "loanF", "isFromFarm"].includes(key)
      ? yesNo(row[key])
      : ["basics", "houses", "medicals", "foods"].includes(key)
        ? money(row[key])
        : key === "fDate"
          ? dateLabel(row[key])
          : value(row[key]),
}));
export const pdfColumns = [
  {
    key: "serialNumber",
    label: "SN",
    width: "2%",
    lines: (row) => [value(row.serialNumber)],
  },
  {
    key: "id",
    label: "ID",
    width: "2.5%",
    lines: (row) => [value(row.id)],
  },
  {
    key: "employee",
    label: "Employee",
    width: "12%",
    fields: [
      { key: "name", label: "Name", value: (row) => employeeName(row) },
      {
        key: "employeeId",
        label: "Employee ID",
        value: (row) => value(row.employee?.emp_id),
      },
      {
        key: "employeeType",
        label: "Employee type",
        value: (row) => value(row.employeeType),
      },
    ],
    lines: (row) => [
      employeeName(row),
      value(row.employee?.emp_id),
      value(row.employeeType),
    ],
  },
  {
    key: "team",
    label: "Team & Role",
    width: "12%",
    fields: [
      {
        key: "designation",
        label: "Designation",
        value: (row) => value(row.designation?.name),
      },
      {
        key: "department",
        label: "Department",
        value: (row) => value(row.department?.name),
      },
      {
        key: "company",
        label: "Company",
        value: (row) => value(row.company?.nameEn),
      },
    ],
    lines: (row) => [
      value(row.designation?.name),
      value(row.department?.name),
      value(row.company?.nameEn),
    ],
  },
  {
    key: "schedule",
    label: "Location & Schedule",
    width: "14%",
    fields: [
      {
        key: "sector",
        label: "Sector",
        value: (row) => value(row.sector?.name),
      },
      {
        key: "zone",
        label: "Zone",
        value: (row) => value(row.zoneName),
      },
      {
        key: "shift",
        label: "Shift",
        value: (row) => value(row.shift?.shiftName),
      },
      {
        key: "joiningDate",
        label: "Joining date",
        value: (row) => `Joined ${dateLabel(row.jDate)}`,
      },
      {
        key: "facilityDate",
        label: "Facility date",
        value: (row) => `Facility date ${dateLabel(row.fDate)}`,
      },
    ],
    lines: (row) => [
      sectorLabelOf(row.sector),
      `Zone: ${value(row.zoneName)}`,
      value(row.shift?.shiftName),
      `Joined ${dateLabel(row.jDate)}`,
      `Facility date ${dateLabel(row.fDate)}`,
    ],
  },
  {
    key: "benefits",
    label: "Salary / Payment",
    width: "10%",
    fields: [
      {
        key: "grossSalary",
        label: "Gross salary",
        value: (row) => `Gross ${money(row.sGross)}`,
      },
      {
        key: "paymentMethod",
        label: "Payment method",
        value: (row) => value(row.paymentMethod),
      },
    ],
    lines: (row) => [`Gross ${money(row.sGross)}`, value(row.paymentMethod)],
  },
  {
    key: "tLeaves",
    label: "T-Leaves",
    width: "8%",
    fields: [
      {
        key: "totalLeaves",
        label: "Total leaves",
        value: (row) => `Total ${value(row.tLeave)}`,
      },
      {
        key: "eligibleLeaves",
        label: "Eligible leaves",
        value: (row) => `Eligible ${value(row.eligibleLeaves)}`,
      },
    ],
    lines: (row) => [
      `Total ${value(row.tLeave)}`,
      `Eligible ${value(row.eligibleLeaves)}`,
    ],
  },
  {
    key: "note",
    label: "Note",
    width: "12%",
    primary: false,
    lines: (row) => [value(row.note)],
  },
  {
    key: "status",
    label: "Status / Owner",
    width: "8%",
    fields: [
      { key: "status", label: "Status", value: (row) => value(row.status) },
      {
        key: "createdBy",
        label: "Created by",
        value: (row) => {
          const name = actorName(row.crBy ?? row.createdBy);
          return name ? `Created by: ${name}` : "";
        },
      },
      {
        key: "approvedBy",
        label: "Approved by",
        value: (row) => {
          const name = actorName(row.appBy ?? row.approvedBy);
          return name ? `Approved by: ${name}` : "";
        },
      },
      {
        key: "authorizedBy",
        label: "Authorized by",
        value: (row) => {
          const name = actorName(
            row.authBy ?? row.authorizedBy ?? row.authorized_by
          );
          return name ? `Authorized by: ${name}` : "";
        },
      },
    ],
    lines: (row) => [
      value(row.status),
      ...[
        ["Created by", actorName(row.crBy ?? row.createdBy)],
        ["Approved by", actorName(row.appBy ?? row.approvedBy)],
        [
          "Authorized by",
          actorName(row.authBy ?? row.authorizedBy ?? row.authorized_by),
        ],
      ]
        .filter(([, name]) => name)
        .map(([label, name]) => `${label}: ${name}`),
    ],
  },
].map((column) => ({
  ...column,
  width: `${(parseFloat(column.width) / 80.5) * 100}%`,
  fontSize: 9,
  headerFontSize: 8,
  paddingHorizontal: 4,
  paddingVertical: 4,
}));
// Preserve the existing allocation bands, with whole amounts adding up to gross.
export function salaryBreakdown(gross, facilityType = "") {
  if (gross === "" || gross == null)
    return {
      basics: "",
      houses: "",
      medicals: "",
      foods: "",
    };
  const amount = Number(gross);
  if (!Number.isFinite(amount) || amount < 0) return null;
  if (amount === 0)
    return {
      basics: 0,
      houses: 0,
      medicals: 0,
      foods: 0,
    };
  const foods = ["worker", "supervisor"].includes(facilityType.toLowerCase())
    ? 700
    : 0;
  const medicals =
    amount <= 10500
      ? 300
      : amount <= 15000
        ? 500
        : amount <= 20000
          ? 600
          : amount <= 25000
            ? 800
            : 1000;
  const balance = amount - medicals - foods;
  if (balance < 0) return null;
  const basics = Math.round((balance * 2) / 3);
  return {
    basics,
    houses: balance - basics,
    medicals,
    foods,
  };
}
