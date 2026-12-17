const routeActions = new Set([
  "add",
  "close",
  "create",
  "details",
  "detail",
  "edit",
  "generate",
  "list",
  "new",
  "print",
  "update",
  "view",
  "withdraw",
  "write",
]);

const cleanPath = (path = "") =>
  String(path)
    .replace(/^\/+|\/+$/g, "")
    .split("/")
    .filter(Boolean)[0]
    ?.toLowerCase() || "";

const singular = (slug) => {
  if (slug.endsWith("ies") && slug.length > 3) return `${slug.slice(0, -3)}y`;
  if (
    slug.endsWith("s") &&
    !slug.endsWith("ss") &&
    !slug.endsWith("us") &&
    !slug.endsWith("is")
  )
    return slug.slice(0, -1);
  return slug;
};

const slugVariants = (slug = "") => {
  const variants = new Set([slug]);
  const parts = slug.split("-").filter(Boolean);
  if (parts.length > 1 && routeActions.has(parts[0]))
    variants.add(parts.slice(1).join("-"));
  if (parts.length > 1 && routeActions.has(parts.at(-1)))
    variants.add(parts.slice(0, -1).join("-"));
  return [...variants].filter(Boolean).map(singular);
};

export function isMenuRouteActive(pathname, menuItem) {
  const path = String(pathname || "").replace(/^\/+|\/+$/g, "");
  const current = cleanPath(path);
  const targets = [menuItem?.childlink, ...(menuItem?.activePaths || [])]
    .filter(Boolean)
    .map((target) => String(target).replace(/^\/+|\/+$/g, "").toLowerCase());

  if (
    targets.some(
      (target) => path === target || path.startsWith(`${target}/`)
    )
  )
    return true;

  if (menuItem?.strictActive) return false;

  const currentVariants = slugVariants(current);
  return targets.some((target) =>
    slugVariants(cleanPath(target)).some((variant) =>
      currentVariants.includes(variant)
    )
  );
}
