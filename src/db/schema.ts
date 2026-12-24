import { sqliteTable, integer, text, index, uniqueIndex } from 'drizzle-orm/sqlite-core';

const createdAt = () =>
  integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date());

export const brands = sqliteTable('brands', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  createdAt: createdAt(),
});

export const products = sqliteTable(
  'products',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    brandId: integer('brand_id')
      .notNull()
      .references(() => brands.id),
    name: text('name').notNull(), // "Xtra-Care Exterior Emulsion"
    category: text('category'),
    measure: text('measure', { enum: ['volume', 'weight'] }).notNull(),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    createdAt: createdAt(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index('products_brand_idx').on(t.brandId)],
);

export const productTypes = sqliteTable(
  'product_types',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id),
    name: text('name'),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index('types_product_idx').on(t.productId)],
);

// One pack size of a product, with its own prices and stock.
export const productVariants = sqliteTable(
  'product_variants',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    typeId: integer('type_id')
      .notNull()
      .references(() => productTypes.id),
    sizeBase: integer('size_base').notNull(), // ml for volume, grams for weight
    dealerPricePaisa: integer('dealer_price_paisa'),
    sellPricePaisa: integer('sell_price_paisa'),
    lowStockPacks: integer('low_stock_packs').notNull().default(0),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [
    index('variants_type_idx').on(t.typeId),
    uniqueIndex('variants_type_size_uq').on(t.typeId, t.sizeBase),
  ],
);

// Stock = sum of these. Restocks are +, sales are -, in whole packs.
export const stockMovements = sqliteTable(
  'stock_movements',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    variantId: integer('variant_id')
      .notNull()
      .references(() => productVariants.id),
    type: text('type', { enum: ['purchase', 'sale', 'adjustment'] }).notNull(),
    quantityPacks: integer('quantity_packs').notNull(), // signed
    costPerPackPaisa: integer('cost_per_pack_paisa'),
    refId: integer('ref_id'),
    note: text('note'),
    createdAt: createdAt(),
  },
  (t) => [index('movements_variant_idx').on(t.variantId)],
);

export const sales = sqliteTable('sales', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  customerName: text('customer_name'),
  paymentType: text('payment_type', { enum: ['cash', 'credit', 'online'] })
    .notNull()
    .default('cash'),
  totalPaisa: integer('total_paisa').notNull(),
  note: text('note'),
  createdByUserId: integer('created_by_user_id'),
  createdAt: createdAt(),
});

export const saleItems = sqliteTable(
  'sale_items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    saleId: integer('sale_id')
      .notNull()
      .references(() => sales.id),
    variantId: integer('variant_id')
      .notNull()
      .references(() => productVariants.id),
    quantityPacks: integer('quantity_packs').notNull(),
    pricePerPackPaisa: integer('price_per_pack_paisa').notNull(), // price AT SALE TIME
    lineTotalPaisa: integer('line_total_paisa').notNull(),
  },
  (t) => [index('sale_items_sale_idx').on(t.saleId)],
);

export const purchases = sqliteTable('purchases', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  supplier: text('supplier'),
  note: text('note'),
  createdAt: createdAt(),
});

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  role: text('role', { enum: ['owner', 'manager'] }).notNull(),
  pinHash: text('pin_hash').notNull(),
  pinSalt: text('pin_salt').notNull(),
  createdAt: createdAt(),
});


export const dailyReports = sqliteTable('daily_reports', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  reportDate: text('report_date').notNull().unique(), // the shop's local day, "2026-12-23"
  fileName: text('file_name').notNull(),
  itemCount: integer('item_count').notNull(),
  receivedPacks: integer('received_packs').notNull(),
  issuedPacks: integer('issued_packs').notNull(),
  source: text('source', { enum: ['auto', 'manual'] }).notNull(),
  generatedAt: integer('generated_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
  exportedAt: integer('exported_at', { mode: 'timestamp_ms' }), // when the copy was placed in the download folder
});