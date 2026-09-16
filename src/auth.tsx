import React, { useEffect, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { ActivityIndicator, KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText, Badge, Button, Card, Heading } from './components';
import { colors, font } from './theme';
import { BusinessMemberRole, PortalRole } from './types';
import { supabase } from './lib/supabase';

export type AuthProfile = { id: string; fullName: string; role: PortalRole; memberRole?: BusinessMemberRole; organizationId?: string };

export function useAuthSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let mounted = true;
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!mounted) return;
      if (sessionError) setError(sessionError.message);
      setSession(data.session);
      if (!data.session) setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) {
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
    if (!client || !session) return;
    let mounted = true;
    setLoading(true);
    client.from('profiles').select('id, full_name, role').eq('id', session.user.id).single().then(async ({ data, error: profileError }) => {
      if (!mounted) return;
      if (profileError) setError(profileError.message);
      else {
        const role = data.role as PortalRole;
        let membership: { member_role: BusinessMemberRole; organization_id: string } | null = null;
        if (role === 'business') {
          const result = await client.from('organization_members').select('member_role, organization_id').eq('user_id', data.id).limit(1).maybeSingle();
          if (result.error) setError(result.error.message);
          membership = result.data as { member_role: BusinessMemberRole; organization_id: string } | null;
        }
        if (mounted) setProfile({ id: data.id, fullName: data.full_name, role, memberRole: membership?.member_role, organizationId: membership?.organization_id });
      }
      setLoading(false);
    });
    return () => { mounted = false; };
  }, [session]);

  return {
    session,
    profile,
    loading,
    error,
    clearError: () => setError(null),
    signOut: async () => { await supabase?.auth.signOut(); },
  };
}

export function AuthScreen() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const submit = async () => {
    if (!supabase || !email.trim() || password.length < 8 || (mode === 'signup' && fullName.trim().length < 2)) return;
    setBusy(true);
    setMessage(null);
    const result = mode === 'signin'
      ? await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
      : await supabase.auth.signUp({ email: email.trim().toLowerCase(), password, options: { data: { full_name: fullName.trim() } } });
    setBusy(false);
    if (result.error) setMessage(result.error.message);
    else if (mode === 'signup' && !result.data.session) setMessage('Compte créé. Vérifiez votre e-mail pour confirmer votre inscription.');
  };

  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}>
    <View style={styles.brand}><View style={styles.logo}><Ionicons name="water" size={27} color={colors.navy} /></View><View><Heading size={25} style={{ color: '#fff' }}>WashNow</Heading><AppText style={styles.caption}>Precision automotive</AppText></View></View>
    <Card style={styles.card}>
      <Badge label="ESPACE SÉCURISÉ" tone="success" />
      <Heading size={28} style={{ marginTop: 15 }}>{mode === 'signin' ? 'Bon retour' : 'Créer votre compte'}</Heading>
      <AppText style={styles.muted}>{mode === 'signin' ? 'Connectez-vous pour retrouver vos véhicules et réservations.' : 'Commencez à réserver vos lavages en quelques secondes.'}</AppText>
      <View style={styles.form}>
        {mode === 'signup' ? <Field label="Nom complet" value={fullName} onChangeText={setFullName} placeholder="Aymen Ben Salem" autoComplete="name" /> : null}
        <Field label="Adresse e-mail" value={email} onChangeText={setEmail} placeholder="vous@exemple.tn" autoComplete="email" keyboardType="email-address" />
        <Field label="Mot de passe" value={password} onChangeText={setPassword} placeholder="8 caractères minimum" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} secureTextEntry />
        {message ? <View style={styles.message}><Ionicons name="information-circle" size={18} color={colors.aqua} /><AppText style={{ flex: 1 }}>{message}</AppText></View> : null}
        <Button label={busy ? 'Connexion…' : mode === 'signin' ? 'Se connecter' : 'Créer mon compte'} icon={busy ? undefined : 'arrow-forward'} kind="accent" disabled={busy || !email.trim() || password.length < 8 || (mode === 'signup' && fullName.trim().length < 2)} onPress={submit} />
        {busy ? <ActivityIndicator color={colors.aqua} /> : null}
      </View>
      <Button label={mode === 'signin' ? 'Pas encore de compte ? S’inscrire' : 'Déjà inscrit ? Se connecter'} kind="ghost" onPress={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setMessage(null); }} />
    </Card>
  </KeyboardAvoidingView>;
}

function Field({ label, ...props }: React.ComponentProps<typeof TextInput> & { label: string }) {
  return <View style={{ gap: 6 }}><AppText style={styles.label}>{label}</AppText><TextInput {...props} autoCapitalize="none" placeholderTextColor="#94A3B8" style={styles.input} /></View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24, padding: 20, backgroundColor: colors.navyDeep },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  logo: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cyan },
  caption: { color: '#91A6BE', fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.8 },
  card: { width: '100%', maxWidth: 480, padding: 24 },
  muted: { color: colors.muted, marginTop: 7 },
  form: { gap: 14, marginTop: 22 },
  label: { color: colors.text, fontSize: 12, fontWeight: '800' },
  input: { minHeight: 50, borderWidth: 1, borderColor: colors.border, borderRadius: 13, paddingHorizontal: 14, color: colors.text, backgroundColor: colors.surface, fontFamily: font.body, fontSize: 14 },
  message: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 11, borderRadius: 12, backgroundColor: colors.infoSoft },
});
