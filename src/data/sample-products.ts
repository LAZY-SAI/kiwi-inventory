export type SampleProduct = {
  id: number;
  brand: string;
  name: string;
  shadeCode: string;
  pricePerLiter: number; // in Rs
  stockLiters: number;
  lowStockLiters: number; // below this = "Low stock"
};

export const sampleProducts: SampleProduct[] = [
  { id: 1, brand: "Asian Paints", name: "Royale Emulsion", shadeCode: "AP-0301", pricePerLiter: 780, stockLiters: 48, lowStockLiters: 12 },
  { id: 2, brand: "Asian Paints", name: "Apcolite Premium", shadeCode: "AP-0112", pricePerLiter: 620, stockLiters: 6, lowStockLiters: 10 },
  { id: 3, brand: "Asian Paints", name: "Tractor Emulsion", shadeCode: "AP-0450", pricePerLiter: 410, stockLiters: 80, lowStockLiters: 20 },
  { id: 4, brand: "Berger", name: "Silk Luxury", shadeCode: "BG-2210", pricePerLiter: 850, stockLiters: 28, lowStockLiters: 8 },
  { id: 5, brand: "Berger", name: "Easy Clean", shadeCode: "BG-0907", pricePerLiter: 410, stockLiters: 0, lowStockLiters: 20 },
  { id: 6, brand: "Berger", name: "Weathercoat", shadeCode: "BG-3321", pricePerLiter: 700, stockLiters: 24, lowStockLiters: 10 },
  { id: 7, brand: "Nerolac", name: "Excel Total", shadeCode: "NL-4410", pricePerLiter: 520, stockLiters: 30, lowStockLiters: 10 },
  { id: 8, brand: "Nerolac", name: "Impressions", shadeCode: "NL-1150", pricePerLiter: 890, stockLiters: 9, lowStockLiters: 8 },
  { id: 9, brand: "Jotun", name: "Majestic Sheen", shadeCode: "JT-1280", pricePerLiter: 960, stockLiters: 8, lowStockLiters: 8 },
  { id: 10, brand: "Jotun", name: "Lady Pure", shadeCode: "JT-0620", pricePerLiter: 1050, stockLiters: 16, lowStockLiters: 6 },
];

export const sampleBrands = ["Asian Paints", "Berger", "Nerolac", "Jotun"];