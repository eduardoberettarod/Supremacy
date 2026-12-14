export function calculateBmi(weightKg: number | null, heightCm: number | null): number | null {
  if (!weightKg || !heightCm) return null;
  const heightM = heightCm / 100;
  return weightKg / (heightM * heightM);
}

// Faixas da OMS para adultos.
export function bmiCategory(bmi: number) {
  if (bmi < 18.5) return 'Abaixo do peso';
  if (bmi < 25) return 'Peso normal';
  if (bmi < 30) return 'Sobrepeso';
  return 'Obesidade';
}

export const formatDecimal = (value: number, digits: number) => value.toFixed(digits).replace('.', ',');

// '' -> null (vazio) | '72,5' -> 72.5 | texto inválido -> undefined
export function parseMeasure(text: string): number | null | undefined {
  const raw = text.trim();
  if (!raw) return null;
  if (!/^\d{1,3}([.,]\d{1,2})?$/.test(raw)) return undefined;
  return Number(raw.replace(',', '.'));
}
