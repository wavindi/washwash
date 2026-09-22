import React, { useState } from 'react';
import { SafeAreaView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText, Badge, Button, Card, Heading } from './components';
import { colors } from './theme';
import { PortalRole } from './types';

const roleSteps: Record<PortalRole, { icon: React.ComponentProps<typeof Ionicons>['name']; title: string; body: string }[]> = {
  customer: [
    { icon: 'car-sport-outline', title: 'Ajoutez votre véhicule', body: 'Votre véhicule principal sera présélectionné pour réserver plus vite.' },
    { icon: 'location-outline', title: 'Choisissez une station', body: 'Nous proposons les centres et créneaux les plus proches.' },
    { icon: 'notifications-outline', title: 'Suivez votre lavage', body: 'Recevez les confirmations et chaque changement de statut.' },
  ],
  worker: [
    { icon: 'file-tray-full-outline', title: 'Validez les demandes', body: 'Acceptez les réservations entrantes sans voir les données personnelles.' },
    { icon: 'construct-outline', title: 'Pilotez la file', body: 'Démarrez, terminez et ajoutez les lavages sans rendez-vous.' },
    { icon: 'notifications-outline', title: 'Recevez vos missions', body: 'Une alerte apparaît quand le propriétaire vous affecte un lavage.' },
  ],
  owner: [
    { icon: 'notifications-outline', title: 'Gardez le contrôle', body: 'Vous êtes informé dès qu’un travailleur approuve une réservation.' },
    { icon: 'people-outline', title: 'Affectez votre équipe', body: 'Assignez chaque lavage au travailleur disponible.' },
    { icon: 'analytics-outline', title: 'Suivez le centre', body: 'Planning, capacité et performance restent accessibles au même endroit.' },
  ],
  super_admin: [
    { icon: 'shield-checkmark-outline', title: 'Administration sécurisée', body: 'Contrôlez les comptes, centres et réservations depuis un espace isolé.' },
  ],
};

export function OnboardingScreen({ name, role, onComplete }: { name: string; role: PortalRole; onComplete: () => Promise<void> | void }) {
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const steps = roleSteps[role];
  const current = steps[step]!;
  const finish = async () => {
    setBusy(true); setError(null);
    try { await onComplete(); }
    catch (nextError) { setError(nextError instanceof Error ? nextError.message : 'Impossible de terminer la configuration.'); }
    finally { setBusy(false); }
  };
  return <SafeAreaView style={styles.screen}><View style={styles.wrap}>
    <View style={styles.brand}><Ionicons name="water" size={25} color={colors.navy} /><Heading size={24} style={{ color: '#fff' }}>WashNow</Heading></View>
    <Card style={styles.card}>
      <Badge label={`PREMIÈRE CONNEXION · ${step + 1}/${steps.length}`} tone="info" />
      <View style={styles.icon}><Ionicons name={current.icon} size={39} color={colors.navy} /></View>
      <AppText style={styles.hello}>Bienvenue {name.split(' ')[0]}</AppText>
      <Heading size={29} style={{ textAlign: 'center' }}>{current.title}</Heading>
      <AppText style={styles.body}>{current.body}</AppText>
      <View style={styles.dots}>{steps.map((_, index) => <View key={index} style={[styles.dot, index === step && styles.dotActive]} />)}</View>
      {error ? <AppText style={styles.error}>{error}</AppText> : null}
      <Button label={busy ? 'Configuration…' : step === steps.length - 1 ? 'Accéder à mon espace' : 'Continuer'} icon="arrow-forward" kind="accent" disabled={busy} onPress={() => step === steps.length - 1 ? void finish() : setStep((value) => value + 1)} />
      {step > 0 ? <Button label="Retour" kind="ghost" onPress={() => setStep((value) => value - 1)} /> : null}
    </Card>
  </View></SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.navyDeep },
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, gap: 22 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  card: { width: '100%', maxWidth: 520, alignItems: 'center', gap: 14, padding: 28 },
  icon: { width: 86, height: 86, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cyanSoft, marginTop: 8 },
  hello: { color: colors.aqua, fontWeight: '900', fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.7 },
  body: { color: colors.muted, textAlign: 'center', lineHeight: 22, maxWidth: 390 },
  dots: { flexDirection: 'row', gap: 7, marginVertical: 5 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotActive: { width: 24, backgroundColor: colors.aqua },
  error: { color: colors.danger, textAlign: 'center' },
});
