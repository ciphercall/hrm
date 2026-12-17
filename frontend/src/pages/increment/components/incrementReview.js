import { employeeName, dateLabel, money } from "../incrementFields";
import { sectorLabel } from "@/services/SectorService";

// Current choices-এ না থাকা saved value-ও select ও review-তে label-সহ দেখায়।
export function createIncrementOptions(choices, form, original) {
  return (key) => {
    const rows = [...(choices[key] || [])];
    if (form[key] && !rows.some((row) => row.value === String(form[key]))) {
      const labels = {
        employeeId: original ? employeeName(original) : null,
        companyId: original?.company?.nameEn,
        sectorId: original?.sector ? sectorLabel(original.sector) : null,
        newDeg: original?.designation?.name,
      };
      rows.push({
        value: String(form[key]),
        label: labels[key] || `Selected #${form[key]}`,
      });
    }
    return rows;
  };
}

// Review step-এর জন্য selection label এবং formatted salary/date বানায়।
export function createIncrementReview(options, form, edit) {
  return [
    [
      "Employee",
      options("employeeId").find((row) => row.value === String(form.employeeId))
        ?.label,
    ],
    [
      "Company",
      options("companyId").find((row) => row.value === String(form.companyId))
        ?.label,
    ],
    [
      "Sector",
      options("sectorId").find((row) => row.value === String(form.sectorId))
        ?.label,
    ],
    ["Current designation", form.currDeg],
    [
      "New designation",
      options("newDeg").find((row) => row.value === String(form.newDeg))?.label,
    ],
    ["Increment title", form.incTitle],
    ["Increment date", dateLabel(form.incDate)],
    ["Joining date", dateLabel(form.jDate)],
    ["Current salary", money(form.currSalary)],
    ["Increment amount", money(form.incAmount)],
    ["New salary", money(form.totalSalary)],
    ["Service amount", money(form.serviceBill)],
    ["Note", form.incNote],
    ...(edit ? [["Status", form.status]] : []),
  ];
}
