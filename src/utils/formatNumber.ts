// 6240 -> "6.240"
export const formatNumber = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// 750 -> "750 ml" | 1000 -> "1L" | 1250 -> "1,25L"
export const formatVolume = (ml: number) => {
  if (ml < 1000) return `${ml} ml`;
  const liters = Math.round((ml / 1000) * 100) / 100;
  return `${String(liters).replace('.', ',')}L`;
};


// 750 -> { value: "750", unit: "ml" } | 1250 -> { value: "1,25", unit: "L" }
export const splitVolume = (ml: number) => {
  if (ml < 1000) return { value: String(ml), unit: 'ml' };
  const liters = Math.round((ml / 1000) * 100) / 100;
  return { value: String(liters).replace('.', ','), unit: 'L' };
};
