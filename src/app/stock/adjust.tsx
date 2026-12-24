import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { Chip, Field } from "@/components/form/form";
import { useDb } from "@/db/DbProvider";
import { listProducts, type ProductListItem, type VariantRow } from "@/utils/queries";
import { recordAdjustment } from "@/features/stock/queries";
import { formatSize } from "@/utils/units";

const REASONS = ["Damaged", "Spilled / leaked", "Counting correction", "Returned", "Other"];

export default function AdjustStock() {
  const db = useDb();
  const { variantId } = useLocalSearchParams<{ variantId: string }>();
  const vid = Number(variantId);

  const [product, setProduct] = useState<ProductListItem | null>(null);
  const [variant, setVariant] = useState<VariantRow | null>(null);
  const [loading, setLoading] = useState(true);

  const [mode, setMode] = useState<"remove" | "add">("remove");
  const [packsText, setPacksText] = useState("");
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    listProducts(db)
      .then((all) => {
        for (const p of all) {
          const v = p.variants.find((x) => x.id === vid);
          if (v) {
            setProduct(p);
            setVariant(v);
          }
        }
      })
      .finally(() => setLoading(false));
  }, [db, vid]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F5F7FA] dark:bg-[#1C1C1E]">
        <ActivityIndicator />
      </View>
    );
  }
  if (!product || !variant) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F5F7FA] dark:bg-[#1C1C1E]">
        <Text className="text-gray-900 dark:text-white">This pack size was not found.</Text>
      </View>
    );
  }

  const packs = /^\d+$/.test(packsText.trim()) ? Number(packsText.trim()) : 0;
  const delta = mode === "add" ? packs : -packs;
  const after = variant.stockPacks + delta;

  function save() {
    if (!variant) return;
    if (packs < 0) return setError("Enter a whole number of packs");
    if (!reason) return setError("Choose a reason");
    const text = reason === "Other" ? note.trim() : note.trim() ? `${reason}: ${note.trim()}` : reason;
   
    if (after < 0) return setError(`You only have ${variant.stockPacks} packs.`);

    try {
      setSaving(true);
      recordAdjustment(db, { variantId: variant.id, deltaPacks: delta, reason: text });
      router.back();
    } catch (e) {
      Alert.alert("Could not save", String(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <View className="flex-1 bg-[#F5F7FA] dark:bg-[#1C1C1E]">
      <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
            <View className="mb-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <Text className="text-lg font-semibold text-gray-900 dark:text-white">{product.name}</Text>
              {!!product.shade && <Text className="text-xs text-gray-500 dark:text-gray-400">{product.shade}</Text>}
              <Text className="mt-2 text-gray-700 dark:text-gray-300">
                {formatSize(variant.sizeBase, product.measure)} pack · now {variant.stockPacks}{" "}
                {variant.stockPacks === 1 ? "pack" : "packs"}
              </Text>
            </View>

            <View className="mb-4 flex-row">
              <Chip label="Remove packs" active={mode === "remove"} onPress={() => { setMode("remove"); setError(undefined); }} />
              <Chip label="Add packs" active={mode === "add"} onPress={() => { setMode("add"); setError(undefined); }} />
            </View>

            <Field
              label="Number of packs"
              value={packsText}
              onChangeText={(t) => { setPacksText(t.replace(/[^0-9]/g, "")); setError(undefined); }}
              placeholder="e.g. 2"
              keyboardType="number-pad"
              hint={packs > 0 ? `Stock will change from ${variant.stockPacks} to ${after}.` : undefined}
            />

            <Text className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">Reason *</Text>
            <View className="mb-4 flex-row flex-wrap gap-y-2">
              {REASONS.map((r) => (
                <Chip key={r} label={r} active={reason === r} onPress={() => { setReason(r); setError(undefined); }} />
              ))}
            </View>

            <Field
              label={reason === "Other" ? "Describe the reason *" : "Note (optional)"}
              value={note}
              onChangeText={setNote}
              placeholder="e.g. tin dented in storage"
            />

            {error ? <Text className="mb-3 text-sm text-red-600 dark:text-red-400">{error}</Text> : null}

            <Pressable
              onPress={save}
              disabled={saving}
              className={`items-center rounded-lg bg-blue-500 py-3.5 active:opacity-80 ${saving ? "opacity-50" : ""}`}
            >
              <Text className="text-base font-semibold text-white">{saving ? "Saving..." : "Save adjustment"}</Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}