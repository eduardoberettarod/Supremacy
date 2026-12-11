import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useAuth } from '@/contexts/AuthContext';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

export default function AuthScreen() {
  const { error: sessionError, signIn, signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const submit = async () => {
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

  return (
    <KeyboardAvoidingView
      style={styles.page}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.form}>
        <Text style={styles.title}>Supremacy</Text>
        <Text style={styles.subtitle}>{isSignUp ? 'Criar conta' : 'Entrar'}</Text>

        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="E-mail"
          placeholderTextColor={colors.gray[500]}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          editable={!isSubmitting}
          style={styles.input}
        />
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Senha"
          placeholderTextColor={colors.gray[500]}
          secureTextEntry
          autoCapitalize="none"
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          textContentType={isSignUp ? 'newPassword' : 'password'}
          editable={!isSubmitting}
          style={styles.input}
        />

        {(error || sessionError) && <Text style={styles.error}>{error || sessionError}</Text>}
        {notice && <Text style={styles.notice}>{notice}</Text>}

        <Pressable
          onPress={() => { void submit(); }}
          disabled={isSubmitting || !email.trim() || !password}
          accessibilityRole="button"
          style={[styles.primaryButton, (isSubmitting || !email.trim() || !password) && styles.disabled]}
        >
          {isSubmitting
            ? <ActivityIndicator color={colors.white} />
            : <Text style={styles.primaryLabel}>{isSignUp ? 'Criar conta' : 'Entrar'}</Text>}
        </Pressable>

        <Pressable
          onPress={() => {
            setIsSignUp((value) => !value);
            setError(null);
            setNotice(null);
          }}
          disabled={isSubmitting}
          accessibilityRole="button"
          style={styles.toggle}
        >
          <Text style={styles.toggleLabel}>
            {isSignUp ? 'Já tem uma conta? Entrar' : 'Não tem conta? Criar conta'}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.black,
  },
  form: {
    gap: 14,
    padding: 22,
    borderRadius: 24,
    backgroundColor: colors.gray[900],
  },
  title: {
    color: colors.white,
    fontFamily: fonts.black,
    fontSize: 28,
    textAlign: 'center',
  },
  subtitle: {
    marginBottom: 8,
    color: colors.gray[300],
    fontFamily: fonts.semibold,
    fontSize: 18,
    textAlign: 'center',
  },
  input: {
    padding: 14,
    borderRadius: 12,
    color: colors.white,
    backgroundColor: colors.black,
    fontFamily: fonts.regular,
  },
  primaryButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: colors.health.medium,
  },
  primaryLabel: {
    color: colors.white,
    fontFamily: fonts.semibold,
    fontSize: 16,
  },
  disabled: {
    opacity: 0.5,
  },
  toggle: {
    alignItems: 'center',
    padding: 8,
  },
  toggleLabel: {
    color: colors.health.light,
    fontFamily: fonts.medium,
  },
  error: {
    color: colors.red[300],
    fontFamily: fonts.regular,
  },
  notice: {
    color: colors.gray[300],
    fontFamily: fonts.regular,
  },
});
