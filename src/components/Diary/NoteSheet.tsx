import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { dialog } from '@/components/Dialog';
import { useAuth } from '@/contexts/AuthContext';
import { createCategory, deleteCategory, fetchCategories, type DiaryCategory } from '@/services/diaryService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { errorMessage } from '@/utils/errors';

type Props = {
  title: string;
  onChangeTitle: (title: string) => void;
  category: DiaryCategory | null;
  onChangeCategory: (category: DiaryCategory | null) => void;
  onClose: () => void;
};

const dismissKeyboard = () => Keyboard.dismiss();

export default function NoteSheet({ title, onChangeTitle, category, onChangeCategory, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { session } = useAuth();
  const userId = session?.user.id;

  const [categories, setCategories] = useState<DiaryCategory[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [managing, setManaging] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const translateY = useSharedValue(height);

  useEffect(() => {
    translateY.value = withTiming(0, { duration: 280 });
  }, [translateY]);

  const close = useCallback(() => {
    Keyboard.dismiss();
    translateY.value = withTiming(height, { duration: 220 }, (finished) => {
      if (finished) scheduleOnRN(onClose);
    });
  }, [height, onClose, translateY]);

  // o voltar do Android fecha a folha, não a página
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => subscription.remove();
  }, [close]);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoadError(null);
    try {
      setCategories(await fetchCategories(userId));
    } catch (error) {
      setLoadError(errorMessage(error));
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const name = newName.trim();
  const canCreate = name !== '' && !creating && categories !== null;

  const create = async () => {
    if (!canCreate || !userId) return;
    // nome repetido só seleciona a categoria que já existe
    const existing = categories.find((item) => item.name.trim().toLowerCase() === name.toLowerCase());
    if (existing) {
      onChangeCategory(existing);
      setNewName('');
      return;
    }
    setCreating(true);
    try {
      const created = await createCategory(userId, name);
      setCategories((current) => [...(current ?? []), created].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')));
      onChangeCategory(created);
      setNewName('');
      dialog.toast('Categoria criada');
    } catch (error) {
      dialog.toast('Não foi possível criar a categoria', 'error', errorMessage(error));
    } finally {
      setCreating(false);
    }
  };

  const remove = async (item: DiaryCategory) => {
    if (!userId) return;
    setDeletingId(item.id);
    try {
      await deleteCategory(userId, item.id);
      setCategories((current) => (current ?? []).filter((other) => other.id !== item.id));
      if (category?.id === item.id) onChangeCategory(null);
      // sem categorias não há o que gerenciar
      if (categories?.length === 1) setManaging(false);
      dialog.toast('Categoria excluída', 'delete');
    } catch (error) {
      dialog.toast('Não foi possível excluir a categoria', 'error', errorMessage(error));
    } finally {
      setDeletingId(null);
    }
  };

  const confirmRemove = (item: DiaryCategory) => {
    dialog.alert('Excluir categoria?', `"${item.name}" será removida. As notas dela continuam salvas, só ficam sem essa categoria.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => void remove(item) },
    ]);
  };

  const drag = Gesture.Pan()
    .activeOffsetY(8)
    .onStart(() => {
      scheduleOnRN(dismissKeyboard);
    })
    .onChange((event) => {
      translateY.value = Math.max(0, event.translationY);
    })
    .onEnd((event) => {
      if (event.translationY > 110 || event.velocityY > 800) scheduleOnRN(close);
    })
    .onFinalize((event) => {
      if (event.translationY <= 110 && event.velocityY <= 800) translateY.value = withTiming(0, { duration: 180 });
    });

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.value }] }));
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateY.value, [0, height], [1, 0]),
  }));

  return (
    <View style={styles.overlay} accessibilityViewIsModal>
      <Animated.View style={[styles.backdrop, backdropStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel="Fechar" />
      </Animated.View>

      <KeyboardAvoidingView behavior="padding" style={[styles.area, { paddingTop: insets.top + 12 }]} pointerEvents="box-none">
        <Animated.View style={[styles.wrapper, sheetStyle]}>

          <View style={styles.sheet}>
            <GestureDetector gesture={drag}>
              <View style={styles.header}>
                <View style={styles.grabber} />
                <Text style={styles.heading} accessibilityRole="header">Detalhes da nota</Text>
              </View>
            </GestureDetector>

            <ScrollView
              style={styles.scroll}
              contentContainerStyle={[styles.body, { paddingBottom: Math.max(insets.bottom, 16) }]}
              keyboardShouldPersistTaps="handled"
              bounces={false}
            >
              <Text style={styles.label}>Nome da nota</Text>
              <TextInput
                value={title}
                onChangeText={onChangeTitle}
                maxLength={80}
                returnKeyType="done"
                placeholder="Ex.: Um dia diferente"
                placeholderTextColor={colors.gray[500]}
                selectionColor={colors.diary.medium}
                accessibilityLabel="Nome da nota"
                style={styles.input}
              />

              <View style={styles.labelRow}>
                <Text style={styles.label}>Categoria</Text>
                {!!categories?.length && (
                  <Pressable
                    onPress={() => setManaging((value) => !value)}
                    hitSlop={12}
                    accessibilityRole="button"
                    accessibilityLabel={managing ? 'Concluir edição das categorias' : 'Excluir categorias'}
                  >
                    <Text style={styles.manage}>{managing ? 'Concluir' : 'Editar'}</Text>
                  </Pressable>
                )}
              </View>
              {loadError ? (
                <Pressable onPress={() => void load()} accessibilityRole="button">
                  <Text style={styles.error}>{loadError} Toque para tentar de novo.</Text>
                </Pressable>
              ) : categories === null ? (
                <ActivityIndicator color={colors.diary.medium} />
              ) : categories.length === 0 ? (
                <Text style={styles.hint}>Você ainda não tem categorias. Crie a primeira abaixo.</Text>
              ) : (
                <View style={styles.chips}>
                  {categories.map((item) => {
                    const selected = item.id === category?.id;
                    return (
                      <Pressable
                        key={item.id}
                        // no modo de edição o toque exclui; fora dele, tocar de novo desmarca
                        onPress={() => (managing ? confirmRemove(item) : onChangeCategory(selected ? null : item))}
                        disabled={deletingId !== null}
                        accessibilityRole="button"
                        accessibilityLabel={managing ? `Excluir categoria ${item.name}` : item.name}
                        accessibilityState={{ selected }}
                        style={[styles.chip, selected && styles.chipSelected, deletingId === item.id && styles.disabled]}
                      >
                        {selected && <MaterialCommunityIcons name="check" size={16} color={colors.diary.light} />}
                        <Text style={[styles.chipText, selected && styles.chipTextSelected]} numberOfLines={1}>{item.name}</Text>
                        {managing && <MaterialCommunityIcons name="trash-can-outline" size={16} color={colors.red[400]} />}
                      </Pressable>
                    );
                  })}
                </View>
              )}

              <View style={styles.newRow}>
                <TextInput
                  value={newName}
                  onChangeText={setNewName}
                  onSubmitEditing={() => void create()}
                  maxLength={40}
                  returnKeyType="done"
                  placeholder="Nova categoria"
                  placeholderTextColor={colors.gray[500]}
                  selectionColor={colors.diary.medium}
                  accessibilityLabel="Nome da nova categoria"
                  style={[styles.input, styles.newInput]}
                />
                <Pressable
                  onPress={() => void create()}
                  disabled={!canCreate}
                  accessibilityRole="button"
                  accessibilityLabel="Criar categoria"
                  style={[styles.add, !canCreate && styles.disabled]}
                >
                  {creating ? (
                    <ActivityIndicator color={colors.white} />
                  ) : (
                    <MaterialCommunityIcons name="plus" size={24} color={colors.white} />
                  )}
                </Pressable>
              </View>

              <Pressable onPress={close} accessibilityRole="button" style={({ pressed }) => [styles.done, pressed && styles.disabled]}>
                <Text style={styles.doneText}>Pronto</Text>
              </Pressable>
            </ScrollView>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, zIndex: 10 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0, 0, 0, 0.65)' },
  area: { flex: 1, justifyContent: 'flex-end' },
  wrapper: { flexShrink: 1 },

  sheet: { flexShrink: 1, marginHorizontal: 8, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: '#0f0e13' },
  header: { alignItems: 'center', gap: 18, paddingTop: 12, paddingBottom: 16 },
  grabber: { width: 66, height: 4, borderRadius: 2, backgroundColor: colors.white },
  heading: { fontFamily: fonts.semibold, fontSize: 17, color: colors.white },
  scroll: { flexGrow: 0 },
  body: { paddingHorizontal: 20, gap: 12 },
  label: { fontFamily: fonts.medium, fontSize: 13, color: colors.gray[400], marginTop: 4 },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  manage: { fontFamily: fonts.semibold, fontSize: 13, color: colors.diary.light, marginTop: 4 },
  input: {
    height: 52,
    paddingHorizontal: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.surface.borderStrong,
    backgroundColor: colors.surface.raised,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.white,
  },
  hint: { fontFamily: fonts.regular, fontSize: 13, color: colors.gray[500] },
  error: { fontFamily: fonts.regular, fontSize: 13, color: colors.red[400] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '100%',
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.surface.borderStrong,
    backgroundColor: colors.surface.card,
  },
  chipSelected: { borderColor: colors.diary.medium, backgroundColor: 'rgba(236, 72, 153, 0.14)' },
  chipText: { flexShrink: 1, fontFamily: fonts.medium, fontSize: 13, color: colors.gray[400] },
  chipTextSelected: { color: colors.diary.light },
  newRow: { flexDirection: 'row', gap: 10 },
  newInput: { flex: 1 },
  add: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.diary.dark },
  disabled: { opacity: 0.4 },
  done: { height: 52, marginTop: 8, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  doneText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.black },
});
