import { Image, Pressable, StyleSheet, View } from "react-native";

import { Stack, usePathname, useRouter } from "expo-router";
import { useFonts } from "expo-font";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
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
import AuthScreen from "@/components/AuthScreen";
import { DialogHost } from "@/components/Dialog";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { MODULES } from "@/navigation/pages";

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
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <AuthProvider>
          <AuthenticatedLayout />
        </AuthProvider>
        <DialogHost />
      </KeyboardProvider>
    </GestureHandlerRootView>
  )
}

function AuthenticatedLayout() {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <View style={layoutStyles.loading}>
        <Image
          source={require("../assets/image/supremacyIcon.png")}
          style={layoutStyles.loadingLogo}
          resizeMode="contain"
          accessibilityLabel="Supremacy"
        />
      </View>
    );
  }

  if (!session) return <AuthScreen />;

  const isModuleIndex = MODULES.some(
    (page) => page.routeSegment && pathname === `/screens/${page.routeSegment}`,
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      <Stack screenOptions={{
        headerShown: false,
        statusBarHidden: true,
        contentStyle: { backgroundColor: colors.black }
      }} />
      {(pathname === "/" || isModuleIndex) && (
        <ModuleSwitcher />
      )}
      {isModuleIndex && (
        <Pressable
          onPress={() => router.push("/profile")}
          accessibilityRole="button"
          accessibilityLabel="Abrir perfil"
          style={({ pressed }) => [
            layoutStyles.profile,
            { top: insets.top + 10 },
            pressed && layoutStyles.profilePressed,
          ]}
        >
          <MaterialCommunityIcons name="account-outline" size={22} color={colors.white} />
        </Pressable>
      )}
    </View>
  );
}

const layoutStyles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.red[600],
  },
  loadingLogo: {
    width: 80,
    height: 80,
  },
  profile: {
    position: "absolute",
    right: 16,
    zIndex: 1001,
    elevation: 13,
    width: 50,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 32,
    borderWidth: 1,
    borderColor: colors.surface.borderStrong,
    backgroundColor: colors.surface.card,
  },
  profilePressed: {
    opacity: 0.6,
  },
});