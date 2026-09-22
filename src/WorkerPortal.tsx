import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText, Badge, Button, Card, Grid, Heading, LiveIndicator, Metric, NavItem, PortalShell, SectionTitle } from './components';
import { colors, font } from './theme';
import { AppNotification, Booking, ManualWashDraft, Station } from './types';
import { liveTime } from './dates';

type WorkerTab = 'queue' | 'manual' | 'notifications';
const nav: NavItem<WorkerTab>[] = [
  { key: 'queue', label: 'File des baies', icon: 'speedometer-outline' },
  { key: 'manual', label: 'Lavage manuel', icon: 'add-circle-outline' },
  { key: 'notifications', label: 'Notifications', icon: 'notifications-outline' },
];

type WorkerPortalProps = {
  bookings: Booking[];
  stations: Station[];
  onUpdateBooking: (id: string, status: Booking['status']) => Promise<void> | void;
  onCreateManualWash: (input: ManualWashDraft) => Promise<void> | void;
  notifications?: AppNotification[];
  onMarkNotificationRead?: (id: string) => Promise<void> | void;
  onChangeRole: () => void;
  sessionAction?: 'switch' | 'logout';
};

export function WorkerPortal({ bookings, stations, onUpdateBooking, onCreateManualWash, notifications = [], onMarkNotificationRead, onChangeRole, sessionAction }: WorkerPortalProps) {
  const [tab, setTab] = useState<WorkerTab>('queue');
  const unread = notifications.filter((item) => !item.read).length;
  return <PortalShell role="worker" title={tab === 'queue' ? 'File des baies' : tab === 'manual' ? 'Lavage manuel' : 'Notifications'} subtitle="Poste opérationnel · données client masquées" nav={nav} active={tab} onNavigate={setTab} onChangeRole={onChangeRole} sessionAction={sessionAction} right={<View style={styles.headerRight}><LiveIndicator label={`Direct · ${liveTime()}`} />{unread ? <Badge label={`${unread} nouvelles`} tone="warning" /> : null}</View>}>
    {tab === 'queue' ? <WorkerQueue bookings={bookings} onUpdateBooking={onUpdateBooking} /> : null}
    {tab === 'manual' ? <ManualWash stations={stations} onCreate={onCreateManualWash} /> : null}
    {tab === 'notifications' ? <Notifications items={notifications} onRead={onMarkNotificationRead} /> : null}
  </PortalShell>;
}

function WorkerQueue({ bookings, onUpdateBooking }: { bookings: Booking[]; onUpdateBooking: (id: string, status: Booking['status']) => Promise<void> | void }) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const queue = useMemo(() => bookings.filter((booking) => ['pending', 'confirmed', 'washing', 'ready'].includes(booking.status)), [bookings]);
  const pending = queue.filter((booking) => booking.status === 'pending').length;
  const washing = queue.filter((booking) => booking.status === 'washing').length;
  const ready = queue.filter((booking) => booking.status === 'ready').length;
  const advance = async (booking: Booking) => {
    const next = booking.status === 'pending' ? 'confirmed' : booking.status === 'confirmed' ? 'washing' : booking.status === 'washing' ? 'ready' : 'completed';
    setBusyId(booking.id); setError(null);
    try { await onUpdateBooking(booking.id, next); }
    catch (nextError) { setError(nextError instanceof Error ? nextError.message : 'Mise à jour impossible.'); }
    finally { setBusyId(null); }
  };
  return <>
    <Grid min={210}>
      <Metric label="File active" value={`${queue.length}`} detail="Véhicules autorisés" icon="car-sport-outline" tone="cyan" />
      <Metric label="À approuver" value={`${pending}`} detail="Demandes entrantes" icon="file-tray-full-outline" tone="orange" />
      <Metric label="En lavage" value={`${washing}`} detail="Baies actives" icon="water-outline" tone="navy" />
      <Metric label="Prêts" value={`${ready}`} detail="À remettre" icon="checkmark-circle-outline" tone="green" />
    </Grid>
    <SectionTitle title="Ordre de passage" subtitle="Aucun nom, téléphone, e-mail ou détail de facturation n’est exposé." />
    {error ? <Card style={styles.error}><AppText style={{ color: colors.danger }}>{error}</AppText></Card> : null}
    <View style={styles.list}>{queue.map((booking) => <Card key={booking.id} style={styles.queueCard}>
      <View style={styles.time}><Heading size={19}>{booking.time}</Heading><AppText style={styles.muted}>{booking.bay ?? 'Baie auto'}</AppText></View>
      <View style={styles.vehicle}><View style={styles.row}><Heading size={19}>{booking.vehicle}</Heading>{booking.walkIn ? <Badge label="Comptoir" tone="info" /> : null}</View><AppText style={styles.muted}>{booking.vehicleColor ?? 'Couleur non renseignée'} · {booking.service}</AppText></View>
      <Badge label={statusLabel(booking.status)} tone={booking.status === 'pending' ? 'warning' : booking.status === 'washing' ? 'info' : 'success'} />
      <Button compact kind={booking.status === 'pending' || booking.status === 'ready' ? 'accent' : 'primary'} disabled={busyId === booking.id} label={busyId === booking.id ? 'Mise à jour…' : booking.status === 'pending' ? 'Approuver' : booking.status === 'confirmed' ? 'Démarrer' : booking.status === 'washing' ? 'Marquer prêt' : 'Terminer'} onPress={() => void advance(booking)} />
    </Card>)}</View>
    {!queue.length ? <Card style={styles.empty}><Ionicons name="checkmark-circle" size={34} color={colors.success} /><Heading size={20}>File terminée</Heading><AppText style={styles.muted}>Aucun véhicule n’attend une action.</AppText></Card> : null}
  </>;
}

function ManualWash({ stations, onCreate }: { stations: Station[]; onCreate: (input: ManualWashDraft) => Promise<void> | void }) {
  const [stationId, setStationId] = useState(stations[0]?.id ?? '');
  const selectedStation = stations.find((station) => station.id === stationId) ?? stations[0];
  const services = selectedStation?.serviceOptions ?? [];
  const [serviceId, setServiceId] = useState(services[0]?.id ?? '');
  const [plate, setPlate] = useState('');
  const [model, setModel] = useState('');
  const [color, setColor] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState(liveTime());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chooseStation = (id: string) => { const station = stations.find((item) => item.id === id); setStationId(id); setServiceId(station?.serviceOptions?.[0]?.id ?? ''); };
  const submit = async () => {
    if (!stationId || !serviceId || plate.trim().length < 3 || model.trim().length < 2) return;
    setBusy(true); setError(null);
    try {
      await onCreate({ stationId, serviceId, startsAt: `${date}T${time}:00+01:00`, plate: plate.trim(), model: model.trim(), color: color.trim() || undefined });
      setPlate(''); setModel(''); setColor('');
    } catch (nextError) { setError(nextError instanceof Error ? nextError.message : 'Ajout impossible.'); }
    finally { setBusy(false); }
  };
  return <Card style={styles.formCard}>
    <SectionTitle title="Ajouter un véhicule sans rendez-vous" subtitle="Seules les caractéristiques du véhicule sont nécessaires." />
    <View style={styles.fieldGrid}><Field label="Plaque" value={plate} onChangeText={setPlate} placeholder="218 تونس 5420" /><Field label="Modèle" value={model} onChangeText={setModel} placeholder="Mercedes Classe A" /><Field label="Couleur" value={color} onChangeText={setColor} placeholder="Noir" /><Field label="Date" value={date} onChangeText={setDate} /><Field label="Heure" value={time} onChangeText={setTime} /></View>
    <AppText style={styles.fieldLabel}>STATION</AppText><View style={styles.choices}>{stations.map((station) => <Pressable key={station.id} onPress={() => chooseStation(station.id)} style={[styles.choice, station.id === stationId && styles.choiceActive]}><AppText style={[styles.choiceText, station.id === stationId && styles.choiceTextActive]}>{station.name}</AppText></Pressable>)}</View>
    <AppText style={styles.fieldLabel}>SERVICE</AppText><View style={styles.choices}>{services.map((service) => <Pressable key={service.id} onPress={() => setServiceId(service.id)} style={[styles.choice, service.id === serviceId && styles.choiceActive]}><AppText style={[styles.choiceText, service.id === serviceId && styles.choiceTextActive]}>{service.name}</AppText></Pressable>)}</View>
    {error ? <AppText style={{ color: colors.danger }}>{error}</AppText> : null}
    <Button label={busy ? 'Ajout…' : 'Ajouter à la file'} icon="add-circle-outline" kind="accent" disabled={busy || !serviceId || plate.trim().length < 3 || model.trim().length < 2} onPress={() => void submit()} />
  </Card>;
}

function Field({ label, ...props }: React.ComponentProps<typeof TextInput> & { label: string }) { return <View style={styles.field}><AppText style={styles.fieldLabel}>{label.toUpperCase()}</AppText><TextInput {...props} placeholderTextColor="#94A3B8" style={styles.input} /></View>; }
function Notifications({ items, onRead }: { items: AppNotification[]; onRead?: (id: string) => Promise<void> | void }) {
  return <><SectionTitle title="Vos notifications" subtitle="Affectations et mises à jour opérationnelles." /><View style={styles.list}>{items.map((item) => <Card key={item.id} onPress={() => !item.read && void onRead?.(item.id)} style={[styles.notification, !item.read && styles.notificationUnread]}><View style={styles.notificationIcon}><Ionicons name={item.read ? 'notifications-outline' : 'notifications'} size={21} color={colors.navy} /></View><View style={{ flex: 1 }}><View style={styles.row}><Heading size={17}>{item.title}</Heading>{!item.read ? <Badge label="Nouveau" tone="warning" /> : null}</View><AppText style={styles.muted}>{item.body}</AppText></View></Card>)}</View>{!items.length ? <Card style={styles.empty}><Ionicons name="notifications-off-outline" size={32} color={colors.muted} /><Heading size={19}>Aucune notification</Heading></Card> : null}</>;
}

function statusLabel(status: Booking['status']) { return status === 'pending' ? 'À approuver' : status === 'confirmed' ? 'À démarrer' : status === 'washing' ? 'En lavage' : 'Prêt'; }

const styles = StyleSheet.create({
  list: { gap: 11 },
  queueCard: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14 },
  time: { width: 90 },
  vehicle: { flex: 1, minWidth: 230 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  muted: { color: colors.muted, fontSize: 12, marginTop: 3 },
  error: { backgroundColor: colors.dangerSoft },
  empty: { minHeight: 220, alignItems: 'center', justifyContent: 'center', gap: 8 },
  formCard: { gap: 15, maxWidth: 900 },
  fieldGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  field: { flex: 1, minWidth: 190, gap: 6 },
  fieldLabel: { color: colors.muted, fontSize: 10, fontWeight: '900', letterSpacing: 0.6 },
  input: { minHeight: 49, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 13, color: colors.text, backgroundColor: colors.surface, fontFamily: font.body },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { paddingHorizontal: 13, paddingVertical: 10, borderRadius: 99, borderWidth: 1, borderColor: colors.border },
  choiceActive: { backgroundColor: colors.navy, borderColor: colors.navy },
  choiceText: { color: colors.navy, fontWeight: '800', fontSize: 12 },
  choiceTextActive: { color: '#fff' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  notification: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  notificationUnread: { borderColor: colors.aqua, backgroundColor: colors.cyanSoft },
  notificationIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceAlt },
});
