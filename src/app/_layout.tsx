import { View } from "react-native";

import { Stack } from "expo-router";
import { useFonts } from "expo-font";
import { KeyboardProvider } from "react-native-keyboard-controller";
import {
  Manrope_300Light,
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from "@expo-google-fonts/manrope";

import { colors } from "@/theme/colors";
import { fonts } from "@/theme/fonts";
import { ModuleSwitcher } from "@/components/ModuleSwitcher";

export default function Layout() {
  const [fontsLoaded, fontError] = useFonts({
    [fonts.light]: Manrope_300Light,
    [fonts.regular]: Manrope_400Regular,
    [fonts.medium]: Manrope_500Medium,
    [fonts.semibold]: Manrope_600SemiBold,
    [fonts.bold]: Manrope_700Bold,
    [fonts.black]: Manrope_800ExtraBold,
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