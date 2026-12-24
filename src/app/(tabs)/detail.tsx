import { useState } from "react";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Chip } from "@/components/form/form";
import { DayRegister } from "@/features/reports/DayRegister";
import { ReportHistory } from "@/components/reports/ReportHistory";

export default function StockRegister() {
  const [view, setView] = useState<"day" | "history">("day");

  return (
    <View className="flex-1 bg-[#F5F7FA] dark:bg-[#1C1C1E]">
      <SafeAreaView style={{ flex: 1 }}>
        <View className="px-4 pb-3 pt-4">
          <Text className="text-2xl font-bold text-gray-900 dark:text-white">Stock Register</Text>
          <View className="mt-3 flex-row">
            <Chip label="Day register" active={view === "day"} onPress={() => setView("day")} />
            <Chip label="PDF history" active={view === "history"} onPress={() => setView("history")} />
          </View>
        </View>

        {view === "day" ? <DayRegister /> : <ReportHistory />}
      </SafeAreaView>
    </View>
  );
}