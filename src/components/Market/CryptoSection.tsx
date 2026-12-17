import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import type { ResourceView } from '@/hooks/useCachedResource';
import { CRYPTO_ASSETS } from '@/services/market/cryptoService';
import type { CryptoQuote } from '@/services/market/types';
import { cryptoDecimals, formatBRL, formatPercent, formatUpdated } from '@/utils/marketFormat';
import { CRYPTO_ICONS } from './assetIcons';
import { openAsset } from './navigation';
import { AssetRow, Notice, SectionHeader } from './ui';

export default function CryptoSection({ quotes }: { quotes: ResourceView<CryptoQuote[]> }) {
  const router = useRouter();
  const byId = useMemo(() => new Map((quotes.data ?? []).map((quote) => [quote.id, quote])), [quotes.data]);
  const newest = quotes.data?.reduce((max, quote) => Math.max(max, quote.asOf), 0);
  const note = newest ? `Variação em 24 h · atualizado ${formatUpdated(newest)}` : 'Variação em 24 h';

  return (
    <View>
      <SectionHeader note={note} />
      {quotes.error && !quotes.data && <Notice text={`Criptomoedas indisponíveis: ${quotes.error}`} />}
      {quotes.stale && <Notice text="Mostrando os últimos preços salvos. Não estão atualizados." />}

      {CRYPTO_ASSETS.map((asset) => {
        const quote = byId.get(asset.id);
        const decimals = quote ? cryptoDecimals(quote.price) : 2;
        return (
          <AssetRow
            key={asset.id}
            icon={CRYPTO_ICONS[asset.id]}
            title={asset.symbol}
            subtitle={asset.name}
            value={quote ? formatBRL(quote.price, decimals) : '—'}
            delta={quote?.changePercent24h ?? null}
            label={
              quote
                ? `${asset.name}, ${formatBRL(quote.price, decimals)}, variação em 24 horas ${formatPercent(quote.changePercent24h)}. Abrir página do ativo.`
                : `${asset.name}, cotação indisponível. Abrir página do ativo.`
            }
            onPress={() => openAsset(router, 'crypto', asset.id)}
          />
        );
      })}
    </View>
  );
}
