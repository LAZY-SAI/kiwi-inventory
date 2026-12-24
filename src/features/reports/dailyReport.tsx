import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { useDb } from "@/db/DbProvider";
import { generateMissingReports } from "./reports";

// Renders nothing. Checks for missing PDFs when the app opens and each time it returns to the foreground.
export function DailyReportJob() {
  const db = useDb();
  const running = useRef(false);

  useEffect(() => {
    async function run() {
      if (running.current) return;
      running.current = true;
      try {
        await generateMissingReports(db);
      } catch {
        // retried the next time the app opens
      } finally {
        running.current = false;
      }
    }

    run();  
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") run();
    });
    return () => sub.remove();
  }, [db]);

  return null;
}