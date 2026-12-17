export const logUserName = (row) =>
  row?.user_name || row?.user?.name || "Unknown user";

export const logPdfColumns = [
  {
    key: "id",
    label: "ID",
    width: "5%",
    fontSize: 9,
    headerFontSize: 9,
    singleLine: true,
    lines: (row) => [row.id ?? "—"],
  },
  {
    key: "user",
    label: "User",
    width: "14%",
    fontSize: 9,
    headerFontSize: 9,
    lines: (row) => [logUserName(row), `User ID: ${row.user_id ?? "—"}`],
  },
  {
    key: "subject",
    label: "Subject",
    width: "17%",
    fontSize: 9,
    headerFontSize: 9,
    lines: (row) => [row.subject || "—"],
  },
  {
    key: "url",
    label: "Request URL",
    width: "24%",
    fontSize: 8,
    headerFontSize: 9,
    lines: (row) => [row.url || "—"],
  },
  {
    key: "methodIp",
    label: "Method / IP",
    width: "12%",
    fontSize: 8,
    headerFontSize: 9,
    lines: (row) => [row.method || "—", `IP: ${row.ip || "—"}`],
  },
  {
    key: "agent",
    label: "Agent",
    width: "15%",
    fontSize: 8,
    headerFontSize: 9,
    lines: (row) => [row.agent || "—"],
  },
  {
    key: "timestamps",
    label: "Created / Updated",
    width: "13%",
    fontSize: 8,
    headerFontSize: 9,
    lines: (row) => [
      `Created: ${row.created_at || "—"}`,
      `Updated: ${row.updated_at || "—"}`,
    ],
  },
];
