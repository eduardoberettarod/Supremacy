import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { dialog } from '@/components/Dialog';
import FinanceScreenHeader from '@/components/FinanceScreenHeader';
import ExpenseForm from '@/components/Recurring/ExpenseForm';
import Scroll from '@/components/Scroll';
import { StateView } from '@/components/Wishlist/ui';
import { useRecurringExpenses } from '@/hooks/useRecurringExpenses';

const warnImage = () =>
  dialog.alert('Imagem não salva', 'A despesa foi salva, mas a imagem não. Tente adicioná-la em "Editar".');

// Sem id: cadastro. Com id: edição.
export default function RecurringFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { expenses, loaded, loading, error, create, update, reload } = useRecurringExpenses();
  const expense = expenses.find((current) => current.id === id);

  return (
    <Scroll moduleGradient="finances">
      <FinanceScreenHeader title={id ? 'Editar despesa' : 'Nova despesa recorrente'} />
      {id && !expense ? (
        <StateView
          loading={!loaded && loading}
          message={error ?? 'Despesa não encontrada.'}
          action={error ? 'Tentar novamente' : 'Voltar'}
          onAction={error ? reload : router.back}
        />
      ) : (
        <ExpenseForm
          key={expense?.id ?? 'new'}
          initial={expense}
          onSubmit={async (input, image) => {
            if (expense) {
              const result = await update(expense, input, image);
              if (result.imageFailed) warnImage();
              router.back();
              return;
            }
            const result = await create(input, image === 'keep' || image === 'remove' ? null : image.uri);
            if (result.imageFailed) warnImage();
            // replace: voltar do detalhe leva à lista, não ao formulário
            router.replace({ pathname: '/screens/finances/recurring/[id]', params: { id: result.expense.id } });
          }}
        />
      )}
    </Scroll>
  );
}
