import { memo } from "react";
import { Pressable, Text, View } from "react-native";
import type { ProductListItem, TypeRow, VariantRow } from "@/utils/queries";
import { formatNpr } from "@/utils/money";
import { formatSize } from "@/utils/units";

function stockColor(v: VariantRow) {
  if (v.stockPacks <= 0) return "text-red-600 dark:text-red-400";
  if (v.stockPacks <= v.lowStockPacks) return "text-amber-600 dark:text-amber-400";
  return "text-green-700 dark:text-green-400";
}

function AdjustButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      className="rounded-md border border-blue-500 px-3 py-1.5 active:opacity-70"
    >
      <Text className="text-xs font-semibold text-blue-600 dark:text-blue-400">Adjust</Text>
    </Pressable>
  );
}

// One pack size: its size, price and its own stock.
function SizeCell({ variant, measure }: { variant: VariantRow; measure: ProductListItem["measure"] }) {
  return (
    <View className="w-1/2 pb-2 pr-2">
      <View className="rounded-lg bg-gray-50 p-2 dark:bg-gray-800">
        <View className="flex-row items-center justify-between">
          <Text className="font-semibold text-gray-900 dark:text-white">{formatSize(variant.sizeBase, measure)}</Text>
          <Text className={`text-sm font-semibold ${stockColor(variant)}`}>
            {variant.stockPacks} {variant.stockPacks === 1 ? "pack" : "packs"}
          </Text>
        </View>
        {variant.sellPricePaisa != null ? (
          <Text className="text-xs text-gray-600 dark:text-gray-300">{formatNpr(variant.sellPricePaisa)}</Text>
        ) : (
          <Text className="text-xs text-amber-600 dark:text-amber-400">Price not set</Text>
        )}
      </View>
    </View>
  );
}

function TypeSizes({ type, measure }: { type: TypeRow; measure: ProductListItem["measure"] }) {
  return (
    <View className="mt-2 flex-row flex-wrap">
      {type.variants.map((v) => (
        <SizeCell key={v.id} variant={v} measure={measure} />
      ))}
    </View>
  );
}

type Props = {
  product: ProductListItem;
  onOpen: (productId: number) => void;
  onAdjust: (typeId: number) => void;
};

export const ProductCard = memo(function ProductCard({ product, onOpen, onAdjust }: Props) {
  // A product with a single, unnamed type shows its Adjust button in the card's corner.
  const single = product.types.length === 1 && !product.types[0].name;

  return (
    <Pressable
      onPress={() => onOpen(product.id)}
      className="mb-3 rounded-xl border border-gray-200 bg-white p-4 active:opacity-90 dark:border-gray-800 dark:bg-gray-900"
    >
      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-xs text-gray-500 dark:text-gray-400">
            {[product.brand, product.category].filter(Boolean).join(" · ")}
          </Text>
          <Text className="text-lg font-semibold text-gray-900 dark:text-white">{product.name}</Text>
        </View>
        {single && <AdjustButton onPress={() => onAdjust(product.types[0].id)} />}
      </View>

      {single ? (
        <TypeSizes type={product.types[0]} measure={product.measure} />
      ) : (
        product.types.map((t) => (
          <View key={t.id} className="mt-3 border-t border-gray-100 pt-3 dark:border-gray-800">
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-semibold text-gray-900 dark:text-white">{t.name ?? "No type"}</Text>
              <AdjustButton onPress={() => onAdjust(t.id)} />
            </View>
            <TypeSizes type={t} measure={product.measure} />
          </View>
        ))
      )}
    </Pressable>
  );
});