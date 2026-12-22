import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { usePreventRemove } from '@react-navigation/native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRouter } from 'expo-router';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import Animated, { FadeIn, FadeOut, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import BackButton from '@/components/BackButton';
import { useAuth } from '@/contexts/AuthContext';
import { refreshRecentEntries } from '@/hooks/useDiaryDashboard';
import { createEntry } from '@/services/diaryService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { errorMessage } from '@/utils/errors';
import { localDateKey } from '@/utils/localDate';

const CIRCLE = require('@/assets/image/circle.gif');

export default function NewEntryEditor() {
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const reducedMotion = useReducedMotion();
  const input = useRef<TextInput>(null);

  // a data é fixada ao abrir a tela
  const [openedAt] = useState(() => new Date());
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [areaHeight, setAreaHeight] = useState(0);

  const empty = content.length === 0;
  const canSave = content.trim() !== '' && !saving && !saved;
  const date = openedAt.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  // o círculo encolhe quando o teclado reduz o espaço
  const circleSize = Math.max(0, Math.min(280, areaHeight - 60));

  // não perde o texto se voltar sem salvar
  usePreventRemove(content.trim() !== '' && !saved, ({ data }) => {
    Alert.alert('Descartar nota?', 'O que você escreveu ainda não foi salvo.', [
      { text: 'Continuar escrevendo', style: 'cancel' },
      { text: 'Descartar', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  // só volta depois que a proteção acima foi desligada
  useEffect(() => {
    if (saved) router.back();
  }, [saved, router]);

  const save = async () => {
    const userId = session?.user.id;
    if (!canSave || !userId) return;
    setSaving(true);
    try {
      await createEntry(userId, content.trim(), localDateKey(openedAt));
      void refreshRecentEntries(userId);
      setSaved(true);
    } catch (error) {
      Alert.alert('Não foi possível salvar a nota', errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <BackButton onPress={() => router.back()} accessibilityLabel="Voltar" />
        <View style={styles.pill}>
          <MaterialCommunityIcons name="feather" size={20} color={colors.diary.light} />
          <View>
            <Text style={styles.pillTitle}>Nova nota</Text>
            <Text style={styles.pillDate}>{date.charAt(0).toUpperCase() + date.slice(1)}</Text>
          </View>
        </View>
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
          onPress={save}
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
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.black },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  pill: {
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
