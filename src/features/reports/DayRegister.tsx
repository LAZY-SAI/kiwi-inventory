import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useDb } from "@/db/DbProvider";
import { formatDate, fromDateKey, shiftDateKey, toDateKey } from "@/utils/date";
import { formatSize } from "@/utils/units";
import { getDayRegister, type RegisterRow } from "./registerQueries";
import { generateReport } from "./reports";

const COL = { sno: "w-8", name: "flex-1", num: "w-[56px]" };
const signed = (v: number) => (v === 0 ? "-" : v > 0 ? `+${v}` : String(v));
const dash = (v: number) => (v === 0 ? "-" : String(v));

function HeaderRow() {
  const h = "text-[10px] font-bold text-gray-800 dark:text-gray-100";
  return (
    <View className="flex-row items-center border-b border-gray-300 bg-gray-200 px-2 py-2 dark:border-gray-700 dark:bg-gray-800">
      <Text className={`${COL.sno} ${h}`}>S.NO</Text>
      <Text className={`${COL.name} ${h}`}>Name of item</Text>
      <Text className={`${COL.num} ${h} text-right`}>Received</Text>
      <Text className={`${COL.num} ${h} text-right`}>Issued</Text>
      <Text className={`${COL.num} ${h} text-right`}>Adjusted</Text>
      <Text className={`${COL.num} ${h} text-right`}>Stock left</Text>
    </View>
  );
}

function DataRow({ row, index }: { row: RegisterRow; index: number }) {
  const t = "text-xs text-gray-800 dark:text-gray-200";
  const shade = index % 2 === 0 ? "bg-white dark:bg-gray-900" : "bg-gray-50 dark:bg-gray-950";
  return (
    <View className={`flex-row items-center border-b border-gray-100 px-2 py-2 dark:border-gray-800 ${shade}`}>
      <Text className={`${COL.sno} ${t}`}>{index + 1}</Text>
      <View className={COL.name}>
        <Text className={`${t} pr-1`}>
          {row.name} · {formatSize(row.sizeBase, row.measure)}
        </Text>
        {!!row.typeName && (
          <Text className="pr-1 text-[10px] text-gray-500 dark:text-gray-400" numberOfLines={1}>
            {row.typeName}
          </Text>
        )}
      </View>
      <Text className={`${COL.num} ${t} text-right`}>{dash(row.received)}</Text>
      <Text className={`${COL.num} ${t} text-right`}>{dash(row.issued)}</Text>
      <Text className={`${COL.num} ${t} text-right`}>{signed(row.adjusted)}</Text>
      <Text
        className={`${COL.num} ${t} text-right font-bold ${
          row.closing <= 0 ? "text-red-600 dark:text-red-400" : ""
        }`}
      >
        {row.closing}
      </Text>
    </View>
  );
}

export function DayRegister() {
  const db = useDb();
  const today = toDateKey(new Date());

  const [dateKey, setDateKey] = useState(today);
  const [rows, setRows] = useState<RegisterRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // Reloads when you open the tab or change the day.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setLoading(true);
      getDayRegister(db, dateKey)
        .then((r) => !cancelled && setRows(r))
        .finally(() => !cancelled && setLoading(false));
      return () => {
        cancelled = true;
      };
    }, [db, dateKey]),
  );

  const isToday = dateKey >= today;
  const received = rows.reduce((t, r) => t + r.received, 0);
  const issued = rows.reduce((t, r) => t + r.issued, 0);

async function savePdf() {
  try {
    setBusy(true);
    const result = await generateReport(db, dateKey, "manual");
    if (!result) {
      Alert.alert("Nothing to save", "There was no stock activity on this day.");
    } else if (result.downloaded) {
      Alert.alert("PDF created", `Saved to PDF history and to your download folder.`);
    } else {
      Alert.alert(
        "PDF created",
        "Saved to PDF history. Open the PDF history tab to download it to your phone.",
      );
    }
  } catch (e) {
    Alert.alert("Could not create the PDF", String(e));
  } finally {
    setBusy(false);
  }
}

  return (
    <View className="flex-1">
      {/* Day picker */}
      <View className="mx-4 mb-3 flex-row items-center justify-between rounded-lg border border-gray-200 bg-white px-2 py-1 dark:border-gray-800 dark:bg-gray-900">
        <Pressable onPress={() => setDateKey(shiftDateKey(dateKey, -1))} hitSlop={8} className="px-4 py-2">
          <Text className="text-2xl text-gray-900 dark:text-white">‹</Text>
        </Pressable>
        <Pressable onPress={() => setDateKey(today)} className="items-center">
          <Text className="font-semibold text-gray-900 dark:text-white">
            {formatDate(dateKey)}
            {isToday ? " · Today" : ""}
          </Text>
          <Text className="text-xs text-gray-500 dark:text-gray-400">
            {fromDateKey(dateKey).toLocaleDateString("en-GB", { weekday: "long" })}
            {!isToday ? " · tap for today" : ""}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setDateKey(shiftDateKey(dateKey, 1))}
          disabled={isToday}
          hitSlop={8}
          className={`px-4 py-2 ${isToday ? "opacity-20" : ""}`}
        >
          <Text className="text-2xl text-gray-900 dark:text-white">›</Text>
        </Pressable>
      </View>

      <View className="mx-4 mb-4 flex-1 overflow-hidden rounded-lg border border-gray-300 dark:border-gray-700">
        {loading ? (
          <View className="mt-10 items-center">
            <ActivityIndicator />
          </View>
        ) : (
          <FlatList
            data={rows}
            keyExtractor={(r) => String(r.variantId)}
            removeClippedSubviews={false}
            renderItem={({ item, index }) => <DataRow row={item} index={index} />}
            ListEmptyComponent={
              <Text className="mt-10 px-6 text-center text-gray-500 dark:text-gray-400">
                No stock activity on this day.
              </Text>
            }
          />
        )}
      </View>

      <View className="border-t border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
        <Text className="mb-2 text-sm text-gray-600 dark:text-gray-300">
          {rows.length} items · {received} received · {issued} issued (packs)
        </Text>
        <Pressable
          onPress={savePdf}
          disabled={busy || rows.length === 0}
          className={`items-center rounded-lg bg-blue-500 py-3.5 active:opacity-80 ${
            busy || rows.length === 0 ? "opacity-50" : ""
          }`}
        >
          <Text className="text-base font-semibold text-white">
            {busy ? "Creating PDF..." : "Save PDF to history"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}