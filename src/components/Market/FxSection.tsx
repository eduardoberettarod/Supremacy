import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import type { ResourceView } from '@/hooks/useCachedResource';
import { FX_CURRENCIES } from '@/services/market/fxService';
import type { FxCode, FxQuotes } from '@/services/market/types';
import { formatBRL, formatDateBr, formatPercent, formatUpdated, fxDecimals } from '@/utils/marketFormat';
import { CURRENCY_ICONS } from './assetIcons';
import { openAsset } from './navigation';
import { AssetRow, Notice, SectionHeader } from './ui';

export default function FxSection({ quotes }: { quotes: ResourceView<FxQuotes> }) {
  const router = useRouter();
  const byCode = useMemo(() => {
    const map = new Map<FxCode, FxQuotes['quotes'][number]>();
    quotes.data?.quotes.forEach((quote) => map.set(quote.code, quote));
    return map;
  }, [quotes.data]);

  const anyQuote = quotes.data?.quotes[0];
  const note = !anyQuote
    ? 'Valor de 1 unidade da moeda em reais'
    : quotes.data?.source === 'ecb'
      ? `Referência do BCE de ${formatDateBr(anyQuote.asOf)} · não é tempo real`
      : `Variação no dia · atualizado ${formatUpdated(anyQuote.asOf)}`;

  return (
    <View>
      <SectionHeader title="Câmbio" note={note} />
      {quotes.error && !quotes.data && <Notice text={`Câmbio indisponível: ${quotes.error}`} />}
      {quotes.stale && <Notice text="Mostrando as últimas cotações salvas. Não estão atualizadas." />}

      {FX_CURRENCIES.map((currency) => {
        const quote = byCode.get(currency.code);
        const decimals = quote ? fxDecimals(quote.rate) : 4;
        return (
          <AssetRow
            key={currency.code}
            icon={CURRENCY_ICONS[currency.code]}
            title={currency.code}
            subtitle={currency.name}
            value={quote ? formatBRL(quote.rate, decimals) : '—'}
            delta={quote?.changePercent ?? null}
            label={
              quote
                ? `${currency.name}, 1 ${currency.code} igual a ${formatBRL(quote.rate, decimals)}, variação ${formatPercent(quote.changePercent)}. Abrir página da moeda.`
                : `${currency.name}, cotação indisponível. Abrir página da moeda.`
            }
            onPress={() => openAsset(router, 'fx', currency.code)}
          />
        );
      })}
    </View>
  );
}
