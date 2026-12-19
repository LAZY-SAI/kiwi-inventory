import type { RegisterRow } from "@/data/sample-stock-register";
import { formatDate } from "@/utils/date";

// Stops special characters in item names from breaking the HTML.
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function buildRegisterHtml(rows: RegisterRow[], storeName = "Kiwi Paint Store") {
  const body = rows
    .map(
      (r, i) => `
      <tr>
        <td class="c">${i + 1}</td>
        <td>${formatDate(r.date)}</td>
        <td>${esc(r.itemName)}</td>
        <td class="r">${r.receivedQty} L</td>
        <td>${formatDate(r.issuedDate)}</td>
        <td class="r">${r.stockRemaining} L</td>
      </tr>`,
    )
    .join("");

  const printedOn = formatDate(new Date().toISOString().slice(0, 10));

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      body { font-family: Arial, sans-serif; padding: 24px; color: #111; }
      h1 { font-size: 20px; margin: 0; }
      .sub { font-size: 12px; color: #555; margin: 4px 0 16px; }
      table { width: 100%; border-collapse: collapse; font-size: 12px; }
      th, td { border: 1px solid #444; padding: 6px 8px; text-align: left; }
      th { background: #e5e7eb; }
      .c { text-align: center; }
      .r { text-align: right; }
      tr { page-break-inside: avoid; }
    </style>
  </head>
  <body>
    <h1>${esc(storeName)} - Stock Register</h1>
    <div class="sub">Printed on ${printedOn} &middot; ${rows.length} items</div>
    <table>
      <thead>
        <tr>
          <th>S.NO</th>
          <th>Date</th>
          <th>Name of item</th>
          <th>Received quantity</th>
          <th>Issued date</th>
          <th>Stock remaining</th>
        </tr>
      </thead>
      <tbody>${body}</tbody>
    </table>
  </body>
</html>`;
}