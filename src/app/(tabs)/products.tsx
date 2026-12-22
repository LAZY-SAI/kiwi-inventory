import { useState } from "react";
import { router } from "expo-router";
import {
  FlatList,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ProductCard } from "@/components/cards/ProductCards";
import { sampleBrands, sampleProducts } from "@/data/sample-products";

export default function Products() {
  // State = the screen's memory. When it changes, the screen redraws.
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState<string | null>(null); // null = all brands

  // Keep only the products that match the search text and the chosen brand.
  const search = query.trim().toLowerCase();
  const filtered = sampleProducts.filter((p) => {
    const matchesBrand = brand === null || p.brand === brand;
    const matchesText =
      search === "" ||
      `${p.name} ${p.brand} ${p.shadeCode}`.toLowerCase().includes(search);
    return matchesBrand && matchesText;
  });

  return (
    <View className="flex-1 bg-[#F5F7FA] dark:bg-[#1C1C1E]">
      <SafeAreaView style={{ flex: 1 }}>
        <View className="px-4 pt-4">
          {/* Header */}
          <View className="mb-3 w-full flex-row items-center justify-between">
            <Text className="text-2xl font-bold text-gray-900 dark:text-white">
              Products
            </Text>

            <Pressable
              onPress={() => router.push("/product/new")}
              className="rounded-md bg-blue-500 px-4 py-2.5 active:opacity-80"
            >
              <Text className="text-sm font-semibold text-white">
                + Add Product
              </Text>
            </Pressable>
          </View>

          {/* Search */}
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search name, brand or shade code"
            placeholderTextColor="#9CA3AF"
            className="rounded-lg border border-gray-300 bg-white px-3 py-3 text-base text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />

          {/* Brand filter chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="my-3 grow-0"
          >
            {[null, ...sampleBrands].map((b) => {
              const active = brand === b;
              return (
                <Pressable
                  key={b ?? "all"}
                  onPress={() => setBrand(b)}
                  className={`mr-2 rounded-full border px-4 py-2 ${
                    active
                      ? "border-blue-500 bg-blue-500"
                      : "border-gray-300 bg-white dark:border-gray-700 dark:bg-gray-900"
                  }`}
                >
                  <Text
                    className={`font-medium ${
                      active ? "text-white" : "text-gray-800 dark:text-gray-200"
                    }`}
                  >
                    {b ?? "All brands"}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Text className="mb-2 text-sm text-gray-500 dark:text-gray-400">
            {filtered.length} {filtered.length === 1 ? "product" : "products"}
          </Text>
        </View>

        {/* Product list: tap  card to open that product */}
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <Pressable onPress={() => router.push(`/product/${item.id}`)}>
              <ProductCard product={item} />
            </Pressable>
          )}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <Text className="mt-10 text-center text-gray-500 dark:text-gray-400">
              No products match your search.
            </Text>
          }
        />
      </SafeAreaView>
    </View>
  );
}