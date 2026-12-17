import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';

import type { ResourceView } from '@/hooks/useCachedResource';
import type { BcbIndicators, CryptoQuote, FxHistory, FxQuotes, IbovData } from '@/services/market/types';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { cryptoDecimals, formatBRL, formatDateBr, formatDecimal, fxDecimals } from '@/utils/marketFormat';
import MarketChart, { ChartSeries } from './MarketChart';
import { CRYPTO_ICONS, INDICATOR_ICONS } from './assetIcons';
import { openAsset } from './navigation';
import { DeltaValue, MarketAssetIcon, MarketIcon } from './ui';

type Props = {
  fx: ResourceView<FxQuotes>;
  fxMonth: ResourceView<FxHistory>;
  crypto: ResourceView<CryptoQuote[]>;
  bcb: ResourceView<BcbIndicators>;
  ibov: ResourceView<IbovData>;
};

type MarketCard = {
  key: string;
  title: string;
  caption: string;
  value: string;
  delta: number | null;
  detail: string;
  icon: MarketIcon;
  onPress?: () => void;
};

export default function Overview({ fx, fxMonth, crypto, bcb, ibov }: Props) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const usd = fx.data?.quotes.find((q) => q.code === 'USD');

  // Um único gráfico, de uma única linha: o dólar nos últimos 30 dias.
  const usdPoints = fxMonth.data?.USD ?? [];
  const series = useMemo<ChartSeries[]>(
    () => [{ key: 'USD', label: 'Dólar', color: colors.finances.light, points: usdPoints }],
    [usdPoints],
  );
  const monthChange = useMemo(() => {
    const first = usdPoints[0]?.v;
    const last = usdPoints[usdPoints.length - 1]?.v;
    return first && last ? (last / first - 1) * 100 : null;
  }, [usdPoints]);

  const bitcoin = crypto.data?.find((quote) => quote.id === 'bitcoin');
  const cards: MarketCard[] = [
    {
      key: 'bitcoin',
      title: 'Bitcoin',
      caption: 'BTC',
      value: bitcoin ? formatBRL(bitcoin.price, cryptoDecimals(bitcoin.price)) : '—',
      delta: bitcoin?.changePercent24h ?? null,
      detail: '24 h',
      icon: CRYPTO_ICONS.bitcoin,
      onPress: () => openAsset(router, 'crypto', 'bitcoin'),
    },
    {
      key: 'ibovespa',
      title: 'Ibovespa',
      caption: 'Pontos',
      value: ibov.data ? formatDecimal(ibov.data.price, 0) : '—',
      delta: ibov.data?.changePercent ?? null,
      detail: 'no dia',
      icon: INDICATOR_ICONS.ibovespa,
    },
    {
      key: 'selic',
      title: 'Selic',
      caption: 'Ao ano',
      value: bcb.data?.selic ? `${formatDecimal(bcb.data.selic.value, 2)}%` : '—',
      delta: null,
      detail: bcb.data?.selic ? `Ref. ${formatDateBr(bcb.data.selic.date)}` : 'Meta do Copom',
      icon: INDICATOR_ICONS.selic,
    },
    {
      key: 'cdi',
      title: 'CDI',
      caption: 'Ao ano',
      value: bcb.data?.cdi ? `${formatDecimal(bcb.data.cdi.value, 2)}%` : '—',
      delta: null,
      detail: bcb.data?.cdi ? `Ref. ${formatDateBr(bcb.data.cdi.date)}` : 'Taxa anualizada',
      icon: INDICATOR_ICONS.cdi,
    },
    {
      key: 'ipca',
      title: 'IPCA',
      caption: '12 meses',
      value: bcb.data?.ipca12m ? `${formatDecimal(bcb.data.ipca12m.value, 2)}%` : '—',
      delta: null,
      detail: 'Inflação oficial',
      icon: INDICATOR_ICONS.ipca,
    },
  ];
  const cardWidth = Math.min(width * 0.58, 200);
  const cardGap = 12;

  return (
    <View style={local.wrap}>
      <Pressable
        onPress={() => openAsset(router, 'fx', 'USD')}
        accessibilityRole="button"
        accessibilityLabel={usd ? `Dólar, ${formatBRL(usd.rate, fxDecimals(usd.rate))}. Abrir página do dólar.` : 'Dólar. Abrir página do dólar.'}
        style={({ pressed }) => pressed && local.pressed}
      >
        <Text style={local.label}>Dólar hoje</Text>
        <View style={local.valueRow}>
          <Text style={local.value} numberOfLines={1} adjustsFontSizeToFit>
            {usd ? formatBRL(usd.rate, fxDecimals(usd.rate)).replace('R$ ', 'R$\u2009') : '—'}
          </Text>
          {usd && <DeltaValue value={usd.changePercent} size={15} showDirection={false} />}
        </View>
      </Pressable>

      <View style={local.chartBlock}>
        <View style={local.chartCaption}>
          <Text style={local.captionText}>Últimos 30 dias</Text>
          {monthChange !== null && <DeltaValue value={monthChange} />}
        </View>
        <MarketChart
          series={series}
          compact
          height={180}
          axisInset={16}
          formatValue={(value) => formatBRL(value, fxDecimals(value))}
          loading={fxMonth.loading}
          error={fxMonth.error && !fxMonth.data ? fxMonth.error : null}
        />
        {fxMonth.stale && <Text style={local.note}>Dados salvos, possivelmente desatualizados.</Text>}
      </View>

      <Text style={local.carouselTitle}>Em destaque</Text>
      <ScrollView
        horizontal
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        snapToInterval={cardWidth + cardGap}
        decelerationRate="fast"
        contentContainerStyle={local.carousel}
      >
        {cards.map((card) => (
          <Pressable
            key={card.key}
            disabled={!card.onPress}
            onPress={card.onPress}
            accessibilityRole={card.onPress ? 'button' : 'text'}
            accessibilityLabel={`${card.title}, ${card.value}. ${card.delta !== null ? `${card.delta > 0 ? 'alta' : card.delta < 0 ? 'queda' : 'estável'} de ${formatDecimal(Math.abs(card.delta), 2)}%, ${card.detail}` : card.detail}`}
            style={({ pressed }) => [local.card, { width: cardWidth, marginRight: cardGap }, pressed && local.pressed]}
          >
            <View style={local.cardHeader}>
              <MarketAssetIcon {...card.icon} size={36} />
              <View style={local.cardIdentity}>
                <Text style={local.cardTitle} numberOfLines={1}>{card.title}</Text>
                <Text style={local.cardCaption} numberOfLines={1}>{card.caption}</Text>
              </View>
            </View>
            <View style={local.cardBottom}>
              <Text style={local.cardValue} numberOfLines={1} adjustsFontSizeToFit>{card.value}</Text>
              {card.delta !== null ? (
                <View style={local.cardDeltaRow}>
                  <DeltaValue value={card.delta} size={11} />
                  <Text style={local.cardDetail} numberOfLines={1}>· {card.detail}</Text>
                </View>
              ) : (
                <Text style={local.cardDetail} numberOfLines={1}>{card.detail}</Text>
              )}
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const local = StyleSheet.create({
  wrap: { marginTop: 28 },
  pressed: { opacity: 0.6 },
  label: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 13 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginTop: 6 },
  value: { flexShrink: 1, color: colors.white, fontFamily: fonts.semibold, fontSize: 44, fontVariant: ['tabular-nums'] },
  chartBlock: { marginTop: 20, marginHorizontal: -16, gap: 8 },
  chartCaption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  captionText: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 12 },
  note: { paddingHorizontal: 16, color: colors.gray[500], fontFamily: fonts.regular, fontSize: 11 },
  carouselTitle: { marginTop: 28, marginBottom: 10, color: colors.gray[300], fontFamily: fonts.medium, fontSize: 13 },
  carousel: { paddingRight: 16 },
  card: { minHeight: 160, justifyContent: 'space-between', padding: 14, borderRadius: 18, backgroundColor: colors.surface.card, borderWidth: 1, borderColor: colors.surface.border },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardIdentity: { flex: 1, minWidth: 0, gap: 1 },
  cardTitle: { color: colors.white, fontFamily: fonts.semibold, fontSize: 14 },
  cardCaption: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 11 },
  cardBottom: { gap: 2 },
  cardValue: { color: colors.white, fontFamily: fonts.medium, fontSize: 17, letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
  cardDeltaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardDetail: { color: colors.gray[500], fontFamily: fonts.medium, fontSize: 11 },
});
