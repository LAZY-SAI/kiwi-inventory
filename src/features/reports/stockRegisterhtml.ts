import { formatDate } from "@/utils/date";
import { formatSize } from "@/utils/units";
import type { RegisterRow } from "./registerQueries";


export const STORE_NAME = "Kiwi Enterprise";

// Stops special characters in names from breaking the HTML
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const dash = (v: number) => (v === 0 ? "-" : String(v));
const signed = (v: number) => (v === 0 ? "-" : v > 0 ? `+${v}` : String(v));

export function buildRegisterHtml(dateKey: string, rows: RegisterRow[], generatedAt = new Date()) {
  const date = formatDate(dateKey);
  const sum = (pick: (r: RegisterRow) => number) => rows.reduce((total, r) => total + pick(r), 0);

  const body = rows
    .map(
      (r, i) => `
      <tr>
        <td class="c">${i + 1}</td>
        <td>${date}</td>
        <td>${esc(r.name)} - ${formatSize(r.sizeBase, r.measure)}${
          r.typeName ? `<div class="sub">${esc(r.typeName)}</div>` : ""
        }</td>
        <td class="r">${dash(r.received)}</td>
        <td class="r">${dash(r.issued)}</td>
       
        <td class="r b">${r.closing}</td>
      </tr>`,
    )
    .join("");

  const time = generatedAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      body { font-family: Arial, sans-serif; padding: 24px; color: #111; }
      h1 { font-size: 20px; margin: 0; }
      .sub { font-size: 10px; color: #666; margin-top: 2px; }
      .meta { font-size: 12px; color: #555; margin: 4px 0 16px; }
      table { width: 100%; border-collapse: collapse; font-size: 11px; }
      th, td { border: 1px solid #444; padding: 5px 6px; text-align: left; vertical-align: top; }
      th { background: #e5e7eb; }
      .c { text-align: center; }
      .r { text-align: right; }
      .b { font-weight: bold; }
      tfoot td { font-weight: bold; background: #f3f4f6; }
      tr { page-break-inside: avoid; }
      .note { font-size: 10px; color: #666; margin-top: 12px; }
    </style>
  </head>
  <body>
    <h1>${esc(STORE_NAME)} - Stock Register</h1>
    <div class="meta">Date: ${date} &middot; ${rows.length} items with activity</div>
    <table>
      <thead>
        <tr>
          <th>S.NO</th>
          <th>Date</th>
          <th>Name of item</th>
          <th>Received quantity</th>
          <th>Issued quantity</th>
          <th>Stock remaining</th>
        </tr>
      </thead>
      <tbody>${body}</tbody>
      <tfoot>
        <tr>
          <td colspan="3">Total</td>
          <td class="r">${dash(sum((r) => r.received))}</td>
          <td class="r">${dash(sum((r) => r.issued))}</td>
          
          <td></td>
        </tr>
      </tfoot>
    </table>
    <div class="note">All quantities are in packs. Stock remaining is the count at the end of the day.
      Created on ${formatDate(generatedAt.toISOString().slice(0, 10))} at ${time}.</div>
  </body>
</html>`;
}