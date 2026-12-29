import React, { useEffect, useSyncExternalStore } from 'react';
import { BackHandler, Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInUp, FadeOut, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

type DialogButton = { text: string; style?: 'default' | 'cancel' | 'destructive'; order?: number; onPress?: () => void };
type DialogItem = { id: number; title: string; message?: string; buttons: DialogButton[] };
type ToastType = 'success' | 'delete' | 'error';
type ToastItem = { id: number; text: string; type: ToastType; detail?: string };

const TOASTS = {
  success: { icon: 'check-circle-outline', color: colors.health.medium, background: 'rgba(16, 185, 129, 0.14)', duration: 2500 },
  delete: { icon: 'trash-can-outline', color: colors.red[300], background: 'rgba(255, 158, 158, 0.12)', duration: 2500 },
  // erro fica mais tempo na tela para dar tempo de ler o motivo
  error: { icon: 'alert-circle-outline', color: colors.orange[400], background: 'rgba(245, 158, 11, 0.14)', duration: 4500 },
} as const;

// fila fora do React: permite abrir o modal de telas, hooks e callbacks
let queue: DialogItem[] = [];
let nextId = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const current = () => queue[0];

let notice: ToastItem | undefined;
let timer: ReturnType<typeof setTimeout>;
const currentNotice = () => notice;

export const dialog = {
  // há um modal aberto ou um erro visível
  pending: () => queue.length > 0 || notice?.type === 'error',
  // aviso curto no topo: não interrompe e some sozinho
  toast(text: string, type: ToastType = 'success', detail?: string) {
    clearTimeout(timer);
    notice = { id: nextId++, text, type, detail };
    emit();
    timer = setTimeout(() => {
      notice = undefined;
      emit();
    }, TOASTS[type].duration);
  },
  alert(title: string, message?: string, buttons?: DialogButton[]) {
    Keyboard.dismiss();
    queue = [...queue, { id: nextId++, title, message, buttons: buttons?.length ? buttons : [{ text: 'OK' }] }];
    emit();
  },
};

function press(item: DialogItem, button?: DialogButton) {
  // ignora toques repetidos enquanto o modal está saindo
  if (queue[0] !== item) return;
  queue = queue.slice(1);
  emit();
  button?.onPress?.();
}

// toque fora / voltar do Android: equivale a "cancelar" (ou "OK" quando é só um aviso)
function dismiss(item: DialogItem) {
  const button = item.buttons.find((b) => b.style === 'cancel') ?? (item.buttons.length === 1 ? item.buttons[0] : undefined);
  if (button) press(item, button);
}

export function DialogHost() {
  const item = useSyncExternalStore(subscribe, current, current);
  const toast = useSyncExternalStore(subscribe, currentNotice, currentNotice);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!item) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      dismiss(item);
      return true;
    });
    return () => subscription.remove();
  }, [item]);

  // três opções ficam empilhadas, com "cancelar" por último; até duas, lado a lado à direita
  const stacked = !!item && item.buttons.length > 2;
  const buttons = [...(item?.buttons ?? [])].sort((a, b) => {
    if (a.order !== undefined || b.order !== undefined) {
      return (a.order ?? 0) - (b.order ?? 0);
    }
    const diff = Number(a.style === 'cancel') - Number(b.style === 'cancel');
    return stacked ? diff : -diff;
  });

  return (
    <>
      {toast && (
        <Animated.View
          key={toast.id}
          entering={FadeInUp.duration(220)}
          exiting={FadeOutUp.duration(160)}
          pointerEvents="none"
          style={[styles.toastLayer, { top: insets.top + 12 }]}
        >
          <View style={styles.toast} accessible accessibilityLiveRegion="polite">
            <View style={[styles.toastIcon, { backgroundColor: TOASTS[toast.type].background }]}>
              <MaterialCommunityIcons name={TOASTS[toast.type].icon} size={20} color={TOASTS[toast.type].color} />
            </View>
            <View style={styles.toastContent}>
              <Text style={styles.toastText}>{toast.text}</Text>
              {!!toast.detail && (
                <Text style={styles.toastDetail} numberOfLines={3}>{toast.detail}</Text>
              )}
            </View>
          </View>
        </Animated.View>
      )}
      {item && (
        <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(120)} style={styles.layer}>
          <Pressable style={styles.backdrop} onPress={() => dismiss(item)} accessible={false} />
          <View style={[styles.card, { marginVertical: insets.top + 24 }]} accessibilityViewIsModal>
            <Text style={styles.title} accessibilityRole="header">{item.title}</Text>
            {!!item.message && (
              <ScrollView style={styles.scroll}>
                <Text style={styles.message}>{item.message}</Text>
              </ScrollView>
            )}
            <View style={stacked ? styles.column : styles.row}>
              {buttons.map((button) => (
                <Pressable
                  key={button.text}
                  onPress={() => press(item, button)}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.button, pressed && styles.pressed]}
                >
                  <Text
                    style={[
                      styles.buttonText,
                      button.style === 'cancel' && styles.cancelText,
                      button.style === 'destructive' && styles.dangerText,
                    ]}
                  >
                    {button.text}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </Animated.View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFillObject, zIndex: 2000, elevation: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0, 0, 0, 0.65)' },
  card: { width: '100%', maxWidth: 360, flexShrink: 1, paddingTop: 20, paddingHorizontal: 20, paddingBottom: 8, borderRadius: 20, backgroundColor: colors.surface.raised },
  title: { fontFamily: fonts.semibold, fontSize: 16, color: colors.white },
  scroll: { flexGrow: 0, flexShrink: 1, marginTop: 8 },
  message: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.gray[400] },
  row: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 12 },
  column: { alignItems: 'flex-end', marginTop: 12 },
  button: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  buttonText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.white },
  cancelText: { fontFamily: fonts.medium, color: colors.gray[400] },
  dangerText: { color: colors.red[400] },
  pressed: { opacity: 0.6 },
  toastLayer: { position: 'absolute', left: 16, right: 16, alignItems: 'center', zIndex: 1999, elevation: 19 },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 10, maxWidth: 360, paddingVertical: 10, paddingLeft: 10, paddingRight: 18, borderRadius: 16, borderWidth: 1, borderColor: colors.surface.borderStrong, backgroundColor: colors.surface.raised },
  toastIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  toastContent: { flexShrink: 1, gap: 2 },
  toastText: { fontFamily: fonts.medium, fontSize: 14, color: colors.white },
  toastDetail: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.gray[400] },
});
