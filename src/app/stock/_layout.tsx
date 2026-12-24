import { Stack } from "expo-router";
import { useColorScheme } from "react-native";

export default function StockLayout() {
  const dark = useColorScheme() === "dark";

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: dark ? "#1C1C1E" : "#F5F7FA" },
        headerTintColor: dark ? "#FFFFFF" : "#111827",
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="restock" options={{ title: "Restock" }} />
      <Stack.Screen name="adjust" options={{ title: "Adjust stock" }} />
    </Stack>
  );
}