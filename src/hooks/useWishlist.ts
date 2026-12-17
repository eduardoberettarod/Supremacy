import { useCallback } from 'react';

import { useAuth } from '@/contexts/AuthContext';
import { createUserResource } from '@/hooks/createUserResource';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { deleteWishlistImage, saveWishlistImage } from '@/services/wishlistImageStorage';
import * as service from '@/services/wishlistService';
import type { WishlistInput, WishlistItem } from '@/services/wishlistService';

// Cache compartilhado: painel, lista e detalhe atualizam juntos.
const resource = createUserResource<WishlistItem[]>(service.fetchWishlist, 30_000);
const EMPTY: WishlistItem[] = [];

export function useWishlist() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const state = resource.useResource(userId);

  const refresh = useCallback(
    (force: boolean) => {
      if (userId) void resource.load(userId, force);
    },
    [userId],
  );
  useRefreshOnFocus(refresh);

  const requireUser = useCallback(() => {
    if (!userId) throw new Error('Sessão expirada. Entre novamente.');
    return userId;
  }, [userId]);

  const put = useCallback(
    async (item: WishlistItem) => {
      if (!resource.get(userId).data) await resource.load(userId, true);
      const current = resource.get(userId);
      resource.mutate(userId, (previous) => {
        const list = previous ?? [];
        return list.some((current) => current.id === item.id)
          ? list.map((current) => (current.id === item.id ? item : current))
          : [item, ...list];
      });
      if (!current.data && current.error) void resource.load(userId, true);
    },
    [userId],
  );

  // A imagem é local: se falhar, o desejo já salvo no banco continua válido.
  const attachImage = (item: WishlistItem, sourceUri: string | null) => {
    if (!sourceUri) return { item, imageFailed: false };
    try {
      return { item: { ...item, imageUri: saveWishlistImage(userId, item.id, sourceUri) }, imageFailed: false };
    } catch {
      return { item, imageFailed: true };
    }
  };

  const create = async (input: WishlistInput, imageSource: string | null) => {
    const result = attachImage(await service.createWish(requireUser(), input), imageSource);
    await put(result.item);
    return result;
  };

  const update = async (id: string, input: WishlistInput, reschedule: boolean, imageSource: string | null) => {
    const result = attachImage(await service.updateWish(requireUser(), id, input, reschedule), imageSource);
    await put(result.item);
    return result;
  };

  const updateSaved = async (id: string, saved: number) => put(await service.updateSaved(requireUser(), id, saved));
  const purchase = async (item: WishlistItem, input: service.PurchaseInput) =>
    put(await service.markPurchased(requireUser(), item, input));

  const remove = async (id: string) => {
    await service.deleteWish(requireUser(), id);
    try {
      deleteWishlistImage(userId, id);
    } catch {
      // arquivo órfão no aparelho não impede a exclusão
    }
    resource.mutate(userId, (previous) => (previous ?? []).filter((item) => item.id !== id));
  };

  const reload = useCallback(() => resource.load(userId, true), [userId]);

  return {
    items: state.data ?? EMPTY,
    loaded: state.data !== null,
    loading: state.loading,
    error: state.error,
    create,
    update,
    updateSaved,
    purchase,
    remove,
    reload,
  };
}
