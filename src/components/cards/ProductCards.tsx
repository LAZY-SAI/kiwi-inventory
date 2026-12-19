import { Text, View } from "react-native";
import type { SampleProduct } from "@/data/sample-products";

function getStatus(p: SampleProduct) {
  if (p.stockLiters <= 0) {
    return { label: "Out of stock", box: "bg-red-100 dark:bg-red-950", text: "text-red-700 dark:text-red-300" };
  }
  if (p.stockLiters <= p.lowStockLiters) {
    return { label: "Low stock", box: "bg-amber-100 dark:bg-amber-950", text: "text-amber-700 dark:text-amber-300" };
  }
  return { label: "In stock", box: "bg-green-100 dark:bg-green-950", text: "text-green-700 dark:text-green-300" };
}

export function ProductCard({ product }: { product: SampleProduct }) {
  const status = getStatus(product);

  return (
    <View className="mb-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-xs text-gray-500 dark:text-gray-400">{product.brand}</Text>
          <Text className="text-lg font-semibold text-gray-900 dark:text-white">{product.name}</Text>
          <Text className="text-xs text-gray-500 dark:text-gray-400">{product.shadeCode}</Text>
        </View>
        <Text className="font-bold text-gray-900 dark:text-white">
          Rs. {product.pricePerLiter.toLocaleString("en-IN")}/L
        </Text>
      </View>

      <View className="mt-3 flex-row items-center justify-between border-t border-gray-100 pt-3 dark:border-gray-800">
        <Text className="font-medium text-gray-700 dark:text-gray-300">{product.stockLiters} L left</Text>
        <View className={`rounded-full px-3 py-1 ${status.box}`}>
          <Text className={`text-xs font-semibold ${status.text}`}>{status.label}</Text>
        </View>
      </View>
    </View>
  );
}