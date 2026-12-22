import { ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Cards } from "@/components/cards/Cards";

// Fake data for now. Later it comes from the database.
const stats = [
  { id: 1, title: "Today's sales", value: "Rs. 48,250" },
  { id: 2, title: "Stock value", value: "Rs. 9,42,000" },
  { id: 3, title: "Products", value: "124" },
  { id: 4, title: "Low stock", value: "7", danger: true },
];

const recentActivities = [
  { id: 1, text: "Sold 4 L Royale Emulsion", time: "10:42 AM" },
  { id: 2, text: "Restocked 20 L Silk Luxury", time: "9:15 AM" },
  { id: 3, text: "Price changed: Excel Total", time: "Yesterday" },
  { id: 4, text: "Sold 1 L Apcolite Premium", time: "Yesterday" },
  { id: 5, text: "Sold 10 L Excel Total", time: "Yesterday" },
  { id: 6, text: "Restocked 40 L Royale Emulsion", time: "Mon" },
  { id: 7, text: "Stock adjustment: 2 L spilled (Silk Luxury)", time: "Mon" },
  { id: 8, text: "Sold 20 L Easy Clean", time: "Mon" },
  { id: 9, text: "Sold 4 L Majestic Sheen", time: "Sun" },
  { id: 10, text: "Price changed: Majestic Sheen", time: "Sun" },
  { id: 11, text: "Restocked 12 L Apcolite Premium", time: "Sat" },
  { id: 12, text: "Sold 8 L Royale Emulsion", time: "Sat" },
  { id: 13, text: "Sold 2 L Silk Luxury", time: "Fri" },
  { id: 14, text: "Restocked 60 L Easy Clean", time: "Fri" },
  { id: 15, text: "Sold 4 L Excel Total", time: "Thu" },
];

export default function Dashboard() {
  return (
    <View className="flex-1 bg-[#F5F7FA] dark:bg-[#1C1C1E]">
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView
          contentContainerClassName="gap-4 p-4"
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View className="w-full flex-row items-center gap-3">
            <Text className="text-lg font-bold text-gray-900 dark:text-white">
              Dashboard
            </Text>
            <TextInput
              placeholder="Search products..."
              placeholderTextColor="#9CA3AF"
              className="flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
            <View className="h-10 w-10 rounded-full bg-gray-400" />
          </View>

          <Text className="text-xl font-semibold text-gray-900 dark:text-white">
            Hello, Welcome Back
          </Text>

          {/* Stat cards */}
          <View className="w-full flex-row flex-wrap justify-between gap-y-4">
            {stats.map((s) => (
              <Cards key={s.id} title={s.title} value={s.value} danger={s.danger} />
            ))}
          </View>

          {/* Chart placeholder */}
          <View className="h-48 w-full items-center justify-center rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <Text className="text-center text-gray-500 dark:text-gray-400">
              Charts will appear here later.
            </Text>
          </View>

          {/* Recent activity */}
          <View className="w-full rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <Text className="mb-2 text-base font-semibold text-gray-900 dark:text-white">
              Recent Activities
            </Text>
            {recentActivities.map((a) => (
              <View
                key={a.id}
                className="flex-row items-center justify-between border-t border-gray-100 py-2 dark:border-gray-800"
              >
                <Text className="text-sm text-gray-700 dark:text-gray-300">{a.text}</Text>
                <Text className="text-xs text-gray-500">{a.time}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}