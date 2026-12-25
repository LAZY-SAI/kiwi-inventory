import LottieView from "lottie-react-native";
import * as SplashScreen from "expo-splash-screen";
import { View, useColorScheme } from "react-native";


const BG_LIGHT = "#FFFFFF";
const BG_DARK = "#1C1C1E";
const ANIMATION_SIZE = 240;

export function LaunchScreen() {
  const dark = useColorScheme() === "dark";

  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: dark ? BG_DARK : BG_LIGHT,
      }}
     
      onLayout={() => SplashScreen.hideAsync()}
    >
      <LottieView
        source={require("@/assets/animated/splash.json")}
        autoPlay
        loop
        resizeMode="contain"
        style={{ width: ANIMATION_SIZE, height: ANIMATION_SIZE }}
      />
    </View>
  );
}