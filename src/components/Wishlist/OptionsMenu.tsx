import React, { useRef, useState } from 'react';
import { Dimensions, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

export type MenuOption = { label: string; onPress: () => void; danger?: boolean };

type Props = { options: MenuOption[]; disabled?: boolean };

type Point = { x: number; y: number };
type Anchor = { x: number; y: number; width: number; height: number };

// Três pontinhos discretos que abrem um menu suspenso logo abaixo do próprio botão.
export default function OptionsMenu({ options, disabled = false }: Props) {
  const buttonRef = useRef<View>(null);
  const layerRef = useRef<View>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [origin, setOrigin] = useState<Point>({ x: 0, y: 0 });

  const open = () => buttonRef.current?.measureInWindow((x, y, width, height) => setAnchor({ x, y, width, height }));
  const close = () => setAnchor(null);

  // O Modal pode começar em outro ponto da tela que a janela (barra de status, por exemplo):
  // medimos onde ele começa e descontamos, para o menu ficar rente ao botão em qualquer aparelho.
  const syncOrigin = () => layerRef.current?.measureInWindow((x, y) => setOrigin({ x, y }));

  const screenWidth = Dimensions.get('window').width;

  return (
    <>
      <Pressable
        ref={buttonRef}
        onPress={open}
        disabled={disabled}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Mais opções"
        style={({ pressed }) => [styles.button, pressed && styles.pressed, disabled && styles.dim]}
      >
        <MaterialCommunityIcons name="dots-horizontal" size={22} color={colors.gray[400]} />
      </Pressable>

      <Modal visible={!!anchor} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
        <View ref={layerRef} style={styles.layer} onLayout={syncOrigin} collapsable={false}>
          <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Fechar menu" />
          {anchor && (
            <View
              style={[
                styles.menu,
                {
                  top: anchor.y + anchor.height + 6 - origin.y,
                  right: Math.max(screenWidth - (anchor.x + anchor.width) + origin.x, 16),
                },
              ]}
            >
              {options.map((option, index) => (
                <Pressable
                  key={option.label}
                  onPress={() => {
                    close();
                    option.onPress();
                  }}
                  accessibilityRole="menuitem"
                  style={({ pressed }) => [styles.item, index > 0 && styles.divider, pressed && styles.itemPressed]}
                >
                  <Text style={[styles.itemText, option.danger && styles.danger]}>{option.label}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  pressed: { backgroundColor: colors.surface.raised },
  dim: { opacity: 0.4 },
  layer: { flex: 1 },
  menu: {
    position: 'absolute',
    minWidth: 160,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.surface.borderStrong,
    backgroundColor: colors.surface.card,
    overflow: 'hidden',
  },
  item: { paddingHorizontal: 18, paddingVertical: 14 },
  divider: { borderTopWidth: 1, borderTopColor: colors.surface.border },
  itemPressed: { backgroundColor: colors.surface.raised },
  itemText: { color: colors.white, fontFamily: fonts.medium, fontSize: 14 },
  danger: { color: colors.red[300] },
});
