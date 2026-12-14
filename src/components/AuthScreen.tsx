import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useAuth } from '@/contexts/AuthContext';
import Gradient from '@/components/Gradient';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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

  const insets = useSafeAreaInsets();

  const changeMode = (nextIsSignUp: boolean) => {
    setIsSignUp(nextIsSignUp);
    setError(null);
    setNotice(null);
  };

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
    <Gradient colors={AUTH_GRADIENT} style={styles.page} origin='top'>
      <View style={{ paddingTop: insets.top + 15, paddingHorizontal: 18 }}>
        <Image
          source={require('../assets/image/supremacyIconWhite.png')}
          style={{ width: 30, height: 30 }}
          contentFit="contain"
        />
      </View>
      <KeyboardAvoidingView
        style={styles.content}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.form}>
          <View style={styles.tabs}>
            <Pressable
              onPress={() => changeMode(false)}
              disabled={isSubmitting}
              accessibilityRole="button"
              accessibilityState={{ selected: !isSignUp }}
              style={[styles.tab, !isSignUp && styles.tabSelected]}
            >
              <Text style={[styles.tabLabel, !isSignUp && styles.tabLabelSelected]}>Entrar</Text>
            </Pressable>
            <Pressable
              onPress={() => changeMode(true)}
              disabled={isSubmitting}
              accessibilityRole="button"
              accessibilityState={{ selected: isSignUp }}
              style={[styles.tab, isSignUp && styles.tabSelected]}
            >
              <Text style={[styles.tabLabel, isSignUp && styles.tabLabelSelected]}>Criar conta</Text>
            </Pressable>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Identificador ou e-mail</Text>
            <View style={styles.inputShell}>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Digite seu e-mail"
                placeholderTextColor={colors.gray[500]}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                textContentType="emailAddress"
                editable={!isSubmitting}
                accessibilityLabel="Identificador ou e-mail"
                style={styles.input}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Chave de acesso</Text>
            <View style={styles.inputShell}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Digite sua senha"
                placeholderTextColor={colors.gray[500]}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                textContentType={isSignUp ? 'newPassword' : 'password'}
                editable={!isSubmitting}
                accessibilityLabel="Chave de acesso"
                style={styles.input}
              />
              <Pressable
                onPress={() => setShowPassword((visible) => !visible)}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                style={styles.passwordVisibility}
              >
                <MaterialCommunityIcons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={22}
                  color={colors.gray[400]}
                />
              </Pressable>
            </View>
          </View>

          {(error || sessionError) && <Text style={styles.error}>{error || sessionError}</Text>}
          {notice && <Text style={styles.notice}>{notice}</Text>}

          <Pressable
            onPress={() => { void submit(); }}
            disabled={isSubmitting || !email.trim() || !password}
            accessibilityRole="button"
            style={[styles.primaryButton, (isSubmitting || !email.trim() || !password) && styles.disabled]}
          >
            {isSubmitting ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <>
                <MaterialCommunityIcons name="lock-open-outline" size={20} color={colors.white} />
                <Text style={styles.primaryLabel}>{isSignUp ? 'Criar conta' : 'Desbloquear'}</Text>
              </>
            )}
          </Pressable>

          <View style={styles.footer}>
            <MaterialCommunityIcons name="shield-lock-outline" size={18} color={colors.red[400]} />
            <Text style={styles.footerLabel}>Acesso protegido pela sua conta</Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Gradient>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colors.black,
  },
  brand: {
    paddingHorizontal: 18,
  },
  brandIcon: {
    width: 30,
    height: 30,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  form: {
    gap: 18,
    padding: 24,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.surface.border,
    backgroundColor: colors.surface.card,
  },
  tabs: {
    flexDirection: 'row',
    gap: 6,
    padding: 5,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.surface.border,
    backgroundColor: colors.black,
  },
  tab: {
    flex: 1,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
  },
  tabSelected: {
    backgroundColor: colors.red[800],
  },
  tabLabel: {
    color: colors.gray[300],
    fontFamily: fonts.medium,
    fontSize: 14,
  },
  tabLabelSelected: {
    color: colors.white,
    fontFamily: fonts.semibold,
  },
  fieldGroup: {
    gap: 8,
  },
  fieldLabel: {
    color: colors.gray[300],
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  inputShell: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.surface.borderStrong,
    backgroundColor: colors.black,
  },
  input: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 14,
    color: colors.white,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  passwordVisibility: {
    padding: 14,
  },
  primaryButton: {
    minHeight: 52,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: colors.red[600],
  },
  primaryLabel: {
    color: colors.white,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  disabled: {
    opacity: 0.55,
  },
  footer: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.surface.border,
  },
  footerLabel: {
    color: colors.gray[300],
    fontFamily: fonts.regular,
    fontSize: 13,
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
