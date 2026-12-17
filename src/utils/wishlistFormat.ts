// 12.5 -> "12,5%"
export const formatPercent = (value: number) => `${String(Math.round(value * 10) / 10).replace('.', ',')}%`;
