export function productNameToUrl(name) { // Ew regex.. replace this perhaps?(since it can be dangerous and slow)
  if (typeof name !== "string") return "";
  return name
    .normalize?.("NFKD")?.replace?.(/[\u0300-\u036f]/g, "") ?? name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
