export type Measure = "volume" | "weight";
export type Unit = "L" | "ml" | "kg" | "g";

export const unitsFor = (measure: Measure): Unit[] =>
  measure === "volume" ? ["L", "ml"] : ["kg", "g"];

export const defaultUnit = (measure: Measure): Unit =>
  measure === "volume" ? "L" : "kg";

// 500 -> "500 ml", 4000 -> "4 L", 20000 (weight) -> "20 kg"
export function formatSize(sizeBase: number, measure: Measure): string {
  const { value, unit } = fromBase(sizeBase, measure);
  return `${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })} ${unit}`;
}

// What the owner types -> the number we store (ml or grams)
export function toBase(value: number, unit: Unit): number {
  return Math.round(unit === "L" || unit === "kg" ? value * 1000 : value);
}

// The stored number -> what the form shows
export function fromBase(sizeBase: number, measure: Measure): { value: string; unit: Unit } {
  const [big, small] = unitsFor(measure);
  return sizeBase >= 1000
    ? { value: String(sizeBase / 1000), unit: big }
    : { value: String(sizeBase), unit: small };
}