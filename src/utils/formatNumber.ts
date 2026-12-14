// 6240 -> "6.240"
export const formatNumber = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// 750 -> "750 ml" | 1000 -> "1L" | 1250 -> "1,25L"
export const formatVolume = (ml: number) => {
  if (ml < 1000) return `${ml} ml`;
  const liters = Math.round((ml / 1000) * 100) / 100;
  return `${String(liters).replace('.', ',')}L`;
};
