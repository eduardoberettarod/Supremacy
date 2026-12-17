import React from 'react';
import { Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import FinanceScreenHeader from '@/components/FinanceScreenHeader';
import Scroll from '@/components/Scroll';
import WishForm from '@/components/Wishlist/WishForm';
import { StateView } from '@/components/Wishlist/ui';
import { useWishlist } from '@/hooks/useWishlist';

// Sem id: cadastro. Com id: edição.
export default function WishFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { items, loaded, loading, error, create, update, reload } = useWishlist();
  const item = items.find((current) => current.id === id);
  const warnImage = () =>
    Alert.alert('Imagem não salva', 'O desejo foi salvo, mas a imagem não. Tente adicioná-la em "Editar desejo".');

  return (
    <Scroll>
      <FinanceScreenHeader title={id ? 'Editar desejo' : 'Novo desejo'} />
      {id && !item ? (
        <StateView
          loading={!loaded && loading}
          message={error ?? 'Desejo não encontrado.'}
          action={error ? 'Tentar novamente' : 'Voltar'}
          onAction={error ? reload : router.back}
        />
      ) : (
        <WishForm
          key={item?.id ?? 'new'}
          initial={item}
          categories={items.map((current) => current.category)}
          onSubmit={async (input, reschedule, image) => {
            const result = item
              ? await update(item.id, input, reschedule, image)
              : await create(input, image);
            if (result.imageFailed) warnImage();
            router.back();
          }}
        />
      )}
    </Scroll>
  );
}
