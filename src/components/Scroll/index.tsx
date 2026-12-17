import { StatusBar } from "expo-status-bar";
import { ComponentRef, ReactNode, Ref } from "react";
import { View, ViewStyle } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const NAVBAR_HEIGHT = 100;

type Props = {
  children: ReactNode;
  style?: ViewStyle;
  nav?: boolean;
  overlay?: ReactNode;
  includeBottomInset?: boolean;
  scrollRef?: Ref<ComponentRef<typeof KeyboardAwareScrollView>>; // para rolar a tela por código
};

// Container de rolagem padrão das telas, que ajusta o espaçamento conforme as áreas seguras e a presença da barra de navegação, e evita que o teclado cubra os inputs.
export default function Scroll({
  children,
  style = {},
  nav = false,
  overlay,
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