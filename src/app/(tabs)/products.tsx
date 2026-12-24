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

// Keeps the old object for every product that didn't change, so memo() can skip it.
function reuseUnchanged(prev: ProductListItem[], next: ProductListItem[]) {
  const old = new Map(prev.map((p) => [p.id, p]));
  let allSame = prev.length === next.length;

  const merged = next.map((p, i) => {
    const o = old.get(p.id);
    if (o && JSON.stringify(o) === JSON.stringify(p)) {
      if (prev[i] !== o) allSame = false;
      return o;
    }
    allSame = false;
    return p;
  });
  return allSame ? prev : merged;
}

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
      const next = await listProducts(db);
      setItems((prev) => reuseUnchanged(prev, next));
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

  const onOpen = useCallback((productId: number) => router.push(`/product/${productId}`), []);
  const onAdjust = useCallback(
    (typeId: number) => router.push({ pathname: "/stock/adjust", params: { typeId: String(typeId) } }),
    [],
  );

  const renderItem = useCallback(
    ({ item }: { item: ProductListItem }) => (
      <ProductCard product={item} onOpen={onOpen} onAdjust={onAdjust} />
    ),
    [onOpen, onAdjust],
  );

  const categories = Array.from(
    new Set(items.map((p) => p.category).filter((c): c is string => !!c)),
  );
  const activeCategory = category && categories.includes(category) ? category : null;

  const search = query.trim().toLowerCase();
  const filtered = items.filter((p) => {
    const matchesCategory = activeCategory === null || p.category === activeCategory;
    const typeNames = p.types.map((t) => t.name ?? "").join(" ");
    const matchesText =
      search === "" ||
      `${p.name} ${p.brand} ${p.category ?? ""} ${typeNames}`.toLowerCase().includes(search);
    return matchesCategory && matchesText;
  });

  return (
    <View className="flex-1 bg-[#F5F7FA] dark:bg-[#1C1C1E]">
      <SafeAreaView style={{ flex: 1 }}>
        <View className="px-4 pt-4">
          <View className="mb-3 w-full flex-row items-center justify-between">
            <Text className="text-2xl font-bold text-gray-900 dark:text-white">Products</Text>
            <Pressable
              onPress={() => router.push("/product/new")}
              className="rounded-md bg-blue-500 px-4 py-2.5 active:opacity-80"
            >
              <Text className="text-sm font-semibold text-white">+ Add Product</Text>
            </Pressable>
          </View>

          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search product, type (AXC-5) or category"
            placeholderTextColor="#9CA3AF"
            className="rounded-lg border border-gray-300 bg-white px-3 py-3 text-base text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />

          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="my-3 grow-0">
            {[null, ...categories].map((c) => {
              const active = activeCategory === c;
              return (
                <Pressable
                  key={c ?? "all"}
                  onPress={() => setCategory(c)}
                  className={`mr-2 rounded-full border px-4 py-2 ${
                    active
                      ? "border-blue-500 bg-blue-500"
                      : "border-gray-300 bg-white dark:border-gray-700 dark:bg-gray-900"
                  }`}
                >
                  <Text className={`font-medium ${active ? "text-white" : "text-gray-800 dark:text-gray-200"}`}>
                    {c ?? "All"}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Text className="mb-2 text-sm text-gray-500 dark:text-gray-400">
            {filtered.length} {filtered.length === 1 ? "product" : "products"}
          </Text>
        </View>

        {loading ? (
          <View className="mt-10 items-center">
            <ActivityIndicator />
          </View>
        ) : error ? (
          <View className="mt-10 items-center px-6">
            <Text className="text-center text-red-600 dark:text-red-400">Could not load products: {error}</Text>
            <Pressable onPress={load} className="mt-4 rounded-md bg-gray-800 px-4 py-2.5 active:opacity-80">
              <Text className="font-semibold text-white">Try again</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderItem}
            initialNumToRender={5}
            maxToRenderPerBatch={5}
            windowSize={7}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View className="mt-10 items-center">
                <Text className="text-center text-gray-500 dark:text-gray-400">
                  {items.length === 0 ? "No products yet." : "No products match your search."}
                </Text>

                {/* Development helper only. Hidden in release builds. */}
                {__DEV__ && items.length === 0 && (
                  <Pressable
                    onPress={async () => {
                      await seedCatalog(db, { testStock: true });
                      await load();
                    }}
                    className="mt-4 rounded-md bg-gray-800 px-4 py-2.5 active:opacity-80"
                  >
                    <Text className="font-semibold text-white">Add sample data</Text>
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