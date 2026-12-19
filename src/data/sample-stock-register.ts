export type RegisterRow = {
  id: number;
  date: string; // date received, YYYY-MM-DD
  itemName: string;
  receivedQty: number; // liters
  issuedDate: string | null; // null = not issued yet
  stockRemaining: number; // liters
};

export const sampleRegister: RegisterRow[] = [
  { id: 1, date: "2026-12-01", itemName: "Royale Emulsion 4L", receivedQty: 48, issuedDate: "2026-12-03", stockRemaining: 44 },
  { id: 2, date: "2026-12-01", itemName: "Apcolite Premium 1L", receivedQty: 20, issuedDate: "2026-12-04", stockRemaining: 6 },
  { id: 3, date: "2026-12-02", itemName: "Silk Luxury 4L", receivedQty: 40, issuedDate: "2026-12-05", stockRemaining: 28 },
  { id: 4, date: "2026-12-02", itemName: "Easy Clean 20L", receivedQty: 60, issuedDate: "2026-12-06", stockRemaining: 0 },
  { id: 5, date: "2026-12-03", itemName: "Excel Total 10L", receivedQty: 50, issuedDate: "2026-12-07", stockRemaining: 30 },
  { id: 6, date: "2026-12-04", itemName: "Majestic Sheen 4L", receivedQty: 16, issuedDate: "2026-12-08", stockRemaining: 8 },
  { id: 7, date: "2026-12-05", itemName: "Tractor Emulsion 20L", receivedQty: 80, issuedDate: null, stockRemaining: 80 },
  { id: 8, date: "2026-12-06", itemName: "Weathercoat 4L", receivedQty: 24, issuedDate: "2026-12-09", stockRemaining: 24 },
  { id: 9, date: "2026-12-07", itemName: "Impressions 1L", receivedQty: 12, issuedDate: "2026-12-10", stockRemaining: 9 },
  { id: 10, date: "2026-12-08", itemName: "Lady Pure 4L", receivedQty: 16, issuedDate: null, stockRemaining: 16 },
  { id: 11, date: "2026-12-09", itemName: "Royale Emulsion 10L", receivedQty: 40, issuedDate: "2026-12-11", stockRemaining: 32 },
  { id: 12, date: "2026-12-10", itemName: "Silk Luxury 1L", receivedQty: 30, issuedDate: "2026-12-12", stockRemaining: 22 },
];