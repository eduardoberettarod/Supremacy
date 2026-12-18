import { StatusBar } from "expo-status-bar";
import { ComponentRef, ReactNode, Ref } from "react";
import { ImageSourcePropType, View, ViewStyle } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import HeaderGradientImage from "@/components/HeaderGradientImage";

const NAVBAR_HEIGHT = 100;
type GradientModule = "diary" | "documents" | "finances" | "health" | "productivity" | "projects" | "studies";

const MODULE_GRADIENTS: Record<GradientModule, { source: ImageSourcePropType; aspectRatio: number }> = {
  diary: { source: require("@/assets/image/gradient-diary.png"), aspectRatio: 1028 / 385 },
  documents: { source: require("@/assets/image/gradient-docs.png"), aspectRatio: 1028 / 385 },
  finances: { source: require("@/assets/image/finances-header-gradient.png"), aspectRatio: 1028 / 392 },
  health: { source: require("@/assets/image/gradient-health.png"), aspectRatio: 1028 / 385 },
  productivity: { source: require("@/assets/image/gradient-productivity.png"), aspectRatio: 1028 / 385 },
  projects: { source: require("@/assets/image/gradient-projects.png"), aspectRatio: 1028 / 385 },
  studies: { source: require("@/assets/image/gradient-studies.png"), aspectRatio: 1028 / 385 },
};

type Props = {
  children: ReactNode;
  style?: ViewStyle;
  nav?: boolean;
  overlay?: ReactNode;
  moduleGradient?: GradientModule;
  includeBottomInset?: boolean;
  scrollRef?: Ref<ComponentRef<typeof KeyboardAwareScrollView>>; // para rolar a tela por código
};

// Container de rolagem padrão das telas, que ajusta o espaçamento conforme as áreas seguras e a presença da barra de navegação, e evita que o teclado cubra os inputs.
export default function Scroll({
  children,
  style = {},
  nav = false,
  overlay,
  moduleGradient,
  includeBottomInset = true,
  scrollRef,
}: Props) {

  const insets = useSafeAreaInsets();
  const bottomInset = includeBottomInset ? insets.bottom : 0;

  const paddingBottom = nav
    ? NAVBAR_HEIGHT + bottomInset
    : includeBottomInset
      ? bottomInset + 24
      : 50;

  return (
    <View style={{ flex: 1 }}>
      {moduleGradient && (
        <HeaderGradientImage
          source={MODULE_GRADIENTS[moduleGradient].source}
          aspectRatio={MODULE_GRADIENTS[moduleGradient].aspectRatio}
        />
      )}

      <StatusBar style="light" />

      <KeyboardAwareScrollView
        ref={scrollRef}
        bottomOffset={30}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled={true}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          {
            flex: 0,
            flexGrow: 1,
            paddingTop: insets.top + 10,
            paddingBottom,
            paddingHorizontal: 16
          },
        ]}
      >
        <View
          style={[
            style,
            {
              flex: 0,
              flexGrow: 1,
              width: '100%',
            },
          ]}
        >
          {children}
        </View>
      </KeyboardAwareScrollView>

      {/* FICA AQUI */}
      {overlay && (
        <View
          style={{
            position: 'absolute',
            top: insets.top + 30,
            left: 0,
            right: 0,
            zIndex: 999,
            elevation: 10,
            paddingHorizontal: 16
          }}
        >
          {overlay}
        </View>
      )}

    </View>
  );
}