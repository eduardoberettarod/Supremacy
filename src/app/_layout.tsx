import { StyleSheet, View } from "react-native";

import { Stack, usePathname, useRouter } from "expo-router";
import { useFonts } from "expo-font";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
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
import BackButton from "@/components/BackButton";
import { MODULES } from "@/navigation/pages";

export default function Layout() {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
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
        {(pathname === "/" || MODULES.some((page) => page.routeSegment && pathname === `/screens/${page.routeSegment}`)) && (
          <ModuleSwitcher />
        )}
        {pathname.startsWith("/screens/") && pathname.split("/").filter(Boolean).length > 2 && (
          <View
            pointerEvents="box-none"
            style={[StyleSheet.absoluteFill, { zIndex: 1000, elevation: 12 }]}
          >
            <View style={{ position: "absolute", top: insets.top + 10, left: 16 }}>
              <BackButton
                onPress={() => router.back()}
                accessibilityRole="button"
                accessibilityLabel="Voltar"
              />
            </View>
          </View>
        )}
      </View>
    </KeyboardProvider>
  )
}