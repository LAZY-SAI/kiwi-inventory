import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Cards } from "@/components/cards/Cards";
import { useDb } from "@/db/DbProvider";
import {
  buildSummary,
  getTodaySales,
  listRecentActivity,
  type ActivityRow,
  type DashboardSummary,
} from "@/features/dashboard/queries";
import { listProducts } from "@/utils/queries";
import { formatWhen } from "@/utils/date";
import { formatNpr } from "@/utils/money";
import { formatSize } from "@/utils/units";

type DashboardData = {
  summary: DashboardSummary;
  todaySalesPaisa: number;
  activity: ActivityRow[];
};

const SHOWN_LOW_STOCK = 8;

function describeActivity(a: ActivityRow) {
  const qty = Math.abs(a.quantityPacks);
  const what = `${qty} × ${formatSize(a.sizeBase, a.measure)} ${a.productName}`;
  if (a.type === "purchase") return `Restocked ${what}`;
  if (a.type === "sale") return `Sold ${what}`;
  return a.quantityPacks >= 0 ? `Added ${what} (adjustment)` : `Removed ${what} (adjustment)`;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="w-full rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <Text className="mb-2 text-base font-semibold text-gray-900 dark:text-white">{title}</Text>
      {children}
    </View>
  );
}

export default function Dashboard() {
  const db = useDb();

  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [items, today, activity] = await Promise.all([
        listProducts(db),
        getTodaySales(db),
        listRecentActivity(db),
      ]);
      setData({ summary: buildSummary(items), todaySalesPaisa: today.totalPaisa, activity });
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, [db]);

  // Reload every time this tab comes into view.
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

  const todayText = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <View className="flex-1 bg-[#F5F7FA] dark:bg-[#1C1C1E]">
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView
          contentContainerClassName="gap-4 p-4"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {/* Header */}
          <View>
            <Text className="text-2xl font-bold text-gray-900 dark:text-white">Kiwi Inventory</Text>
            <Text className="text-sm text-gray-500 dark:text-gray-400">{todayText}</Text>
          </View>

          {loading ? (
            <View className="mt-10 items-center">
              <ActivityIndicator />
            </View>
          ) : error || !data ? (
            <View className="mt-10 items-center px-6">
              <Text className="text-center text-red-600 dark:text-red-400">
                Could not load the dashboard: {error}
              </Text>
              <Pressable onPress={load} className="mt-4 rounded-md bg-gray-800 px-4 py-2.5 active:opacity-80">
                <Text className="font-semibold text-white">Try again</Text>
              </Pressable>
            </View>
          ) : (
            <>
              {/* Stat cards */}
              <View className="w-full flex-row flex-wrap justify-between gap-y-4">
                <Cards title="Today's sales" value={formatNpr(data.todaySalesPaisa)} />
                <Cards title="Stock value (dealer price)" value={formatNpr(data.summary.stockValuePaisa)} />
                <Cards title="Products" value={String(data.summary.productCount)} />
                <Cards
                  title="Low stock"
                  value={String(data.summary.low.length)}
                  danger={data.summary.low.length > 0}
                />
              </View>

              {data.summary.productCount === 0 && (
                <Section title="Get started">
                  <Text className="text-sm text-gray-600 dark:text-gray-300">
                    No products yet. Add your first product to see your stock here.
                  </Text>
                  <Pressable
                    onPress={() => router.push("/product/new")}
                    className="mt-3 items-center rounded-lg bg-blue-500 py-3 active:opacity-80"
                  >
                    <Text className="font-semibold text-white">+ Add Product</Text>
                  </Pressable>
                </Section>
              )}

              {/* Needs restocking */}
              {data.summary.productCount > 0 && (
                <Section title="Needs restocking">
                  {data.summary.low.length === 0 ? (
                    <Text className="text-sm text-gray-500 dark:text-gray-400">
                      Everything is above its low-stock level.
                    </Text>
                  ) : (
                    <>
                      {data.summary.low.slice(0, SHOWN_LOW_STOCK).map((item, i) => (
                        <Pressable
                          key={item.variantId}
                          onPress={() => router.push(`/product/${item.productId}`)}
                          className={`flex-row items-center justify-between py-2 active:opacity-70 ${
                            i === 0 ? "" : "border-t border-gray-100 dark:border-gray-800"
                          }`}
                        >
                          <View className="flex-1 pr-3">
                            <Text className="text-sm font-medium text-gray-900 dark:text-white" numberOfLines={1}>
                              {item.name} · {formatSize(item.sizeBase, item.measure)}
                            </Text>
                            {!!item.shade && (
                              <Text className="text-xs text-gray-500 dark:text-gray-400" numberOfLines={1}>
                                {item.shade}
                              </Text>
                            )}
                          </View>
                          <Text
                            className={`text-sm font-semibold ${
                              item.stockPacks <= 0
                                ? "text-red-600 dark:text-red-400"
                                : "text-amber-600 dark:text-amber-400"
                            }`}
                          >
                            {item.stockPacks <= 0
                              ? "Out"
                              : `${item.stockPacks} ${item.stockPacks === 1 ? "pack" : "packs"} left`}
                          </Text>
                        </Pressable>
                      ))}
                      {data.summary.low.length > SHOWN_LOW_STOCK && (
                        <Text className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                          and {data.summary.low.length - SHOWN_LOW_STOCK} more
                        </Text>
                      )}
                    </>
                  )}
                </Section>
              )}
              

              {/* Recent activity */}
              <Section title="Recent activity">
                {data.activity.length === 0 ? (
                  <Text className="text-sm text-gray-500 dark:text-gray-400">No stock activity yet.</Text>
                ) : (
                  data.activity.map((a, i) => (
                    <View
                      key={a.id}
                      className={`flex-row items-start justify-between py-2 ${
                        i === 0 ? "" : "border-t border-gray-100 dark:border-gray-800"
                      }`}
                    >
                      <View className="flex-1 pr-3">
                        <Text className="text-sm text-gray-700 dark:text-gray-300">{describeActivity(a)}</Text>
                        {!!a.shade && (
                          <Text className="text-xs text-gray-500 dark:text-gray-400" numberOfLines={1}>
                            {a.shade}
                          </Text>
                        )}
                      </View>
                      <Text className="text-xs text-gray-500 dark:text-gray-400">{formatWhen(a.createdAt)}</Text>
                    </View>
                  ))
                )}
              </Section>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}