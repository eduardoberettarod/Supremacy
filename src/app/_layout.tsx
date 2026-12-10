import { View } from "react-native";

import { Stack } from "expo-router";
import { useFonts } from "expo-font";
import { KeyboardProvider } from "react-native-keyboard-controller";
import {
  GoogleSansFlex_300Light,
  GoogleSansFlex_400Regular,
  GoogleSansFlex_500Medium,
  GoogleSansFlex_600SemiBold,
  GoogleSansFlex_700Bold,
  GoogleSansFlex_800ExtraBold,
} from "@expo-google-fonts/google-sans-flex";

import { colors } from "@/theme/colors";
import { fonts } from "@/theme/fonts";
import { ModuleSwitcher } from "@/components/ModuleSwitcher";

export default function Layout() {
  const [fontsLoaded, fontError] = useFonts({
    [fonts.light]: GoogleSansFlex_300Light,
    [fonts.regular]: GoogleSansFlex_400Regular,
    [fonts.medium]: GoogleSansFlex_500Medium,
    [fonts.semibold]: GoogleSansFlex_600SemiBold,
    [fonts.bold]: GoogleSansFlex_700Bold,
    [fonts.black]: GoogleSansFlex_800ExtraBold,
  });

  if (fontError) {
    throw fontError;
  }

  if (!fontsLoaded) {
    return null;
  }

  return (
    <KeyboardProvider>
      <View style={{ flex: 1, backgroundColor: colors.black }}>
        <Stack screenOptions={{
          headerShown: false,
          statusBarHidden: true,
          contentStyle: { backgroundColor: colors.black }
        }} />
        <ModuleSwitcher />
      </View>
    </KeyboardProvider>
  )
}