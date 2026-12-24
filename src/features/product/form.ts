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

export type TypeFormValues = {
  key: string;
  id: number | null; // null = new type
  name: string; // blank is allowed only when the product has a single type
  variants: VariantFormValues[];
};

export type ProductFormValues = {
  brand: string;
  name: string;
  category: string;
  measure: Measure;
  types: TypeFormValues[];
};

let counter = 0;
const nextKey = (prefix: string) => `${prefix}-${++counter}`;

export function newVariant(size = "", unit: Unit = "L"): VariantFormValues {
  return {
    key: nextKey("v"),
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

export const newType = (): TypeFormValues => ({
  key: nextKey("t"),
  id: null,
  name: "",
  variants: [newVariant()],
});

// A new type starts with the same pack sizes and prices as the one before it.
// Stock starts empty.
export function copyVariants(variants: VariantFormValues[]): VariantFormValues[] {
  return variants.map((v) => ({
    ...v,
    key: nextKey("v"),
    id: null,
    openingPacks: "",
    stockPacks: null,
  }));
}

export const emptyProductForm: ProductFormValues = {
  brand: "",
  name: "",
  category: "",
  measure: "volume",
  types: [newType()],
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

export type ParsedType = {
  id: number | null;
  name: string | null;
  variants: ParsedVariant[];
};

export type ParsedProduct = {
  brandName: string;
  name: string;
  category: string | null;
  measure: Measure;
  types: ParsedType[];
};

export type VariantErrors = Partial<
  Record<"size" | "dealerPriceRs" | "sellPriceRs" | "lowStockPacks" | "openingPacks", string>
>;
export type TypeErrors = { name?: string; variants?: string };

export type FormErrors = {
  brand?: string;
  name?: string;
  types?: string;
  byType: Record<string, TypeErrors>;
  byVariant: Record<string, VariantErrors>;
};

export const noErrors: FormErrors = { byType: {}, byVariant: {} };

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
  const errors: FormErrors = { byType: {}, byVariant: {} };

  const brand = v.brand.trim();
  const name = v.name.trim();
  if (!brand) errors.brand = "Enter a brand";
  else if (brand.length > 40) errors.brand = "Brand is too long";
  if (!name) errors.name = "Enter a product name";
  else if (name.length > 80) errors.name = "Name is too long";
  if (v.types.length === 0) errors.types = "Add at least one type";

  const manyTypes = v.types.length > 1;
  const seenTypeNames = new Set<string>();
  const parsedTypes: ParsedType[] = [];

  for (const type of v.types) {
    const te: { name?: string; variants?: string } = {};

    const typeName = type.name.trim();
    if (manyTypes && !typeName) te.name = "Name each type, e.g. AXC-5";
    else if (typeName.length > 40) te.name = "Name is too long";
    else if (typeName) {
      const k = typeName.toLowerCase();
      if (seenTypeNames.has(k)) te.name = "Two types have the same name";
      else seenTypeNames.add(k);
    }
    if (type.variants.length === 0) te.variants = "Add at least one pack size";

    const seenSizes = new Set<number>();
    const parsedVariants: ParsedVariant[] = [];

    for (const variant of type.variants) {
      const e: VariantErrors = {};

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

    if (Object.keys(te).length > 0) errors.byType[type.key] = te;
    parsedTypes.push({ id: type.id, name: typeName || null, variants: parsedVariants });
  }

  const hasErrors =
    !!errors.brand ||
    !!errors.name ||
    !!errors.types ||
    Object.keys(errors.byType).length > 0 ||
    Object.keys(errors.byVariant).length > 0;
  if (hasErrors) return { errors, parsed: null };

  return {
    errors,
    parsed: {
      brandName: brand,
      name,
      category: v.category.trim() || null,
      measure: v.measure,
      types: parsedTypes,
    },
  };
}