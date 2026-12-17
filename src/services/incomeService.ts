import { nameKey } from '@/constants/categoryOptions';
import { fetchSalary } from '@/services/salaryService';
import { supabase } from '@/services/supabaseClient';
import { computeMonthlyIncome, incomeRange } from '@/utils/monthlyIncome';

export type IncomeState = { monthlyIncome: number | null };

export async function fetchMonthlyIncome(userId: string): Promise<IncomeState> {
  const { start, today } = incomeRange();
  const [{ monthlySalary }, transactions, categories] = await Promise.all([
    fetchSalary(userId),
    supabase
      .from('financial_transactions')
      .select('amount,transaction_date,category_id')
      .eq('user_id', userId)
      .eq('transaction_type', 'income')
      .eq('status', 'completed')
      .gte('transaction_date', start)
      .lte('transaction_date', today),
    supabase.from('financial_categories').select('id,name').eq('user_id', userId).eq('category_type', 'income'),
  ]);
  const error = transactions.error ?? categories.error;
  if (error) throw new Error(`Falha ao carregar a renda: ${error.message}`);

  const salaryIds = new Set(
    (categories.data ?? []).filter((row) => nameKey(row.name) === 'salario').map((row) => row.id),
  );
  const entries = (transactions.data ?? []).map((row) => ({
    amount: Number(row.amount),
    date: String(row.transaction_date),
    isSalary: salaryIds.has(row.category_id),
  }));
  return { monthlyIncome: computeMonthlyIncome(monthlySalary, entries) };
}
