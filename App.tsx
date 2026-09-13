import React, { useCallback, useState } from 'react';
import { Modal, Platform, Pressable, SafeAreaView, ScrollView, StatusBar as NativeStatusBar, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { AdminPortal } from './src/AdminPortal';
import { BusinessPortal } from './src/BusinessPortal';
import { AppText, Badge, Card, Entrance, Heading, IconName, MotionPressable, Toast } from './src/components';
import { CustomerPortal } from './src/CustomerPortal';
import { initialBookings, initialVehicles } from './src/data';
import { colors, font } from './src/theme';
import { Booking, PortalRole, Vehicle } from './src/types';

const roleOptions: Array<{ role: PortalRole; title: string; label: string; body: string; icon: IconName; color: string }> = [
  { role: 'customer', title: 'Client', label: 'Réserver un lavage', body: 'Trouvez une station, gérez vos véhicules et suivez vos réservations.', icon: 'water-outline', color: colors.aqua },
  { role: 'business', title: 'Propriétaire', label: 'Gérer mon centre', body: 'Pilotez les baies, l’équipe, les demandes et la performance quotidienne.', icon: 'construct-outline', color: colors.cyan },
  { role: 'admin', title: 'Administrateur', label: 'Administrer WashNow', body: 'Supervisez les utilisateurs, partenaires, stations et indicateurs réseau.', icon: 'shield-checkmark-outline', color: colors.warning },
];

export default function App() {
  const [role, setRole] = useState<PortalRole | null>(null);
  const [rolePickerOpen, setRolePickerOpen] = useState(false);
  const [bookings, setBookings] = useState<Booking[]>(initialBookings);
  const [vehicles, setVehicles] = useState<Vehicle[]>(initialVehicles);
  const [notice, setNotice] = useState<{ id: number; message: string } | null>(null);
  const showNotice = (message: string) => setNotice({ id: Date.now(), message });
  const hideNotice = useCallback(() => setNotice(null), []);

  const chooseRole = (next: PortalRole) => {
    setRole(next);
    setRolePickerOpen(false);
  };
  const updateBooking = (id: string, status: Booking['status']) => {
    setBookings((current) => current.map((item) => item.id === id ? { ...item, status } : item));
    showNotice(status === 'confirmed' ? 'Réservation acceptée et client informé.' : 'Statut de la réservation mis à jour.');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style={role === 'business' || role === 'admin' ? 'dark' : 'dark'} />
      {role === null ? <PortalChooser onChoose={chooseRole} /> : null}
      {role === 'customer' ? <CustomerPortal bookings={bookings} vehicles={vehicles} onCreateBooking={(booking) => { setBookings((current) => [booking, ...current]); showNotice('Réservation confirmée — votre pass est prêt.'); }} onAddVehicle={(vehicle) => { setVehicles((current) => [...current, vehicle]); showNotice('Véhicule ajouté à votre garage.'); }} onChangeRole={() => setRolePickerOpen(true)} /> : null}
      {role === 'business' ? <BusinessPortal bookings={bookings} onUpdateBooking={updateBooking} onChangeRole={() => setRolePickerOpen(true)} /> : null}
      {role === 'admin' ? <AdminPortal bookings={bookings} onChangeRole={() => setRolePickerOpen(true)} /> : null}
      <RolePicker visible={rolePickerOpen} current={role} onChoose={chooseRole} onClose={() => setRolePickerOpen(false)} />
      {notice ? <Toast key={notice.id} message={notice.message} onHide={hideNotice} /> : null}
    </SafeAreaView>
  );
}

function PortalChooser({ onChoose }: { onChoose: (role: PortalRole) => void }) {
  return (
    <ScrollView style={styles.chooser} contentContainerStyle={styles.chooserScroll}>
      <View style={styles.glowOne} /><View style={styles.glowTwo} />
      <View style={styles.chooserContent}>
        <Entrance distance={8}><View style={styles.brand}><View style={styles.brandMark}><Ionicons name="water" size={28} color={colors.navy} /></View><View><Heading size={27} style={{ color: '#fff' }}>WashNow</Heading><AppText style={styles.brandCaption}>Precision automotive</AppText></View></View></Entrance>
        <Entrance delay={80}><View style={styles.intro}><Badge label="UNE EXPÉRIENCE, TROIS PORTAILS" tone="success" /><Heading size={42} style={styles.heroTitle}>Le lavage automobile,{`\n`}simplement orchestré.</Heading><AppText style={styles.heroBody}>Une plateforme fluide pour les automobilistes, les centres de lavage et l’équipe WashNow — sur mobile comme sur le web.</AppText></View></Entrance>
        <View style={styles.roleGrid}>
          {roleOptions.map((option, index) => <Entrance key={option.role} delay={160 + index * 80} style={styles.roleCardWrap}><MotionPressable accessibilityLabel={`Ouvrir le portail ${option.title}`} onPress={() => onChoose(option.role)} style={styles.roleCard}><View style={[styles.roleIcon, { backgroundColor: `${option.color}22` }]}><Ionicons name={option.icon} size={28} color={option.color} /></View><AppText style={styles.roleKicker}>{option.title}</AppText><Heading size={21} style={{ color: '#fff' }}>{option.label}</Heading><AppText style={styles.roleBody}>{option.body}</AppText><View style={styles.openRole}><AppText style={{ color: option.color, fontWeight: '900' }}>Ouvrir le portail</AppText><Ionicons name="arrow-forward" size={18} color={option.color} /></View></MotionPressable></Entrance>)}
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
  chooser: { flex: 1, backgroundColor: colors.navyDeep },
  chooserScroll: { flexGrow: 1, justifyContent: 'center', overflow: 'hidden', paddingVertical: 20 },
  glowOne: { position: 'absolute', width: 620, height: 620, borderRadius: 310, backgroundColor: '#064B58', opacity: 0.42, right: -260, top: -270 },
  glowTwo: { position: 'absolute', width: 460, height: 460, borderRadius: 230, backgroundColor: '#0A2540', left: -220, bottom: -190 },
  chooserContent: { width: '100%', maxWidth: 1260, alignSelf: 'center', padding: 24 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 38 },
  brandMark: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cyan },
  brandCaption: { color: '#8EA4B8', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1 },
  intro: { alignItems: 'center', marginBottom: 30 },
  heroTitle: { color: '#fff', textAlign: 'center', marginTop: 15 },
  heroBody: { color: '#B7C8D9', fontSize: 16, lineHeight: 25, textAlign: 'center', maxWidth: 680, marginTop: 12 },
  roleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, justifyContent: 'center' },
  roleCardWrap: { flex: 1, minWidth: 260, maxWidth: 390 },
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
