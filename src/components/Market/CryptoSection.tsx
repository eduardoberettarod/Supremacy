import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { RefreshSignal, ResourceView } from '@/hooks/useCachedResource';
import { useCryptoHistory } from '@/hooks/useMarketData';
import { CRYPTO_ASSETS } from '@/services/market/cryptoService';
import type { CryptoPeriod, CryptoQuote } from '@/services/market/types';
import { colors } from '@/theme/colors';
import { cryptoDecimals, formatBRL, formatCompactBRL, formatPercent, formatSignedBRL, formatUpdated } from '@/utils/marketFormat';
import MarketChart from './MarketChart';
import { CRYPTO_ICONS } from './assetIcons';
import { Disclosure, MarketAssetIcon, Notice, SectionHeader, UnderlineTabs, deltaColor, s } from './ui';

const PERIODS: { key: CryptoPeriod; label: string }[] = [
  { key: '1d', label: '1D' },
  { key: '1w', label: '1S' },
  { key: '1m', label: '1M' },
  { key: '3m', label: '3M' },
  { key: '6m', label: '6M' },
  { key: '1y', label: '1A' },
];

export default function CryptoSection({ quotes, refresh }: { quotes: ResourceView<CryptoQuote[]>; refresh: RefreshSignal }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(CRYPTO_ASSETS[0].id);
  const [period, setPeriod] = useState<CryptoPeriod>('1w');
  const history = useCryptoHistory(open ? selected : null, period, refresh);

  const byId = useMemo(() => new Map((quotes.data ?? []).map((quote) => [quote.id, quote])), [quotes.data]);
  const newest = quotes.data?.reduce((max, quote) => Math.max(max, quote.asOf), 0);
  const note = newest ? `Preços em reais, variação em 24 horas. Atualizado ${formatUpdated(newest)}.` : 'Preços em reais, variação em 24 horas.';
  const selectedAsset = CRYPTO_ASSETS.find((asset) => asset.id === selected) ?? CRYPTO_ASSETS[0];
  const selectedPrice = byId.get(selected)?.price ?? 1;

  return (
    <View>
      <SectionHeader title="Criptomoedas" note={note} />
      {quotes.error && !quotes.data && <Notice text={`Criptomoedas indisponíveis: ${quotes.error}`} />}
      {quotes.stale && <Notice text="Mostrando os últimos preços salvos. Não estão atualizados." />}

      {CRYPTO_ASSETS.map((asset) => {
        const quote = byId.get(asset.id);
        const active = open && selected === asset.id;
        const decimals = quote ? cryptoDecimals(quote.price) : 2;
        return (
          <Pressable
            key={asset.id}
            onPress={() => {
              setSelected(asset.id);
              setOpen(true);
            }}
            accessibilityRole="button"
            accessibilityLabel={
              quote
                ? `${asset.name}, ${formatBRL(quote.price, decimals)}, variação em 24 horas ${formatPercent(quote.changePercent24h)}. Ver evolução.`
                : `${asset.name}, cotação indisponível`
            }
            style={({ pressed }) => [s.row, pressed && s.pressed]}
          >
            <View style={s.assetRow}>
              <MarketAssetIcon {...CRYPTO_ICONS[asset.id]} />
              <View style={s.rowLeft}>
                <Text style={[s.rowTitle, active && s.rowTitleActive]}>{asset.symbol}</Text>
                <Text style={s.rowSub} numberOfLines={1}>
                  {asset.name}
                  {quote?.marketCap ? ` · cap. ${formatCompactBRL(quote.marketCap)}` : ''}
                </Text>
              </View>
            </View>
            <View style={s.rowRight}>
              <Text style={s.rowValue}>{quote ? formatBRL(quote.price, decimals) : '—'}</Text>
              <Text style={[s.rowDelta, { color: deltaColor(quote?.changePercent24h) }]}>
                {quote ? formatPercent(quote.changePercent24h) : '—'}
                {quote && quote.changeAbs24h !== null ? ` · ${formatSignedBRL(quote.changeAbs24h, decimals)}` : ''}
              </Text>
            </View>
          </Pressable>
        );
      })}

      <Disclosure label="Evolução do preço" open={open} onToggle={() => setOpen((value) => !value)}>
        <Text style={s.sectionNote}>{selectedAsset.name} em reais</Text>
        <UnderlineTabs items={PERIODS} value={period} onChange={setPeriod} />
        <MarketChart
          series={[{ key: selected, label: selectedAsset.symbol, color: colors.finances.light, points: history.data ?? [] }]}
          loading={history.loading}
          error={history.error && !history.data ? history.error : null}
          formatValue={(v) => formatBRL(v, cryptoDecimals(selectedPrice))}
          showRange
        />
        {history.stale && <Notice text="Gráfico salvo anteriormente. Não está atualizado." />}
      </Disclosure>
    </View>
  );
}
