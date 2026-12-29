import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, useKeyboardState } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUnsavedGuard } from '@/components/Dialog/useUnsavedGuard';
import { dialog } from '@/components/Dialog';
import BackButton from '@/components/BackButton';
import NoteSheet from '@/components/Diary/NoteSheet';
import NoteToolbar from '@/components/Diary/NoteToolbar';
import { useAuth } from '@/contexts/AuthContext';
import { refreshRecentEntries } from '@/hooks/useDiaryDashboard';
import { useTextHistory } from '@/hooks/useTextHistory';
import { DEFAULT_NOTE_STYLE, saveNoteStyle } from '@/services/diaryNoteStyle';
import { createEntry, setEntryCategory, type DiaryCategory } from '@/services/diaryService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { errorMessage } from '@/utils/errors';
import { localDateKey } from '@/utils/localDate';
import { sliceRuns, styleOfRange, type NoteStyle } from '@/utils/richText';

export default function NewEntryEditor() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const keyboardOpen = useKeyboardState((state) => state.isVisible);
  
  // a data é fixada ao abrir a tela
  const [openedAt] = useState(() => new Date());
  const history = useTextHistory();
  const { text: content, runs } = history.doc;
  const inputRef = useRef<TextInput>(null);
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  // a ref é lida ao digitar, antes de a tela redesenhar
  const selectionRef = useRef(selection);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DiaryCategory | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const canSave = content.trim() !== '' && !saving && !saved;
  const date = openedAt.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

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
      // falhar aqui só perde a formatação: a nota já está no Supabase
      await saveNoteStyle(userId, entryId, sliceRuns(runs, content.length - content.trimStart().length, content.trimEnd().length)).catch(() => { });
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

  const select = (next: { start: number; end: number }) => {
    selectionRef.current = next;
    setSelection(next);
  };
  const hasSelection = selection.end > selection.start && selection.end <= content.length;

  const format = (patch: Partial<NoteStyle>) => {
    const range = selectionRef.current;
    history.format(range, patch);
    // redesenhar os trechos pode desfazer a seleção no aparelho: recoloca
    requestAnimationFrame(() => inputRef.current?.setSelection(range.start, range.end));
  };

  // desfazer muda o texto, então a seleção antiga deixa de valer
  const travel = (step: () => void) => {
    select({ start: 0, end: 0 });
    step();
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
                <MaterialCommunityIcons name="book-check-outline" size={24} color={colors.white} />
              )}
            </LinearGradient>
          </Pressable>
        </View>

        {/* como um bloco de notas: a área abaixo do topo é toda o campo de texto */}
        <TextInput
          ref={inputRef}
          onChangeText={(text) => history.change(text, selectionRef.current, DEFAULT_NOTE_STYLE)}
          onSelectionChange={(event) => select(event.nativeEvent.selection)}
          editable={!saving}
          autoFocus
          multiline
          placeholder="Comece a escrever..."
          placeholderTextColor={colors.gray[500]}
          selectionColor={colors.diary.medium}
          cursorColor={colors.diary.medium}
          accessibilityLabel="Texto da nota"
          style={styles.input}
        >
          {/* cada trecho com o seu estilo; o TextInput não recebe value */}
          {runs.map((run, index) => {
            const start = runs.slice(0, index).reduce((total, item) => total + item.length, 0);
            return (
              <Text
                key={index}
                style={{ fontSize: run.size, color: run.color, fontFamily: run.bold ? fonts.bold : fonts.regular }}
              >
                {content.slice(start, start + run.length)}
              </Text>
            );
          })}
        </TextInput>

        <View style={{ paddingBottom: keyboardOpen ? 32 : insets.bottom }}>
          <View style={styles.history}>
            {([
              ['undo', 'Desfazer', history.canUndo, history.undo],
              ['redo', 'Refazer', history.canRedo, history.redo],
            ] as const).map(([icon, label, enabled, step]) => (
              <Pressable
                key={icon}
                onPress={() => travel(step)}
                disabled={saving || !enabled}
                accessibilityRole="button"
                accessibilityLabel={label}
                style={({ pressed }) => [styles.round, !enabled && styles.disabled, pressed && styles.pressed]}
              >
                <MaterialCommunityIcons name={icon} size={22} color={colors.white} />
              </Pressable>
            ))}
          </View>
          {hasSelection && (
            <NoteToolbar
              value={styleOfRange(history.doc, selection, DEFAULT_NOTE_STYLE)}
              onChange={format}
              disabled={saving}
            />
          )}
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
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 16 },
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
  history: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, paddingHorizontal: 16, paddingTop: 6 },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.surface.borderStrong,
    backgroundColor: colors.surface.card,
  },
  input: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
    textAlignVertical: 'top',
    fontFamily: fonts.regular,
    fontSize: DEFAULT_NOTE_STYLE.size,
    color: DEFAULT_NOTE_STYLE.color,
  },
  check: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.7 },
});
