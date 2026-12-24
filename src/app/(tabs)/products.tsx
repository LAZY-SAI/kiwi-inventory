import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ProductCard } from "@/components/cards/ProductCards";
import { useDb } from "@/db/DbProvider";
import { seedCatalog } from "@/utils/seed";
import { listProducts, type ProductListItem } from "@/utils/queries";

export default function Products() {
  const db = useDb();

  const [items, setItems] = useState<ProductListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null); // null = all

  const load = useCallback(async () => {
    try {
      setError(null);
      setItems(await listProducts(db));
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

  const categories = Array.from(
    new Set(items.map((p) => p.category).filter((c): c is string => !!c)),
  );
  const activeCategory = category && categories.includes(category) ? category : null;

  const search = query.trim().toLowerCase();
  const filtered = items.filter((p) => {
    const matchesCategory = activeCategory === null || p.category === activeCategory;
    const matchesText =
      search === "" ||
      `${p.name} ${p.brand} ${p.shade ?? ""} ${p.category ?? ""}`.toLowerCase().includes(search);
    return matchesCategory && matchesText;
  });

  return (
    <View className="flex-1 bg-slate-100 dark:bg-zinc-950">
      <SafeAreaView edges={["top"]} className="flex-1">
        <View className="px-4 pt-3">
          {/* Header */}
          <View className="mb-3 flex-row items-center justify-between gap-3">
            <Text className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Products
            </Text>

            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={() => router.push("/stock/restock")}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 active:opacity-80 dark:border-zinc-700 dark:bg-zinc-900"
              >
                <Text className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  + Restock
                </Text>
              </Pressable>

              <Pressable
                onPress={() => router.push("/product/new")}
                className="rounded-lg bg-blue-600 px-3.5 py-2 active:opacity-80 dark:bg-blue-500"
              >
                <Text className="text-sm font-semibold text-white">+ Add</Text>
              </Pressable>
            </View>
          </View>

          {/* Search */}
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search name, shade code or category"
            placeholderTextColor="#94A3B8"
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
          />

          {/* Category filter pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
            className="my-3 grow-0"
          >
            {[null, ...categories].map((c) => {
              const active = activeCategory === c;
              return (
                <Pressable
                  key={c ?? "all"}
                  onPress={() => setCategory(c)}
                  className={`rounded-full border px-3.5 py-1.5 active:opacity-80 ${
                    active
                      ? "border-blue-600 bg-blue-600 dark:border-blue-500 dark:bg-blue-500"
                      : "border-slate-300 bg-white dark:border-zinc-800 dark:bg-zinc-900"
                  }`}
                >
                  <Text
                    className={`text-sm font-medium ${
                      active ? "text-white" : "text-slate-700 dark:text-slate-200"
                    }`}
                  >
                    {c ?? "All"}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Count */}
          <Text className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            {filtered.length} {filtered.length === 1 ? "product" : "products"}
          </Text>
        </View>

        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="small" />
          </View>
        ) : error ? (
          <View className="flex-1 items-center justify-center px-6">
            <Text className="text-center text-sm text-red-600 dark:text-red-400">
              Could not load products: {error}
            </Text>
            <Pressable
              onPress={load}
              className="mt-4 rounded-lg bg-slate-900 px-4 py-2.5 active:opacity-80 dark:bg-zinc-800"
            >
              <Text className="text-sm font-semibold text-white">Try again</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => router.push(`/product/${item.id}`)}
                className="active:opacity-90"
              >
                <ProductCard product={item} />
              </Pressable>
            )}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 28, gap: 10 }}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View className="mt-12 items-center px-4">
                <Text className="text-center text-sm text-slate-500 dark:text-zinc-400">
                  {items.length === 0 ? "No products yet." : "No products match your search."}
                </Text>

                {/* Development helper only. Hidden in release builds. */}
                {__DEV__ && items.length === 0 && (
                  <Pressable
                    onPress={async () => {
                      await seedCatalog(db, { testStock: true });
                      await load();
                    }}
                    className="mt-4 rounded-lg bg-slate-900 px-4 py-2.5 active:opacity-80 dark:bg-zinc-800"
                  >
                    <Text className="text-sm font-semibold text-white">Add sample data</Text>
                  </Pressable>
                )}
              </View>
            }
          />
        )}
      </SafeAreaView>
    </View>
  );
}