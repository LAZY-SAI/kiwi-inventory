import { Text, View } from "react-native";

type Props = {
  title: string;
  value: string;
  danger?: boolean;
};

export function Cards({ title, value, danger = false }: Props) {
  return (
    <View className="w-[48%] rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <Text className="text-xs text-gray-500 dark:text-gray-400">{title}</Text>
      <Text
        className={`mt-1 text-xl font-bold ${
          danger ? "text-red-600 dark:text-red-400" : "text-gray-900 dark:text-white"
        }`}
      >
        {value}
      </Text>
    </View>
  );
}