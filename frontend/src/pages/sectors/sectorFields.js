import { sectorCodeText } from "../../utils/sectorDisplay.js";

/** Normalizes the API's boolean representations before using them in UI controls. */
export const yes = (value) =>
  value === true || value === 1 || value === "1" || value === "true";

/** Displays an em dash when an API value is missing. */
export const text = (value) =>
  value == null || value === "" ? "—" : String(value);

/** Provides a stable fallback label when a sector has no name. */
export const name = (row) => row?.name || `Sector #${row?.id ?? ""}`;
export const providerLabel = (row) =>
  text(
    [
      row?.providerConsumerRecord?.provider?.messName,
      row?.providerConsumerRecord?.provider?.name,
    ]
      .filter(Boolean)
      .join(" · ")
  );

/** Returns a fresh blank sector form. */
export const empty = () => ({
  sectorCode: "",
  name: "",
  isFarm: false,
  isMealProvider: false,
  messName: "",
  isSalesPoint: false,
  providerId: "",
  description: "",
  status: "",
});

/** Converts a saved sector into editable values and normalizes provider ids. */
export function fromSector(row) {
  return {
    sectorCode: row.sectorCode ?? "",
    name: row.name || "",
    isFarm: yes(row.isFarm),
    isMealProvider: yes(row.isMealProvider),
    messName: row.messName || "",
    isSalesPoint: yes(row.isSalesPoint),
    providerId: String(
      row.providerConsumerRecord?.providerId ?? row.providerId ?? ""
    ),
    description: row.description || "",
    status: row.status || "",
  };
}

/** Checks required identity and meal-service fields before the request is sent. */
export function validate(form) {
  if (!form.name.trim()) return "Enter a sector name.";
  if (form.isMealProvider && !form.messName.trim())
    return "Enter the mess name for this meal provider.";
  if (!form.isMealProvider && !form.providerId)
    return "Select a meal provider for this sector.";
  return "";
}

/** Builds the multipart body shared by create and edit requests. */
export function payload(form, edit = false) {
  const data = new FormData();
  if (edit) data.append("_method", "PATCH");
  if (form.sectorCode !== "") data.append("sectorCode", form.sectorCode);
  data.append("name", form.name);
  data.append("isFarm", form.isFarm ? 1 : 0);
  data.append("isMealProvider", form.isMealProvider ? 1 : 0);
  data.append("messName", form.messName);
  data.append("isSalesPoint", form.isSalesPoint ? 1 : 0);
  data.append("providerId", form.providerId);
  data.append("description", form.description);
  data.append("status", form.status);
  return data;
}

export const statuses = [
  { value: "approved", label: "Approved" },
  { value: "declined", label: "Declined" },
];

/** Returns an independent set of sector list filters. */
export const defaults = () => ({ search: "", status: "", type: "" });

/** Applies free-text, status, and sector-type filters without changing row data. */
export function filter(rows, query) {
  const term = query.search.trim().toLowerCase();
  return rows.filter(
    (row) =>
      (!term ||
        [
          row.name,
          row.messName,
          row.description,
          row.providerConsumerRecord?.provider?.name,
          row.sectorCode,
        ]
          .join(" ")
          .toLowerCase()
          .includes(term)) &&
      (!query.status || String(row.status).toLowerCase() === query.status) &&
      (!query.type ||
        (query.type === "farm"
          ? yes(row.isFarm)
          : query.type === "meal-provider"
            ? yes(row.isMealProvider)
            : yes(row.isSalesPoint)))
  );
}

/** Describes the fields shared by the sector detail and print layouts. */
export const detailFields = [
  ["Sector code", "sectorCode"],
  ["Farm", "isFarm"],
  ["Meal provider", "isMealProvider"],
  ["Mess name", "messName"],
  ["Sales point", "isSalesPoint"],
  ["Meal provider sector", "providerConsumerRecord"],
  ["Description", "description"],
  ["Status", "status"],
].map(([label, key]) => ({
  key,
  label,
  value: (row) =>
    key.startsWith("is")
      ? yes(row[key])
        ? "Yes"
        : "No"
      : key === "providerConsumerRecord"
        ? providerLabel(row)
        : text(row[key]),
}));

/** Defines sector table columns and the matching lines displayed in print view. */
export const pdfColumns = [
  {
    key: "sector",
    label: "Sector",
    width: "16%",
    lines: (row) => [name(row), `Code: ${sectorCodeText(row)}`],
  },
  {
    key: "farm",
    label: "Farm",
    width: "7%",
    lines: (row) => [yes(row.isFarm) ? "Yes" : "No"],
  },
  {
    key: "mealProvider",
    label: "Meal provider",
    width: "9%",
    lines: (row) => [yes(row.isMealProvider) ? "Yes" : "No"],
  },
  {
    key: "messName",
    label: "Mess name",
    width: "12%",
    lines: (row) => [text(row.messName)],
  },
  {
    key: "salesPoint",
    label: "Sales point",
    width: "8%",
    lines: (row) => [yes(row.isSalesPoint) ? "Yes" : "No"],
  },
  {
    key: "providerSector",
    label: "Meal provider sector",
    width: "15%",
    lines: (row) => [providerLabel(row)],
  },
  {
    key: "description",
    label: "Description",
    width: "17%",
    lines: (row) => [text(row.description)],
  },
  {
    key: "status",
    label: "Status",
    width: "9%",
    lines: (row) => [text(row.status)],
  },
];
