import { desc, eq, gte, lt, sql } from "drizzle-orm";
import type { AppDb } from "@/db/client";
import { productVariants, products, stockMovements, productTypes } from "@/db/schema";
import { dayRange, toDateKey } from "@/utils/date";
import type { Measure } from "@/utils/units";

export type RegisterRow = {
  variantId: number;
  name: string;
  typeName:string | null;
  sizeBase: number;
  measure: Measure;
  received: number; // packs that arrived that day
  issued: number; // packs sold that day
  adjusted: number; // net corrections that day (+ or -)
  closing: number; // stock remaining at the end of that day
};

// One row per pack size that had any movement on the given day.
export async function getDayRegister(db: AppDb, dateKey: string): Promise<RegisterRow[]> {
  const { start, end } = dayRange(dateKey);
  const startMs = start.getTime();

  const q = stockMovements.quantityPacks;
  const t = stockMovements.type;
  const c = stockMovements.createdAt;

  const rows = await db
    .select({
      variantId: stockMovements.variantId,
      name: products.name,
      typeName:productTypes.name,
      sizeBase: productVariants.sizeBase,
      measure: products.measure,
      received: sql<number>`coalesce(sum(case when ${t} = 'purchase' and ${c} >= ${startMs} then ${q} else 0 end), 0)`,
      issued: sql<number>`coalesce(sum(case when ${t} = 'sale' and ${c} >= ${startMs} then -${q} else 0 end), 0)`,
      adjusted: sql<number>`coalesce(sum(case when ${t} = 'adjustment' and ${c} >= ${startMs} then ${q} else 0 end), 0)`,
      // everything up to the end of that day = the stock at closing time
      closing: sql<number>`coalesce(sum(${q}), 0)`,
    })
    .from(stockMovements)
    .innerJoin(productVariants, eq(stockMovements.variantId, productVariants.id))
    .innerJoin(productTypes, eq(productVariants.typeId, productTypes.id))
    .innerJoin(products, eq(productTypes.productId, products.id))
    .where(lt(c, end))
    .groupBy(stockMovements.variantId)
    .having(sql`sum(case when ${c} >= ${startMs} then 1 else 0 end) > 0`)
    .orderBy(products.name, productTypes.id, desc(productVariants.sizeBase));

  return rows;
}

// Which days had activity since a date, and when the latest movement of each day happened.
export async function getActivityDays(db: AppDb, since: Date): Promise<Map<string, number>> {
  const rows = await db
    .select({ createdAt: stockMovements.createdAt })
    .from(stockMovements)
    .where(gte(stockMovements.createdAt, since));

  const latest = new Map<string, number>();
  for (const r of rows) {
    const key = toDateKey(r.createdAt);
    const ms = r.createdAt.getTime();
    if ((latest.get(key) ?? 0) < ms) latest.set(key, ms);
  }
  return latest;
}