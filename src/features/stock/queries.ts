import { eq, sql } from "drizzle-orm";
import type { AppDb } from "@/db/client";
import { purchases, stockMovements } from "@/db/schema";

export type RestockLine = {
  variantId: number;
  packs: number;
  costPerPackPaisa: number | null;
};

// One delivery = one purchase row + one stock movement per item.
// Not async on purpose: the Expo SQLite driver is synchronous, and a thrown
// error inside the transaction cancels everything.
export function recordRestock(
  db: AppDb,
  input: { supplier: string | null; note: string | null; lines: RestockLine[] },
): number {
  if (input.lines.length === 0) throw new Error("Nothing to restock");

  return db.transaction((tx) => {
    const purchase = tx
      .insert(purchases)
      .values({ supplier: input.supplier, note: input.note })
      .returning({ id: purchases.id })
      .get();

    for (const line of input.lines) {
      if (!Number.isInteger(line.packs) || line.packs <= 0) {
        throw new Error("Packs must be a whole number above 0");
      }
      tx.insert(stockMovements)
        .values({
          variantId: line.variantId,
          type: "purchase",
          quantityPacks: line.packs,
          costPerPackPaisa: line.costPerPackPaisa,
          refId: purchase.id,
          note: input.supplier ? `Restock from ${input.supplier}` : "Restock",
        })
        .run();
    }
    return purchase.id;
  });
}



export function recordAdjustments(
  db: AppDb,
  input: { reason: string; lines: { variantId: number; deltaPacks: number }[] },
) {
  const reason = input.reason.trim();
  if (!reason) throw new Error("A reason is required");

  const lines = input.lines.filter((l) => l.deltaPacks !== 0);
  if (lines.length === 0) throw new Error("Enter a number of packs for at least one size");

  db.transaction((tx) => {
    for (const line of lines) {
      if (!Number.isInteger(line.deltaPacks)) throw new Error("Packs must be whole numbers");

      const row = tx
        .select({ total: sql<number>`coalesce(sum(${stockMovements.quantityPacks}), 0)` })
        .from(stockMovements)
        .where(eq(stockMovements.variantId, line.variantId))
        .get();

      const current = row?.total ?? 0;
      if (current + line.deltaPacks < 0) {
        throw new Error(`Only ${current} packs in stock, so you can't remove ${-line.deltaPacks}.`);
      }

      tx.insert(stockMovements)
        .values({
          variantId: line.variantId,
          type: "adjustment",
          quantityPacks: line.deltaPacks,
          note: reason,
        })
        .run();
    }
  });
}