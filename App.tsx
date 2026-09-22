import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, SafeAreaView, ScrollView, StatusBar as NativeStatusBar, StyleSheet, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { AdminPortal } from './src/AdminPortal';
import { OwnerPortal } from './src/OwnerPortal';
import { WorkerPortal } from './src/WorkerPortal';
import { AppText, Badge, Button, Card, Entrance, Heading, IconName, MotionPressable, Toast } from './src/components';
import { CustomerPortal } from './src/CustomerPortal';
import { initialBookings, initialCustomerProfile, initialVehicles, stations as demoStations } from './src/data';
import { colors } from './src/theme';
import { AppNotification, AvailabilitySlotDraft, Booking, CustomerProfile, ManualWashDraft, PortalRole, Station, Vehicle, WorkerOption } from './src/types';
import { bookingDisplayDateTime } from './src/dates';
import { loadState, saveState } from './src/storage';
import { AuthScreen, useAuthSession } from './src/auth';
import { backendConfigured, config } from './src/config';
import { cancelBooking as cancelRemoteBooking, createAvailabilitySlot as createRemoteAvailabilitySlot, createBooking as createRemoteBooking, createManualWash as createRemoteManualWash, createVehicle as createRemoteVehicle, inviteOrganizationMember, loadBookings, loadCustomerProfile, loadNotifications, loadOrganizationWorkers, loadStations, loadVehicles, loadWorkerQueue, markNotificationRead as markRemoteNotificationRead, reassignBooking as reassignRemoteBooking, rescheduleBooking as rescheduleRemoteBooking, setAvailabilityVisibility as setRemoteAvailabilityVisibility, transitionBooking, updateCustomerProfile as updateRemoteCustomerProfile } from './src/services/backend';
import { ErrorBoundary } from './src/ErrorBoundary';
import { OnboardingScreen } from './src/OnboardingScreen';

const roleOptions: { role: PortalRole; title: string; label: string; body: string; icon: IconName; color: string }[] = [
  { role: 'customer', title: 'Client', label: 'Réserver un lavage', body: 'Trouvez une station, gérez vos véhicules et suivez vos réservations.', icon: 'water-outline', color: colors.aqua },
  { role: 'worker', title: 'Travailleur', label: 'Gérer les lavages', body: 'Pilotez la file des baies sans accéder aux données personnelles ou financières.', icon: 'construct-outline', color: colors.success },
  { role: 'owner', title: 'Propriétaire', label: 'Gérer mon centre', body: 'Pilotez les baies, l’équipe, les demandes et la performance quotidienne.', icon: 'business-outline', color: colors.cyan },
  { role: 'super_admin', title: 'Super administrateur', label: 'Administrer WashNow', body: 'Supervisez les utilisateurs, partenaires, stations et indicateurs réseau.', icon: 'shield-checkmark-outline', color: colors.warning },
];

function AppContent() {
  const auth = useAuthSession();
  const [role, setRole] = useState<PortalRole | null>(null);
  const [rolePickerOpen, setRolePickerOpen] = useState(false);
  const [bookings, setBookings] = useState<Booking[]>(initialBookings);
  const [vehicles, setVehicles] = useState<Vehicle[]>(initialVehicles);
  const [stationCatalog, setStationCatalog] = useState<Station[]>(demoStations);
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile>(initialCustomerProfile);
  const [workers, setWorkers] = useState<WorkerOption[]>([{ id: 'worker-anis', fullName: 'Anis B.' }, { id: 'worker-mehdi', fullName: 'Mehdi K.' }]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notice, setNotice] = useState<{ id: number; message: string } | null>(null);
  const [hydrated, setHydrated] = useState(!config.demoMode);
  const [remoteLoading, setRemoteLoading] = useState(!config.demoMode);
  const [backendError, setBackendError] = useState<string | null>(null);
  const showNotice = (message: string) => setNotice({ id: Date.now(), message });
  const hideNotice = useCallback(() => setNotice(null), []);

  useEffect(() => {
    if (!config.demoMode) return;
    let active = true;
    loadState().then((saved) => {
      if (!active || !saved) return;
      if (saved.role !== undefined) setRole(saved.role);
      if (saved.bookings) setBookings(saved.bookings);
      if (saved.vehicles) setVehicles(saved.vehicles);
      if (saved.profile) setCustomerProfile(saved.profile);
    }).finally(() => { if (active) setHydrated(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (hydrated && config.demoMode) saveState({ role, bookings, vehicles, profile: customerProfile });
  }, [bookings, customerProfile, hydrated, role, vehicles]);

  const refreshRemoteData = useCallback(async () => {
    if (config.demoMode || !auth.profile) return;
    setRemoteLoading(true);
    setBackendError(null);
    try {
      const shouldLoadNotifications = auth.profile.role === 'owner' || auth.profile.role === 'worker';
      const [nextBookings, nextStations, nextNotifications] = await Promise.all([
        auth.profile.role === 'worker' ? loadWorkerQueue() : loadBookings(),
        loadStations(),
        shouldLoadNotifications ? loadNotifications() : Promise.resolve([]),
      ]);
      setBookings(nextBookings);
      setStationCatalog(nextStations);
      setNotifications(nextNotifications);
      if (auth.profile.role === 'customer') {
        const [nextVehicles, nextProfile] = await Promise.all([loadVehicles(), loadCustomerProfile()]);
        setVehicles(nextVehicles);
        setCustomerProfile(nextProfile);
      }
      if (auth.profile.role === 'owner' && auth.profile.organizationId) setWorkers(await loadOrganizationWorkers(auth.profile.organizationId));
    } catch (error) {
      setBackendError(error instanceof Error ? error.message : 'Impossible de synchroniser les données.');
    } finally {
      setRemoteLoading(false);
    }
  }, [auth.profile]);

  useEffect(() => { void refreshRemoteData(); }, [refreshRemoteData]);

  const chooseRole = (next: PortalRole) => {
    setRole(next);
    setRolePickerOpen(false);
  };
  const updateBooking = async (id: string, status: Booking['status']) => {
    if (!config.demoMode) {
      const current = bookings.find((item) => item.id === id);
      if (!current?.version) throw new Error('Version de réservation manquante.');
      await transitionBooking(id, status, current.version);
      await refreshRemoteData();
      showNotice(status === 'confirmed' ? 'Réservation acceptée et client informé.' : 'Statut de la réservation mis à jour.');
      return;
    }
    setBookings((current) => current.map((item) => item.id === id ? { ...item, status } : item));
    if (role === 'worker' && status === 'confirmed') {
      const booking = bookings.find((item) => item.id === id);
      setNotifications((current) => [{ id: `notice-${Date.now()}`, title: 'Réservation approuvée', body: `Un travailleur a approuvé ${booking?.vehicle ?? 'une réservation'} pour ${booking?.time ?? 'le prochain créneau'}.`, createdAt: new Date().toISOString(), read: false, bookingId: id, recipientRole: 'owner' }, ...current]);
    }
    showNotice(status === 'confirmed' ? 'Réservation acceptée et client informé.' : 'Statut de la réservation mis à jour.');
  };

  const createBooking = async (booking: Booking) => {
    if (config.demoMode) {
      setBookings((current) => [booking, ...current]);
    } else {
      if (!booking.stationId || !booking.serviceId || !booking.vehicleId || !booking.startsAt) throw new Error('Informations de réservation incomplètes.');
      await createRemoteBooking({ stationId: booking.stationId, serviceId: booking.serviceId, vehicleId: booking.vehicleId, startsAt: booking.startsAt });
      await refreshRemoteData();
    }
    showNotice('Demande envoyée — la station va la confirmer.');
  };

  const addVehicle = async (vehicle: Vehicle) => {
    if (config.demoMode) setVehicles((current) => [...current, vehicle]);
    else {
      await createRemoteVehicle({ make: vehicle.make, model: vehicle.model, year: vehicle.year, plate: vehicle.plate, color: vehicle.color, category: vehicle.category });
      await refreshRemoteData();
    }
    showNotice('Véhicule ajouté à votre garage.');
  };

  const cancelBooking = async (id: string) => {
    if (config.demoMode) {
      setBookings((current) => current.map((item) => item.id === id ? { ...item, status: 'cancelled' } : item));
    } else {
      const current = bookings.find((item) => item.id === id);
      if (!current?.version) throw new Error('Version de réservation manquante.');
      await cancelRemoteBooking(id, current.version);
      await refreshRemoteData();
    }
    showNotice('Réservation annulée.');
  };

  const rescheduleBooking = async (id: string, startsAt: string) => {
    if (config.demoMode) {
      const display = bookingDisplayDateTime(startsAt);
      setBookings((current) => current.map((item) => item.id === id ? { ...item, startsAt, ...display, version: (item.version ?? 0) + 1 } : item));
    } else {
      const current = bookings.find((item) => item.id === id);
      if (!current?.version) throw new Error('Version de réservation manquante.');
      await rescheduleRemoteBooking(id, startsAt, current.version);
      await refreshRemoteData();
    }
    showNotice('Nouveau créneau enregistré.');
  };

  const createManualWash = async (input: ManualWashDraft) => {
    if (config.demoMode) {
      const station = stationCatalog.find((item) => item.id === input.stationId);
      const service = station?.serviceOptions?.find((item) => item.id === input.serviceId);
      const display = bookingDisplayDateTime(input.startsAt);
      setBookings((current) => [{ id: `MAN-${Date.now().toString().slice(-6)}`, customer: '', station: station?.name ?? 'Station', stationId: input.stationId, vehicle: `${input.model} · ${input.plate.toUpperCase()}`, vehicleColor: input.color, service: service?.name ?? 'Lavage manuel', serviceId: input.serviceId, ...display, startsAt: input.startsAt, total: service?.price ?? 0, status: 'confirmed', walkIn: true }, ...current]);
    } else {
      await createRemoteManualWash(input);
      await refreshRemoteData();
    }
    showNotice('Lavage manuel ajouté au planning.');
  };

  const createAvailability = async (input: AvailabilitySlotDraft) => {
    if (config.demoMode) {
      setStationCatalog((current) => current.map((station) => station.id === input.stationId ? { ...station, availabilitySlots: [...(station.availabilitySlots ?? []), { ...input, id: `slot-${Date.now()}` }] } : station));
    } else {
      await createRemoteAvailabilitySlot(input);
      await refreshRemoteData();
    }
    showNotice('Créneau de disponibilité ajouté.');
  };

  const setAvailabilityVisibility = async (id: string, visible: boolean) => {
    if (config.demoMode) {
      setStationCatalog((current) => current.map((station) => ({ ...station, availabilitySlots: station.availabilitySlots?.map((slot) => slot.id === id ? { ...slot, visible } : slot) })));
    } else {
      await setRemoteAvailabilityVisibility(id, visible);
      await refreshRemoteData();
    }
    showNotice(visible ? 'Créneau visible aux clients.' : 'Créneau masqué aux clients.');
  };

  const inviteMember = async (email: string, memberRole: 'owner' | 'worker') => {
    if (!config.demoMode) {
      if (!auth.profile?.organizationId) throw new Error('Organisation introuvable.');
      await inviteOrganizationMember({ organizationId: auth.profile.organizationId, email, memberRole });
    }
    showNotice(memberRole === 'owner' ? 'Invitation du co-propriétaire créée.' : 'Invitation du travailleur créée.');
  };

  const reassignBooking = async (bookingId: string, workerId: string | null) => {
    if (config.demoMode) setBookings((current) => current.map((booking) => booking.id === bookingId ? { ...booking, assignedWorkerId: workerId ?? undefined } : booking));
    else { await reassignRemoteBooking(bookingId, workerId); await refreshRemoteData(); }
    if (config.demoMode && workerId) {
      const booking = bookings.find((item) => item.id === bookingId);
      setNotifications((current) => [{ id: `assignment-${Date.now()}`, title: 'Nouveau lavage affecté', body: `${booking?.vehicle ?? 'Un véhicule'} vous a été affecté à ${booking?.time ?? 'venir'}.`, createdAt: new Date().toISOString(), read: false, bookingId, recipientRole: 'worker' }, ...current]);
    }
    showNotice('Lavage réaffecté.');
  };

  const markNotificationRead = async (id: string) => {
    if (!config.demoMode) await markRemoteNotificationRead(id);
    setNotifications((current) => current.map((item) => item.id === id ? { ...item, read: true } : item));
  };

  const updateCustomerProfile = async (profile: CustomerProfile) => {
    if (!config.demoMode) await updateRemoteCustomerProfile(profile);
    setCustomerProfile(profile);
    showNotice('Profil enregistré.');
  };

  if (!hydrated || (!config.demoMode && !auth.passwordRecovery && (auth.loading || (auth.session && remoteLoading)))) return <AppSplash />;
  if (!config.demoMode && !backendConfigured) return <ConfigurationRequired />;
  if (!config.demoMode && auth.passwordRecovery) return <AuthScreen initialMode="reset" onPasswordUpdated={auth.finishPasswordRecovery} />;
  if (!config.demoMode && !auth.session) return <AuthScreen />;
  if (!config.demoMode && auth.error) return <SafeAreaView style={styles.safe}><View style={styles.splash}><Ionicons name="warning-outline" size={38} color={colors.danger} /><Heading size={24}>Connexion impossible</Heading><AppText style={styles.splashText}>{auth.error}</AppText><Button label="Réessayer" onPress={auth.clearError} /></View></SafeAreaView>;
  if (!config.demoMode && backendError) return <SafeAreaView style={styles.safe}><View style={styles.splash}><Ionicons name="cloud-offline-outline" size={38} color={colors.danger} /><Heading size={24}>Synchronisation impossible</Heading><AppText style={styles.splashText}>{backendError}</AppText><Button label="Réessayer" onPress={() => void refreshRemoteData()} /></View></SafeAreaView>;
  if (!config.demoMode && auth.profile && !auth.profile.onboardingCompleted) return <OnboardingScreen name={auth.profile.fullName} role={auth.profile.role} onComplete={auth.completeOnboarding} />;

  const handlePortalAction = () => config.demoMode ? setRolePickerOpen(true) : void auth.signOut();
  const activeRole = config.demoMode ? role : auth.profile?.role ?? null;
  const roleNotifications = notifications.filter((item) => !item.recipientRole || item.recipientRole === activeRole);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      {activeRole === null && config.demoMode ? <PortalChooser onChoose={chooseRole} /> : null}
      {activeRole === 'customer' ? <CustomerPortal bookings={bookings} vehicles={vehicles} stationCatalog={stationCatalog} profile={customerProfile} onUpdateProfile={updateCustomerProfile} onCreateBooking={createBooking} onCancelBooking={cancelBooking} onRescheduleBooking={rescheduleBooking} onAddVehicle={addVehicle} onChangeRole={handlePortalAction} sessionAction={config.demoMode ? 'switch' : 'logout'} /> : null}
      {activeRole === 'worker' ? <WorkerPortal bookings={bookings} stations={stationCatalog} notifications={roleNotifications} onMarkNotificationRead={markNotificationRead} onUpdateBooking={updateBooking} onCreateManualWash={createManualWash} onChangeRole={handlePortalAction} sessionAction={config.demoMode ? 'switch' : 'logout'} /> : null}
      {activeRole === 'owner' ? <OwnerPortal bookings={bookings} stations={stationCatalog} workers={workers} notifications={roleNotifications} onMarkNotificationRead={markNotificationRead} onReassignBooking={reassignBooking} onUpdateBooking={updateBooking} onCreateManualWash={createManualWash} onCreateAvailability={createAvailability} onSetAvailabilityVisibility={setAvailabilityVisibility} onInviteMember={inviteMember} onChangeRole={handlePortalAction} sessionAction={config.demoMode ? 'switch' : 'logout'} /> : null}
      {activeRole === 'super_admin' ? <AdminPortal bookings={bookings} onUpdateBooking={updateBooking} onChangeRole={handlePortalAction} sessionAction={config.demoMode ? 'switch' : 'logout'} /> : null}
      {config.demoMode ? <RolePicker visible={rolePickerOpen} current={activeRole} onChoose={chooseRole} onClose={() => setRolePickerOpen(false)} /> : null}
      {notice ? <Toast key={notice.id} message={notice.message} onHide={hideNotice} /> : null}
    </SafeAreaView>
  );
}

export default function App() {
  return <ErrorBoundary><AppContent /></ErrorBoundary>;
}

function AppSplash() {
  return <SafeAreaView style={styles.safe}><StatusBar style="dark" /><View style={styles.splash}><View style={styles.splashMark}><Ionicons name="water" size={34} color={colors.navy} /></View><Heading size={28}>WashNow</Heading><ActivityIndicator color={colors.aqua} style={{ marginTop: 14 }} /><AppText style={styles.splashText}>Préparation de votre espace…</AppText></View></SafeAreaView>;
}

function ConfigurationRequired() {
  return <SafeAreaView style={styles.safe}><View style={styles.splash}><Ionicons name="server-outline" size={42} color={colors.aqua} /><Heading size={25}>Configuration requise</Heading><AppText style={[styles.splashText, { maxWidth: 520, textAlign: 'center' }]}>Renseignez EXPO_PUBLIC_SUPABASE_URL et EXPO_PUBLIC_SUPABASE_ANON_KEY, ou activez explicitement EXPO_PUBLIC_ENABLE_DEMO_MODE.</AppText></View></SafeAreaView>;
}

function PortalChooser({ onChoose }: { onChoose: (role: PortalRole) => void }) {
  const { width } = useWindowDimensions();
  const compact = width < 600;
  return (
    <ScrollView style={styles.chooser} contentContainerStyle={styles.chooserScroll}>
      <View style={styles.glowOne} /><View style={styles.glowTwo} />
      <View style={[styles.chooserContent, { width: Math.max(0, Math.min(width - 48, 1212)) }]}>
        <Entrance distance={8}><View style={styles.brand}><View style={styles.brandMark}><Ionicons name="water" size={28} color={colors.navy} /></View><View><Heading size={27} style={{ color: '#fff' }}>WashNow</Heading><AppText style={styles.brandCaption}>Precision automotive</AppText></View></View></Entrance>
        <Entrance delay={80} style={{ width: '100%' }}><View style={styles.intro}><Badge label="UNE EXPÉRIENCE, QUATRE PORTAILS" tone="success" /><Heading size={compact ? 28 : 42} style={[styles.heroTitle, compact && { width: Math.max(0, width - 48) }]}>Le lavage automobile,{`\n`}simplement orchestré.</Heading><AppText style={[styles.heroBody, compact && styles.heroBodyMobile, compact && { width: Math.max(0, width - 48) }]}>Une plateforme fluide pour les automobilistes, les centres de lavage et l’équipe WashNow — sur mobile comme sur le web.</AppText></View></Entrance>
        <View style={styles.roleGrid}>
          {roleOptions.map((option, index) => <Entrance key={option.role} delay={160 + index * 80} style={[styles.roleCardWrap, compact && styles.roleCardWrapMobile]}><MotionPressable accessibilityLabel={`Ouvrir le portail ${option.title}`} onPress={() => onChoose(option.role)} style={[styles.roleCard, compact && { width: Math.max(0, width - 94) }]}><View style={[styles.roleIcon, { backgroundColor: `${option.color}22` }]}><Ionicons name={option.icon} size={28} color={option.color} /></View><AppText style={styles.roleKicker}>{option.title}</AppText><Heading size={21} style={{ color: '#fff' }}>{option.label}</Heading><AppText style={styles.roleBody}>{option.body}</AppText><View style={styles.openRole}><AppText style={{ color: option.color, fontWeight: '900' }}>Ouvrir le portail</AppText><Ionicons name="arrow-forward" size={18} color={option.color} /></View></MotionPressable></Entrance>)}
        </View>
        <View style={styles.trustRow}><AppText style={styles.trust}><Ionicons name="shield-checkmark" size={14} /> Paiements sécurisés</AppText><AppText style={styles.trust}><Ionicons name="location" size={14} /> 28 stations agréées</AppText><AppText style={styles.trust}><Ionicons name="phone-portrait" size={14} /> Compatible iOS, Android et web</AppText></View>
      </View>
    </ScrollView>
  );
}

function RolePicker({ visible, current, onChoose, onClose }: { visible: boolean; current: PortalRole | null; onChoose: (role: PortalRole) => void; onClose: () => void }) {
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}><Pressable style={styles.modalBackdrop} onPress={onClose}><Pressable style={styles.roleModal} onPress={() => {}}><View style={styles.modalHeader}><View><AppText style={styles.roleKickerDark}>CHANGER DE PORTAIL</AppText><Heading size={23}>Comment voulez-vous utiliser WashNow ?</Heading></View><Pressable onPress={onClose} style={styles.close}><Ionicons name="close" size={23} color={colors.navy} /></Pressable></View><View style={{ gap: 10 }}>{roleOptions.map((option) => <Card key={option.role} onPress={() => onChoose(option.role)} style={[styles.roleOption, current === option.role && styles.roleOptionSelected]}><View style={[styles.roleIconLight, { backgroundColor: `${option.color}22` }]}><Ionicons name={option.icon} size={23} color={option.color} /></View><View style={{ flex: 1 }}><Heading size={18}>{option.title}</Heading><AppText style={styles.optionBody}>{option.label}</AppText></View>{current === option.role ? <Badge label="Actuel" tone="success" /> : <Ionicons name="chevron-forward" size={20} color={colors.muted} />}</Card>)}</View></Pressable></Pressable></Modal>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background, paddingTop: Platform.OS === 'android' ? NativeStatusBar.currentHeight : 0 },
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  splashMark: { width: 64, height: 64, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cyan, marginBottom: 13 },
  splashText: { color: colors.muted, marginTop: 8 },
  chooser: { flex: 1, backgroundColor: colors.navyDeep },
  chooserScroll: { flexGrow: 1, justifyContent: 'center', overflow: 'hidden', paddingVertical: 20 },
  glowOne: { position: 'absolute', width: 620, height: 620, borderRadius: 310, backgroundColor: '#064B58', opacity: 0.42, right: -260, top: -270 },
  glowTwo: { position: 'absolute', width: 460, height: 460, borderRadius: 230, backgroundColor: '#0A2540', left: -220, bottom: -190 },
  chooserContent: { alignSelf: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 38 },
  brandMark: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cyan },
  brandCaption: { color: '#8EA4B8', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1 },
  intro: { width: '100%', alignItems: 'center', marginBottom: 30 },
  heroTitle: { width: '100%', maxWidth: 900, color: '#fff', textAlign: 'center', marginTop: 15 },
  heroBody: { width: '100%', color: '#B7C8D9', fontSize: 16, lineHeight: 25, textAlign: 'center', maxWidth: 680, marginTop: 12 },
  heroBodyMobile: { fontSize: 14, lineHeight: 22 },
  roleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, justifyContent: 'center' },
  roleCardWrap: { flex: 1, minWidth: 260, maxWidth: 390 },
  roleCardWrapMobile: { flex: 0, flexBasis: '100%', width: '100%', minWidth: 0, maxWidth: '100%' },
  roleCard: { minHeight: 235, borderRadius: 20, padding: 22, backgroundColor: '#0D2E49', borderWidth: 1, borderColor: '#214660' },
  roleIcon: { width: 52, height: 52, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  roleKicker: { color: '#8EA4B8', fontSize: 10, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 5 },
  roleBody: { color: '#AFC2D4', marginTop: 9, flex: 1 },
  openRole: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18 },
  trustRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 22, marginTop: 28 },
  trust: { color: '#91A6BE', fontSize: 11, fontWeight: '700' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,15,34,0.68)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  roleModal: { width: '100%', maxWidth: 580, borderRadius: 22, padding: 20, backgroundColor: colors.background },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 17 },
  roleKickerDark: { color: colors.aqua, fontSize: 10, fontWeight: '900', letterSpacing: 0.8 },
  close: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceAlt },
  roleOption: { minHeight: 82, flexDirection: 'row', alignItems: 'center', gap: 13, padding: 13 },
  roleOptionSelected: { borderColor: colors.cyan, borderWidth: 2 },
  roleIconLight: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  optionBody: { color: colors.muted, fontSize: 12, marginTop: 2 },
});
