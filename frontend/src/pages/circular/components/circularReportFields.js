import dayjs from "dayjs";

// Circular PDF table-এর columns main table-এর field order অনুসরণ করে।
export const PDF_COLUMNS = [
  {
    key: "circular",
    label: "Circular",
    width: "18%",
    lines: (row) => [
      row.cName || "—",
      (row.cId || "#" + row.id) + " · " + (row.campaignType || "—"),
    ],
  },
  {
    key: "team",
    label: "Team & Role",
    width: "14%",
    lines: (row) => [row.designation || "—", row.department || "—"],
  },
  {
    key: "vacancy",
    label: "Openings",
    width: "7%",
    lines: (row) => [(row.vacancy ?? "—") + " positions"],
  },
  {
    key: "jobType",
    label: "Job Type",
    width: "9%",
    lines: (row) => [row.jobType || "—"],
  },
  {
    key: "education",
    label: "Education",
    width: "12%",
    lines: (row) => [row.education || "—"],
  },
  {
    key: "experience",
    label: "Experience",
    width: "10%",
    lines: (row) => [row.experience ?? "—"],
  },
  {
    key: "salaryRange",
    label: "Salary Range",
    width: "10%",
    lines: (row) => [row.salaryRange || "—"],
  },
  {
    key: "schedule",
    label: "Schedule",
    width: "11%",
    lines: (row) => [
      "Posted " +
        (row.postDate && dayjs(row.postDate).isValid()
          ? dayjs(row.postDate).format("DD MMM YYYY")
          : "—"),
      "Closes " +
        (row.lastDate && dayjs(row.lastDate).isValid()
          ? dayjs(row.lastDate).format("DD MMM YYYY")
          : "—"),
    ],
  },
  {
    key: "status",
    label: "Status / Creator",
    width: "9%",
    status: true,
    lines: (row) => [row.status?.status || "—", "By " + (row.crBy || "—")],
  },
].map((column) => ({ ...column, fontSize: 10, headerFontSize: 9 }));

// Expanded PDF report-এর details field একই label/value দিয়ে ম্যাপ করে।
export const PDF_DETAIL_FIELDS = [
  {
    key: "qualification",
    label: "Qualification",
    value: (row) => row.qualification,
  },
  { key: "age", label: "Age Range", value: (row) => row.age },
  { key: "assignBy", label: "Assign By", value: (row) => row.employee?.name },
  { key: "description", label: "Description", value: (row) => row.description },
];

// Date picker-এর scalar বা array value-কে API ISO date string-এ রূপান্তর করে।
export const formatFilterDate = (value) => {
  const date = Array.isArray(value) ? value[0] : value;
  return date && dayjs(date).isValid() ? dayjs(date).format("YYYY-MM-DD") : "";
};
