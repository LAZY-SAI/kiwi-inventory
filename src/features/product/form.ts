import { parseDecimal, rsToPaisa } from "@/utils/money";
import { toBase, type Measure, type Unit } from "@/utils/units";

// What the user types. Every field is text.
export type VariantFormValues = {
  key: string; // only used by React to tell the cards apart
  id: number | null; // null = new pack, otherwise the saved pack's id
  size: string;
  unit: Unit;
  dealerPriceRs: string;
  sellPriceRs: string;
  lowStockPacks: string;
  openingPacks: string; // new packs only
  stockPacks: number | null; // existing packs only, shown read-only
};

export type ProductFormValues = {
  brand: string;
  name: string;
  shade: string;
  category: string;
  measure: Measure;
  variants: VariantFormValues[];
};

let counter = 0;
export function newVariant(size = "", unit: Unit = "L"): VariantFormValues {
  counter += 1;
  return {
    key: `new-${counter}`,
    id: null,
    size,
    unit,
    dealerPriceRs: "",
    sellPriceRs: "",
    lowStockPacks: "",
    openingPacks: "",
    stockPacks: null,
  };
}

export const emptyProductForm: ProductFormValues = {
  brand: "",
  name: "",
  shade: "",
  category: "",
  measure: "volume",
  variants: [newVariant()],
};

// What we save: clean numbers in paisa, ml/grams and whole packs.
export type ParsedVariant = {
  id: number | null;
  sizeBase: number;
  dealerPricePaisa: number | null;
  sellPricePaisa: number | null;
  lowStockPacks: number;
  openingPacks: number;
};

export type ParsedProduct = {
  brandName: string;
  name: string;
  shade: string | null;
  category: string | null;
  measure: Measure;
  variants: ParsedVariant[];
};

export type VariantErrors = Partial<
  Record<"size" | "dealerPriceRs" | "sellPriceRs" | "lowStockPacks" | "openingPacks", string>
>;

export type FormErrors = {
  brand?: string;
  name?: string;
  variants?: string;
  byVariant: Record<string, VariantErrors>;
};

export const noErrors: FormErrors = { byVariant: {} };

// Blank = no price. Typed text must be a number of 0 or more.
function optionalPaisa(text: string): number | null | "invalid" {
  if (text.trim() === "") return null;
  const n = parseDecimal(text);
  if (n === null || n < 0) return "invalid";
  return rsToPaisa(n);
}

// Blank = 0. Typed text must be a whole number.
function wholeOrZero(text: string): number | "invalid" {
  const t = text.trim();
  if (t === "") return 0;
  return /^\d+$/.test(t) ? Number(t) : "invalid";
}

export function validateProduct(v: ProductFormValues): {
  errors: FormErrors;
  parsed: ParsedProduct | null;
} {
  const errors: FormErrors = { byVariant: {} };

  const brand = v.brand.trim();
  const name = v.name.trim();
  if (!brand) errors.brand = "Enter a brand";
  else if (brand.length > 40) errors.brand = "Brand is too long";
  if (!name) errors.name = "Enter a product name";
  else if (name.length > 80) errors.name = "Name is too long";
  if (v.variants.length === 0) errors.variants = "Add at least one pack size";

  const seenSizes = new Set<number>();
  const parsedVariants: ParsedVariant[] = [];

  for (const variant of v.variants) {
    const e: VariantErrors = {};

    // Size
    const size = parseDecimal(variant.size);
    let sizeBase = 0;
    if (size === null || size <= 0) {
      e.size = "Enter a size";
    } else {
      sizeBase = toBase(size, variant.unit);
      if (sizeBase < 1) e.size = "Size is too small";
      else if (seenSizes.has(sizeBase)) e.size = "This size is added twice";
      else seenSizes.add(sizeBase);
    }

    // Prices and stock
    const dealer = optionalPaisa(variant.dealerPriceRs);
    if (dealer === "invalid") e.dealerPriceRs = "Enter 0 or more";
    const sell = optionalPaisa(variant.sellPriceRs);
    if (sell === "invalid") e.sellPriceRs = "Enter 0 or more";
    const low = wholeOrZero(variant.lowStockPacks);
    if (low === "invalid") e.lowStockPacks = "Whole number";
    const opening = variant.id === null ? wholeOrZero(variant.openingPacks) : 0;
    if (opening === "invalid") e.openingPacks = "Whole number";

    if (Object.keys(e).length > 0) {
      errors.byVariant[variant.key] = e;
    } else {
      parsedVariants.push({
        id: variant.id,
        sizeBase,
        dealerPricePaisa: dealer as number | null,
        sellPricePaisa: sell as number | null,
        lowStockPacks: low as number,
        openingPacks: opening as number,
      });
    }
  }

  const hasErrors =
    !!errors.brand || !!errors.name || !!errors.variants || Object.keys(errors.byVariant).length > 0;
  if (hasErrors) return { errors, parsed: null };

  return {
    errors,
    parsed: {
      brandName: brand,
      name,
      shade: v.shade.trim() || null,
      category: v.category.trim() || null,
      measure: v.measure,
      variants: parsedVariants,
    },
  };
}