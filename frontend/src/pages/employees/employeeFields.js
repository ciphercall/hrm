import dayjs from "dayjs";

/** নামের অংশ জুড়ে employee-এর display name বানায়, নাম না থাকলে fallback দেয়। */
export const employeeName = (row) =>
  [row.first_name, row.last_name].filter(Boolean).join(" ") || "Employee";

/** বৈধ date-কে তালিকা/বিস্তারিত পেজের একই format-এ দেখায়। */
export const dateLabel = (input) =>
  input && dayjs(input).isValid() ? dayjs(input).format("DD MMM YYYY") : "—";

/** Candidate যুক্ত থাকলে তার নাম ও code দেখায়, অন্যথায় নির্দিষ্ট fallback দেয়। */
export const candidateLabel = (row) =>
  row.candidate
    ? `${[row.candidate.firstName, row.candidate.lastName].filter(Boolean).join(" ")} (${row.candidate.candidateCode || row.candidate.id})`
    : "Without candidate";

/** Moved employee fields now appear in the main table columns. */
export const detailFields = [];

const addressColumn = {
  key: "addressInformation",
  label: "Address Information",
  width: "14%",
  fields: [
    { key: "currentAddress", label: "Current address", value: (row) => `Current address: ${row.current_address || "—"}` },
    { key: "permanentAddress", label: "Permanent address", value: (row) => `Permanent address: ${row.permanent_address || "—"}` },
  ],
  lines: (row) => [
    `Current address: ${row.current_address || "—"}`,
    `Permanent address: ${row.permanent_address || "—"}`,
  ],
};

/** Employee print table-র জন্য visible columns এবং প্রতিটি cell-এর lines। */
export const pdfColumns = [
  {
    key: "employee",
    label: "Employee",
    width: "16%",
    fields: [
      { key: "name", label: "Name", value: (row) => employeeName(row) },
      { key: "employeeId", label: "Employee ID", value: (row) => row.emp_id || `#${row.id}` },
      { key: "joiningDate", label: "Joining date", value: (row) => `Joined ${dateLabel(row.doj)}` },
      { key: "candidate", label: "Candidate", value: (row) => candidateLabel(row) },
    ],
    lines: (row) => [employeeName(row), row.emp_id || `#${row.id}`, `Joined ${dateLabel(row.doj)}`, candidateLabel(row)],
  },
  {
    key: "contact",
    label: "Contact",
    width: "10%",
    fields: [
      { key: "phone", label: "Phone", value: (row) => row.phone_number || "—" },
      { key: "email", label: "Email", value: (row) => row.email || "—" },
      { key: "officePhone", label: "Office phone", value: (row) => `Office: ${row.officeNumber || "—"}` },
    ],
    lines: (row) => [
      row.phone_number || "—",
      row.email || "—",
      `Office: ${row.officeNumber || "—"}`,
    ],
  },
  addressColumn,
  {
    key: "personalInformation",
    label: "Personal Information",
    width: "18%",
    fields: [
      { key: "gender", label: "Gender", value: (row) => `Gender: ${row.gender || "—"}` },
      { key: "dob", label: "Date of Birth", value: (row) => `Date of Birth: ${dateLabel(row.dob)}` },
      { key: "bloodGroup", label: "Blood Group", value: (row) => `Blood Group: ${row.blood_group || "—"}` },
      { key: "maritalStatus", label: "Marital Status", value: (row) => `Marital Status: ${row.marital_status || "—"}` },
    ],
    lines: (row) => [
      `Gender: ${row.gender || "—"}`,
      `Date of Birth: ${dateLabel(row.dob)}`,
      `Blood Group: ${row.blood_group || "—"}`,
      `Marital Status: ${row.marital_status || "—"}`,
    ],
  },
  {
    key: "familyInformation",
    label: "Family Information",
    width: "14%",
    fields: [
      { key: "fatherName", label: "Father’s name", value: (row) => row.fathersName || "—" },
      { key: "motherName", label: "Mother’s name", value: (row) => row.mothersName || "—" },
      { key: "familyNumber", label: "Family number", value: (row) => row.family_number || "—" },
    ],
    lines: (row) => [
      `Father’s name: ${row.fathersName || "—"}`,
      `Mother’s name: ${row.mothersName || "—"}`,
      `Family number: ${row.family_number || "—"}`,
    ],
  },
  {
    key: "documentsEducation",
    label: "Documents & Education",
    width: "22%",
    fields: [
      { key: "educationType", label: "Education level", value: (row) => `Education: ${row.educationType || "—"}` },
      { key: "educationDetails", label: "Education details", value: (row) => row.educationalDetails || "—" },
      { key: "nid", label: "NID", value: (row) => row.nid || "—" },
      { key: "passport", label: "Passport", value: (row) => row.passport || "—" },
    ],
    lines: (row) => [
      `Education: ${row.educationType || "—"}`,
      row.educationalDetails || "—",
      `NID: ${row.nid || "—"}`,
      `Passport: ${row.passport || "—"}`,
    ],
  },
  {
    key: "status",
    label: "Status",
    width: "12%",
    status: true,
    lines: (row) => [row.status || "—"],
  },
].map((column) => ({
  ...column,
  width: `${(parseFloat(column.width) / 106) * 100}%`,
  fontSize: 9,
  headerFontSize: 8,
  paddingHorizontal: 4,
  paddingVertical: 4,
}));
