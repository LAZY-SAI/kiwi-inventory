import{sqliteTable, integer, text, index} from 'drizzle-orm/sqlite-core';

const createdAt = () => 
    integer('created_at', {mode: 'timestamp_ms'})
    .notNull()
    .$defaultFn(() => new Date())

export const brands = sqliteTable('brands',{
    id: integer('id').primaryKey({autoIncrement: true}),
    name: text('name').notNull(),
    createdAt: createdAt(),
});

export const products = sqliteTable('products',{
    id: integer('id').primaryKey({autoIncrement:true}),
    brandId: integer('brand_id').notNull().references(()=> brands.id),
    name: text('name').notNull(),
    shadeCode: text('shade_code'),
    finish:text('finish', {enum: ['matt', 'satin', 'glossy']}),
    canSizeMl : integer('can_size_ml').notNull(),
    pricePerLiterPaisa: integer('price_per_liter').notNull(),
    lowStockMl: integer('low_stock_ml').notNull().default(0),
    isActive: integer('is_active',{mode : 'boolean'}).notNull().default(true),
    createdAt: createdAt(),
    updatedAt : integer('updated_at', {mode:'timestamp_ms'}).notNull().$defaultFn(() => new Date())

},
(t)=>[index('products_brand_idx').on(t.brandId)]//indexing
)


export const stockMovements = sqliteTable('stock_movements',{
    id:integer('id').primaryKey({autoIncrement:true}),
    productId:integer('product_id').notNull().references(()=> products.id),
    type: text('type',{enum:['purchase','sale','adjustment']}).notNull(),
    quantityMl: integer('quantity_ml').notNull(),// signed + in, - out
    costPerLiterPaisa: integer('cost_per_liter'),//for purchase
    refId:integer('ref_id'),// sale id or purchase id this belongs to
    note:text('note'),//reason for adjustment
    createdAt:createdAt()
},
(t)=>[index('movements_product_idx').on(t.productId)]
)

export const sales = sqliteTable('sales',{
    
  id: integer('id').primaryKey({ autoIncrement: true }),
  customerName: text('customer_name'),
  paymentType: text('payment_type', { enum: ['cash', 'credit', 'online'] })
    .notNull()
    .default('cash'),
  totalPaisa: integer('total_paisa').notNull(),
  note: text('note'),
  createdByUserId: integer('created_by_user_id'),
  createdAt: createdAt(),

})

export const saleItems = sqliteTable(
  'sale_items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    saleId: integer('sale_id')
      .notNull()
      .references(() => sales.id),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id),
    quantityMl: integer('quantity_ml').notNull(),
    pricePerLiterPaisa: integer('price_per_liter_paisa').notNull(), // price AT SALE TIME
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
})
