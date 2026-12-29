import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import Animated, { FadeIn, FadeOut, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUnsavedGuard } from '@/components/Dialog/useUnsavedGuard';
import { dialog } from '@/components/Dialog';
import BackButton from '@/components/BackButton';
import NoteSheet from '@/components/Diary/NoteSheet';
import { useAuth } from '@/contexts/AuthContext';
import { refreshRecentEntries } from '@/hooks/useDiaryDashboard';
import { createEntry, setEntryCategory, type DiaryCategory } from '@/services/diaryService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { errorMessage } from '@/utils/errors';
import { localDateKey } from '@/utils/localDate';

const CIRCLE = require('@/assets/image/circle.gif');

export default function NewEntryEditor() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const reducedMotion = useReducedMotion();
  const input = useRef<TextInput>(null);

  // a data é fixada ao abrir a tela
  const [openedAt] = useState(() => new Date());
  const [content, setContent] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DiaryCategory | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [areaHeight, setAreaHeight] = useState(0);

  const empty = content.length === 0;
  const canSave = content.trim() !== '' && !saving && !saved;
  const date = openedAt.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  // o círculo encolhe quando o teclado reduz o espaço
  const circleSize = Math.max(0, Math.min(280, areaHeight - 60));

  // não perde o texto se voltar sem salvar
  useUnsavedGuard((content.trim() !== '' || title.trim() !== '') && !saved, () => save());

  // só volta depois que a proteção acima foi desligada
  useEffect(() => {
    if (saved) router.back();
  }, [saved, router]);

  const save = async (): Promise<boolean> => {
    const userId = session?.user.id;
    if (content.trim() === '') {
      dialog.toast('Nota vazia', 'error', 'Escreva algo antes de salvar.');
      return false;
    }
    if (!canSave || !userId) return false;
    setSaving(true);
    try {
      const entryId = await createEntry(userId, title.trim(), content.trim(), localDateKey(openedAt));
      // a nota já está salva: se só a categoria falhar, avisa sem duplicar a nota
      let categoryError: string | null = null;
      if (category) {
        try {
          await setEntryCategory(userId, entryId, category.id);
        } catch (error) {
          categoryError = errorMessage(error);
        }
      }
      void refreshRecentEntries(userId);
      setSaved(true);
      if (categoryError) dialog.toast('Nota salva sem a categoria', 'error', categoryError);
      else dialog.toast('Nota salva');
      return true;
    } catch (error) {
      dialog.toast('Não foi possível salvar a nota', 'error', errorMessage(error));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const openSheet = () => {
    Keyboard.dismiss();
    setSheetOpen(true);
  };
  const dateLabel = date.charAt(0).toUpperCase() + date.slice(1);

  return (
    <View style={styles.screen}>
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <BackButton onPress={() => router.back()} accessibilityLabel="Voltar" />
        <Pressable
          onPress={openSheet}
          disabled={saving}
          accessibilityRole="button"
          accessibilityLabel="Editar nome e categoria da nota"
          style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
        >
          <MaterialCommunityIcons name="feather" size={20} color={colors.diary.light} />
          <View style={styles.pillText}>
            <Text style={styles.pillTitle} numberOfLines={1}>{title.trim() || 'Nova nota'}</Text>
            <Text style={styles.pillDate} numberOfLines={1}>{category ? category.name : dateLabel}</Text>
          </View>
          <MaterialCommunityIcons name="chevron-down" size={18} color={colors.gray[500]} />
        </Pressable>
        {/* compensa o botão de voltar para centralizar a pílula */}
        <View style={styles.spacer} />
      </View>

      <Pressable
        style={styles.center}
        onPress={() => input.current?.focus()}
        onLayout={(event) => setAreaHeight(event.nativeEvent.layout.height)}
        accessible={false}
      >
        {empty && (
          <Animated.View entering={FadeIn} exiting={FadeOut.duration(180)} style={styles.empty}>
            {circleSize > 60 && (
              <View style={[styles.circle, { width: circleSize, height: circleSize }]} pointerEvents="none">
                {/* o GIF é 16:9 com o círculo no centro: cover corta só as sobras laterais */}
                <Image source={CIRCLE} contentFit="cover" autoplay={!reducedMotion} style={StyleSheet.absoluteFill} />
              </View>
            )}
            <View>
              <Text style={styles.subtitle}>Olá, Eduardo</Text>
              <Text style={styles.question}>Como foi seu dia?</Text>
            </View>
          </Animated.View>
        )}
      </Pressable>

      <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={styles.field}>
          <TextInput
            ref={input}
            value={content}
            onChangeText={setContent}
            editable={!saving}
            multiline
            placeholder="Escreva aqui..."
            placeholderTextColor={colors.gray[500]}
            selectionColor={colors.diary.medium}
            accessibilityLabel="Texto da nota"
            style={styles.input}
          />
        </View>
        <Pressable
          onPress={() => void save()}
          disabled={!canSave}
          accessibilityRole="button"
          accessibilityLabel="Salvar nota"
          accessibilityState={{ disabled: !canSave, busy: saving }}
          style={({ pressed }) => [!canSave && !saving && styles.disabled, pressed && styles.pressed]}
        >
          <LinearGradient colors={[colors.diary.medium, colors.diary.dark]} style={styles.check}>
            {saving ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <MaterialCommunityIcons name="book-check-outline" size={26} color={colors.white} />
            )}
          </LinearGradient>
        </Pressable>
      </View>
    </KeyboardAvoidingView>

      {sheetOpen && (
        <NoteSheet
          title={title}
          onChangeTitle={setTitle}
          category={category}
          onChangeCategory={setCategory}
          onClose={() => setSheetOpen(false)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.black },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  pill: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: colors.surface.borderStrong,
    backgroundColor: colors.surface.card,
  },
  pillText: { flexShrink: 1 },
  pillTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.white },
  pillDate: { fontFamily: fonts.regular, fontSize: 11.5, color: colors.gray[500] },
  spacer: { width: 58 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  empty: { alignItems: 'center', gap: 18 },
  // screen: o fundo quase preto do GIF se mistura com o fundo da tela
  circle: { mixBlendMode: 'screen' },
  question: { fontFamily: fonts.medium, fontSize: 26, color: colors.white, textAlign: 'center' },
  bar: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 16, paddingTop: 8, flexShrink: 1 },
  field: {
    flex: 1,
    maxHeight: '100%',
    minHeight: 56,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 6,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: colors.surface.borderStrong,
    backgroundColor: colors.surface.raised,
  },
  input: {
    maxHeight: 360,
    paddingVertical: 8,
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 23,
    color: colors.white,
    textAlignVertical: 'center',
  },
  check: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.7 },
  subtitle: {
    color: colors.gray[700],
    fontFamily: fonts.medium,
    fontSize: 17,
    textAlign: 'center'
  }
});
