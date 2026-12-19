import React, { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

type Props<T extends string> = {
  options: readonly { key: T; label: string }[];
  value: T;
  onChange: (key: T) => void;
  descending: boolean;
  onToggleDirection: () => void;
};

type Anchor = { x: number; y: number; width: number; height: number };

const HEIGHT = 48;

// Ordenação: menu suspenso à esquerda e, na mesma linha à direita, a seta que inverte o sentido.
export default function SortDropdown<T extends string>({ options, value, onChange, descending, onToggleDirection }: Props<T>) {
  const triggerRef = useRef<View>(null);
  const layerRef = useRef<View>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [origin, setOrigin] = useState({ x: 0, y: 0 });

  const open = () => triggerRef.current?.measureInWindow((x, y, width, height) => setAnchor({ x, y, width, height }));
  const close = () => setAnchor(null);
  // O Modal pode começar abaixo da barra de status: descontamos o desvio para o menu ficar rente ao botão.
  const syncOrigin = () => layerRef.current?.measureInWindow((x, y) => setOrigin({ x, y }));

  const current = options.find((option) => option.key === value);

  return (
    <View style={styles.row}>
      <Pressable
        ref={triggerRef}
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`Ordenar por ${current?.label ?? ''}`}
        accessibilityState={{ expanded: !!anchor }}
        style={({ pressed }) => [styles.trigger, pressed && styles.pressed]}
      >
        <Text style={styles.triggerText} numberOfLines={1}>{current?.label}</Text>
        <MaterialCommunityIcons name="chevron-down" size={18} color={colors.gray[400]} />
      </Pressable>

      <Pressable
        onPress={onToggleDirection}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={descending ? 'Ordem invertida. Toque para voltar à ordem padrão' : 'Inverter ordem'}
        style={({ pressed }) => [styles.direction, pressed && styles.pressed]}
      >
        <MaterialCommunityIcons name={descending ? 'arrow-down' : 'arrow-up'} size={20} color={colors.white} />
      </Pressable>

      <Modal visible={!!anchor} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
        <View ref={layerRef} style={styles.layer} onLayout={syncOrigin} collapsable={false}>
          <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Fechar menu" />
          {anchor && (
            <View
              style={[
                styles.menu,
                { top: anchor.y + anchor.height + 6 - origin.y, left: anchor.x - origin.x, width: anchor.width },
              ]}
            >
              {options.map((option, index) => {
                const selected = option.key === value;
                return (
                  <Pressable
                    key={option.key}
                    onPress={() => {
                      close();
                      onChange(option.key);
                    }}
                    accessibilityRole="menuitem"
                    accessibilityState={{ selected }}
                    style={({ pressed }) => [styles.item, index > 0 && styles.divider, pressed && styles.pressed]}
                  >
                    <Text style={[styles.itemText, selected && styles.itemTextSelected]}>{option.label}</Text>
                    {selected && <MaterialCommunityIcons name="check" size={16} color={colors.white} />}
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  trigger: {
    flex: 1,
    height: HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderRadius: HEIGHT / 2,
    backgroundColor: colors.onyx,
  },
  triggerText: { flexShrink: 1, color: colors.white, fontFamily: fonts.semibold, fontSize: 13 },
  direction: {
    width: HEIGHT,
    height: HEIGHT,
    borderRadius: HEIGHT / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.onyx,
  },
  pressed: { opacity: 0.7 },
  layer: { flex: 1 },
  menu: {
    position: 'absolute',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.surface.borderStrong,
    backgroundColor: colors.surface.card,
    overflow: 'hidden',
  },
  item: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 13 },
  divider: { borderTopWidth: 1, borderTopColor: colors.surface.border },
  itemText: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 14 },
  itemTextSelected: { color: colors.white, fontFamily: fonts.semibold },
});
