import React, { ReactNode } from 'react';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

export const up = colors.dolar;
export const down = colors.red[500];

export type MarketIconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export function MarketAssetIcon({ name, color }: { name: MarketIconName; color: string }) {
  return (
    <View style={s.assetIcon}>
      <MaterialCommunityIcons name={name} size={22} color={color} />
    </View>
  );
}

export function deltaColor(value: number | null | undefined): string {
  if (value === null || value === undefined || Math.abs(value) < 0.005) return colors.gray[400];
  return value > 0 ? up : down;
}

export function SectionHeader({ title, note }: { title: string; note?: string }) {
  return (
    <View style={s.sectionHeader}>
      <Text style={s.sectionTitle} accessibilityRole="header">{title}</Text>
      {!!note && <Text style={s.sectionNote}>{note}</Text>}
    </View>
  );
}

// Aviso discreto de falha/dado antigo dentro de uma seção.
export function Notice({ text }: { text: string }) {
  return <Text style={s.notice} accessibilityLiveRegion="polite">{text}</Text>;
}

type TabItem<K extends string> = { key: K; label: string };

// Abas com sublinhado, a mesma linguagem da tela de Categorias.
export function UnderlineTabs<K extends string>({ items, value, onChange }: { items: TabItem<K>[]; value: K; onChange: (key: K) => void }) {
  return (
    <View style={s.tabs} accessibilityRole="tablist">
      {items.map((item) => {
        const active = item.key === value;
        return (
          <Pressable
            key={item.key}
            onPress={() => onChange(item.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[s.tab, active && s.tabActive]}
          >
            <Text style={[s.tabText, active && s.tabTextActive]} numberOfLines={1}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// Seletor de ativo em texto, sem caixas.
export function TextOptions<K extends string>({ items, value, onChange }: { items: TabItem<K>[]; value: K; onChange: (key: K) => void }) {
  return (
    <View style={s.options}>
      {items.map((item) => {
        const active = item.key === value;
        return (
          <Pressable
            key={item.key}
            onPress={() => onChange(item.key)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Text style={[s.optionText, active && s.optionTextActive]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Disclosure({ label, open, onToggle, children }: { label: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <View>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [s.disclosure, pressed && s.pressed]}
      >
        <Text style={s.disclosureText}>{label}</Text>
        <MaterialCommunityIcons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.gray[500]} />
      </Pressable>
      {open && <View style={s.disclosureBody}>{children}</View>}
    </View>
  );
}

export const s = StyleSheet.create({
  sectionHeader: { marginTop: 36, marginBottom: 6, gap: 2 },
  sectionTitle: { color: colors.white, fontFamily: fonts.semibold, fontSize: 16 },
  sectionNote: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 12, lineHeight: 17 },
  notice: { color: colors.orange[400], fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, marginTop: 4 },

  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 64, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.surface.border },
  rowLeft: { flexShrink: 1, gap: 2 },
  assetRow: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12 },
  assetIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface.raised, borderWidth: 1, borderColor: colors.surface.border },
  rowRight: { alignItems: 'flex-end', gap: 2 },
  rowTitle: { color: colors.white, fontFamily: fonts.semibold, fontSize: 15 },
  rowTitleActive: { color: colors.finances.light },
  rowSub: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 12 },
  rowValue: { color: colors.white, fontFamily: fonts.semibold, fontSize: 16, fontVariant: ['tabular-nums'] },
  rowDelta: { fontFamily: fonts.medium, fontSize: 12, fontVariant: ['tabular-nums'] },

  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.surface.border },
  tab: { flex: 1, height: 38, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: colors.finances.medium },
  tabText: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 13 },
  tabTextActive: { color: colors.white, fontFamily: fonts.semibold },

  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 18 },
  optionText: { color: colors.gray[500], fontFamily: fonts.medium, fontSize: 13 },
  optionTextActive: { color: colors.finances.light, fontFamily: fonts.semibold },

  disclosure: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 48 },
  disclosureText: { color: colors.gray[300], fontFamily: fonts.medium, fontSize: 14 },
  disclosureBody: { gap: 14, paddingBottom: 4 },
  pressed: { opacity: 0.6 },
});
