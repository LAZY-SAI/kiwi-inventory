import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Directory, File, Paths } from "expo-file-system";
import { desc, eq, isNull } from "drizzle-orm";
import type { AppDb } from "@/db/client";
import { dailyReports } from "@/db/schema";
import { toDateKey } from "@/utils/date";
import { chooseExportDir, exportToFolder, getExportDir } from "./exportFolder";
import { buildRegisterHtml } from "./stockRegisterhtml";
import { getActivityDays, getDayRegister } from "./registerQueries";

// Today's PDF is created automatically once it's past this hour (24h clock).
// For testing, set it to 0, then set it back. It will become a setting later.
const CLOSING_HOUR = 20;
// How many days back the app checks for missing PDFs.
const LOOKBACK_DAYS = 31;

function reportsDir() {
  const dir = new Directory(Paths.document, "reports"); // the app's private storage
  if (!dir.exists) dir.create();
  return dir;
}

export const reportFile = (fileName: string) => new File(reportsDir(), fileName);

// ---- one PDF at a time ----------------------------------------------------
// Android's PDF printer can't handle two jobs at once, so every job waits its turn.
let queue: Promise<unknown> = Promise.resolve();
function serialize<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task, task);
  queue = next.catch(() => undefined);
  return next;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Reads the PDF that expo-print just made, waiting a moment if it isn't there yet.
async function readPrintedPdf(uri: string): Promise<Uint8Array> {
  const temp = new File(uri);
  for (let i = 0; i < 5 && !temp.exists; i++) await wait(200);
  if (!temp.exists) throw new Error(`The PDF was not created (${uri}). Please try again.`);
  const bytes = await temp.bytes();
  try {
    temp.delete();
  } catch {
    // Android cleans the cache anyway
  }
  return bytes;
}

// ---- the download folder ----------------------------------------------------
async function markExported(db: AppDb, reportDate: string) {
  db.update(dailyReports)
    .set({ exportedAt: new Date() })
    .where(eq(dailyReports.reportDate, reportDate))
    .run();
}

// Copies one report into the download folder. Never throws: false = not downloaded.
async function tryExport(db: AppDb, reportDate: string, fileName: string): Promise<boolean> {
  try {
    const dir = await getExportDir();
    if (!dir) return false;
    await exportToFolder(reportFile(fileName), dir, fileName);
    await markExported(db, reportDate);
    return true;
  } catch {
    return false; // folder access lost, folder deleted, storage full...
  }
}

// Copies every report that isn't downloaded yet. Returns how many were copied.
export async function exportPending(db: AppDb): Promise<number> {
  if (!(await getExportDir())) return 0;
  const pending = await db
    .select({ reportDate: dailyReports.reportDate, fileName: dailyReports.fileName })
    .from(dailyReports)
    .where(isNull(dailyReports.exportedAt));

  let done = 0;
  for (const r of pending) {
    if (!reportFile(r.fileName).exists) continue;
    if (await tryExport(db, r.reportDate, r.fileName)) done += 1;
  }
  return done;
}

// "Choose folder" button: pick the folder, then copy everything waiting.
export async function chooseFolderAndExport(db: AppDb): Promise<number> {
  await chooseExportDir();
  return exportPending(db);
}

// "Download" button on one report. Uses the remembered folder, or asks for one.
export async function downloadReport(db: AppDb, reportDate: string, fileName: string) {
  const file = reportFile(fileName);
  if (!file.exists) throw new Error("The PDF file is missing. Use Rebuild.");

  const saved = await getExportDir();
  if (saved) {
    try {
      await exportToFolder(file, saved, fileName);
      await markExported(db, reportDate);
      return;
    } catch {
      // access to the folder was lost: ask for it again below
    }
  }
  const dir = await chooseExportDir();
  await exportToFolder(file, dir, fileName);
  await markExported(db, reportDate);
}

// ---- building reports -------------------------------------------------------
async function buildAndSave(
  db: AppDb,
  dateKey: string,
  source: "auto" | "manual",
): Promise<{ fileName: string; downloaded: boolean } | null> {
  const rows = await getDayRegister(db, dateKey);
  if (rows.length === 0) return null;

  const generatedAt = new Date();
  const { uri } = await Print.printToFileAsync({
    html: buildRegisterHtml(dateKey, rows, generatedAt),
    width: 595, // A4
    height: 842,
  });
  const bytes = await readPrintedPdf(uri);

  // Save into the app's permanent reports folder.
  const fileName = `stock-register-${dateKey}.pdf`;
  const target = reportFile(fileName);
  if (target.exists) target.delete();
  target.create();
  target.write(bytes);

  const values = {
    reportDate: dateKey,
    fileName,
    itemCount: rows.length,
    receivedPacks: rows.reduce((total, r) => total + r.received, 0),
    issuedPacks: rows.reduce((total, r) => total + r.issued, 0),
    source,
    generatedAt,
    exportedAt: null, // a rebuilt PDF must be copied to the download folder again
  };
  // One row per day: creating the same day again replaces it.
  db.insert(dailyReports)
    .values(values)
    .onConflictDoUpdate({
      target: dailyReports.reportDate,
      set: {
        fileName,
        itemCount: values.itemCount,
        receivedPacks: values.receivedPacks,
        issuedPacks: values.issuedPacks,
        source,
        generatedAt,
        exportedAt: null,
      },
    })
    .run();

  const downloaded = await tryExport(db, dateKey, fileName);
  return { fileName, downloaded };
}

export function generateReport(db: AppDb, dateKey: string, source: "auto" | "manual") {
  return serialize(() => buildAndSave(db, dateKey, source));
}

// Creates every PDF that's missing or out of date, then copies waiting ones to the
// download folder. Safe to call as often as you like.
export function generateMissingReports(db: AppDb): Promise<number> {
  return serialize(async () => {
    const now = new Date();
    const todayKey = toDateKey(now);
    const since = new Date(now.getFullYear(), now.getMonth(), now.getDate() - LOOKBACK_DAYS);

    const activity = await getActivityDays(db, since);
    const existing = await db
      .select({ reportDate: dailyReports.reportDate, generatedAt: dailyReports.generatedAt })
      .from(dailyReports);
    const madeAt = new Map(existing.map((r) => [r.reportDate, r.generatedAt.getTime()]));

    let created = 0;
    for (const key of Array.from(activity.keys()).sort()) {
      if (key === todayKey && now.getHours() < CLOSING_HOUR) continue; // the day isn't over yet

      const generated = madeAt.get(key);
      const outOfDate = generated !== undefined && generated < (activity.get(key) ?? 0);
      if (generated !== undefined && !outOfDate) continue;

      try {
        await buildAndSave(db, key, "auto");
        created += 1;
      } catch {
        // one failed day must not stop the others; it is retried next time
      }
    }

    await exportPending(db);
    return created;
  });
}

export async function listReports(db: AppDb) {
  return db.select().from(dailyReports).orderBy(desc(dailyReports.reportDate));
}

export type ReportEntry = Awaited<ReturnType<typeof listReports>>[number];

// Opens the PDF in the phone's PDF viewer.
export async function openReport(fileName: string) {
  const file = reportFile(fileName);
  if (!file.exists) throw new Error("The PDF file is missing. Use Rebuild.");
  try {
    if (await File.canPreview(file)) {
      await File.preview(file, { title: fileName });
      return;
    }
  } catch {
    // fall back to the share sheet below
  }
  await Sharing.shareAsync(file.uri, { mimeType: "application/pdf", dialogTitle: fileName });
}