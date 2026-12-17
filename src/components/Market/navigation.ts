import type { useRouter } from 'expo-router';

export type AssetKind = 'crypto' | 'fx';

// Abre a página própria do ativo (gráfico de linha com troca de período).
export function openAsset(router: ReturnType<typeof useRouter>, kind: AssetKind, id: string) {
  router.push({ pathname: '/screens/finances/asset', params: { kind, id } });
}
