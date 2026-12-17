export const userName = (row) =>
  row?.user_name || row?.user?.name || "Unknown user";

export const pdfColumns = [
  {
    key: "id",
    label: "ID",
    width: "5%",
    fontSize: 10,
    headerFontSize: 10,
    singleLine: true,
    lines: (row) => [row.id ?? "—"],
  },
  {
    key: "user",
    label: "User",
    width: "15%",
    fontSize: 10,
    headerFontSize: 10,
    lines: (row) => [userName(row), `User ID: ${row.user_id ?? "—"}`],
  },
  {
    key: "module",
    label: "Module",
    width: "12%",
    fontSize: 10,
    headerFontSize: 10,
    lines: (row) => [row.module_name || "—"],
  },
  {
    key: "message",
    label: "Activity message",
    width: "30%",
    fontSize: 10,
    headerFontSize: 10,
    lines: (row) => [row.message || "—"],
  },
  {
    key: "created",
    label: "Created at",
    width: "19%",
    fontSize: 10.5,
    headerFontSize: 10,
    lines: (row) => [row.created_at || "—"],
  },
  {
    key: "updated",
    label: "Updated at",
    width: "19%",
    fontSize: 10.5,
    headerFontSize: 10,
    lines: (row) => [row.updated_at || "—"],
  },
];
