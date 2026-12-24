import '../global.css';
import { useCallback } from 'react';
import { View, useColorScheme } from 'react-native';
import { DarkTheme, DefaultTheme, ThemeProvider, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { DbProvider } from '@/db/DbProvider';
import { DailyReportJob } from '@/features/reports/dailyReport';
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();

  const onLayoutRootView = useCallback(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <View style={{ flex: 1 }} onLayout={onLayoutRootView}>
        <DbProvider>
          <DailyReportJob/>
          <Stack screenOptions={{ headerShown: false }} />
        </DbProvider>
      </View>
    </ThemeProvider>
  );
}