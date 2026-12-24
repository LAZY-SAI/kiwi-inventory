import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Chip, Field, SectionTitle } from "@/components/form/form";
import {
  copyVariants,
  newType,
  newVariant,
  noErrors,
  validateProduct,
  type FormErrors,
  type ParsedProduct,
  type ProductFormValues,
  type TypeFormValues,
  type VariantErrors,
  type VariantFormValues,
} from "@/features/product/form";
import { defaultUnit, unitsFor, type Measure, type Unit } from "@/utils/units";

const PRESETS: Record<Measure, { size: string; unit: Unit }[]> = {
  volume: [
    { size: "20", unit: "L" },
    { size: "10", unit: "L" },
    { size: "4", unit: "L" },
    { size: "1", unit: "L" },
    { size: "500", unit: "ml" },
    { size: "200", unit: "ml" },
    { size: "100", unit: "ml" },
    { size: "50", unit: "ml" },
  ],
  weight: [
    { size: "40", unit: "kg" },
    { size: "20", unit: "kg" },
    { size: "10", unit: "kg" },
    { size: "1", unit: "kg" },
    { size: "500", unit: "g" },
  ],
};

type Props = {
  mode: "create" | "edit";
  initialValues: ProductFormValues;
  brandNames: string[];
  categoryNames: string[];
  submitLabel: string;
  onSubmit: (product: ParsedProduct) => Promise<void> | void;
  onArchive?: () => void;
  onAdjustType?: (typeId: number) => void;
};

function VariantCard(props: {
  variant: VariantFormValues;
  index: number;
  measure: Measure;
  errors: VariantErrors;
  canRemove: boolean;
  onChange: (patch: Partial<VariantFormValues>) => void;
  onRemove: () => void;
}) {
  const { variant, index, measure, errors, canRemove, onChange, onRemove } = props;
  const isExisting = variant.id !== null;

  return (
    <View className="mb-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <View className="mb-3 flex-row items-center justify-between">
        <Text className="text-base font-semibold text-gray-900 dark:text-white">
          {isExisting ? `${variant.size} ${variant.unit} pack` : `Pack size ${index + 1}`}
        </Text>
        {canRemove && (
          <Pressable onPress={onRemove} hitSlop={8}>
            <Text className="text-sm font-medium text-red-600 dark:text-red-400">Remove</Text>
          </Pressable>
        )}
      </View>

      {!isExisting && (
        <>
          <Field
            label="Size *"
            value={variant.size}
            onChangeText={(t) => onChange({ size: t })}
            error={errors.size}
            placeholder="e.g. 4"
            keyboardType="decimal-pad"
          />
          <View className="-mt-2 mb-4 flex-row">
            {unitsFor(measure).map((u) => (
              <Chip key={u} label={u} active={variant.unit === u} onPress={() => onChange({ unit: u })} />
            ))}
          </View>
        </>
      )}

      <View className="flex-row gap-3">
        <Field
          className="mb-4 flex-1"
          label="Dealer price (Rs)"
          value={variant.dealerPriceRs}
          onChangeText={(t) => onChange({ dealerPriceRs: t })}
          error={errors.dealerPriceRs}
          placeholder="what you pay"
          keyboardType="decimal-pad"
        />
        <Field
          className="mb-4 flex-1"
          label="Selling price (Rs)"
          value={variant.sellPriceRs}
          onChangeText={(t) => onChange({ sellPriceRs: t })}
          error={errors.sellPriceRs}
          placeholder="customer pays"
          keyboardType="decimal-pad"
        />
      </View>

      <Field
        label="Low-stock warning (packs)"
        value={variant.lowStockPacks}
        onChangeText={(t) => onChange({ lowStockPacks: t })}
        error={errors.lowStockPacks}
        placeholder="e.g. 2"
        keyboardType="number-pad"
        hint="Warn when this many packs or fewer are left."
      />

      {isExisting ? (
        <View className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800">
          <Text className="text-xs text-gray-500 dark:text-gray-400">Current stock</Text>
          <Text className="font-semibold text-gray-900 dark:text-white">
            {variant.stockPacks ?? 0} {variant.stockPacks === 1 ? "pack" : "packs"}
          </Text>
          <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Stock changes through Restock, Sales and Adjust. A pack's size can't be edited. Remove it and add the
            right size instead.
          </Text>
        </View>
      ) : (
        <Field
          label="Opening stock (packs)"
          value={variant.openingPacks}
          onChangeText={(t) => onChange({ openingPacks: t })}
          error={errors.openingPacks}
          placeholder="e.g. 6"
          keyboardType="number-pad"
          hint="How many packs are on the shelf now. Leave blank if none."
          className="mb-0"
        />
      )}
    </View>
  );
}

export function ProductForm({
  mode,
  initialValues,
  brandNames,
  categoryNames,
  submitLabel,
  onSubmit,
  onArchive,
  onAdjustType,
}: Props) {
  const [values, setValues] = useState<ProductFormValues>(initialValues);
  const [errors, setErrors] = useState<FormErrors>(noErrors);
  const [saving, setSaving] = useState(false);

  function setText(key: "brand" | "name" | "category", value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (key === "brand" || key === "name") setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  // Create mode only: switching liquid/weight resets the unit of every new pack.
  function setMeasure(measure: Measure) {
    setValues((prev) => ({
      ...prev,
      measure,
      types: prev.types.map((t) => ({
        ...t,
        variants: t.variants.map((v) => (v.id === null ? { ...v, unit: defaultUnit(measure) } : v)),
      })),
    }));
  }

  function patchType(typeKey: string, patch: Partial<TypeFormValues>) {
    setValues((prev) => ({
      ...prev,
      types: prev.types.map((t) => (t.key === typeKey ? { ...t, ...patch } : t)),
    }));
    setErrors((prev) => ({ ...prev, types: undefined, byType: { ...prev.byType, [typeKey]: {} } }));
  }

  function patchVariant(typeKey: string, variantKey: string, patch: Partial<VariantFormValues>) {
    setValues((prev) => ({
      ...prev,
      types: prev.types.map((t) =>
        t.key !== typeKey
          ? t
          : { ...t, variants: t.variants.map((v) => (v.key === variantKey ? { ...v, ...patch } : v)) },
      ),
    }));
    setErrors((prev) => ({
      ...prev,
      byType: { ...prev.byType, [typeKey]: {} },
      byVariant: { ...prev.byVariant, [variantKey]: {} },
    }));
  }

  function addVariant(typeKey: string, size = "", unit: Unit = defaultUnit(values.measure)) {
    setValues((prev) => ({
      ...prev,
      types: prev.types.map((t) =>
        t.key === typeKey ? { ...t, variants: [...t.variants, newVariant(size, unit)] } : t,
      ),
    }));
    setErrors((prev) => ({ ...prev, byType: { ...prev.byType, [typeKey]: {} } }));
  }

  function removeVariant(typeKey: string, variant: VariantFormValues) {
    const doRemove = () =>
      setValues((prev) => ({
        ...prev,
        types: prev.types.map((t) =>
          t.key === typeKey ? { ...t, variants: t.variants.filter((v) => v.key !== variant.key) } : t,
        ),
      }));

    if (variant.id === null) return doRemove(); // not saved yet, just drop it
    Alert.alert(
      "Remove this pack size?",
      "It will be hidden from your lists. Its stock and sales history are kept.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: doRemove },
      ],
    );
  }

  // A new type starts with the sizes and prices of the last one, with empty stock.
  function addType() {
    setValues((prev) => {
      const last = prev.types[prev.types.length - 1];
      const fresh = newType();
      if (last && last.variants.length > 0) fresh.variants = copyVariants(last.variants);
      return { ...prev, types: [...prev.types, fresh] };
    });
    setErrors((prev) => ({ ...prev, types: undefined }));
  }

  function removeType(type: TypeFormValues) {
    const doRemove = () =>
      setValues((prev) => ({ ...prev, types: prev.types.filter((t) => t.key !== type.key) }));

    if (type.id === null) return doRemove();
    Alert.alert(
      `Remove ${type.name.trim() || "this type"}?`,
      "It will be hidden from your lists. Its stock and sales history are kept.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: doRemove },
      ],
    );
  }

  async function handleSave() {
    const result = validateProduct(values);
    setErrors(result.errors);
    if (!result.parsed) {
      Alert.alert("Check the form", "Some fields need attention. They are marked in red.");
      return;
    }
    try {
      setSaving(true);
      await onSubmit(result.parsed);
    } catch (error) {
      Alert.alert("Could not save", String(error));
    } finally {
      setSaving(false);
    }
  }

  const manyTypes = values.types.length > 1;

  return (
    <View className="flex-1 bg-[#F5F7FA] dark:bg-[#1C1C1E]">
      <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
            <SectionTitle title="Product" />

            <Field
              label="Brand *"
              value={values.brand}
              onChangeText={(t) => setText("brand", t)}
              error={errors.brand}
              placeholder="e.g. Apollo Paints"
              hint={brandNames.length > 0 ? "Pick one below, or type a new brand." : undefined}
            />
            {brandNames.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mt-2 mb-4 grow-0">
                {brandNames.map((b) => (
                  <Chip
                    key={b}
                    label={b}
                    active={values.brand.trim().toLowerCase() === b.toLowerCase()}
                    onPress={() => setText("brand", b)}
                  />
                ))}
              </ScrollView>
            )}

            <Field
              label="Product name *"
              value={values.name}
              onChangeText={(t) => setText("name", t)}
              error={errors.name}
              placeholder="e.g. Xtra-Care Exterior Emulsion"
            />

            <Field
              label="Category"
              value={values.category}
              onChangeText={(t) => setText("category", t)}
              placeholder="e.g. Exterior Emulsion"
              hint={categoryNames.length > 0 ? "Pick one below, or type a new one." : undefined}
            />
            {categoryNames.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mt-2 mb-4 grow-0">
                {categoryNames.map((c) => (
                  <Chip
                    key={c}
                    label={c}
                    active={values.category.trim().toLowerCase() === c.toLowerCase()}
                    onPress={() => setText("category", c)}
                  />
                ))}
              </ScrollView>
            )}

            <Text className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Sold by</Text>
            {mode === "create" ? (
              <View className="mb-4 flex-row">
                <Chip label="Liquid (L / ml)" active={values.measure === "volume"} onPress={() => setMeasure("volume")} />
                <Chip label="Weight (kg / g)" active={values.measure === "weight"} onPress={() => setMeasure("weight")} />
              </View>
            ) : (
              <Text className="mb-4 text-base text-gray-900 dark:text-white">
                {values.measure === "volume" ? "Liquid (L / ml)" : "Weight (kg / g)"}
              </Text>
            )}

            <SectionTitle
              title="Types"
              hint="Types are things like AXC-5 or AXC-10. Each type has its own pack sizes and its own stock. A product with no types needs just one."
            />
            {errors.types ? (
              <Text className="mb-2 text-sm text-red-600 dark:text-red-400">{errors.types}</Text>
            ) : null}

            {values.types.map((type, ti) => {
              const te = errors.byType[type.key] ?? {};
              const presets = PRESETS[values.measure].filter(
                (p) => !type.variants.some((v) => v.size === p.size && v.unit === p.unit),
              );

              return (
                <View
                  key={type.key}
                  className="mb-5 rounded-2xl border border-gray-300 p-3 dark:border-gray-700"
                >
                  <View className="mb-3 flex-row items-center justify-between">
                    <Text className="text-base font-bold text-gray-900 dark:text-white">
                      {type.name.trim() || `Type ${ti + 1}`}
                    </Text>
                    <View className="flex-row items-center">
                      {type.id !== null && onAdjustType && (
                        <Pressable onPress={() => onAdjustType(type.id as number)} hitSlop={8} className="mr-4">
                          <Text className="text-sm font-medium text-blue-600 dark:text-blue-400">Adjust stock</Text>
                        </Pressable>
                      )}
                      {manyTypes && (
                        <Pressable onPress={() => removeType(type)} hitSlop={8}>
                          <Text className="text-sm font-medium text-red-600 dark:text-red-400">Remove type</Text>
                        </Pressable>
                      )}
                    </View>
                  </View>

                  <Field
                    label={manyTypes ? "Type name *" : "Type name"}
                    value={type.name}
                    onChangeText={(t) => patchType(type.key, { name: t })}
                    error={te.name}
                    placeholder="e.g. AXC-5"
                    hint={!manyTypes ? "Leave blank if this product has no types." : undefined}
                  />

                  {te.variants ? (
                    <Text className="mb-2 text-sm text-red-600 dark:text-red-400">{te.variants}</Text>
                  ) : null}

                  {type.variants.map((variant, index) => (
                    <VariantCard
                      key={variant.key}
                      variant={variant}
                      index={index}
                      measure={values.measure}
                      errors={errors.byVariant[variant.key] ?? {}}
                      canRemove={type.variants.length > 1}
                      onChange={(patch) => patchVariant(type.key, variant.key, patch)}
                      onRemove={() => removeVariant(type.key, variant)}
                    />
                  ))}

                  {presets.length > 0 && (
                    <>
                      <Text className="mb-2 text-xs text-gray-500 dark:text-gray-400">Quick add a pack size</Text>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3 grow-0">
                        {presets.map((p) => (
                          <Chip
                            key={`${p.size}${p.unit}`}
                            label={`+ ${p.size} ${p.unit}`}
                            active={false}
                            onPress={() => addVariant(type.key, p.size, p.unit)}
                          />
                        ))}
                      </ScrollView>
                    </>
                  )}

                  <Pressable
                    onPress={() => addVariant(type.key)}
                    className="items-center rounded-lg border border-dashed border-gray-400 py-3 active:opacity-70"
                  >
                    <Text className="font-medium text-gray-700 dark:text-gray-300">+ Add another pack size</Text>
                  </Pressable>
                </View>
              );
            })}

            <Pressable
              onPress={addType}
              className="mb-1 items-center rounded-lg border border-blue-500 py-3 active:opacity-70"
            >
              <Text className="font-semibold text-blue-600 dark:text-blue-400">+ Add another type</Text>
            </Pressable>
            <Text className="mb-5 text-xs text-gray-500 dark:text-gray-400">
              The new type copies the pack sizes and prices of the last one. Its stock starts empty.
            </Text>

            <Pressable
              onPress={handleSave}
              disabled={saving}
              className={`mt-2 items-center rounded-lg bg-blue-500 py-3.5 active:opacity-80 ${saving ? "opacity-50" : ""}`}
            >
              <Text className="text-base font-semibold text-white">{saving ? "Saving..." : submitLabel}</Text>
            </Pressable>

            {onArchive && (
              <Pressable
                onPress={onArchive}
                className="mt-3 items-center rounded-lg border border-red-500 py-3.5 active:opacity-80"
              >
                <Text className="text-base font-semibold text-red-600 dark:text-red-400">Remove product</Text>
              </Pressable>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}