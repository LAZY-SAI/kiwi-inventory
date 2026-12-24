import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useDb } from "@/db/DbProvider";
import { formatDate, fromDateKey } from "@/utils/date";
import { dirLabel, getExportDir } from "@/features/reports/exportFolder";
import {
  chooseFolderAndExport,
  downloadReport,
  generateReport,
  listReports,
  openReport,
  reportFile,
  type ReportEntry,
} from "@/features/reports/reports";

type HistoryRow = ReportEntry & { fileOk: boolean };

function ActionButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className={`mr-2 rounded-md border border-blue-500 px-3 py-2 active:opacity-70 ${disabled ? "opacity-40" : ""}`}
    >
      <Text className="text-sm font-medium text-blue-600 dark:text-blue-400">{label}</Text>
    </Pressable>
  );
}

const isCancel = (e: unknown) => String(e).toLowerCase().includes("cancel");

export function ReportHistory() {
  const db = useDb();
  const [rows, setRows] = useState<HistoryRow[]>([]);
  const [folderName, setFolderName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [busyFolder, setBusyFolder] = useState(false);

  const load = useCallback(async () => {
    const list = await listReports(db);
    setRows(list.map((r) => ({ ...r, fileOk: reportFile(r.fileName).exists })));
    const dir = await getExportDir();
    setFolderName(dir ? dirLabel(dir) : null);
    setLoading(false);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function run(row: HistoryRow, action: () => Promise<void>) {
    try {
      setBusyId(row.id);
      await action();
    } catch (e) {
      if (!isCancel(e)) Alert.alert("Something went wrong", String(e));
    } finally {
      setBusyId(null);
      await load();
    }
  }

  async function chooseFolder() {
    try {
      setBusyFolder(true);
      const copied = await chooseFolderAndExport(db);
      Alert.alert(
        "Download folder set",
        copied > 0
          ? `${copied} ${copied === 1 ? "PDF was" : "PDFs were"} copied there. New PDFs will be copied automatically.`
          : "New PDFs will be copied there automatically.",
      );
    } catch (e) {
      if (!isCancel(e)) Alert.alert("Could not use that folder", String(e));
    } finally {
      setBusyFolder(false);
      await load();
    }
  }

  const pending = rows.filter((r) => r.fileOk && !r.exportedAt).length;

  if (loading) {
    return (
      <View className="mt-10 items-center">
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <FlatList
      data={rows}
      keyExtractor={(r) => String(r.id)}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
      ListHeaderComponent={
        <View className="mb-3">
          {folderName === null ? (
            <View className="rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950">
              <Text className="font-semibold text-gray-900 dark:text-white">Download PDFs to your phone</Text>
              <Text className="mt-1 text-sm text-gray-700 dark:text-gray-300">
                Choose a folder once, and every new PDF is copied there so you can find it in the Files app.
                Android won't allow the Downloads folder itself. In the picker, tap "Create new folder",
                for example "Kiwi Reports".
              </Text>
              <Pressable
                onPress={chooseFolder}
                disabled={busyFolder}
                className={`mt-3 items-center rounded-lg bg-blue-500 py-3 active:opacity-80 ${busyFolder ? "opacity-50" : ""}`}
              >
                <Text className="font-semibold text-white">{busyFolder ? "Please wait..." : "Choose folder"}</Text>
              </Pressable>
            </View>
          ) : (
            <View className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <Text className="text-xs text-gray-500 dark:text-gray-400">Download folder</Text>
              <Text className="font-semibold text-gray-900 dark:text-white">{folderName}</Text>
              {pending > 0 && (
                <Text className="mt-1 text-sm text-amber-600 dark:text-amber-400">
                  {pending} {pending === 1 ? "PDF is" : "PDFs are"} not downloaded yet.
                </Text>
              )}
              <View className="mt-3 flex-row">
                <ActionButton
                  label={pending > 0 ? "Download now" : "Change folder"}
                  disabled={busyFolder}
                  onPress={chooseFolder}
                />
              </View>
            </View>
          )}
          <Text className="mt-3 text-xs text-gray-500 dark:text-gray-400">
            A PDF is created for every day with stock activity. The app does this when you open it after the day
            ends, or after 8 PM. Pull down to refresh.
          </Text>
        </View>
      }
      ListEmptyComponent={
        <Text className="mt-6 text-center text-gray-500 dark:text-gray-400">
          No PDFs yet. They appear after a day with stock activity.
        </Text>
      }
      renderItem={({ item: r }) => (
        <View className="mb-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <View className="flex-row items-start justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-base font-semibold text-gray-900 dark:text-white">{formatDate(r.reportDate)}</Text>
              <Text className="text-xs text-gray-500 dark:text-gray-400">
                {fromDateKey(r.reportDate).toLocaleDateString("en-GB", { weekday: "long" })} ·{" "}
                {r.source === "auto" ? "Automatic" : "Manual"}
              </Text>
            </View>
            <View className={`rounded-full px-3 py-1 ${r.exportedAt ? "bg-green-100 dark:bg-green-950" : "bg-amber-100 dark:bg-amber-950"}`}>
              <Text
                className={`text-xs font-medium ${
                  r.exportedAt ? "text-green-700 dark:text-green-300" : "text-amber-700 dark:text-amber-300"
                }`}
              >
                {r.exportedAt ? "Downloaded" : "Not downloaded"}
              </Text>
            </View>
          </View>

          <Text className="mt-2 text-sm text-gray-700 dark:text-gray-300">
            {r.itemCount} items · {r.receivedPacks} received · {r.issuedPacks} issued (packs)
          </Text>
          <Text className="text-xs text-gray-500 dark:text-gray-400">
            Created {r.generatedAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
          </Text>

          <View className="mt-3 flex-row">
            {r.fileOk ? (
              <>
                <ActionButton label="Open" disabled={busyId === r.id} onPress={() => run(r, () => openReport(r.fileName))} />
                <ActionButton
                  label={r.exportedAt ? "Download again" : "Download"}
                  disabled={busyId === r.id}
                  onPress={() =>
                    run(r, async () => {
                      await downloadReport(db, r.reportDate, r.fileName);
                      Alert.alert("Downloaded", `${r.fileName} was saved to your download folder.`);
                    })
                  }
                />
              </>
            ) : (
              <ActionButton
                label="PDF file missing. Rebuild"
                disabled={busyId === r.id}
                onPress={() => run(r, async () => void (await generateReport(db, r.reportDate, "manual")))}
              />
            )}
          </View>
        </View>
      )}
    />
  );
}