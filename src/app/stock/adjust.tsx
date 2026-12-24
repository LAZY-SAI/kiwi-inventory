import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { Chip, Field } from "@/components/form/form";
import { useDb } from "@/db/DbProvider";
import { recordAdjustments } from "@/features/stock/queries";
import { listProducts, type ProductListItem, type TypeRow } from "@/utils/queries";
import { formatSize } from "@/utils/units";

const REASONS = ["Damaged", "Spilled / leaked", "Counting correction", "Returned", "Other"];

type Entry = { sign: 1 | -1; qty: string };

export default function AdjustStock() {
  const db = useDb();
  const { typeId } = useLocalSearchParams<{ typeId: string }>();
  const tid = Number(typeId);

  const [product, setProduct] = useState<ProductListItem | null>(null);
  const [type, setType] = useState<TypeRow | null>(null);
  const [loading, setLoading] = useState(true);

  // variant id -> the sign (+ or -) and number of packs typed for it
  const [entries, setEntries] = useState<Record<number, Entry>>({});
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    listProducts(db)
      .then((all) => {
        for (const p of all) {
          const t = p.types.find((x) => x.id === tid);
          if (t) {
            setProduct(p);
            setType(t);
          }
        }
      })
      .finally(() => setLoading(false));
  }, [db, tid]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F5F7FA] dark:bg-[#1C1C1E]">
        <ActivityIndicator />
      </View>
    );
  }
  if (!product || !type) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F5F7FA] dark:bg-[#1C1C1E]">
        <Text className="text-gray-900 dark:text-white">This type was not found.</Text>
      </View>
    );
  }

  const entryOf = (variantId: number): Entry => entries[variantId] ?? { sign: -1, qty: "" };
  const deltaOf = (variantId: number) => {
    const e = entryOf(variantId);
    return /^\d+$/.test(e.qty) ? e.sign * Number(e.qty) : 0;
  };

  function setEntry(variantId: number, patch: Partial<Entry>) {
    setEntries((prev) => ({ ...prev, [variantId]: { ...entryOf(variantId), ...patch } }));
    setError(undefined);
  }

  function save() {
    if (!type) return;
    const lines = type.variants
      .map((v) => ({ variantId: v.id, deltaPacks: deltaOf(v.id), stock: v.stockPacks }))
      .filter((l) => l.deltaPacks !== 0);

    if (lines.length === 0) return setError("Enter a number of packs for at least one size");
    if (!reason) return setError("Choose a reason");
    const text = reason === "Other" ? note.trim() : note.trim() ? `${reason}: ${note.trim()}` : reason;
    if (!text) return setError("Write a short reason");
    const bad = lines.find((l) => l.stock + l.deltaPacks < 0);
    if (bad) return setError(`You only have ${bad.stock} packs of one of those sizes.`);

    try {
      setSaving(true);
      recordAdjustments(db, { reason: text, lines });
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
              {!!type.name && (
                <Text className="text-base font-semibold text-blue-600 dark:text-blue-400">{type.name}</Text>
              )}
              <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Tap the + / − button to switch between adding and removing packs.
              </Text>

              <View className="mt-2 border-t border-gray-100 dark:border-gray-800">
                {type.variants.map((v) => {
                  const e = entryOf(v.id);
                  const delta = deltaOf(v.id);
                  const after = v.stockPacks + delta;
                  return (
                    <View key={v.id} className="flex-row items-center py-2">
                      <Text className="w-16 font-semibold text-gray-900 dark:text-white">
                        {formatSize(v.sizeBase, product.measure)}
                      </Text>
                      <View className="flex-1">
                        <Text className="text-sm text-gray-500 dark:text-gray-400">
                          now {v.stockPacks} {v.stockPacks === 1 ? "pack" : "packs"}
                        </Text>
                        {delta !== 0 && (
                          <Text
                            className={`text-xs font-medium ${
                              after < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"
                            }`}
                          >
                            becomes {after}
                          </Text>
                        )}
                      </View>
                      <Pressable
                        onPress={() => setEntry(v.id, { sign: e.sign === 1 ? -1 : 1 })}
                        className={`mr-2 h-11 w-11 items-center justify-center rounded-lg border ${
                          e.sign === 1
                            ? "border-green-600 bg-green-50 dark:bg-green-950"
                            : "border-red-500 bg-red-50 dark:bg-red-950"
                        }`}
                      >
                        <Text
                          className={`text-xl font-bold ${
                            e.sign === 1 ? "text-green-700 dark:text-green-300" : "text-red-600 dark:text-red-300"
                          }`}
                        >
                          {e.sign === 1 ? "+" : "−"}
                        </Text>
                      </Pressable>
                      <TextInput
                        value={e.qty}
                        onChangeText={(t) => setEntry(v.id, { qty: t.replace(/[^0-9]/g, "") })}
                        placeholder="0"
                        placeholderTextColor="#9CA3AF"
                        keyboardType="number-pad"
                        maxLength={4}
                        className="w-20 rounded-lg border border-gray-300 bg-white px-3 py-2 text-center text-base text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                      />
                    </View>
                  );
                })}
              </View>
            </View>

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