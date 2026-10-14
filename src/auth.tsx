import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { ActivityIndicator, Animated, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText, Badge, Button, Card, Heading } from './components';
import { colors, font } from './theme';
import { BusinessMemberRole, PortalRole } from './types';
import { supabase } from './lib/supabase';

export type AuthProfile = { id: string; fullName: string; role: PortalRole; memberRole?: BusinessMemberRole; organizationId?: string; onboardingCompleted: boolean };
type AuthMode = 'signin' | 'signup' | 'forgot' | 'reset' | 'check-email' | 'otp';
type OtpType = 'signup' | 'email';

export function useAuthSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState<string | null>(null);
  const [passwordRecovery, setPasswordRecovery] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    let mounted = true;
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!mounted) return;
      if (sessionError) setError(sessionError.message);
      setSession(data.session);
      if (!data.session) setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (mounted) {
        if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true);
        setSession(nextSession);
        if (!nextSession) {
          setProfile(null);
          setLoading(false);
        }
      }
    });
    return () => { mounted = false; data.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!client || !session || passwordRecovery) return;
    let mounted = true;
    setLoading(true);
    client.from('profiles').select('id, full_name, app_role, role, onboarding_completed').eq('id', session.user.id).single().then(async ({ data, error: profileError }) => {
      if (!mounted) return;
      if (profileError) setError(profileError.message);
      else {
        const jwtRole = roleFromAccessToken(session.access_token) ?? normalizeRole(session.user.app_metadata?.app_role);
        let role = jwtRole ?? normalizeRole(data.app_role) ?? normalizeRole(data.role) ?? 'customer';
        let membership: { member_role: BusinessMemberRole; organization_id: string } | null = null;
        if (role === 'owner' || role === 'worker') {
          const result = await client.from('organization_members').select('member_role, organization_id').eq('user_id', data.id).limit(1).maybeSingle();
          if (result.error) setError(result.error.message);
          membership = result.data as { member_role: BusinessMemberRole; organization_id: string } | null;
          if (membership?.member_role === 'owner' || membership?.member_role === 'worker') role = membership.member_role;
        }
        if (mounted) setProfile({ id: data.id, fullName: data.full_name, role, memberRole: membership?.member_role, organizationId: membership?.organization_id, onboardingCompleted: Boolean(data.onboarding_completed) });
      }
      setLoading(false);
    });
    return () => { mounted = false; };
  }, [passwordRecovery, session]);

  return {
    session,
    profile,
    loading,
    error,
    passwordRecovery,
    clearError: () => setError(null),
    completeOnboarding: async () => {
      if (!supabase || !profile) return;
      const { error: updateError } = await supabase.from('profiles').update({ onboarding_completed: true }).eq('id', profile.id);
      if (updateError) throw updateError;
      setProfile((current) => current ? { ...current, onboardingCompleted: true } : current);
    },
    finishPasswordRecovery: async () => {
      setPasswordRecovery(false);
      // Global scope so a token stolen on another device dies with the reset,
      // not just the session that happened to perform it.
      await supabase?.auth.signOut({ scope: 'global' });
    },
    signOut: async () => { await supabase?.auth.signOut(); },
  };
}

function normalizeRole(value: unknown): PortalRole | undefined {
  if (value === 'customer' || value === 'worker' || value === 'owner' || value === 'super_admin') return value;
  if (value === 'business') return 'owner';
  if (value === 'admin') return 'super_admin';
  return undefined;
}

/**
 * Account existence is never confirmed or denied. Supabase reports "User already
 * registered" and "Signups not allowed for otp" verbatim, which turns signup and
 * passwordless login into an oracle for which addresses hold a WashNow account.
 * Both paths collapse to the same neutral copy; transport failures still surface
 * their real message so genuine outages remain debuggable.
 */
function safeAuthMessage(error: unknown, neutral: string): string {
  if (!(error instanceof Error)) return neutral;
  const revealsExistence = /already registered|already exists|signups not allowed|user not found|invalid login credentials|email not confirmed/i.test(error.message);
  return revealsExistence ? neutral : error.message;
}

const neutralAuthCopy = {
  signup: 'Si cette adresse peut être utilisée, vous recevrez un e-mail de confirmation.',
  otp: 'Si un compte existe pour cette adresse, vous recevrez un code dans quelques instants. Vérifiez aussi vos courriers indésirables.',
  signin: 'Identifiants incorrects. Vérifiez votre adresse e-mail et votre mot de passe.',
  forgot: 'Si cette adresse correspond à un compte, la procédure de réinitialisation a été envoyée.',
} as const;

function roleFromAccessToken(token: string): PortalRole | undefined {
  try {
    const encoded = token.split('.')[1];
    if (!encoded || typeof globalThis.atob !== 'function') return undefined;
    const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(encoded.length / 4) * 4, '=');
    return normalizeRole((JSON.parse(globalThis.atob(normalized)) as { app_role?: unknown }).app_role);
  } catch {
    return undefined;
  }
}

export function AuthScreen({ initialMode = 'signin', onPasswordUpdated }: { initialMode?: AuthMode; onPasswordUpdated?: () => Promise<void> | void }) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<'error' | 'success'>('error');
  const [emailPurpose, setEmailPurpose] = useState<'signup' | 'recovery'>('signup');
  const [otpType, setOtpType] = useState<OtpType>('signup');
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const cooldownLocked = busy || resendCooldown > 0;

  const normalizedEmail = email.trim().toLowerCase();
  const passwordValid = password.length >= 8;
  const formValid = useMemo(() => {
    if (mode === 'forgot') return /^\S+@\S+\.\S+$/.test(normalizedEmail);
    if (mode === 'otp' || mode === 'check-email') return false;
    if (mode === 'reset') return passwordValid && password === confirmPassword;
    if (mode === 'signup') return fullName.trim().length >= 2 && phone.trim().length >= 8 && /^\S+@\S+\.\S+$/.test(normalizedEmail) && passwordValid && password === confirmPassword;
    return /^\S+@\S+\.\S+$/.test(normalizedEmail) && passwordValid;
  }, [confirmPassword, fullName, mode, normalizedEmail, password, passwordValid, phone]);

  const changeMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setMessage(null);
    setPassword('');
    setConfirmPassword('');
  };

  const submit = async () => {
    if (!supabase || !formValid || busy) return;
    setBusy(true);
    setMessage(null);
    setMessageType('error');
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
        if (error) throw error;
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: { data: { full_name: fullName.trim(), phone: phone.trim() } },
        });
        if (error) throw error;
        if (!data.session) {
          setEmailPurpose('signup');
          setOtpType('signup');
          changeMode('otp');
        }
      } else if (mode === 'forgot') {
        const redirectTo = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : undefined;
        const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, { redirectTo });
        if (error) throw error;
        setEmailPurpose('recovery');
        changeMode('check-email');
      } else if (mode === 'reset') {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setMessageType('success');
        setMessage('Votre mot de passe a été modifié. Vous pouvez maintenant vous reconnecter.');
        await onPasswordUpdated?.();
      }
    } catch (error) {
      const neutral = mode === 'signup' ? neutralAuthCopy.signup : mode === 'forgot' ? neutralAuthCopy.forgot : mode === 'signin' ? neutralAuthCopy.signin : 'Une erreur est survenue. Réessayez.';
      setMessage(safeAuthMessage(error, neutral));
    } finally {
      setBusy(false);
    }
  };

  const sendLoginOtp = async () => {
    if (!supabase || !/^\S+@\S+\.\S+$/.test(normalizedEmail) || cooldownLocked) {
      setMessageType('error');
      setMessage('Saisissez d’abord une adresse e-mail valide.');
      return;
    }
    setBusy(true);
    setMessage(null);
    const { error } = await supabase.auth.signInWithOtp({ email: normalizedEmail, options: { shouldCreateUser: false } });
    setBusy(false);
    if (error) {
      setMessageType('error');
      setMessage(safeAuthMessage(error, neutralAuthCopy.otp));
      return;
    }
    setOtpType('email');
    setResendCooldown(30);
    changeMode('otp');
  };

  const resendEmail = async () => {
    if (!supabase || !normalizedEmail || cooldownLocked) return;
    setBusy(true);
    setMessage(null);
    setResendCooldown(30);
    const redirectTo = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : undefined;
    const { error } = emailPurpose === 'signup'
      ? await supabase.auth.resend({ type: 'signup', email: normalizedEmail })
      : await supabase.auth.resetPasswordForEmail(normalizedEmail, { redirectTo });
    setBusy(false);
    setMessageType(error ? 'error' : 'success');
    setMessage(error ? safeAuthMessage(error, neutralAuthCopy.forgot) : 'Un nouvel e-mail de confirmation a été envoyé.');
  };

  const content = authCopy[mode];
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollContent}>
      <View style={styles.brand}><View style={styles.logo}><Ionicons name="water" size={27} color={colors.navy} /></View><View><Heading size={25} style={{ color: '#fff' }}>WashNow</Heading><AppText style={styles.caption}>Precision automotive</AppText></View></View>
      <Card style={styles.card}>
        <View style={styles.secureRow}><Badge label="ESPACE SÉCURISÉ" tone="success" /><View style={styles.lock}><Ionicons name="lock-closed" size={14} color={colors.success} /><AppText style={styles.lockText}>Connexion protégée</AppText></View></View>
        <Heading size={28} style={{ marginTop: 15 }}>{content.title}</Heading>
        <AppText style={styles.muted}>{content.subtitle}</AppText>

        {mode === 'otp' ? <OtpVerification email={normalizedEmail} type={otpType} onBack={() => changeMode(otpType === 'signup' ? 'signup' : 'signin')} /> : mode === 'check-email' ? <View style={styles.checkEmail}>
          <View style={styles.mailIcon}><Ionicons name="mail" size={33} color={colors.navy} /></View>
          <Heading size={20}>Consultez votre boîte mail</Heading>
          <AppText style={styles.centeredMuted}>Nous avons envoyé les instructions à{`\n`}<AppText style={styles.emailStrong}>{normalizedEmail}</AppText></AppText>
          {message ? <Message type={messageType} text={message} /> : null}
          <Button label={resendCooldown > 0 ? `Renvoyer dans ${resendCooldown}s` : busy ? 'Envoi…' : 'Renvoyer l’e-mail'} kind="outline" disabled={cooldownLocked} onPress={resendEmail} />
          <Button label="Retour à la connexion" kind="ghost" onPress={() => changeMode('signin')} />
        </View> : <View style={styles.form}>
          {mode === 'signup' ? <>
            <Field label="Nom complet" value={fullName} onChangeText={setFullName} placeholder="Aymen Ben Salem" autoComplete="name" icon="person-outline" />
            <Field label="Téléphone" value={phone} onChangeText={setPhone} placeholder="+216 20 000 000" autoComplete="tel" keyboardType="phone-pad" icon="call-outline" />
          </> : null}
          {mode !== 'reset' ? <Field label="Adresse e-mail" value={email} onChangeText={setEmail} placeholder="vous@exemple.tn" autoComplete="email" keyboardType="email-address" icon="mail-outline" /> : null}
          {mode === 'signin' || mode === 'signup' || mode === 'reset' ? <>
            <Field label={mode === 'reset' ? 'Nouveau mot de passe' : 'Mot de passe'} value={password} onChangeText={setPassword} placeholder="8 caractères minimum" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} secureTextEntry={!showPassword} icon="lock-closed-outline" rightAction={<Pressable accessibilityRole="button" accessibilityLabel={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onPress={() => setShowPassword((current) => !current)} hitSlop={10}><Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={21} color={colors.muted} /></Pressable>} />
            {mode !== 'signin' ? <Field label="Confirmer le mot de passe" value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Répétez le mot de passe" autoComplete="new-password" secureTextEntry={!showPassword} icon="shield-checkmark-outline" /> : null}
            {mode !== 'signin' ? <View style={styles.passwordRule}><Ionicons name={passwordValid ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={passwordValid ? colors.success : colors.muted} /><AppText style={[styles.ruleText, passwordValid && styles.ruleValid]}>Au moins 8 caractères</AppText></View> : null}
          </> : null}
          {mode === 'signin' ? <Pressable onPress={() => changeMode('forgot')} style={styles.forgotLink}><AppText style={styles.linkText}>Mot de passe oublié ?</AppText></Pressable> : null}
          {message ? <Message type={messageType} text={message} /> : null}
          <Button label={busy ? content.busyLabel : content.action} icon={busy ? undefined : content.icon} kind="accent" disabled={busy || !formValid} onPress={submit} />
          {busy ? <ActivityIndicator color={colors.aqua} /> : null}
          {mode === 'signin' ? <><View style={styles.divider}><View style={styles.dividerLine} /><AppText style={styles.dividerText}>OU</AppText><View style={styles.dividerLine} /></View><Button label={resendCooldown > 0 ? `Code dans ${resendCooldown}s` : 'Recevoir un code OTP'} icon="keypad-outline" kind="outline" disabled={cooldownLocked} onPress={sendLoginOtp} /><AuthSwitch prefix="Nouveau sur WashNow ?" action="Créer un compte" onPress={() => changeMode('signup')} /></> : null}
          {mode === 'signup' ? <><AppText style={styles.terms}>En créant un compte, vous acceptez les conditions d’utilisation et la politique de confidentialité.</AppText><AuthSwitch prefix="Déjà inscrit ?" action="Se connecter" onPress={() => changeMode('signin')} /></> : null}
          {mode === 'forgot' ? <Button label="Retour à la connexion" icon="arrow-back" kind="ghost" onPress={() => changeMode('signin')} /> : null}
        </View>}
      </Card>
      <AppText style={styles.footer}>Vos informations sont chiffrées et protégées.</AppText>
    </ScrollView>
  </KeyboardAvoidingView>;
}

const authCopy: Record<AuthMode, { title: string; subtitle: string; action: string; busyLabel: string; icon: React.ComponentProps<typeof Ionicons>['name'] }> = {
  signin: { title: 'Bon retour', subtitle: 'Connectez-vous pour retrouver vos véhicules et réservations.', action: 'Se connecter', busyLabel: 'Connexion…', icon: 'arrow-forward' },
  signup: { title: 'Créer votre compte', subtitle: 'Réservez votre prochain lavage en quelques secondes.', action: 'Créer mon compte', busyLabel: 'Création…', icon: 'person-add-outline' },
  forgot: { title: 'Mot de passe oublié ?', subtitle: 'Saisissez votre e-mail. Nous vous enverrons un lien sécurisé.', action: 'Envoyer le lien', busyLabel: 'Envoi…', icon: 'mail-outline' },
  reset: { title: 'Nouveau mot de passe', subtitle: 'Choisissez un nouveau mot de passe sécurisé pour votre compte.', action: 'Enregistrer le mot de passe', busyLabel: 'Enregistrement…', icon: 'shield-checkmark-outline' },
  'check-email': { title: 'E-mail envoyé', subtitle: 'Une dernière étape est nécessaire pour sécuriser votre compte.', action: '', busyLabel: '', icon: 'mail-outline' },
  otp: { title: 'Vérifiez votre e-mail', subtitle: 'Saisissez le code de sécurité reçu par e-mail.', action: '', busyLabel: '', icon: 'keypad-outline' },
};

function OtpVerification({ email, type, onBack }: { email: string; type: OtpType; onBack: () => void }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(30);
  const inputRef = useRef<TextInput>(null);
  const lastSubmitted = useRef('');
  const shakeX = useRef(new Animated.Value(0)).current;
  const successScale = useRef(new Animated.Value(1)).current;
  const digitScales = useRef(Array.from({ length: 6 }, () => new Animated.Value(1))).current;

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  useEffect(() => {
    const index = Math.min(code.length, 5);
    Animated.sequence([
      Animated.timing(digitScales[index]!, { toValue: 1.1, duration: 90, useNativeDriver: true }),
      Animated.spring(digitScales[index]!, { toValue: 1, friction: 5, tension: 130, useNativeDriver: true }),
    ]).start();
  }, [code, digitScales]);

  const animateError = useCallback(() => {
    Animated.sequence([
      Animated.timing(shakeX, { toValue: -10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 10, duration: 80, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: -7, duration: 70, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 0, duration: 65, useNativeDriver: true }),
    ]).start();
  }, [shakeX]);

  const verify = useCallback(async (token: string) => {
    if (!supabase) return;
    setBusy(true);
    setError(null);
    const { error: verifyError } = await supabase.auth.verifyOtp({ email, token, type });
    setBusy(false);
    if (verifyError) {
      setError('Code incorrect ou expiré. Vérifiez le code et réessayez.');
      animateError();
      setTimeout(() => {
        setCode('');
        lastSubmitted.current = '';
        inputRef.current?.focus();
      }, 420);
      return;
    }
    setVerified(true);
    Animated.sequence([
      Animated.spring(successScale, { toValue: 1.12, friction: 4, tension: 100, useNativeDriver: true }),
      Animated.spring(successScale, { toValue: 1, friction: 5, tension: 100, useNativeDriver: true }),
    ]).start();
  }, [animateError, email, successScale, type]);

  useEffect(() => {
    if (code.length !== 6 || code === lastSubmitted.current || busy) return;
    lastSubmitted.current = code;
    void verify(code);
  }, [busy, code, verify]);

  const resend = async () => {
    if (!supabase || countdown > 0 || busy) return;
    setBusy(true);
    setError(null);
    const result = type === 'signup'
      ? await supabase.auth.resend({ type: 'signup', email })
      : await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    setBusy(false);
    if (result.error) {
      setError(safeAuthMessage(result.error, 'Impossible de renvoyer le code pour le moment. Réessayez dans quelques instants.'));
      animateError();
      return;
    }
    setCode('');
    lastSubmitted.current = '';
    setCountdown(30);
    inputRef.current?.focus();
  };

  return <View style={styles.otpSection}>
    <Animated.View style={[styles.otpHeroIcon, verified && styles.otpHeroSuccess, { transform: [{ scale: successScale }] }]}><Ionicons name={verified ? 'checkmark' : 'keypad'} size={32} color={colors.navy} /></Animated.View>
    <AppText style={styles.centeredMuted}>Code envoyé à{`\n`}<AppText style={styles.emailStrong}>{email}</AppText></AppText>
    <Pressable accessibilityRole="button" accessibilityLabel="Saisir le code à six chiffres" onPress={() => inputRef.current?.focus()}>
      <Animated.View style={[styles.otpRow, { transform: [{ translateX: shakeX }] }]}>
        {Array.from({ length: 6 }, (_, index) => {
          const value = code[index] ?? '';
          const active = !verified && index === Math.min(code.length, 5);
          return <Animated.View key={index} style={[styles.otpDigit, active && styles.otpDigitActive, value && styles.otpDigitFilled, verified && styles.otpDigitSuccess, { transform: [{ scale: digitScales[index]! }] }]}><AppText style={styles.otpDigitText}>{verified ? '✓' : value}</AppText></Animated.View>;
        })}
      </Animated.View>
      <TextInput ref={inputRef} value={code} onChangeText={(value) => { setError(null); setCode(value.replace(/\D/g, '').slice(0, 6)); }} keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="one-time-code" maxLength={6} autoFocus caretHidden style={styles.otpHiddenInput} editable={!busy && !verified} />
    </Pressable>
    {busy ? <View style={styles.verifying}><ActivityIndicator color={colors.aqua} /><AppText style={styles.switchText}>Vérification du code…</AppText></View> : null}
    {verified ? <Message type="success" text="Code validé. Connexion en cours…" /> : null}
    {error ? <Message type="error" text={error} /> : null}
    {!verified ? <><Pressable disabled={countdown > 0 || busy} onPress={resend} hitSlop={8}><AppText style={[styles.linkText, countdown > 0 && styles.linkDisabled]}>{countdown > 0 ? `Renvoyer le code dans ${countdown}s` : 'Renvoyer un nouveau code'}</AppText></Pressable><Button label="Modifier l’adresse e-mail" icon="arrow-back" kind="ghost" onPress={onBack} /></> : null}
  </View>;
}

function AuthSwitch({ prefix, action, onPress }: { prefix: string; action: string; onPress: () => void }) {
  return <View style={styles.switchRow}><AppText style={styles.switchText}>{prefix}</AppText><Pressable onPress={onPress} hitSlop={8}><AppText style={styles.linkText}>{action}</AppText></Pressable></View>;
}

function Message({ type, text }: { type: 'error' | 'success'; text: string }) {
  return <View style={[styles.message, type === 'error' ? styles.messageError : styles.messageSuccess]}><Ionicons name={type === 'error' ? 'alert-circle' : 'checkmark-circle'} size={18} color={type === 'error' ? colors.danger : colors.success} /><AppText style={{ flex: 1 }}>{text}</AppText></View>;
}

function Field({ label, icon, rightAction, ...props }: React.ComponentProps<typeof TextInput> & { label: string; icon: React.ComponentProps<typeof Ionicons>['name']; rightAction?: React.ReactNode }) {
  return <View style={{ gap: 6 }}><AppText style={styles.label}>{label}</AppText><View style={styles.inputShell}><Ionicons name={icon} size={19} color={colors.muted} /><TextInput {...props} autoCapitalize="none" placeholderTextColor="#94A3B8" style={styles.input} />{rightAction}</View></View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.navyDeep },
  scrollContent: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 24, padding: 20, paddingVertical: 36 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  logo: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cyan },
  caption: { color: '#91A6BE', fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.8 },
  card: { width: '100%', maxWidth: 500, padding: 24 },
  secureRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 9 },
  lock: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  lockText: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  muted: { color: colors.muted, marginTop: 7, lineHeight: 20 },
  centeredMuted: { color: colors.muted, textAlign: 'center', lineHeight: 22 },
  emailStrong: { color: colors.text, fontWeight: '900' },
  form: { gap: 14, marginTop: 22 },
  label: { color: colors.text, fontSize: 12, fontWeight: '800' },
  inputShell: { minHeight: 52, borderWidth: 1, borderColor: colors.border, borderRadius: 13, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface },
  input: { flex: 1, minWidth: 0, color: colors.text, fontFamily: font.body, fontSize: 14, paddingVertical: 13 },
  forgotLink: { alignSelf: 'flex-end', marginTop: -4 },
  linkText: { color: colors.aqua, fontWeight: '900', fontSize: 12 },
  switchRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 5, marginTop: 3 },
  switchText: { color: colors.muted, fontSize: 12 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 2 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { color: colors.muted, fontSize: 10, fontWeight: '900' },
  terms: { color: colors.muted, fontSize: 10, lineHeight: 16, textAlign: 'center' },
  passwordRule: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -5 },
  ruleText: { color: colors.muted, fontSize: 11 },
  ruleValid: { color: colors.success },
  message: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 11, borderRadius: 12 },
  messageError: { backgroundColor: colors.dangerSoft },
  messageSuccess: { backgroundColor: colors.successSoft },
  checkEmail: { alignItems: 'center', gap: 14, paddingTop: 25 },
  mailIcon: { width: 72, height: 72, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cyanSoft },
  otpSection: { alignItems: 'center', gap: 16, paddingTop: 22 },
  otpHeroIcon: { width: 70, height: 70, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cyanSoft },
  otpHeroSuccess: { backgroundColor: colors.successSoft },
  otpRow: { width: '100%', flexDirection: 'row', justifyContent: 'center', gap: 5, marginVertical: 5 },
  otpDigit: { flex: 1, minWidth: 30, maxWidth: 42, height: 56, borderRadius: 13, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceAlt },
  otpDigitActive: { borderWidth: 2, borderColor: colors.aqua, backgroundColor: colors.surface },
  otpDigitFilled: { borderColor: colors.navy, backgroundColor: colors.surface },
  otpDigitSuccess: { borderColor: colors.success, backgroundColor: colors.successSoft },
  otpDigitText: { color: colors.navy, fontSize: 22, fontWeight: '900' },
  otpHiddenInput: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  verifying: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  linkDisabled: { color: colors.muted },
  footer: { color: '#91A6BE', fontSize: 11, textAlign: 'center' },
});
