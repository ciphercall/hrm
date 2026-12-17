// Notice form-এর ধাপ ও প্রতিটি ধাপে দেখানো field-এর তালিকা রাখে।
export const groups = [
  {
    title: "Notice information",
    content: "Name the notice and choose its type and department.",
    fields: [
      ["nTitle", "Notice title", "text", true],
      ["nType", "Notice type", "select", true],
      ["departmentId", "Department", "select", true],
    ],
  },
  {
    title: "Schedule & content",
    content: "Set the date range and add any notes.",
    fields: [
      ["postDate", "Post date", "date", true],
      ["endDate", "End date", "date", true],
      ["content", "Content", "textarea"],
    ],
  },
  {
    title: "Review & save",
    content: "Check the notice information before saving.",
    fields: [],
  },
];
