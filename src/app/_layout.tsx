import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from "react-native";

import { Stack, usePathname, useRouter } from "expo-router";
import { useFonts } from "expo-font";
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
import BackButton from "@/components/BackButton";
import AuthScreen from "@/components/AuthScreen";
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
    <KeyboardProvider>
      <AuthProvider>
        <AuthenticatedLayout />
      </AuthProvider>
    </KeyboardProvider>
  )
}

function AuthenticatedLayout() {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session, loading, signOut } = useAuth();

  if (loading) {
    return (
      <View style={layoutStyles.loading}>
        <ActivityIndicator color={colors.health.light} />
      </View>
    );
  }

  if (!session) return <AuthScreen />;

  const handleSignOut = () => {
    void signOut().catch((signOutError: unknown) => {
      Alert.alert(
        "Não foi possível sair",
        signOutError instanceof Error ? signOutError.message : String(signOutError),
      );
    });
  };

  return (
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
      <Pressable
        onPress={handleSignOut}
        accessibilityRole="button"
        accessibilityLabel="Sair da conta"
        style={[layoutStyles.signOut, { top: insets.top + 10 }]}
      >
        <MaterialCommunityIcons name="logout" size={20} color={colors.white} />
      </Pressable>
    </View>
  );
}

const layoutStyles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.black,
  },
  signOut: {
    position: "absolute",
    right: 16,
    zIndex: 1001,
    elevation: 13,
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: colors.gray[900],
  },
});