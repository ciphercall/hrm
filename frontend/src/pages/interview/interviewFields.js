import dayjs from "dayjs";
import { sectorLabelOf } from "../../utils/sectorDisplay.js";
export const value = (input) =>
  input === null || input === undefined || input === "" ? "—" : String(input);
export const candidateName = (row) =>
  [row.candidate?.firstName, row.candidate?.lastName]
    .filter(Boolean)
    .join(" ") ||
  row.candidate?.candidateCode ||
  row.interviewId ||
  `Interview #${row.id}`;
export const dateLabel = (input) =>
  input && dayjs(input).isValid() ? dayjs(input).format("DD MMM YYYY") : "—";
export const statusOptions = [
  "approved",
  "hired",
  "declined",
  "waiting",
  "pending",
].map((value) => ({
  value,
  label: value[0].toUpperCase() + value.slice(1),
}));
export const detailFields = [
  ["computerKnowledge", "Computer knowledge"],
  ["leadership", "Leadership"],
  ["maturity", "Maturity"],
  ["attitudeEnergy", "Attitude & energy"],
  ["mcqMarks", "Practical marks"],
  ["writtenMarks", "Written marks"],
  ["vivaMarks", "Viva marks"],
  ["facility", "Facilities"],
  ["recommendation", "Recommendation"],
  ["note", "Notes"],
].map(([key, label]) => ({
  key,
  label,
  value: (row) => value(row[key]),
}));
export const pdfColumns = [
  {
    key: "candidate",
    label: "Candidate / Interview",
    width: "17%",
    lines: (row) => [
      candidateName(row),
      value(row.candidate?.candidateCode),
      value(row.interviewId),
    ],
  },
  {
    key: "team",
    label: "Team & Role",
    width: "16%",
    lines: (row) => [
      value(row.designation?.name),
      value(row.company?.nameEn),
      sectorLabelOf(row.sector),
    ],
  },
  {
    key: "schedule",
    label: "Schedule",
    width: "13%",
    lines: (row) => [dateLabel(row.interviewDate), value(row.interviewer)],
  },
  {
    key: "assessment",
    label: "Assessment",
    width: "10%",
    lines: (row) => [`${value(row.totalMarks)} / 70`, value(row.selection)],
  },
  {
    key: "workExperience",
    label: "Experience",
    width: "8%",
    lines: (row) => [value(row.workExperience)],
  },
  {
    key: "expectedSalary",
    label: "Expected Salary",
    width: "10%",
    lines: (row) => [value(row.expectedSalary)],
  },
  {
    key: "selectedSalary",
    label: "Selected Salary",
    width: "10%",
    lines: (row) => [value(row.selectedSalary)],
  },
  {
    key: "status",
    label: "Status / Owner",
    width: "8%",
    lines: (row) => [
      value(row.status),
      `By ${value(row.crBy)}`,
      `Approved by ${value(row.appBy)}`,
    ],
  },
].map((column) => ({
  ...column,
  width: `${(parseFloat(column.width) / 92) * 100}%`,
  fontSize: 9,
  headerFontSize: 8,
  paddingHorizontal: 4,
  paddingVertical: 4,
}));
