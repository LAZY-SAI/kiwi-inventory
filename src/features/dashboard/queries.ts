import { desc, eq, gte, sql } from "drizzle-orm";
import type { AppDb } from "@/db/client";
import { productVariants, products, sales, stockMovements } from "@/db/schema";
import type { ProductListItem } from "@/utils/queries";
import type { Measure } from "@/utils/units";

export type LowStockItem = {
  variantId: number;
  productId: number;
  name: string;
  shade: string | null;
  sizeBase: number;
  measure: Measure;
  stockPacks: number;
  lowStockPacks: number;
};

// Turns the product list into the dashboard numbers. No database access here.
export function buildSummary(items: ProductListItem[]) {
  let totalPacks = 0;
  let stockValuePaisa = 0;
  const low: LowStockItem[] = [];

  for (const p of items) {
    for (const v of p.variants) {
      const stock = Math.max(0, v.stockPacks);
      totalPacks += stock;
      stockValuePaisa += stock * (v.dealerPricePaisa ?? 0);

      // A warning level of 0 means "no warning wanted".
      if (v.lowStockPacks > 0 && v.stockPacks <= v.lowStockPacks) {
        low.push({
          variantId: v.id,
          productId: p.id,
          name: p.name,
          shade: p.shade,
          sizeBase: v.sizeBase,
          measure: p.measure,
          stockPacks: v.stockPacks,
          lowStockPacks: v.lowStockPacks,
        });
      }
    }
  }

  low.sort((a, b) => a.stockPacks - b.stockPacks); // emptiest first
  return { productCount: items.length, totalPacks, stockValuePaisa, low };
}

export type DashboardSummary = ReturnType<typeof buildSummary>;

export async function getTodaySales(db: AppDb) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const rows = await db
    .select({
      totalPaisa: sql<number>`coalesce(sum(${sales.totalPaisa}), 0)`,
      count: sql<number>`count(*)`,
    })
    .from(sales)
    .where(gte(sales.createdAt, startOfToday));

  return { totalPaisa: rows[0]?.totalPaisa ?? 0, count: rows[0]?.count ?? 0 };
}

export async function listRecentActivity(db: AppDb, limit = 12) {
  return db
    .select({
      id: stockMovements.id,
      type: stockMovements.type,
      quantityPacks: stockMovements.quantityPacks,
      createdAt: stockMovements.createdAt,
      productName: products.name,
      shade: products.shade,
      sizeBase: productVariants.sizeBase,
      measure: products.measure,
    })
    .from(stockMovements)
    .innerJoin(productVariants, eq(stockMovements.variantId, productVariants.id))
    .innerJoin(products, eq(productVariants.productId, products.id))
    .orderBy(desc(stockMovements.createdAt), desc(stockMovements.id))
    .limit(limit);
}

export type ActivityRow = Awaited<ReturnType<typeof listRecentActivity>>[number];