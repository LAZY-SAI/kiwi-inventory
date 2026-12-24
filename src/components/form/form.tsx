import { Pressable, Text, TextInput, View, type KeyboardTypeOptions } from "react-native";

export function SectionTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <View className="mb-3 mt-2">
      <Text className="text-lg font-bold text-gray-900 dark:text-white">{title}</Text>
      {hint ? <Text className="text-xs text-gray-500 dark:text-gray-400">{hint}</Text> : null}
    </View>
  );
}

export function Field(props: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  error?: string;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  hint?: string;
  className?: string;
}) {
  const { label, value, onChangeText, error, placeholder, keyboardType, hint, className = "mb-4" } = props;
  return (
    <View className={className}>
      <Text className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9CA3AF"
        keyboardType={keyboardType}
        className={`rounded-lg border bg-white px-3 py-3 text-base text-gray-900 dark:bg-gray-900 dark:text-white ${
          error ? "border-red-500" : "border-gray-300 dark:border-gray-700"
        }`}
      />
      {error ? (
        <Text className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</Text>
      ) : hint ? (
        <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">{hint}</Text>
      ) : null}
    </View>
  );
}

export function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      className={`mr-2 rounded-full border px-4 py-2 ${
        active
          ? "border-blue-500 bg-blue-500"
          : "border-gray-300 bg-white dark:border-gray-700 dark:bg-gray-900"
      }`}
    >
      <Text className={`font-medium ${active ? "text-white" : "text-gray-800 dark:text-gray-200"}`}>
        {label}
      </Text>
    </Pressable>
  );
}