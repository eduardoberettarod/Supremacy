import { supabase } from '@/services/supabaseClient';

export type SalaryState = { monthlySalary: number | null }; // null = ainda não cadastrado

// Salário de referência para tetos em %. Não é uma receita nem gera movimentação.
export async function fetchSalary(userId: string): Promise<SalaryState> {
  const { data, error } = await supabase
    .from('financial_profiles')
    .select('monthly_salary')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw new Error(`Falha ao carregar o salário: ${error.message}`);

  const value = (data as { monthly_salary: number | string } | null)?.monthly_salary;
  return { monthlySalary: value === undefined ? null : Number(value) };
}

// O banco recalcula os tetos em porcentagem das categorias (trigger).
export async function saveSalary(userId: string, monthlySalary: number): Promise<void> {
  const { error } = await supabase
    .from('financial_profiles')
    .upsert({ user_id: userId, monthly_salary: monthlySalary }, { onConflict: 'user_id' });
  if (error) throw new Error(`Falha ao salvar o salário: ${error.message}`);
}
