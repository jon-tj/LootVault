export function formatMoney(v, currency = "USD") {
  if (v === null || v === undefined || isNaN(v)) return "-";
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(Number(v));
  } catch {
    return Number(v).toFixed ? Number(v).toFixed(2) : String(v);
  }
}