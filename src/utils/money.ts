export const rsToPaisa = (rs: number) => Math.round(rs * 100);
export const paisaToRs = (paisa: number) => paisa / 100;

export const formatNpr = (paisa: number) =>
  "Rs. " + (paisa / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });

// "4", "4.5" and "4,5" all work. Empty or invalid text gives null.
export function parseDecimal(text: string): number | null {
  const t = text.trim().replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}