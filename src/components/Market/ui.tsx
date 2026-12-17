import React, { ReactNode } from 'react';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatPercent } from '@/utils/marketFormat';

export const up = colors.dolar;
export const down = colors.red[500];

export type MarketIconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export type MarketIcon = { name: MarketIconName; color: string };

// Padrão do mercado: o símbolo é sempre branco; o círculo leva a cor própria do ativo.
export function MarketAssetIcon({ name, color, size = 40 }: MarketIcon & { size?: number }) {
  return (
    <View style={[s.assetIcon, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}>
      <MaterialCommunityIcons name={name} size={Math.round(size * 0.55)} color={colors.white} />
    </View>
  );
}

type AssetRowProps = {
  icon: MarketIcon;
  title: string;
  subtitle: string;
  value: string;
  delta: number | null;
  label: string;
  onPress: () => void;
};

// Linha de ativo (moeda ou criptomoeda): toque abre a página própria do ativo.
export function AssetRow({ icon, title, subtitle, value, delta, label, onPress }: AssetRowProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [s.row, pressed && s.pressed]}
    >
      <View style={s.assetRow}>
        <MarketAssetIcon {...icon} />
        <View style={s.rowLeft}>
          <Text style={s.rowTitle}>{title}</Text>
          <Text style={s.rowSub} numberOfLines={1}>{subtitle}</Text>
        </View>
      </View>
      <View style={s.rowRight}>
        <Text style={s.rowValue}>{value}</Text>
        <DeltaValue value={delta} />
      </View>
    </Pressable>
  );
}

export function deltaColor(value: number | null | undefined): string {
  if (value === null || value === undefined || Math.abs(value) < 0.005) return colors.gray[400];
  return value > 0 ? up : down;
}

function RoundedTriangle({ direction, color, size }: { direction: 'up' | 'down'; color: string; size: number }) {
  const path = direction === 'up' ? 'M6 1.5L10.5 10H1.5Z' : 'M1.5 2H10.5L6 10.5Z';
  return (
    <Svg width={size} height={size} viewBox="0 0 12 12">
      <Path d={path} fill={color} stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
    </Svg>
  );
}

// Variação com triângulo: para cima quando positiva, para baixo quando negativa.
export function DeltaValue({ value, size = 12, weight = fonts.medium, showDirection = true }: { value: number | null | undefined; size?: number; weight?: string; showDirection?: boolean }) {
  const tint = deltaColor(value);
  const direction = value === null || value === undefined || Math.abs(value) < 0.005 ? null : value > 0 ? 'up' : 'down';
  return (
    <View style={s.delta}>
      {showDirection && direction && <RoundedTriangle direction={direction} size={size - 4} color={tint} />}
      <Text style={{ color: tint, fontFamily: weight, fontSize: size, fontVariant: ['tabular-nums'] }}>
        {value === null || value === undefined ? '—' : formatPercent(showDirection ? Math.abs(value) : value, !showDirection)}
      </Text>
    </View>
  );
}

export function SectionHeader({ title, note }: { title?: string; note?: string }) {
  return (
    <View style={[s.sectionHeader, !title && s.sectionHeaderBare]}>
      {!!title && <Text style={s.sectionTitle} accessibilityRole="header">{title}</Text>}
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
// variant 'filled': a aba ativa muda o fundo inteiro; tone seleciona a cor de destaque.
export function UnderlineTabs<K extends string>({ items, value, onChange, variant = 'underline', tone = 'accent' }: { items: TabItem<K>[]; value: K; onChange: (key: K) => void; variant?: 'underline' | 'filled'; tone?: 'accent' | 'gray' | 'onyx' }) {
  const filled = variant === 'filled';
  return (
    <View style={[s.tabs, filled && s.filledTabs]} accessibilityRole="tablist">
      {items.map((item) => {
        const active = item.key === value;
        return (
          <Pressable
            key={item.key}
            onPress={() => onChange(item.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[
              s.tab,
              filled ? s.filledTab : s.underlineTab,
              !filled && active && s.tabActive,
              filled && active && (tone === 'gray' ? s.filledTabGray : tone === 'onyx' ? s.filledTabOnyx : s.filledTabActive),
            ]}
          >
            <Text style={[s.tabText, active && s.tabTextActive]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>{item.label}</Text>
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
  sectionHeaderBare: { marginTop: 14 },
  sectionTitle: { color: colors.white, fontFamily: fonts.semibold, fontSize: 16 },
  sectionNote: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 12, lineHeight: 17 },
  notice: { color: colors.orange[400], fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, marginTop: 4 },

  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 64, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.surface.border },
  rowLeft: { flexShrink: 1, gap: 2 },
  assetRow: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12 },
  assetIcon: { alignItems: 'center', justifyContent: 'center' },
  delta: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  rowRight: { alignItems: 'flex-end', gap: 2 },
  rowTitle: { color: colors.white, fontFamily: fonts.semibold, fontSize: 15 },
  rowTitleActive: { color: colors.finances.light },
  rowSub: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 12 },
  rowValue: { color: colors.white, fontFamily: fonts.medium, fontSize: 16, fontVariant: ['tabular-nums'] },
  rowDelta: { fontFamily: fonts.medium, fontSize: 12, fontVariant: ['tabular-nums'] },

  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.surface.border },
  tab: { height: 38, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  underlineTab: { flex: 1 },
  tabActive: { borderBottomColor: colors.finances.medium },
  filledTabs: { gap: 6, borderBottomWidth: 0 },
  filledTab: { flexGrow: 1, flexShrink: 1, height: 36, paddingHorizontal: 12, borderBottomWidth: 0, borderRadius: 18, backgroundColor: colors.black },
  filledTabActive: { backgroundColor: colors.black },
  filledTabGray: { backgroundColor: colors.gray[600] },
  filledTabOnyx: { backgroundColor: colors.onyx },
  tabText: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 13 },
  tabTextActive: { color: colors.white, fontFamily: fonts.semibold },

  disclosure: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 48 },
  disclosureText: { color: colors.gray[300], fontFamily: fonts.medium, fontSize: 14 },
  disclosureBody: { gap: 14, paddingBottom: 4 },
  pressed: { opacity: 0.6 },
});
