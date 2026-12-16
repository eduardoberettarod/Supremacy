import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import type { ResourceView } from '@/hooks/useCachedResource';
import type { BcbIndicators, CryptoQuote, FxHistory, FxQuotes, IbovData } from '@/services/market/types';
import { CRYPTO_ASSETS } from '@/services/market/cryptoService';
import { FX_CURRENCIES } from '@/services/market/fxService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { cryptoDecimals, formatBRL, formatDateBr, formatDecimal, formatPercent, fxDecimals, isToday } from '@/utils/marketFormat';
import MarketChart, { ChartSeries } from './MarketChart';
import { CRYPTO_ICONS, CURRENCY_ICONS } from './assetIcons';
import { deltaColor, MarketAssetIcon, MarketIconName } from './ui';

type Props = {
  fx: ResourceView<FxQuotes>;
  fxMonth: ResourceView<FxHistory>;
  crypto: ResourceView<CryptoQuote[]>;
  bcb: ResourceView<BcbIndicators>;
  ibov: ResourceView<IbovData>;
};

// Resumo só com o que os dados mostram: contagem de moedas em alta/queda frente ao real.
function realSummary(fx: FxQuotes | null): string | null {
  if (!fx) return null;
  const changes = fx.quotes.map((q) => q.changePercent).filter((v): v is number => v !== null && Math.abs(v) >= 0.005);
  const total = fx.quotes.length;
  if (changes.length === 0) return null;
  const real = changes.filter((v) => v < 0).length; // moeda caiu = real valorizou
  const against = changes.length - real;
  const when = fx.source === 'ecb' ? 'no último dia útil do BCE' : isToday(fx.quotes[0].asOf) ? 'hoje' : 'na última cotação';
  if (against === 0) return `O real valorizou frente às ${changes.length === total ? total : changes.length} moedas ${when}.`;
  if (real === 0) return `O real desvalorizou frente às ${changes.length === total ? total : changes.length} moedas ${when}.`;
  return `O real valorizou frente a ${real} e desvalorizou frente a ${against} das ${changes.length} moedas ${when}.`;
}

type MarketCard = {
  key: string;
  title: string;
  symbol: string;
  value: string;
  detail: string;
  delta: number | null;
  icon: MarketIconName;
  color: string;
};

export default function Overview({ fx, fxMonth, crypto, bcb, ibov }: Props) {
  const { width } = useWindowDimensions();
  const [activeCard, setActiveCard] = useState(0);
  const usd = fx.data?.quotes.find((q) => q.code === 'USD');
  const summary = realSummary(fx.data);
  const fxPerformanceSeries = useMemo<ChartSeries[]>(() => {
    if (!fxMonth.data) return [];
    return FX_CURRENCIES.map((currency) => {
      const points = fxMonth.data?.[currency.code] ?? [];
      const base = points[0]?.v;
      return {
        key: currency.code,
        label: currency.code,
        color: CURRENCY_ICONS[currency.code].color,
        points: base ? points.map((point) => ({ t: point.t, v: ((point.v / base) - 1) * 100 })) : [],
      };
    });
  }, [fxMonth.data]);
  const cryptoById = useMemo(() => new Map((crypto.data ?? []).map((quote) => [quote.id, quote])), [crypto.data]);
  const fxByCode = useMemo(() => new Map((fx.data?.quotes ?? []).map((quote) => [quote.code, quote])), [fx.data]);
  const bitcoin = cryptoById.get('bitcoin');
  const extraCryptoCards = CRYPTO_ASSETS.filter((asset) => asset.id !== 'bitcoin').map((asset): MarketCard => {
    const quote = cryptoById.get(asset.id);
    const icon = CRYPTO_ICONS[asset.id];
    return {
      key: asset.id,
      title: asset.name,
      symbol: `${asset.symbol} · 24 h`,
      value: quote ? formatBRL(quote.price, cryptoDecimals(quote.price)) : '—',
      detail: 'em 24 h',
      delta: quote?.changePercent24h ?? null,
      icon: icon.name,
      color: icon.color,
    };
  });
  const extraCurrencyCards = FX_CURRENCIES.filter((currency) => currency.code !== 'USD').map((currency): MarketCard => {
    const quote = fxByCode.get(currency.code);
    const icon = CURRENCY_ICONS[currency.code];
    return {
      key: currency.code,
      title: currency.name,
      symbol: `${currency.code} / BRL`,
      value: quote ? formatBRL(quote.rate, fxDecimals(quote.rate)) : '—',
      detail: quote?.delayed ? 'no último dia útil' : 'hoje',
      delta: quote?.changePercent ?? null,
      icon: icon.name,
      color: icon.color,
    };
  });
  const cards: MarketCard[] = [
    {
      key: 'bitcoin',
      title: 'Bitcoin',
      symbol: 'BTC · 24 h',
      value: bitcoin ? formatBRL(bitcoin.price, cryptoDecimals(bitcoin.price)) : '—',
      detail: 'em 24 h',
      delta: bitcoin?.changePercent24h ?? null,
      icon: CRYPTO_ICONS.bitcoin.name,
      color: CRYPTO_ICONS.bitcoin.color,
    },
    {
      key: 'selic',
      title: 'Selic',
      symbol: 'Taxa anual',
      value: bcb.data?.selic ? `${formatDecimal(bcb.data.selic.value, 2)}%` : '—',
      detail: bcb.data?.selic ? `Meta · ref. ${formatDateBr(bcb.data.selic.date)}` : 'Meta definida pelo Copom',
      delta: null,
      icon: 'bank',
      color: colors.purple[300],
    },
    {
      key: 'ibovespa',
      title: 'Ibovespa',
      symbol: 'IBOV · pontos',
      value: ibov.data ? formatDecimal(ibov.data.price, 0) : '—',
      detail: 'no dia',
      delta: ibov.data?.changePercent ?? null,
      icon: 'chart-line',
      color: colors.green[400],
    },
    ...extraCryptoCards,
    {
      key: 'cdi',
      title: 'CDI',
      symbol: 'Taxa anual',
      value: bcb.data?.cdi ? `${formatDecimal(bcb.data.cdi.value, 2)}%` : '—',
      detail: bcb.data?.cdi ? `Ref. ${formatDateBr(bcb.data.cdi.date)}` : 'Taxa anualizada',
      delta: null,
      icon: 'chart-box-outline',
      color: colors.blue[300],
    },
    {
      key: 'ipca',
      title: 'IPCA',
      symbol: 'Inflação · 12 meses',
      value: bcb.data?.ipca12m ? `${formatDecimal(bcb.data.ipca12m.value, 2)}%` : '—',
      detail: bcb.data?.ipca12m ? `Acumulado até ${formatDateBr(bcb.data.ipca12m.date)}` : 'Inflação oficial',
      delta: null,
      icon: 'chart-areaspline',
      color: colors.orange[400],
    },
    ...extraCurrencyCards,
  ];
  const cardWidth = Math.min(width * 0.74, 280);
  const cardGap = 12;
  const snapInterval = cardWidth + cardGap;

  return (
    <View style={local.wrap}>
      <Text style={local.label}>Dólar americano</Text>
      <View style={local.valueRow}>
        <Text style={local.value} numberOfLines={1} adjustsFontSizeToFit>{usd ? formatBRL(usd.rate, fxDecimals(usd.rate)) : '—'}</Text>
        {usd && <Text style={[local.change, { color: deltaColor(usd.changePercent) }]}>{formatPercent(usd.changePercent)}</Text>}
      </View>
      {!!summary && <Text style={local.summary}>{summary}</Text>}

      <View style={local.performance}>
        <Text style={local.chartTitle}>Variação das moedas frente ao real · 1 mês</Text>
        <MarketChart
          series={fxPerformanceSeries}
          formatValue={(value) => formatPercent(value, true, 1)}
          height={150}
          loading={fxMonth.loading}
          error={fxMonth.error && !fxMonth.data ? fxMonth.error : null}
        />
        <Text style={local.chartNote}>
          Cada linha parte de 0% no primeiro dia. Acima de 0%, a moeda ganhou valor frente ao real; abaixo, o real ganhou valor frente à moeda. Referências diárias do BCE.
        </Text>
        {fxMonth.stale && <Text style={local.chartNote}>Exibindo dados salvos, possivelmente desatualizados.</Text>}
      </View>

      <View style={local.carouselHeader}>
        <Text style={local.carouselTitle}>Indicadores em destaque</Text>
        <Text style={local.carouselCount}>{activeCard + 1} / {cards.length}</Text>
      </View>
      <ScrollView
        horizontal
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        snapToInterval={snapInterval}
        decelerationRate="fast"
        onMomentumScrollEnd={(event) => {
          const index = Math.round(event.nativeEvent.contentOffset.x / snapInterval);
          setActiveCard(Math.min(index, cards.length - 1));
        }}
        contentContainerStyle={local.carousel}
      >
        {cards.map((card) => (
          <View
            key={card.key}
            style={[local.card, { width: cardWidth, marginRight: cardGap }]}
            accessible
            accessibilityLabel={`${card.title}, ${card.value}. ${card.delta !== null ? formatPercent(card.delta) : card.detail}`}
          >
            <View style={local.cardHeader}>
              <MarketAssetIcon name={card.icon} color={card.color} />
              <View style={local.cardIdentity}>
                <Text style={local.cardTitle} numberOfLines={1}>{card.title}</Text>
                <Text style={local.cardSymbol} numberOfLines={1}>{card.symbol}</Text>
              </View>
            </View>
            <Text style={local.cardValue} numberOfLines={1} adjustsFontSizeToFit>{card.value}</Text>
            <Text
              style={[local.cardDetail, card.delta !== null && { color: deltaColor(card.delta) }]}
              numberOfLines={1}
            >
              {card.delta !== null ? `${formatPercent(card.delta)} · ${card.detail}` : card.detail}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const local = StyleSheet.create({
  wrap: { marginTop: 28 },
  label: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 13 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginTop: 6 },
  value: { flexShrink: 1, color: colors.white, fontFamily: fonts.black, fontSize: 44, fontVariant: ['tabular-nums'] },
  change: { fontFamily: fonts.semibold, fontSize: 15, fontVariant: ['tabular-nums'] },
  summary: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, marginTop: 6 },
  performance: { marginTop: 18, gap: 8 },
  chartTitle: { color: colors.gray[300], fontFamily: fonts.medium, fontSize: 13 },
  chartNote: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 11, lineHeight: 16 },
  carouselHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 10 },
  carouselTitle: { color: colors.gray[300], fontFamily: fonts.medium, fontSize: 13 },
  carouselCount: { color: colors.gray[500], fontFamily: fonts.medium, fontSize: 12 },
  carousel: { paddingRight: 16 },
  card: { minHeight: 190, justifyContent: 'space-between', padding: 14, borderRadius: 18, backgroundColor: colors.surface.card, borderWidth: 1, borderColor: colors.surface.border },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardIdentity: { flex: 1, minWidth: 0, gap: 2 },
  cardTitle: { color: colors.white, fontFamily: fonts.semibold, fontSize: 14 },
  cardSymbol: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 11 },
  cardValue: { color: colors.white, fontFamily: fonts.semibold, fontSize: 24, fontVariant: ['tabular-nums'] },
  cardDetail: { color: colors.gray[500], fontFamily: fonts.medium, fontSize: 11 },
});

