const placeholderTypes = new Set([
  "text",
  "search",
  "email",
  "password",
  "tel",
  "url",
  "number",
  "textarea",
]);

const labelText = (value) => {
  if (typeof value === "string" || typeof value === "number")
    return String(value);
  if (Array.isArray(value)) return value.map(labelText).join(" ");
  if (value?.props?.children) return labelText(value.props.children);
  return "";
};

export function getInputPlaceholder({
  label,
  name,
  id,
  type = "text",
  placeholder,
} = {}) {
  if (!placeholderTypes.has(type || "text")) return undefined;
  if (
    typeof placeholder === "string" &&
    placeholder.trim() &&
    placeholder !== "Add placeholder"
  )
    return placeholder;
  const field = labelText(label || name || id)
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\s+for\s+.+$/i, "")
    .replace(/[＊*]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  if (type === "search")
    return field
      ? `Search ${field.replace(/^search\s*/i, "")}`.trim()
      : "Search…";
  if (field) return `Enter ${field}`;
  if (type === "email") return "Enter email address";
  if (type === "password") return "Enter password";
  if (type === "tel") return "Enter phone number";
  if (type === "url") return "https://example.com";
  if (type === "number") return "Enter amount";
  return type === "textarea" ? "Enter details" : "Enter value";
}
