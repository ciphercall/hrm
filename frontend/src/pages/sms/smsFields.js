export const smsPdfColumns = [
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
    key: "sender",
    label: "Sender ID",
    width: "8%",
    fontSize: 9,
    headerFontSize: 9,
    lines: (row) => [row.senderId || "—"],
  },
  {
    key: "language",
    label: "Language",
    width: "8%",
    fontSize: 9,
    headerFontSize: 9,
    lines: (row) => [row.language || "—"],
  },
  {
    key: "type",
    label: "Type",
    width: "13%",
    fontSize: 8,
    headerFontSize: 9,
    lines: (row) => [row.type || "—"],
  },
  {
    key: "url",
    label: "URL",
    width: "18%",
    fontSize: 8,
    headerFontSize: 9,
    lines: (row) => [row.url || "—"],
  },
  {
    key: "headerEn",
    label: "Header (EN)",
    width: "16%",
    fontSize: 8,
    headerFontSize: 9,
    lines: (row) => [row.headerTxtEn || "—"],
  },
  {
    key: "headerBn",
    label: "Header (BN)",
    width: "16%",
    fontSize: 8,
    headerFontSize: 9,
    lines: (row) => [row.headerTxtBn || "—"],
  },
  {
    key: "footer",
    label: "Footer text",
    width: "16%",
    fontSize: 8,
    headerFontSize: 9,
    lines: (row) => [
      [row.footerTxtEn, row.footerTxtBn].filter(Boolean).join(" / ") || "—",
    ],
  },
];

export const smsSearchText = (row) =>
  [
    row?.id,
    row?.apiKey,
    row?.senderId,
    row?.language,
    row?.type,
    row?.url,
    row?.headerTxtEn,
    row?.headerTxtBn,
    row?.footerTxtEn,
    row?.footerTxtBn,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
