import { Text, View } from "react-native";
import type { ProductListItem, VariantRow } from "@/utils/queries";
import { formatNpr } from "@/utils/money";
import { formatSize } from "@/utils/units";
import {memo} from 'react'
function stockColor(v: VariantRow) {
  if (v.stockPacks <= 0) return "text-red-600 dark:text-red-400";
  if (v.stockPacks <= v.lowStockPacks) return "text-amber-600 dark:text-amber-400";
  return "text-green-700 dark:text-green-400";
}

export const ProductCard = memo (function ProductCard({ product }: { product: ProductListItem }) {
  return (
    <View className="mb-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <Text className="text-xs text-gray-500 dark:text-gray-400">
        {[product.brand, product.category].filter(Boolean).join(" · ")}
      </Text>
      <Text className="text-lg font-semibold text-gray-900 dark:text-white">{product.name}</Text>
      {!!product.shade && (
        <Text className="text-xs text-gray-500 dark:text-gray-400">{product.shade}</Text>
      )}

      <View className="mt-3 border-t border-gray-100 pt-2 dark:border-gray-800">
        {product.variants.map((v) => (
          <View key={v.id} className="flex-row items-center py-1.5">
            <Text className="w-16 font-semibold text-gray-900 dark:text-white">
              {formatSize(v.sizeBase, product.measure)}
            </Text>

            <View className="flex-1">
              {v.sellPricePaisa != null ? (
                <Text className="font-medium text-gray-900 dark:text-white">
                  {formatNpr(v.sellPricePaisa)}
                </Text>
              ) : (
                <Text className="text-sm text-amber-600 dark:text-amber-400">Price not set</Text>
              )}
              {v.dealerPricePaisa != null && (
                <Text className="text-xs text-gray-500 dark:text-gray-400">
                  Dealer {formatNpr(v.dealerPricePaisa)}
                </Text>
              )}
            </View>

            <Text className={`font-semibold ${stockColor(v)}`}>
              {v.stockPacks} {v.stockPacks === 1 ? "pack" : "packs"}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
})