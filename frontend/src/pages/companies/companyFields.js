/** Returns a fresh company form state so separate forms never share field objects. */
export const empty = () => ({
  nameEn: "",
  nameBn: "",
  sloganEn: "",
  sloganBn: "",
  mobile: "",
  phone: "",
  email: "",
  website: "",
  tin: "",
  bin: "",
  addressEn: "",
  addressBn: "",
  comEx: "",
  status: "",
  image: null,
});

/** Copies API company values into editable form state while keeping uploads separate. */
export function fromCompany(row) {
  return Object.fromEntries(
    Object.keys(empty()).map((key) => [
      key,
      key === "image" ? null : (row?.[key] ?? ""),
    ])
  );
}

/** Validates required company identity, contact, registration, address, and email values. */
export function validate(form) {
  if (
    !form.nameEn.trim() ||
    !form.sloganEn.trim() ||
    !form.mobile.trim() ||
    !form.email.trim() ||
    !form.tin.trim() ||
    !form.phone.trim() ||
    !form.website.trim() ||
    !form.bin.trim() ||
    !form.addressEn.trim()
  ) {
    return "Complete the required English name, slogan, contact, tax and address fields.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    return "Enter a valid email address.";
  }
  return "";
}

/** Creates the multipart body used by create and edit endpoints. */
export function payload(form, edit = false) {
  const data = new FormData();
  const textFields = [
    "nameEn",
    "nameBn",
    "sloganEn",
    "sloganBn",
    "mobile",
    "phone",
    "email",
    "website",
    "tin",
    "bin",
    "addressEn",
    "addressBn",
    "comEx",
    "status",
  ];

  for (const key of textFields) data.append(key, form[key] ?? "");
  if (form.image instanceof File) data.append("image", form.image);
  if (edit) data.append("_method", "PATCH");
  return data;
}

export const statuses = [
  { value: "approved", label: "Approved" },
  { value: "declined", label: "Declined" },
];

/** Displays an em dash for missing values in company tables and reports. */
export const text = (value) =>
  value == null || value === "" ? "—" : String(value);

/** Chooses the best available company title for rows, dialogs, and reports. */
export const name = (row) =>
  row?.nameEn || row?.nameBn || `Company #${row?.id ?? ""}`;

/** Maps company detail fields into the shared details and print components. */
export const detailFields = [
  ["Name (Bangla)", "nameBn"],
  ["Slogan (English)", "sloganEn"],
  ["Slogan (Bangla)", "sloganBn"],
  ["Mobile", "mobile"],
  ["Phone", "phone"],
  ["Email", "email"],
  ["Website", "website"],
  ["TIN", "tin"],
  ["BIN", "bin"],
  ["Address (English)", "addressEn"],
  ["Address (Bangla)", "addressBn"],
  ["Others", "comEx"],
  ["Status", "status"],
].map(([label, key]) => ({ key, label, value: (row) => text(row[key]) }));

/** Defines visible company columns and the text lines used by the PDF viewer. */
export const pdfColumns = [
  {
    key: "company",
    label: "Company",
    width: "17%",
    lines: (row) => [name(row), text(row.nameBn)],
  },
  {
    key: "contact",
    label: "Contact",
    width: "23%",
    lines: (row) => [
      `Mobile: ${text(row.mobile)}  ·  Phone: ${text(row.phone)}`,
      `Email: ${text(row.email)}`,
      `Website: ${text(row.website)}`,
    ],
  },
  {
    key: "slogan",
    label: "Slogan",
    width: "9%",
    lines: (row) => [text(row.sloganEn), text(row.sloganBn)],
  },
  {
    key: "address",
    label: "Address",
    width: "16%",
    lines: (row) => [text(row.addressEn), text(row.addressBn)],
  },
  {
    key: "registration",
    label: "Registration",
    width: "13%",
    lines: (row) => [`TIN: ${text(row.tin)}`, `BIN: ${text(row.bin)}`],
  },
  {
    key: "other",
    label: "Other information",
    width: "12%",
    lines: (row) => [text(row.comEx)],
  },
  {
    key: "status",
    label: "Status",
    width: "10%",
    lines: (row) => [text(row.status)],
  },
].map((column) => ({
  ...column,
  fontSize: 9,
  headerFontSize: 9,
  paddingHorizontal: 4,
  paddingVertical: 5,
}));

/** Returns fresh empty values for the company index filters. */
export const defaults = () => ({ search: "", status: "" });

/** Filters company rows by text across identity/contact fields and selected status. */
export function filter(rows, query) {
  const term = query.search.trim().toLowerCase();
  return rows.filter(
    (company) =>
      (!term ||
        [
          company.nameEn,
          company.nameBn,
          company.sloganEn,
          company.sloganBn,
          company.mobile,
          company.phone,
          company.email,
          company.website,
          company.tin,
          company.bin,
          company.addressEn,
          company.addressBn,
        ]
          .join(" ")
          .toLowerCase()
          .includes(term)) &&
      (!query.status || String(company.status).toLowerCase() === query.status)
  );
}
