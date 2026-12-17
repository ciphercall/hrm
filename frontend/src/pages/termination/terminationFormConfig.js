// Termination form-এর ধাপ ও field metadata সংজ্ঞায়িত করে।
export const groups = [
  {
    title: "Employee & schedule",
    description: "Select employee, sector, termination type and dates.",
    fields: [
      ["employeeId", "Employee", "select", true],
      ["sectorId", "Sector", "select", true],
      ["terminationType", "Termination type", "select", true],
      ["noticeDate", "Notice date", "date", true],
      ["terminationDate", "Termination date", "date", true],
    ],
  },
  {
    title: "Settlement & documents",
    description: "Record settlement status, supporting documents and notes.",
    fields: [
      ["pfStatus", "Provident fund status", "text"],
      ["salaryStatus", "Salary status", "text"],
      ["attendanceStatus", "Attendance status", "text"],
      ["messStatus", "Meal status", "text"],
      ["serviceStatus", "Service status", "text"],
      ["attachment", "Attachment", "file"],
      ["others", "Others", "textarea"],
      ["note", "Note", "textarea"],
    ],
  },
  {
    title: "Review & save",
    description: "Review all termination information before saving.",
    fields: [],
  },
];
