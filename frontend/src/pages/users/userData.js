export function parseIdList(value) {
  if (Array.isArray(value)) return value;
  if (value === null || value === undefined || value === "") return [];

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      return Array.isArray(parsed) ? parsed : parsed == null ? [] : [parsed];
    } catch {
      return trimmed
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }

  return [value];
}

export function resolveZoneNames(zoneIds, zones = []) {
  return parseIdList(zoneIds)
    .map(
      (id) =>
        zones.find((zone) => Number(zone?.value) === Number(id))?.label ||
        `Zone ${id}`
    )
    .join(", ");
}

export function getUserType(user) {
  const employeeId =
    user?.employeeId ?? user?.employee_id ?? user?.employee?.id;
  return (employeeId !== null &&
    employeeId !== undefined &&
    employeeId !== "" &&
    Number(employeeId) !== 0) ||
    user?.employeeName
    ? "Employee"
    : "System administrator";
}

export function getRoleNames(user) {
  return (
    user?.roles
      ?.map((role) => role?.roleName || role?.name)
      .filter(Boolean)
      .join(", ") || "—"
  );
}
