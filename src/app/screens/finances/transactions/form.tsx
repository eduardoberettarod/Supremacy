import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import FinanceScreenHeader from '@/components/FinanceScreenHeader';
import Scroll from '@/components/Scroll';
import TransactionForm from '@/components/Transactions/TransactionForm';
import { StateView } from '@/components/Wishlist/ui';
import { useTransactions } from '@/hooks/useTransactions';

// Sem id: nova movimentação. Com id: edição (só movimentações manuais).
export default function TransactionFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { transactions, loaded, loading, error, create, update, reload } = useTransactions();
  const transaction = transactions.find((current) => current.id === id);

  return (
    <Scroll moduleGradient="finances">
      <FinanceScreenHeader title={id ? 'Editar movimentação' : 'Nova movimentação'} />
      {id && (!transaction || transaction.origin !== 'manual') ? (
        <StateView
          loading={!loaded && loading}
          message={
            error ??
            (transaction
              ? 'Esta movimentação foi gerada automaticamente e não pode ser editada aqui.'
              : 'Movimentação não encontrada.')
          }
          action={error ? 'Tentar novamente' : 'Voltar'}
          onAction={error ? reload : router.back}
        />
      ) : (
        <TransactionForm
          key={transaction?.id ?? 'new'}
          initial={transaction}
          onSubmit={async (input) => {
            if (transaction) {
              await update(transaction, input);
              router.back();
              return;
            }
            const created = await create(input);
            // replace: voltar do detalhe leva à lista, não ao formulário
            router.replace({ pathname: '/screens/finances/transactions/[id]', params: { id: created.id } });
          }}
        />
      )}
    </Scroll>
  );
}
