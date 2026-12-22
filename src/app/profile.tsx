import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { dialog } from "@/components/Dialog";
import BackButton from "@/components/BackButton";
import Scroll from "@/components/Scroll";
import { useAuth } from "@/contexts/AuthContext";
import { colors } from "@/theme/colors";
import { fonts } from "@/theme/fonts";

export default function ProfileScreen() {
  const router = useRouter();
  const { session, signOut } = useAuth();

  const handleSignOut = async () => {
    try {
      await signOut();
      router.replace("/");
    } catch (error) {
      dialog.alert(
        "Não foi possível sair",
        error instanceof Error ? error.message : String(error),
      );
    }
  };

  return (
    <Scroll>
      <View style={styles.content}>
        <View style={styles.header}>
          <BackButton
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
          />
          <Text style={styles.title}>Perfil</Text>
        </View>

        <View style={styles.accountCard}>
          <View style={styles.avatar}>
            <MaterialCommunityIcons name="account-outline" size={26} color={colors.white} />
          </View>
          <View style={styles.accountInfo}>
            <Text style={styles.label}>Conta</Text>
            <Text style={styles.email} numberOfLines={1}>
              {session?.user.email ?? "Conta Supremacy"}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={handleSignOut}
          accessibilityRole="button"
          accessibilityLabel="Sair da conta"
          style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
        >
          <MaterialCommunityIcons name="logout" size={20} color={colors.red[300]} />
          <Text style={styles.signOutLabel}>Sair da conta</Text>
        </Pressable>
      </View>
    </Scroll>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    gap: 20,
    marginTop: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  title: {
    color: colors.white,
    fontFamily: fonts.semibold,
    fontSize: 22,
  },
  accountCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 18,
    borderRadius: 20,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.surface.border,
  },
  avatar: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
    backgroundColor: colors.surface.raised,
  },
  accountInfo: {
    flex: 1,
    gap: 4,
  },
  label: {
    color: colors.gray[400],
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  email: {
    color: colors.white,
    fontFamily: fonts.medium,
    fontSize: 15,
  },
  signOut: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 18,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.surface.border,
  },
  signOutLabel: {
    color: colors.red[300],
    fontFamily: fonts.medium,
    fontSize: 15,
  },
  pressed: {
    opacity: 0.6,
  },
});
