import { defaults, statusOptions } from "../deviceFields";

// Draft values থেকে filter controls এবং PDF summary fields তৈরি করে।
export function buildAttendanceDeviceFilters(draft, setDraft, sectors, query) {
  const fields = [
    {
      key: "search",
      label: "Device / owner",
      placeholder: "Search name, identifier or owner",
    },
    {
      key: "sector",
      label: "Sector",
      type: "select",
      placeholder: "All sectors",
      options: sectors,
    },
    {
      key: "type",
      label: "Device type",
      type: "select",
      placeholder: "All types",
      options: [
        { value: "zkteco", label: "ZKTeco" },
        { value: "smartphone", label: "Smartphone" },
      ],
    },
    {
      key: "status",
      label: "Status",
      type: "select",
      placeholder: "All statuses",
      options: statusOptions,
    },
    { key: "from", label: "Last seen · from date", type: "date" },
    { key: "to", label: "Last seen · to date", type: "date" },
  ].map((field) => ({
    ...field,
    value: draft[field.key],
    onChange: (value) =>
      setDraft((current) => ({ ...current, [field.key]: value })),
  }));
  const sections = [
    {
      title: "Applied filters",
      fields: fields
        .filter((field) => query[field.key])
        .map((field) => ({
          label: field.label,
          value:
            field.options?.find((option) => option.value === query[field.key])
              ?.label || query[field.key],
        })),
    },
  ].filter((section) => section.fields.length);
  return { fields, sections, reset: defaults };
}
