import { Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";

export default function EditProduct() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <View className="flex-1 items-center justify-center bg-[#F5F7FA] dark:bg-[#1C1C1E]">
      <Text className="text-gray-900 dark:text-white">
        Edit product number {id}
      </Text>
    </View>
  );
}