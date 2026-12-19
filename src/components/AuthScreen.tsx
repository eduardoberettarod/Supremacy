import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Gradient from '@/components/Gradient';
import { useAuth } from '@/contexts/AuthContext';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

const AUTH_GRADIENT = [colors.red[400], colors.red[600], colors.red[800]] as const;

export default function AuthScreen() {
  const { error: sessionError, signIn, signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [focused, setFocused] = useState<'email' | 'password' | null>(null);

  const insets = useSafeAreaInsets();
  const canSubmit = !isSubmitting && !!email.trim() && !!password;

  const changeMode = (nextIsSignUp: boolean) => {
    setIsSignUp(nextIsSignUp);
    setError(null);
    setNotice(null);
  };

  const submit = async () => {
    if (!canSubmit) return;
    setError(null);
    setNotice(null);
    setIsSubmitting(true);
    try {
      if (isSignUp) {
        const signedIn = await signUp(email.trim(), password);
        if (!signedIn) setNotice('Conta criada. Verifique seu e-mail para confirmar o cadastro e entrar.');
      } else {
        await signIn(email.trim(), password);
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : String(submitError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const message = error || sessionError;

  return (
    <Gradient colors={AUTH_GRADIENT} style={styles.page} origin="top">
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brand}>
            <Image
              source={require('../assets/image/supremacyIconWhite.png')}
              style={styles.logo}
              contentFit="contain"
              accessibilityLabel="Supremacy"
            />
            <Text style={styles.title}>{isSignUp ? 'Criar sua conta' : 'Bem-vindo de volta'}</Text>
            <Text style={styles.subtitle}>
              {isSignUp ? 'Preencha os dados para começar.' : 'Entre para acessar o seu painel.'}
            </Text>
          </View>

          <View style={styles.form}>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>E-mail</Text>
              <View style={[styles.inputShell, focused === 'email' && styles.inputFocused]}>
                <MaterialCommunityIcons name="email-outline" size={20} color={colors.gray[500]} />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  onFocus={() => setFocused('email')}
                  onBlur={() => setFocused(null)}
                  placeholder="voce@email.com"
                  placeholderTextColor={colors.gray[600]}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="emailAddress"
                  editable={!isSubmitting}
                  accessibilityLabel="E-mail"
                  style={styles.input}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Senha</Text>
              <View style={[styles.inputShell, focused === 'password' && styles.inputFocused]}>
                <MaterialCommunityIcons name="lock-outline" size={20} color={colors.gray[500]} />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setFocused('password')}
                  onBlur={() => setFocused(null)}
                  placeholder="Sua senha"
                  placeholderTextColor={colors.gray[600]}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  textContentType={isSignUp ? 'newPassword' : 'password'}
                  editable={!isSubmitting}
                  returnKeyType="go"
                  onSubmitEditing={() => void submit()}
                  accessibilityLabel="Senha"
                  style={styles.input}
                />
                <Pressable
                  onPress={() => setShowPassword((visible) => !visible)}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  <MaterialCommunityIcons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={colors.gray[400]}
                  />
                </Pressable>
              </View>
            </View>

            {!!message && (
              <Text style={styles.error} accessibilityLiveRegion="polite">
                {message}
              </Text>
            )}
            {!!notice && <Text style={styles.notice}>{notice}</Text>}

            <Pressable
              onPress={() => void submit()}
              disabled={!canSubmit}
              accessibilityRole="button"
              style={({ pressed }) => [styles.primaryButton, !canSubmit && styles.disabled, pressed && styles.pressed]}
            >
              {isSubmitting ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.primaryLabel}>{isSignUp ? 'Criar conta' : 'Entrar'}</Text>
              )}
            </Pressable>
          </View>

          <View style={styles.switchRow}>
            <Text style={styles.switchText}>{isSignUp ? 'Já tem uma conta?' : 'Ainda não tem conta?'}</Text>
            <Pressable
              onPress={() => changeMode(!isSignUp)}
              disabled={isSubmitting}
              hitSlop={8}
              accessibilityRole="button"
            >
              <Text style={styles.switchLink}>{isSignUp ? 'Entrar' : 'Criar conta'}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Gradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { flex: 1, backgroundColor: colors.black },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, gap: 32 },
  brand: { alignItems: 'center', gap: 10 },
  logo: { width: 72, height: 72, marginBottom: 8 },
  title: { color: colors.white, fontFamily: fonts.bold, fontSize: 26, textAlign: 'center' },
  subtitle: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 14, textAlign: 'center' },
  form: { gap: 18 },
  fieldGroup: { gap: 8 },
  fieldLabel: { color: colors.gray[300], fontFamily: fonts.medium, fontSize: 13 },
  inputShell: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.surface.borderStrong,
    backgroundColor: colors.surface.card,
  },
  inputFocused: { borderColor: colors.red[400] },
  input: { flex: 1, minHeight: 50, color: colors.white, fontFamily: fonts.regular, fontSize: 15 },
  primaryButton: {
    minHeight: 54,
    marginTop: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: colors.red[600],
  },
  primaryLabel: { color: colors.white, fontFamily: fonts.semibold, fontSize: 16 },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.85 },
  error: { color: colors.red[300], fontFamily: fonts.regular, fontSize: 13, textAlign: 'center' },
  notice: { color: colors.gray[300], fontFamily: fonts.regular, fontSize: 13, textAlign: 'center' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  switchText: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 14 },
  switchLink: { color: colors.white, fontFamily: fonts.semibold, fontSize: 14 },
});
