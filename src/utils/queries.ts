import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import type { AppDb } from "@/db/client";
import { brands, productTypes, productVariants, products, stockMovements } from "@/db/schema";
import type { ParsedProduct, ParsedVariant } from "@/features/product/form";

// The "tx" you receive inside db.transaction(...)
type Tx = Parameters<Parameters<AppDb["transaction"]>[0]>[0];

export type VariantRow = {
  id: number;
  sizeBase: number;
  dealerPricePaisa: number | null;
  sellPricePaisa: number | null;
  lowStockPacks: number;
  stockPacks: number;
};

export type TypeRow = { id: number; name: string | null; variants: VariantRow[] };

export type ProductListItem = {
  id: number;
  brand: string;
  name: string;
  category: string | null;
  measure: "volume" | "weight";
  types: TypeRow[];
};

// ---------- Reading ----------

async function fetchProducts(db: AppDb, productId?: number): Promise<ProductListItem[]> {
  const rows = await db
    .select({
      productId: products.id,
      brand: brands.name,
      name: products.name,
      category: products.category,
      measure: products.measure,
      typeId: productTypes.id,
      typeName: productTypes.name,
      variantId: productVariants.id,
      sizeBase: productVariants.sizeBase,
      dealerPricePaisa: productVariants.dealerPricePaisa,
      sellPricePaisa: productVariants.sellPricePaisa,
      lowStockPacks: productVariants.lowStockPacks,
      // stock = sum of all movements for this type's pack size
      stockPacks: sql<number>`coalesce(sum(${stockMovements.quantityPacks}), 0)`,
    })
    .from(productVariants)
    .innerJoin(productTypes, eq(productVariants.typeId, productTypes.id))
    .innerJoin(products, eq(productTypes.productId, products.id))
    .innerJoin(brands, eq(products.brandId, brands.id))
    .leftJoin(stockMovements, eq(stockMovements.variantId, productVariants.id))
    .where(
      and(
        eq(products.isActive, true),
        eq(productTypes.isActive, true),
        eq(productVariants.isActive, true),
        productId === undefined ? undefined : eq(products.id, productId),
      ),
    )
    // types stay in the order the owner entered them
    .groupBy(productVariants.id)
    .orderBy(brands.name, products.name, productTypes.id, desc(productVariants.sizeBase));

  // One row per pack size comes back. Group them into products, then types.
  const byProduct = new Map<number, ProductListItem>();
  const byType = new Map<number, TypeRow>();

  for (const r of rows) {
    let product = byProduct.get(r.productId);
    if (!product) {
      product = {
        id: r.productId,
        brand: r.brand,
        name: r.name,
        category: r.category,
        measure: r.measure,
        types: [],
      };
      byProduct.set(r.productId, product);
    }
    let type = byType.get(r.typeId);
    if (!type) {
      type = { id: r.typeId, name: r.typeName, variants: [] };
      byType.set(r.typeId, type);
      product.types.push(type);
    }
    type.variants.push({
      id: r.variantId,
      sizeBase: r.sizeBase,
      dealerPricePaisa: r.dealerPricePaisa,
      sellPricePaisa: r.sellPricePaisa,
      lowStockPacks: r.lowStockPacks,
      stockPacks: r.stockPacks,
    });
  }
  return Array.from(byProduct.values());
}

export const listProducts = (db: AppDb) => fetchProducts(db);

export async function getProductForEdit(db: AppDb, id: number) {
  const list = await fetchProducts(db, id);
  return list[0] ?? null;
}

export async function listBrandNames(db: AppDb): Promise<string[]> {
  const rows = await db.select({ name: brands.name }).from(brands).orderBy(brands.name);
  return rows.map((r) => r.name);
}

export async function listCategories(db: AppDb): Promise<string[]> {
  const rows = await db
    .selectDistinct({ category: products.category })
    .from(products)
    .where(and(eq(products.isActive, true), isNotNull(products.category)))
    .orderBy(products.category);
  return rows.map((r) => r.category).filter((c): c is string => !!c);
}

// ---------- Writing ----------
// These are NOT async on purpose: the Expo SQLite driver is synchronous, and
// transactions must use .run() / .get() / .all() instead of await.

function findOrCreateBrandId(tx: Tx, rawName: string): number {
  const name = rawName.trim();
  const found = tx
    .select({ id: brands.id })
    .from(brands)
    .where(sql`lower(${brands.name}) = ${name.toLowerCase()}`)
    .get();
  if (found) return found.id;
  return tx.insert(brands).values({ name }).returning({ id: brands.id }).get().id;
}

function upsertVariant(tx: Tx, typeId: number, v: ParsedVariant) {
  const values = {
    dealerPricePaisa: v.dealerPricePaisa,
    sellPricePaisa: v.sellPricePaisa,
    lowStockPacks: v.lowStockPacks,
    isActive: true,
  };

  // An existing pack: update its prices and warning level (never its size).
  if (v.id !== null) {
    tx.update(productVariants)
      .set(values)
      .where(and(eq(productVariants.id, v.id), eq(productVariants.typeId, typeId)))
      .run();
    return;
  }

  // A new pack. If this size was removed earlier, bring it back instead.
  const existing = tx
    .select({ id: productVariants.id })
    .from(productVariants)
    .where(and(eq(productVariants.typeId, typeId), eq(productVariants.sizeBase, v.sizeBase)))
    .get();

  let variantId: number;
  if (existing) {
    tx.update(productVariants).set(values).where(eq(productVariants.id, existing.id)).run();
    variantId = existing.id;
  } else {
    variantId = tx
      .insert(productVariants)
      .values({ typeId, sizeBase: v.sizeBase, ...values })
      .returning({ id: productVariants.id })
      .get().id;
  }

  // Stock is never stored on the pack. Opening stock is a "purchase" movement.
  if (v.openingPacks > 0) {
    tx.insert(stockMovements)
      .values({ variantId, type: "purchase", quantityPacks: v.openingPacks, note: "Opening stock" })
      .run();
  }
}

function saveVariants(tx: Tx, typeId: number, variants: ParsedVariant[], archiveMissing: boolean) {
  if (archiveMissing) {
    // Packs that were removed in the form are hidden, not deleted.
    const keep = new Set(variants.map((v) => v.id).filter((x): x is number => x !== null));
    const current = tx
      .select({ id: productVariants.id })
      .from(productVariants)
      .where(and(eq(productVariants.typeId, typeId), eq(productVariants.isActive, true)))
      .all();
    for (const row of current) {
      if (!keep.has(row.id)) {
        tx.update(productVariants).set({ isActive: false }).where(eq(productVariants.id, row.id)).run();
      }
    }
  }
  for (const v of variants) upsertVariant(tx, typeId, v);
}

export function createProduct(db: AppDb, input: ParsedProduct): number {
  return db.transaction((tx) => {
    const brandId = findOrCreateBrandId(tx, input.brandName);
    const product = tx
      .insert(products)
      .values({ brandId, name: input.name, category: input.category, measure: input.measure })
      .returning({ id: products.id })
      .get();

    for (const t of input.types) {
      const type = tx
        .insert(productTypes)
        .values({ productId: product.id, name: t.name })
        .returning({ id: productTypes.id })
        .get();
      saveVariants(tx, type.id, t.variants, false);
    }
    return product.id;
  });
}

export function updateProduct(db: AppDb, id: number, input: ParsedProduct) {
  db.transaction((tx) => {
    const brandId = findOrCreateBrandId(tx, input.brandName);

    // (the measure, liquid or weight, is never changed after creation)
    tx.update(products)
      .set({ brandId, name: input.name, category: input.category, updatedAt: new Date() })
      .where(eq(products.id, id))
      .run();

    // Types that were removed in the form are hidden, not deleted.
    const keep = new Set(input.types.map((t) => t.id).filter((x): x is number => x !== null));
    const current = tx
      .select({ id: productTypes.id })
      .from(productTypes)
      .where(and(eq(productTypes.productId, id), eq(productTypes.isActive, true)))
      .all();
    for (const row of current) {
      if (!keep.has(row.id)) {
        tx.update(productTypes).set({ isActive: false }).where(eq(productTypes.id, row.id)).run();
      }
    }

    for (const t of input.types) {
      let typeId: number;
      if (t.id !== null) {
        tx.update(productTypes)
          .set({ name: t.name, isActive: true })
          .where(and(eq(productTypes.id, t.id), eq(productTypes.productId, id)))
          .run();
        typeId = t.id;
      } else {
        // A new type. If one with this name was removed earlier, bring it back.
        const existing = tx
          .select({ id: productTypes.id })
          .from(productTypes)
          .where(
            and(
              eq(productTypes.productId, id),
              t.name === null
                ? isNull(productTypes.name)
                : sql`lower(${productTypes.name}) = ${t.name.toLowerCase()}`,
            ),
          )
          .get();
        if (existing) {
          tx.update(productTypes).set({ isActive: true }).where(eq(productTypes.id, existing.id)).run();
          typeId = existing.id;
        } else {
          typeId = tx
            .insert(productTypes)
            .values({ productId: id, name: t.name })
            .returning({ id: productTypes.id })
            .get().id;
        }
      }
      saveVariants(tx, typeId, t.variants, true);
    }
  });
}

// "Remove" hides the product but keeps all its history.
export function archiveProduct(db: AppDb, id: number) {
  db.update(products).set({ isActive: false, updatedAt: new Date() }).where(eq(products.id, id)).run();
}