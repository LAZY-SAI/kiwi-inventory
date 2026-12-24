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

// A correction on one pack size. deltaPacks is + (found/added) or - (lost/damaged).
export function recordAdjustment(
  db: AppDb,
  input: { variantId: number; deltaPacks: number; reason: string },
) {
  if (!Number.isInteger(input.deltaPacks) || input.deltaPacks === 0) {
    throw new Error("Enter a whole number of packs");
  }
  const reason = input.reason.trim();
  if (!reason) throw new Error("A reason is required");

  db.transaction((tx) => {
    const row = tx
      .select({ total: sql<number>`coalesce(sum(${stockMovements.quantityPacks}), 0)` })
      .from(stockMovements)
      .where(eq(stockMovements.variantId, input.variantId))
      .get();

    const current = row?.total ?? 0;
    if (current + input.deltaPacks < 0) {
      throw new Error(`Only ${current} packs in stock, so you can't remove ${-input.deltaPacks}.`);
    }

    tx.insert(stockMovements)
      .values({
        variantId: input.variantId,
        type: "adjustment",
        quantityPacks: input.deltaPacks,
        note: reason,
      })
      .run();
  });
}