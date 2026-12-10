import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePathname, useRouter } from "expo-router";

import { colors } from "@/theme/colors";
import {
  DASHBOARD_PAGE,
  MODULES,
  getNextModule,
  getPageFromPathname,
  type AppPage,
} from "@/navigation/pages";
import { PageIcon } from "./icons";

// Janela para detectar o segundo toque (ajustável após os testes: 250–300 ms).
const DOUBLE_TAP_MS = 280;

// Medidas extraídas das imagens de referência.
const BUTTON_SIZE = 64;
const BUTTON_PADDING = 6;
const BUTTON_RADIUS = 20;
const ITEM_SIZE = 48;
const ITEM_RADIUS = 14;
const ITEM_GAP = 6;
const PANEL_PADDING = 6;
const PANEL_RADIUS = 20;
const BORDER = 2;
const ICON_SIZE = 20;

// Estilos reaproveitados dos tokens do projeto (aproximam as cores da referência).
const palette = {
  frame: colors.black,
  tile: colors.gray[900],
  border: colors.gray[800],
  iconIdle: colors.gray[400],
  iconActive: colors.white,
  divider: colors.gray[800],
};

const SIDE_MARGIN = 16;
const TOP_MARGIN = 10;

// Botão de navegação entre páginas. Um toque abre o dropdown; dois toques rápidos avançam para o próximo módulo.
export function ModuleSwitcher() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();

  const [open, setOpen] = useState(false);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const current = getPageFromPathname(pathname);

  const clearTapTimer = useCallback(() => {
    if (tapTimer.current) {
      clearTimeout(tapTimer.current);
      tapTimer.current = null;
    }
  }, []);

  useEffect(() => clearTapTimer, [clearTapTimer]);

  const closeMenu = useCallback(() => setOpen(false), []);

  const goTo = useCallback(
    (page: AppPage) => {
      setOpen(false);
      if (page.id === current.id) return;
      // replace evita acumular telas no histórico e rotas duplicadas.
      router.replace(page.href);
    },
    [current.id, router]
  );

  const handlePress = useCallback(() => {
    // Segundo toque dentro da janela: cancela o toque simples pendente e troca de módulo.
    if (tapTimer.current) {
      clearTapTimer();
      goTo(getNextModule(current.id));
      return;
    }

    // Primeiro toque: só abre/fecha o dropdown se nenhum segundo toque chegar a tempo.
    tapTimer.current = setTimeout(() => {
      tapTimer.current = null;
      setOpen((value) => !value);
    }, DOUBLE_TAP_MS);
  }, [clearTapTimer, current.id, goTo]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {open && (
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={closeMenu}
          accessibilityLabel="Fechar menu de módulos"
        />
      )}

      <View
        style={[styles.anchor, { top: insets.top + TOP_MARGIN }]}
        pointerEvents="box-none"
      >
        <Pressable
          onPress={handlePress}
          accessibilityRole="button"
          accessibilityLabel="Trocar de módulo"
          accessibilityState={{ expanded: open }}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          <View style={styles.buttonTile}>
            <PageIcon id={current.id} color={palette.iconActive} size={ICON_SIZE} />
          </View>
        </Pressable>

        {open && (
          <Animated.View
            entering={FadeInUp.duration(180)}
            exiting={FadeOutUp.duration(120)}
            style={styles.panel}
          >
            <Item page={DASHBOARD_PAGE} active={current.id === DASHBOARD_PAGE.id} onPress={goTo} />
            <View style={styles.divider} />
            {MODULES.map((page) => (
              <Item key={page.id} page={page} active={current.id === page.id} onPress={goTo} />
            ))}
          </Animated.View>
        )}
      </View>
    </View>
  );
}

type ItemProps = {
  page: AppPage;
  active: boolean;
  onPress: (page: AppPage) => void;
};

const Item = memo(function Item({ page, active, onPress }: ItemProps) {
  return (
    <Pressable
      onPress={() => onPress(page)}
      accessibilityRole="button"
      accessibilityLabel={page.label}
      accessibilityState={{ selected: active }}
      style={[styles.item, active && styles.itemActive]}
    >
      <PageIcon
        id={page.id}
        color={active ? palette.iconActive : palette.iconIdle}
        size={ICON_SIZE}
      />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  anchor: {
    position: "absolute",
    left: SIDE_MARGIN,
    zIndex: 1000,
    elevation: 12,
  },
  button: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    padding: BUTTON_PADDING,
    borderRadius: BUTTON_RADIUS,
    borderWidth: BORDER,
    borderColor: palette.border,
    backgroundColor: palette.frame,
  },
  pressed: {
    opacity: 0.85,
  },
  buttonTile: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: BUTTON_RADIUS - BUTTON_PADDING,
    backgroundColor: palette.tile,
  },
  panel: {
    position: "absolute",
    top: BUTTON_SIZE + 8,
    left: 0,
    alignItems: "center",
    gap: ITEM_GAP,
    padding: PANEL_PADDING,
    borderRadius: PANEL_RADIUS,
    borderWidth: BORDER,
    borderColor: palette.border,
    backgroundColor: palette.tile,
  },
  item: {
    width: ITEM_SIZE,
    height: ITEM_SIZE,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: ITEM_RADIUS,
  },
  itemActive: {
    backgroundColor: palette.frame,
  },
  divider: {
    width: ICON_SIZE,
    height: StyleSheet.hairlineWidth,
    backgroundColor: palette.divider,
  },
});
