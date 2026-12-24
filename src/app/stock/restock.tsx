import { memo, useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useDb } from "@/db/DbProvider";
import { recordRestock } from "@/features/stock/queries";
import { listProducts, type ProductListItem } from "@/utils/queries";
import { formatSize } from "@/utils/units";

type RowProps = {
  product: ProductListItem;
  qty: Record<number, string>;
  onChange: (variantId: number, text: string) => void;
};

// memo = "skip redrawing this card unless the check below says it changed".
const RestockRow = memo(
  function RestockRow({ product: p, qty, onChange }: RowProps) {
    return (
      <View className="mb-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <Text className="text-base font-semibold text-gray-900 dark:text-white">{p.name}</Text>

        {p.types.map((t) => (
          <View key={t.id} className="mt-2 border-t border-gray-100 pt-2 dark:border-gray-800">
            {!!t.name && (
              <Text className="text-sm font-semibold text-blue-600 dark:text-blue-400">{t.name}</Text>
            )}
            {t.variants.map((v) => (
              <View key={v.id} className="flex-row items-center py-1.5">
                <Text className="w-16 font-semibold text-gray-900 dark:text-white">
                  {formatSize(v.sizeBase, p.measure)}
                </Text>
                <Text className="flex-1 text-sm text-gray-500 dark:text-gray-400">
                  now {v.stockPacks} {v.stockPacks === 1 ? "pack" : "packs"}
                </Text>
                <Text className="mr-2 text-lg text-gray-400">+</Text>
                <TextInput
                  value={qty[v.id] ?? ""}
                  onChangeText={(text) => onChange(v.id, text)}
                  placeholder="0"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="number-pad"
                  maxLength={5}
                  className="w-20 rounded-lg border border-gray-300 bg-white px-3 py-2 text-center text-base text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </View>
            ))}
          </View>
        ))}
      </View>
    );
  },
  // Redraw only if this product, or a number typed for one of ITS packs, changed.
  (prev, next) =>
    prev.product === next.product &&
    prev.onChange === next.onChange &&
    prev.product.types.every((t) => t.variants.every((v) => prev.qty[v.id] === next.qty[v.id])),
);

export default function Restock() {
  const db = useDb();

  const [items, setItems] = useState<ProductListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [supplier, setSupplier] = useState("");
  // variant id -> the packs typed for it. Kept apart from the list, so
  // searching never loses what you already typed.
  const [qty, setQty] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    listProducts(db)
      .then(setItems)
      .finally(() => setLoading(false));
  }, [db]);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (search === "") return items;
    return items.filter((p) =>
      `${p.name} ${p.category ?? ""} ${p.types.map((t) => t.name ?? "").join(" ")}`
        .toLowerCase()
        .includes(search),
    );
  }, [items, query]);

  // Every pack size with a number typed in.
  const lines = useMemo(
    () =>
      items.flatMap((p) =>
        p.types.flatMap((t) =>
          t.variants.flatMap((v) => {
            const n = Number(qty[v.id] ?? 0);
            return n > 0 ? [{ variantId: v.id, packs: n, costPerPackPaisa: v.dealerPricePaisa }] : [];
          }),
        ),
      ),
    [items, qty],
  );
  const totalPacks = lines.reduce((sum, l) => sum + l.packs, 0);

  const setPacks = useCallback((variantId: number, text: string) => {
    const digits = text.replace(/[^0-9]/g, ""); // whole numbers only
    setQty((prev) => ({ ...prev, [variantId]: digits }));
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: ProductListItem }) => <RestockRow product={item} qty={qty} onChange={setPacks} />,
    [qty, setPacks],
  );

  function save() {
    try {
      setSaving(true);
      recordRestock(db, { supplier: supplier.trim() || null, note: null, lines });
      router.back();
    } catch (e) {
      Alert.alert("Could not save", String(e));
    } finally {
      setSaving(false);
    }
  }

  function confirmSave() {
    if (lines.length === 0) {
      Alert.alert("Nothing to add", "Type how many packs arrived next to at least one item.");
      return;
    }
    Alert.alert(
      "Add to stock?",
      `${totalPacks} ${totalPacks === 1 ? "pack" : "packs"} across ${lines.length} ${
        lines.length === 1 ? "item" : "items"
      } will be added.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Add stock", onPress: save },
      ],
    );
  }

  return (
    <View className="flex-1 bg-[#F5F7FA] dark:bg-[#1C1C1E]">
      <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
          {loading ? (
            <View className="mt-10 items-center">
              <ActivityIndicator />
            </View>
          ) : (
            <FlatList
              data={filtered}
              keyExtractor={(p) => String(p.id)}
              renderItem={renderItem}
              keyboardShouldPersistTaps="handled"
              initialNumToRender={4}
              maxToRenderPerBatch={4}
              windowSize={7}
              contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
              ListHeaderComponent={
                <View className="mb-3">
                  <Text className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                    Supplier (optional)
                  </Text>
                  <TextInput
                    value={supplier}
                    onChangeText={setSupplier}
                    placeholder="e.g. Apollo dealer"
                    placeholderTextColor="#9CA3AF"
                    className="mb-3 rounded-lg border border-gray-300 bg-white px-3 py-3 text-base text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  />
                  <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search product or type (AXC-5)"
                    placeholderTextColor="#9CA3AF"
                    className="rounded-lg border border-gray-300 bg-white px-3 py-3 text-base text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  />
                  <Text className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                    Type how many packs arrived next to each item. Leave the others blank.
                  </Text>
                </View>
              }
              ListEmptyComponent={
                <Text className="mt-10 text-center text-gray-500 dark:text-gray-400">
                  {items.length === 0 ? "Add products first." : "No products match your search."}
                </Text>
              }
            />
          )}

          <View className="border-t border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
            <Text className="mb-2 text-sm text-gray-600 dark:text-gray-300">
              {lines.length === 0
                ? "No items selected yet"
                : `${totalPacks} ${totalPacks === 1 ? "pack" : "packs"} · ${lines.length} ${
                    lines.length === 1 ? "item" : "items"
                  }`}
            </Text>
            <Pressable
              onPress={confirmSave}
              disabled={saving}
              className={`items-center rounded-lg bg-blue-500 py-3.5 active:opacity-80 ${
                saving || lines.length === 0 ? "opacity-50" : ""
              }`}
            >
              <Text className="text-base font-semibold text-white">{saving ? "Saving..." : "Add to stock"}</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}