import dayjs from "dayjs";
export const value = (input) =>
  input == null || input === "" ? "—" : String(input);
export const candidateName = (row) =>
  [row?.firstName, row?.lastName].filter(Boolean).join(" ") || "Candidate";
export const dateLabel = (input) =>
  input && dayjs(input).isValid() ? dayjs(input).format("DD MMM YYYY") : "—";
export const statusOptions = ["Selected", "Rejected", "Waiting", "Pending"].map(
  (label) => ({ label, value: label.toLowerCase() })
);
export const detailFields = [
  ["nid", "NID"],
  ["fathersName", "Father’s name"],
  ["mothersName", "Mother’s name"],
  ["familyNumber", "Family number"],
  ["presentAddress", "Present address"],
  ["permanentAddress", "Permanent address"],
].map(([key, label, format]) => ({
  key,
  label,
  value: format || ((row) => value(row[key])),
}));
export const pdfColumns = [
  {
    key: "candidate",
    label: "Candidate",
    width: "16.304348%",
    lines: (row) => [candidateName(row), value(row.candidateCode)],
  },
  {
    key: "contact",
    label: "Contact",
    width: "11.956522%",
    lines: (row) => [value(row.phoneNumber), value(row.email)],
  },
  {
    key: "circular",
    label: "Recruitment",
    width: "11.956522%",
    lines: (row) => [value(row.circular?.cName), value(row.circular?.cId)],
  },
  {
    key: "gender",
    label: "Gender",
    width: "6.521739%",
    lines: (row) => [value(row.gender)],
  },
  {
    key: "birthDate",
    label: "Date of birth",
    width: "9.782609%",
    lines: (row) => [dateLabel(row.birthDate)],
  },
  {
    key: "bloodGroup",
    label: "Blood Group",
    width: "6.521739%",
    lines: (row) => [value(row.bloodGroup)],
  },
  {
    key: "maritalStatus",
    label: "Marital Status",
    width: "8.695652%",
    lines: (row) => [value(row.maritalStatus)],
  },
  {
    key: "qualification",
    label: "Qualification",
    width: "17.391304%",
    lines: (row) => [
      value(row.education),
      `Experience: ${value(row.experience)}`,
      `Expected: ${value(row.expectedSalary)}`,
    ],
  },
  {
    key: "status",
    label: "Status / Creator",
    width: "10.869565%",
    status: true,
    lines: (row) => [value(row.status), `By ${value(row.crBy)}`],
  },
].map((column) => ({
  ...column,
  fontSize: 9,
  headerFontSize: 8,
  paddingHorizontal: 4,
  paddingVertical: 4,
}));
export function candidatePayload(form, files = {}, edit = false) {
  const payload = new FormData();
  Object.entries(form).forEach(([key, input]) =>
    payload.append(key, input ?? "")
  );
  for (const key of ["image", "cvFile"])
    if (files[key]) payload.append(key, files[key]);
  if (edit) payload.append("_method", "PATCH");
  return payload;
}
export const fileUrl = (input) =>
  typeof input === "string" && /^(https?:\/\/|\/(?!\/))/i.test(input)
    ? input
    : "";
