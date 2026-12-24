import type { AppDb } from '@/db/client';
import { brands, productVariants, products, stockMovements } from '@/db/schema';

const L = (n: number) => n * 1000;
const ML = (n: number) => n;
const KG = (n: number) => n * 1000;

type Size = [sizeBase: number, dealerPriceRs: number];
type SeedProduct = {
  name: string;
  shade?: string;
  category: string;
  measure: 'volume' | 'weight';
  sizes: Size[];
};

const catalog: SeedProduct[] = [
  { name: 'Apollo Syn. Enamel', shade: 'White, Deep Orange, Golden Yellow, Buss Green, P.O. Red, Mint Green, Wild Lilac, Ox Blue, Signal Red, Cheery', category: 'Enamel', measure: 'volume', sizes: [[L(20), 10400], [L(4), 2145], [L(1), 565], [ML(500), 305], [ML(200), 210]] },

  { name: 'Apollo Wood Primer', shade: 'White', category: 'Primer', measure: 'volume', sizes: [[L(20), 7615], [L(4), 1590], [L(1), 420], [ML(500), 230]] },
  { name: 'Apollo Metal Primer', shade: 'Red Oxide', category: 'Primer', measure: 'volume', sizes: [[L(20), 6965], [L(4), 1485], [L(1), 380], [ML(500), 215]] },
  { name: 'Yak Wood Primer', shade: 'White', category: 'Primer', measure: 'volume', sizes: [[L(20), 7345], [L(4), 1520], [L(1), 405], [ML(500), 225]] },

  { name: 'Apollo Ext. Wall Care Putty', category: 'Putty', measure: 'weight', sizes: [[KG(40), 1815], [KG(20), 1030]] },
  { name: 'Apollo Wall Care Putty', category: 'Putty', measure: 'weight', sizes: [[KG(40), 1265], [KG(20), 735]] },

  { name: 'Xtra-Care Exterior Emulsion', shade: 'AXC-5 / AXC-10 / AXC-15', category: 'Exterior Emulsion', measure: 'volume', sizes: [[L(20), 11890], [L(10), 6255], [L(4), 2745], [L(1), 740]] },
  { name: 'Xtra-Care Exterior Emulsion', shade: 'AXC-Y / AXC-R', category: 'Exterior Emulsion', measure: 'volume', sizes: [[L(20), 12470], [L(10), 6560], [L(4), 2880], [L(1), 775]] },
  { name: 'Xtra-Care Exterior Emulsion', shade: 'AXC-YO / AXC-RO / AXC-20', category: 'Exterior Emulsion', measure: 'volume', sizes: [[L(20), 11600], [L(10), 6100], [L(4), 2680], [L(1), 720]] },
  { name: 'AEP Exterior Emulsion', shade: 'AEP-5 / AEP-10 / AEP-15 / AEP-20', category: 'Exterior Emulsion', measure: 'volume', sizes: [[L(20), 6795], [L(10), 3645], [L(4), 1540], [L(1), 430]] },

  { name: 'Royal Beauty Luxury Emulsion', shade: 'RB-R / RB-Y', category: 'Interior Emulsion', measure: 'volume', sizes: [[L(20), 14575], [L(10), 7800], [L(4), 3370], [L(1), 910]] },
  { name: 'Royal Beauty Luxury Emulsion', shade: 'RB-5 / RB-10 / RB-15', category: 'Interior Emulsion', measure: 'volume', sizes: [[L(20), 13895], [L(10), 7435], [L(4), 3215], [L(1), 870]] },
  { name: 'Royal Beauty Luxury Emulsion', shade: 'RB-20', category: 'Interior Emulsion', measure: 'volume', sizes: [[L(20), 13560], [L(10), 7255], [L(4), 3135], [L(1), 845]] },
  { name: 'Lion Premium Interior Emulsion', shade: 'LIE-5 / LIE-10 / LIE-15', category: 'Interior Emulsion', measure: 'volume', sizes: [[L(20), 8065], [L(10), 4320], [L(4), 1885], [L(1), 515]] },
  { name: 'Lion Premium Interior Emulsion', shade: 'LIE-Y / LIE-R', category: 'Interior Emulsion', measure: 'volume', sizes: [[L(20), 8460], [L(10), 4530], [L(4), 1975], [L(1), 540]] },
  { name: 'Lion Premium Interior Emulsion', shade: 'LIE-20', category: 'Interior Emulsion', measure: 'volume', sizes: [[L(20), 7870], [L(10), 4215], [L(4), 1840], [L(1), 505]] },
  { name: 'Axis Interior Emulsion', shade: 'AIE-5 / AIE-10 / AIE-15', category: 'Interior Emulsion', measure: 'volume', sizes: [[L(20), 5250], [L(10), 2830], [L(4), 1265], [L(1), 350]] },
  { name: 'Axis Interior Emulsion', shade: 'AIE-Y / AIE-R', category: 'Interior Emulsion', measure: 'volume', sizes: [[L(20), 5505], [L(10), 2965], [L(4), 1325], [L(1), 365]] },

  { name: 'Apollo Damp Protect', category: 'Damp Proofing', measure: 'volume', sizes: [[L(20), 13110], [L(10), 6960], [L(4), 2975], [L(1), 805]] },
  { name: 'Apollo Damp Block', category: 'Damp Proofing', measure: 'volume', sizes: [[L(20), 10100], [L(10), 5360], [L(4), 2290], [L(1), 620]] },

  { name: 'Apollo Exterior Cement Primer W.T.', category: 'Cement Primer', measure: 'volume', sizes: [[L(20), 4510], [L(10), 2360], [L(4), 1025], [L(1), 280]] },
  { name: 'Apollo Interior Cement Primer W.T.', category: 'Cement Primer', measure: 'volume', sizes: [[L(20), 3160], [L(10), 1675], [L(4), 735], [L(1), 205]] },
];

// Development only. Inserts the catalog once. testStock adds fake stock.
export async function seedCatalog(db: AppDb, options?: { testStock?: boolean }) {
  const existing = await db.select({ id: brands.id }).from(brands).limit(1);
  if (existing.length > 0) return false;

  const [brand] = await db
    .insert(brands)
    .values({ name: 'Apollo Paints' })
    .returning({ id: brands.id });

  for (const item of catalog) {
    const [product] = await db
      .insert(products)
      .values({
        brandId: brand.id,
        name: item.name,
        shade: item.shade ?? null,
        category: item.category,
        measure: item.measure,
      })
      .returning({ id: products.id });

    const variants = await db
      .insert(productVariants)
      .values(
        item.sizes.map(([sizeBase, rs]) => ({
          productId: product.id,
          sizeBase,
          dealerPricePaisa: Math.round(rs * 100),
          lowStockPacks: 2,
        })),
      )
      .returning({ id: productVariants.id });

    if (options?.testStock) {
      await db.insert(stockMovements).values(
        variants.map((v, i) => ({
          variantId: v.id,
          type: 'purchase' as const,
          quantityPacks: Math.max(1, 8 - i * 3), // 8, 5, 2, 1, 1 packs
          note: 'Test stock',
        })),
      );
    }
  }
  return true;
}