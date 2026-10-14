import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AnimatedBar, AnimatedProgress, AppText, Badge, Button, Card, EmptyState, Grid, Heading, LiveIndicator, Metric, NavItem, PortalShell, SectionTitle } from './components';
import { colors, font } from './theme';
import { AppNotification, AvailabilitySlotDraft, Booking, BusinessMemberRole, ManualWashDraft, Station, WorkerOption } from './types';
import { dashboardDate, liveTime } from './dates';
import { services as demoServices } from './data';

type BusinessTab = 'dashboard' | 'schedule' | 'requests' | 'manual' | 'staff' | 'notifications' | 'settings';

const ownerNav: NavItem<BusinessTab>[] = [
  { key: 'dashboard', label: 'Tableau de bord', icon: 'grid-outline' },
  { key: 'schedule', label: 'Planning', icon: 'calendar-outline' },
  { key: 'requests', label: 'Demandes', icon: 'file-tray-full-outline' },
  { key: 'manual', label: 'Lavage manuel', icon: 'add-circle-outline' },
  { key: 'staff', label: 'Équipe', icon: 'people-outline' },
  { key: 'notifications', label: 'Notifications', icon: 'notifications-outline' },
  { key: 'settings', label: 'Centre', icon: 'storefront-outline' },
];

const workerNav = ownerNav.filter((item) => ['dashboard', 'schedule', 'requests', 'manual'].includes(item.key));

type BusinessPortalProps = {
  bookings: Booking[];
  stations: Station[];
  memberRole: BusinessMemberRole;
  allowRolePreview?: boolean;
  onUpdateBooking: (id: string, status: Booking['status']) => Promise<void> | void;
  onCreateManualWash: (input: ManualWashDraft) => Promise<void> | void;
  onCreateAvailability: (input: AvailabilitySlotDraft) => Promise<void> | void;
  onSetAvailabilityVisibility: (id: string, visible: boolean) => Promise<void> | void;
  onInviteMember: (email: string, role: 'owner' | 'worker') => Promise<void> | void;
  workers?: WorkerOption[];
  onReassignBooking?: (bookingId: string, workerId: string | null) => Promise<void> | void;
  notifications?: AppNotification[];
  onMarkNotificationRead?: (id: string) => Promise<void> | void;
  onChangeRole: () => void;
  sessionAction?: 'switch' | 'logout';
};

export function BusinessPortal({ bookings, stations, memberRole, allowRolePreview = false, onUpdateBooking, onCreateManualWash, onCreateAvailability, onSetAvailabilityVisibility, onInviteMember, workers = [], onReassignBooking, notifications = [], onMarkNotificationRead, onChangeRole, sessionAction }: BusinessPortalProps) {
  const { width } = useWindowDimensions();
  const narrow = width < 600;
  const [tab, setTab] = useState<BusinessTab>('dashboard');
  const [previewRole, setPreviewRole] = useState<BusinessMemberRole>(memberRole);
  const effectiveRole = allowRolePreview ? previewRole : memberRole;
  const nav = effectiveRole === 'worker' ? workerNav : ownerNav;
  const activeTab = nav.some((item) => item.key === tab) ? tab : 'dashboard';
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  const pending = bookings.filter((booking) => booking.status === 'pending').length;
  const unread = notifications.filter((item) => !item.read).length;
  const title = nav.find((item) => item.key === activeTab)?.label ?? 'Tableau de bord';
  return (
    <PortalShell
      role="owner"
      title={title}
      subtitle={`AutoShine Detailing Lac · ${roleLabel(effectiveRole)}`}
      nav={nav}
      active={activeTab}
      onNavigate={setTab}
      onChangeRole={onChangeRole}
      sessionAction={sessionAction}
      right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>{allowRolePreview ? <Pressable accessibilityRole="button" accessibilityLabel="Changer le rôle de démonstration" onPress={() => setPreviewRole(effectiveRole === 'owner' ? 'worker' : 'owner')} style={styles.rolePreview}><AppText style={styles.rolePreviewText}>Vue {roleLabel(effectiveRole).toLowerCase()}</AppText></Pressable> : <Badge label={roleLabel(effectiveRole)} tone="info" />}<LiveIndicator label={narrow ? liveTime(now) : `Direct · ${liveTime(now)}`} />{unread ? <Badge label={`${unread} alertes`} tone="warning" /> : pending && !narrow ? <Badge label={`${pending} demandes`} tone="warning" /> : null}</View>}
    >
      {activeTab === 'dashboard' ? <Dashboard bookings={bookings} memberRole={effectiveRole} onNavigate={setTab} /> : null}
      {activeTab === 'schedule' ? <Schedule bookings={bookings} stations={stations} canManage={effectiveRole !== 'worker'} onCreateAvailability={onCreateAvailability} onSetAvailabilityVisibility={onSetAvailabilityVisibility} /> : null}
      {activeTab === 'requests' ? <Requests bookings={bookings} workers={workers} onUpdateBooking={onUpdateBooking} onReassignBooking={onReassignBooking} /> : null}
      {activeTab === 'manual' ? <ManualWash stations={stations} onCreate={onCreateManualWash} /> : null}
      {activeTab === 'staff' && effectiveRole !== 'worker' ? <Staff canInvite={effectiveRole === 'owner'} onInviteMember={onInviteMember} /> : null}
      {activeTab === 'notifications' && effectiveRole !== 'worker' ? <Notifications items={notifications} onRead={onMarkNotificationRead} /> : null}
      {activeTab === 'settings' && effectiveRole !== 'worker' ? <CentreSettings /> : null}
    </PortalShell>
  );
}

function Notifications({ items, onRead }: { items: AppNotification[]; onRead?: (id: string) => Promise<void> | void }) {
  return <><SectionTitle title="Notifications du centre" subtitle="Approbations effectuées par l’équipe et événements importants." /><View style={{ gap: 10 }}>{items.map((item) => <Card key={item.id} onPress={() => !item.read && void onRead?.(item.id)} style={[styles.notification, !item.read && styles.notificationUnread]}><View style={styles.notificationIcon}><Ionicons name={item.read ? 'notifications-outline' : 'checkmark-circle'} size={22} color={item.read ? colors.muted : colors.success} /></View><View style={{ flex: 1 }}><View style={styles.rowBetween}><Heading size={17}>{item.title}</Heading>{!item.read ? <Badge label="Nouveau" tone="warning" /> : null}</View><AppText style={styles.smallMuted}>{item.body}</AppText></View></Card>)}</View>{!items.length ? <Card style={{ alignItems: 'center', gap: 8, padding: 30 }}><Ionicons name="notifications-off-outline" size={32} color={colors.muted} /><Heading size={19}>Aucune notification</Heading></Card> : null}</>;
}

function Dashboard({ bookings, memberRole, onNavigate }: { bookings: Booking[]; memberRole: BusinessMemberRole; onNavigate: (tab: BusinessTab) => void }) {
  const { width } = useWindowDimensions();
  const compact = width < 760;
  const active = bookings.filter((item) => !['declined', 'cancelled'].includes(item.status));
  const dateLabel = dashboardDate();
  return (
    <>
      <View style={[styles.welcome, compact && styles.welcomeMobile]}>
        <View style={{ flex: 1, minWidth: compact ? '100%' : 260 }}><AppText style={styles.eyebrow}>{dateLabel}</AppText><Heading size={30} style={{ color: '#fff' }}>Bonjour 👋</Heading><AppText style={styles.welcomeText}>{memberRole === 'worker' ? 'Votre poste opérationnel est prêt. Gérez les arrivées et ajoutez les lavages comptoir.' : 'Votre centre est fluide. Gérez l’équipe, les disponibilités et les demandes.'}</AppText></View>
        <View style={[styles.score, compact && styles.scoreMobile]}><AppText style={styles.scoreLabel}>NOTE CENTRE</AppText><Heading size={31} style={{ color: '#fff' }}>4.9 ★</Heading><AppText style={styles.scoreDetail}>184 avis vérifiés</AppText></View>
      </View>
      <Grid min={210}>
        {memberRole !== 'worker' ? <Metric label="CA aujourd’hui" value="1 245 DT" detail="+18% vs. jeudi dernier" icon="cash-outline" tone="green" /> : null}
        <Metric label="Réservations" value={`${active.length + 17}`} detail="6 créneaux restants" icon="calendar-outline" tone="cyan" />
        <Metric label="Temps moyen" value="38 min" detail="Objectif : moins de 45 min" icon="timer-outline" tone="navy" />
        <Metric label="Taux d’occupation" value="82%" detail="Pic prévu entre 16h et 18h" icon="speedometer-outline" tone="orange" />
      </Grid>
      <SectionTitle title="Suivi des baies en direct" subtitle="Mise à jour opérationnelle en temps réel" action={<Button label="Ouvrir le planning" compact kind="outline" onPress={() => onNavigate('schedule')} />} />
      <Grid min={250}>
        <BayCard number="01" status="washing" vehicle="Golf 8 · 218 تونس 5420" service="Lavage Premium" person="Anis B." progress={68} />
        <BayCard number="02" status="detailing" vehicle="BMW X3 · 220 تونس 7721" service="Céramique SiO₂" person="Kais M." progress={42} />
        <BayCard number="03" status="ready" vehicle="Hyundai Tucson · 229 تونس 6780" service="Express Extérieur" person="Mehdi K." progress={100} />
        <BayCard number="04" status="available" vehicle="Disponible" service="Prochain créneau 15:30" person="—" progress={0} />
      </Grid>
      <View style={styles.twoColumns}>
        <Card style={{ flex: 1, minWidth: 300 }}>
          <SectionTitle title="Prochaines arrivées" action={<Button label="Voir demandes" compact kind="ghost" onPress={() => onNavigate('requests')} />} />
          {active.slice(0, 3).map((booking) => <View key={booking.id} style={styles.listRow}><View style={styles.timeBox}><Heading size={17}>{booking.time}</Heading><AppText style={styles.smallMuted}>{booking.date}</AppText></View><View style={{ flex: 1 }}><AppText style={{ fontWeight: '800' }}>{booking.vehicle}</AppText><AppText style={styles.smallMuted}>Couleur : {booking.vehicleColor ?? 'Non renseignée'}{booking.walkIn ? ' · Sans rendez-vous' : ''}</AppText></View><Badge label={statusLabel(booking.status)} tone={booking.status === 'pending' ? 'warning' : 'success'} /></View>)}
        </Card>
        <Card style={{ flex: 1, minWidth: 300 }}>
          <SectionTitle title="Performance de la semaine" />
          <View style={styles.chart}>{[44, 67, 58, 84, 76, 92, 62].map((value, index) => <View key={index} style={styles.barSlot}><AnimatedBar value={value} delay={index * 65} style={styles.bar} /><AppText style={styles.day}>{['L', 'M', 'M', 'J', 'V', 'S', 'D'][index]}</AppText></View>)}</View>
        </Card>
      </View>
    </>
  );
}

function BayCard({ number, status, vehicle, service, person, progress }: { number: string; status: 'washing' | 'detailing' | 'ready' | 'available'; vehicle: string; service: string; person: string; progress: number }) {
  const state = {
    washing: { label: 'En lavage', tone: 'info' as const, color: colors.aqua },
    detailing: { label: 'Detailing', tone: 'warning' as const, color: colors.warning },
    ready: { label: 'Prête', tone: 'success' as const, color: colors.success },
    available: { label: 'Disponible', tone: 'neutral' as const, color: colors.muted },
  }[status];
  return <Card style={styles.bay}><View style={styles.rowBetween}><View style={styles.bayNumber}><AppText style={styles.bayLabel}>BAIE</AppText><Heading size={26}>{number}</Heading></View><Badge label={state.label} tone={state.tone} /></View><View><Heading size={18}>{vehicle}</Heading><AppText style={styles.muted}>{service}</AppText></View><AnimatedProgress value={progress} color={state.color} delay={Number(number) * 90} /><View style={styles.rowBetween}><AppText style={styles.smallMuted}>Opérateur : {person}</AppText><AppText style={{ color: state.color, fontWeight: '900' }}>{progress ? `${progress}%` : 'Libre'}</AppText></View></Card>;
}

function Schedule({ bookings, stations, canManage, onCreateAvailability, onSetAvailabilityVisibility }: { bookings: Booking[]; stations: Station[]; canManage: boolean; onCreateAvailability: (input: AvailabilitySlotDraft) => Promise<void> | void; onSetAvailabilityVisibility: (id: string, visible: boolean) => Promise<void> | void }) {
  const [stationId, setStationId] = useState(stations[0]?.id ?? '');
  const [date, setDate] = useState(() => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');
  const [visible, setVisible] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const slots = stations.flatMap((station) => (station.availabilitySlots ?? []).map((slot) => ({ ...slot, stationName: station.name })));
  const addSlot = async () => {
    if (!stationId || !date) return;
    setBusy(true); setError(null);
    try { await onCreateAvailability({ stationId, startsAt: toTunisIso(date, startTime), endsAt: toTunisIso(date, endTime), visible }); }
    catch (nextError) { setError(nextError instanceof Error ? nextError.message : 'Impossible d’ajouter ce créneau.'); }
    finally { setBusy(false); }
  };
  const toggle = async (id: string, nextVisible: boolean) => {
    setBusy(true); setError(null);
    try { await onSetAvailabilityVisibility(id, nextVisible); }
    catch (nextError) { setError(nextError instanceof Error ? nextError.message : 'Modification impossible.'); }
    finally { setBusy(false); }
  };
  return <>
    <SectionTitle title="Disponibilités clients" subtitle={canManage ? 'Ajoutez une date et des heures, puis choisissez si le créneau est visible dans l’application.' : 'Consultez les heures publiées par le propriétaire.'} />
    {canManage ? <Card style={{ gap: 14 }}>
      <View style={styles.formGrid}><Field label="Date" value={date} onChangeText={setDate} placeholder="2026-09-20" /><Field label="Début" value={startTime} onChangeText={setStartTime} placeholder="09:00" /><Field label="Fin" value={endTime} onChangeText={setEndTime} placeholder="18:00" /></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stationPicker}>{stations.map((station) => <Pressable key={station.id} onPress={() => setStationId(station.id)} style={[styles.stationChip, stationId === station.id && styles.stationChipActive]}><AppText style={{ fontWeight: '800', color: stationId === station.id ? '#fff' : colors.navy }}>{station.name}</AppText></Pressable>)}</ScrollView>
      <Pressable accessibilityRole="switch" accessibilityState={{ checked: visible }} onPress={() => setVisible(!visible)} style={styles.visibilityRow}><Ionicons name={visible ? 'eye' : 'eye-off'} size={21} color={visible ? colors.success : colors.muted} /><View style={{ flex: 1 }}><AppText style={{ fontWeight: '800' }}>{visible ? 'Visible aux clients' : 'Masqué aux clients'}</AppText><AppText style={styles.smallMuted}>Vous pourrez changer cette option plus tard.</AppText></View><View style={[styles.toggle, visible && styles.toggleActive]}><View style={[styles.toggleKnob, visible && styles.toggleKnobActive]} /></View></Pressable>
      {error ? <AppText style={{ color: colors.danger }}>{error}</AppText> : null}
      <Button label={busy ? 'Enregistrement…' : 'Ajouter au planning'} icon="calendar-outline" disabled={busy || !stationId} onPress={() => void addSlot()} />
    </Card> : null}
    <View style={{ gap: 10 }}>
      {slots.map((slot) => { const start = new Date(slot.startsAt); const end = new Date(slot.endsAt); return <Card key={slot.id} style={styles.availabilityRow}><View style={styles.calendarTile}><AppText style={styles.calendarDay}>{new Intl.DateTimeFormat('fr-TN', { day: '2-digit', timeZone: 'Africa/Tunis' }).format(start)}</AppText><AppText style={styles.calendarMonth}>{new Intl.DateTimeFormat('fr-TN', { month: 'short', timeZone: 'Africa/Tunis' }).format(start)}</AppText></View><View style={{ flex: 1, minWidth: 180 }}><Heading size={18}>{slot.stationName}</Heading><AppText style={styles.muted}>{formatTime(start)} – {formatTime(end)}</AppText></View><Badge label={slot.visible ? 'Visible' : 'Masqué'} tone={slot.visible ? 'success' : 'neutral'} />{canManage ? <Button compact kind="outline" label={slot.visible ? 'Masquer' : 'Afficher'} disabled={busy} onPress={() => void toggle(slot.id, !slot.visible)} /> : null}</Card>; })}
      {!slots.length ? <Card><Heading size={18}>Aucune disponibilité publiée</Heading><AppText style={styles.muted}>{canManage ? 'Ajoutez le premier créneau avec le formulaire ci-dessus.' : 'Le propriétaire n’a pas encore publié de créneau.'}</AppText></Card> : null}
    </View>
    <SectionTitle title="Planning des lavages" subtitle="Les clients sont identifiés uniquement par leur véhicule." />
    <View style={{ gap: 10 }}>{bookings.filter((booking) => !['cancelled', 'declined'].includes(booking.status)).map((booking) => <Card key={booking.id} style={styles.availabilityRow}><View style={styles.timeBox}><Heading size={17}>{booking.time}</Heading><AppText style={styles.smallMuted}>{booking.date}</AppText></View><View style={{ flex: 1 }}><Heading size={18}>{booking.vehicle}</Heading><AppText style={styles.muted}>Couleur : {booking.vehicleColor ?? 'Non renseignée'} · {booking.service}</AppText></View><Badge label={statusLabel(booking.status)} tone={booking.status === 'pending' ? 'warning' : 'success'} /></Card>)}</View>
  </>;
}

function Requests({ bookings, workers, onUpdateBooking, onReassignBooking }: { bookings: Booking[]; workers: WorkerOption[]; onUpdateBooking: (id: string, status: Booking['status']) => Promise<void> | void; onReassignBooking?: (bookingId: string, workerId: string | null) => Promise<void> | void }) {
  const [filter, setFilter] = useState<'pending' | 'all'>('pending');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const items = useMemo(() => filter === 'pending' ? bookings.filter((item) => item.status === 'pending') : bookings, [bookings, filter]);
  const update = async (id: string, status: Booking['status']) => {
    setBusyId(id); setError(null);
    try { await onUpdateBooking(id, status); }
    catch (nextError) { setError(nextError instanceof Error ? nextError.message : 'Mise à jour impossible.'); }
    finally { setBusyId(null); }
  };
  const assign = async (bookingId: string, workerId: string | null) => {
    if (!onReassignBooking) return;
    setBusyId(bookingId); setError(null);
    try { await onReassignBooking(bookingId, workerId); }
    catch (nextError) { setError(nextError instanceof Error ? nextError.message : 'Réaffectation impossible.'); }
    finally { setBusyId(null); }
  };
  return <>
    <View style={styles.rowBetween}><View style={styles.segmented}><Pressable onPress={() => setFilter('pending')} style={[styles.segment, filter === 'pending' && styles.segmentActive]}><Text style={[styles.segmentText, filter === 'pending' && styles.segmentTextActive]}>À traiter</Text></Pressable><Pressable onPress={() => setFilter('all')} style={[styles.segment, filter === 'all' && styles.segmentActive]}><Text style={[styles.segmentText, filter === 'all' && styles.segmentTextActive]}>Toutes</Text></Pressable></View><Badge label={`${items.length} demandes`} tone="info" /></View>
    {error ? <Card style={{ backgroundColor: colors.dangerSoft }}><AppText style={{ color: colors.danger }}>{error}</AppText></Card> : null}
    <View style={{ gap: 12 }}>{items.map((booking) => <Card key={booking.id} style={styles.requestCard}><View style={styles.requestTime}><Heading size={23}>{booking.time}</Heading><AppText style={styles.smallMuted}>{booking.date}</AppText></View><View style={{ flex: 1, minWidth: 220 }}><View style={styles.row}><Heading size={18}>{booking.vehicle}</Heading><Badge label={statusLabel(booking.status)} tone={booking.status === 'pending' ? 'warning' : booking.status === 'declined' ? 'danger' : 'success'} />{booking.walkIn ? <Badge label="Comptoir" tone="info" /> : null}</View><AppText style={styles.muted}>Couleur : {booking.vehicleColor ?? 'Non renseignée'}</AppText><AppText style={{ marginTop: 5, fontWeight: '700' }}>{booking.service} · {booking.total.toFixed(3)} DT</AppText>{workers.length && !['completed', 'cancelled', 'declined'].includes(booking.status) ? <View style={styles.assignmentRow}><AppText style={styles.smallMuted}>Affecter :</AppText>{workers.map((worker) => <Pressable key={worker.id} disabled={busyId === booking.id} onPress={() => void assign(booking.id, worker.id)} style={[styles.assignmentChip, booking.assignedWorkerId === worker.id && styles.assignmentChipActive]}><AppText style={[styles.assignmentText, booking.assignedWorkerId === worker.id && { color: '#fff' }]}>{worker.fullName}</AppText></Pressable>)}</View> : null}</View>{booking.status === 'pending' ? <View style={styles.requestActions}><Button label="Refuser" kind="danger" compact disabled={busyId === booking.id} onPress={() => void update(booking.id, 'declined')} /><Button label={busyId === booking.id ? 'Traitement…' : 'Accepter'} icon="checkmark" kind="accent" compact disabled={busyId === booking.id} onPress={() => void update(booking.id, 'confirmed')} /></View> : booking.status === 'confirmed' ? <Button compact label="Démarrer" onPress={() => void update(booking.id, 'washing')} /> : booking.status === 'washing' ? <Button compact label="Marquer prêt" onPress={() => void update(booking.id, 'ready')} /> : booking.status === 'ready' ? <Button compact kind="accent" label="Terminer" onPress={() => void update(booking.id, 'completed')} /> : null}</Card>)}</View>{!items.length ? <EmptyState icon={filter === 'pending' ? 'checkmark-done-outline' : 'calendar-outline'} title={filter === 'pending' ? 'Aucune demande en attente' : 'Aucune réservation'} body={filter === 'pending' ? 'Toutes les demandes entrantes ont été traitées. Les nouvelles apparaîtront ici dès que vos clients réserveront.' : 'Aucune réservation n’a encore été créée dans ce centre. Les lavages comptoir apparaîtront également dans cette liste.'} action={filter === 'pending' ? <Button label="Voir toutes les réservations" kind="outline" icon="list-outline" onPress={() => setFilter('all')} /> : undefined} /> : null}
  </>;
}

function ManualWash({ stations, onCreate }: { stations: Station[]; onCreate: (input: ManualWashDraft) => Promise<void> | void }) {
  const [stationId, setStationId] = useState(stations[0]?.id ?? '');
  const selectedStation = stations.find((station) => station.id === stationId) ?? stations[0];
  const services = selectedStation?.serviceOptions?.length ? selectedStation.serviceOptions : demoServices;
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
    try { await onCreate({ stationId, serviceId, startsAt: toTunisIso(date, time), plate: plate.trim(), model: model.trim(), color: color.trim() || undefined }); setPlate(''); setModel(''); setColor(''); }
    catch (nextError) { setError(nextError instanceof Error ? nextError.message : 'Impossible d’ajouter ce lavage.'); }
    finally { setBusy(false); }
  };
  return <View style={styles.twoColumns}>
    <Card style={{ flex: 1.2, minWidth: 310, gap: 15 }}>
      <SectionTitle title="Ajouter un lavage comptoir" subtitle="Pour un véhicule arrivé sans réservation en ligne." />
      <View style={styles.formGrid}><Field label="Plaque d’immatriculation" value={plate} onChangeText={setPlate} placeholder="218 تونس 5420" /><Field label="Modèle du véhicule" value={model} onChangeText={setModel} placeholder="Volkswagen Golf 8" /><Field label="Couleur" value={color} onChangeText={setColor} placeholder="Gris" /><Field label="Date" value={date} onChangeText={setDate} placeholder="2026-09-16" /><Field label="Heure" value={time} onChangeText={setTime} placeholder="14:30" /></View>
      <AppText style={styles.fieldLabel}>STATION</AppText><View style={styles.stationPicker}>{stations.map((station) => <Pressable key={station.id} onPress={() => chooseStation(station.id)} style={[styles.stationChip, stationId === station.id && styles.stationChipActive]}><AppText style={{ fontWeight: '800', color: stationId === station.id ? '#fff' : colors.navy }}>{station.name}</AppText></Pressable>)}</View>
      <AppText style={styles.fieldLabel}>SERVICE</AppText><View style={styles.stationPicker}>{services.map((service) => <Pressable key={service.id} onPress={() => setServiceId(service.id)} style={[styles.stationChip, serviceId === service.id && styles.stationChipActive]}><AppText style={{ fontWeight: '800', color: serviceId === service.id ? '#fff' : colors.navy }}>{service.name}</AppText></Pressable>)}</View>
      {error ? <AppText style={{ color: colors.danger }}>{error}</AppText> : null}
      <Button label={busy ? 'Ajout en cours…' : 'Ajouter au planning'} icon="add-circle-outline" disabled={busy || !serviceId || plate.trim().length < 3 || model.trim().length < 2} onPress={() => void submit()} />
    </Card>
    <Card style={{ flex: 0.8, minWidth: 280, backgroundColor: colors.navy, gap: 15 }}><View style={styles.manualIcon}><Ionicons name="car-sport" size={34} color={colors.cyan} /></View><Heading size={24} style={{ color: '#fff' }}>Rapide et confidentiel</Heading><AppText style={styles.welcomeText}>Aucun nom client n’est nécessaire. Le planning affiche seulement le modèle, la plaque et la couleur du véhicule.</AppText><View style={styles.dividerDark} /><AppText style={styles.scoreDetail}>Le lavage est confirmé immédiatement et une baie disponible est attribuée automatiquement.</AppText></Card>
  </View>;
}

function Staff({ canInvite, onInviteMember }: { canInvite: boolean; onInviteMember: (email: string, role: 'owner' | 'worker') => Promise<void> | void }) {
  const [email, setEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'owner' | 'worker'>('worker');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const staff = [
    { initials: 'KM', name: 'Kais M.', role: 'Propriétaire', score: '4.95', state: 'En service' },
    { initials: 'SB', name: 'Sonia B.', role: 'Co-propriétaire', score: '4.91', state: 'En service' },
    { initials: 'AB', name: 'Anis B.', role: 'Expert céramique', score: '4.93', state: 'Baie 1' },
    { initials: 'MK', name: 'Mehdi K.', role: 'Soins habitacle', score: '4.88', state: 'Baie 2' },
  ];
  const invite = async () => { if (!email.includes('@')) return; setBusy(true); setMessage(null); try { await onInviteMember(email, inviteRole); setMessage('Invitation créée.'); setEmail(''); } catch (error) { setMessage(error instanceof Error ? error.message : 'Invitation impossible.'); } finally { setBusy(false); } };
  return <>{canInvite ? <Card style={{ gap: 14 }}><SectionTitle title="Ajouter un membre" subtitle="Invitez un co-propriétaire ou un travailleur avec des permissions séparées." /><Field label="Adresse e-mail" value={email} onChangeText={setEmail} placeholder="equipe@station.tn" keyboardType="email-address" autoCapitalize="none" /><View style={styles.stationPicker}><Pressable onPress={() => setInviteRole('worker')} style={[styles.stationChip, inviteRole === 'worker' && styles.stationChipActive]}><AppText style={{ fontWeight: '800', color: inviteRole === 'worker' ? '#fff' : colors.navy }}>Travailleur</AppText></Pressable><Pressable onPress={() => setInviteRole('owner')} style={[styles.stationChip, inviteRole === 'owner' && styles.stationChipActive]}><AppText style={{ fontWeight: '800', color: inviteRole === 'owner' ? '#fff' : colors.navy }}>Co-propriétaire</AppText></Pressable></View>{message ? <AppText style={{ color: message === 'Invitation créée.' ? colors.success : colors.danger }}>{message}</AppText> : null}<Button label={busy ? 'Invitation…' : 'Envoyer l’invitation'} icon="person-add-outline" disabled={busy || !email.includes('@')} onPress={() => void invite()} /></Card> : null}<SectionTitle title="Équipe du jour" subtitle="Les travailleurs ont uniquement accès au planning et aux opérations de lavage." /><Grid min={250}>{staff.map((person) => <Card key={person.name} style={{ gap: 12 }}><View style={styles.rowBetween}><View style={styles.staffAvatar}><Text style={styles.staffInitials}>{person.initials}</Text></View><Badge label={person.state} tone="success" /></View><View><Heading size={20}>{person.name}</Heading><AppText style={styles.muted}>{person.role}</AppText></View><View style={styles.rowBetween}><AppText style={styles.smallMuted}>Satisfaction client</AppText><AppText style={{ fontWeight: '900' }}>★ {person.score}</AppText></View></Card>)}</Grid></>;
}

function CentreSettings() {
  const rows = [
    ['business-outline', 'Informations du centre', 'Nom, adresse, horaires'],
    ['pricetags-outline', 'Services & tarification', '8 formules actives'],
    ['images-outline', 'Photos & équipements', '12 photos publiées'],
    ['card-outline', 'Paiements & versements', 'Versement hebdomadaire'],
    ['notifications-outline', 'Alertes opérationnelles', 'Temps réel + e-mail'],
  ] as const;
  return <View style={styles.twoColumns}><Card style={{ flex: 1.4, minWidth: 300 }}><SectionTitle title="Paramètres du centre" />{rows.map(([icon, label, value]) => <Pressable key={label} style={styles.settingRow}><View style={styles.settingIcon}><Ionicons name={icon} size={19} color={colors.navy} /></View><View style={{ flex: 1 }}><AppText style={{ fontWeight: '800' }}>{label}</AppText><AppText style={styles.smallMuted}>{value}</AppText></View><Ionicons name="chevron-forward" size={18} color={colors.muted} /></Pressable>)}</Card><Card style={{ flex: 0.8, minWidth: 280, backgroundColor: colors.navy }}><Badge label="PARTENAIRE GOLD" tone="success" /><Heading size={24} style={{ color: '#fff', marginTop: 14 }}>AutoShine Detailing Lac</Heading><AppText style={styles.welcomeText}>Centre vérifié · Contrat actif jusqu’au 31 décembre 2027.</AppText><View style={styles.dividerDark} /><AppText style={styles.scoreDetail}>Commission WashNow</AppText><Heading size={27} style={{ color: colors.cyan }}>12%</Heading><Button label="Contacter l’équipe partenaire" kind="accent" style={{ marginTop: 18 }} onPress={() => {}} /></Card></View>;
}

function Field({ label, ...props }: React.ComponentProps<typeof TextInput> & { label: string }) {
  return <View style={styles.field}><AppText style={styles.fieldLabel}>{label.toUpperCase()}</AppText><TextInput {...props} placeholderTextColor="#94A3B8" style={styles.input} /></View>;
}

function toTunisIso(date: string, time: string) {
  return `${date}T${time}:00+01:00`;
}

function formatTime(date: Date) {
  return new Intl.DateTimeFormat('fr-TN', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Tunis' }).format(date);
}

function roleLabel(role: BusinessMemberRole) {
  return role === 'owner' ? 'Propriétaire' : 'Travailleur';
}

function statusLabel(status: Booking['status']) { return ({ pending: 'En attente', confirmed: 'Confirmée', washing: 'En lavage', ready: 'Prête', completed: 'Terminée', declined: 'Refusée', cancelled: 'Annulée' })[status]; }

const styles = StyleSheet.create({
  welcome: { minHeight: 205, borderRadius: 20, padding: 25, backgroundColor: colors.navy, flexDirection: 'row', alignItems: 'center', gap: 20 },
  welcomeMobile: { minHeight: 0, flexDirection: 'column', alignItems: 'stretch' },
  welcomeText: { color: '#B7C8D9', fontSize: 15, marginTop: 7, maxWidth: 650 },
  eyebrow: { color: colors.cyan, fontSize: 10, fontWeight: '900', letterSpacing: 0.8, marginBottom: 4 },
  score: { minWidth: 175, backgroundColor: '#123A56', borderRadius: 18, padding: 20 },
  scoreMobile: { minWidth: 0, width: '100%' },
  scoreLabel: { color: '#9FB1C7', fontSize: 10, fontWeight: '900', letterSpacing: 0.8 },
  scoreDetail: { color: '#9FB1C7', fontSize: 12 },
  rolePreview: { minHeight: 34, paddingHorizontal: 11, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cyanSoft },
  rolePreviewText: { color: colors.navy, fontSize: 11, fontWeight: '900' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  muted: { color: colors.muted, marginTop: 4 },
  smallMuted: { color: colors.muted, fontSize: 11 },
  bay: { minHeight: 205, gap: 16 },
  bayNumber: { flexDirection: 'row', alignItems: 'baseline', gap: 5 },
  bayLabel: { color: colors.muted, fontSize: 10, fontWeight: '900' },
  progressTrack: { height: 7, backgroundColor: colors.surfaceAlt, borderRadius: 99, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 99 },
  twoColumns: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' },
  listRow: { minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  timeBox: { width: 64, alignItems: 'center' },
  chart: { height: 190, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', gap: 8, paddingTop: 12 },
  barSlot: { flex: 1, maxWidth: 40, height: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  bar: { width: '72%', minHeight: 8, borderRadius: 8, backgroundColor: colors.cyan },
  day: { color: colors.muted, fontSize: 10, marginTop: 6 },
  dayTabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dayTab: { paddingVertical: 11, paddingHorizontal: 18, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  dayTabActive: { backgroundColor: colors.navy, borderColor: colors.navy },
  scheduleHeader: { minWidth: 720, flexDirection: 'row', backgroundColor: colors.navy, paddingVertical: 14 },
  scheduleCellLabel: { flex: 1, minWidth: 135, textAlign: 'center', color: '#fff', fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
  scheduleRow: { minWidth: 720, flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border },
  hourCell: { flex: 1, minWidth: 135, padding: 12, alignItems: 'center', justifyContent: 'center' },
  scheduleCell: { flex: 1, minWidth: 135, padding: 6, borderLeftWidth: 1, borderLeftColor: colors.border },
  slot: { minHeight: 58, borderRadius: 10, padding: 8 },
  freeSlot: { minHeight: 58, borderRadius: 10, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  segmented: { flexDirection: 'row', backgroundColor: colors.surfaceAlt, borderRadius: 12, padding: 4 },
  segment: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 9 },
  segmentActive: { backgroundColor: colors.surface },
  segmentText: { fontFamily: font.body, color: colors.muted, fontSize: 12, fontWeight: '800' },
  segmentTextActive: { color: colors.navy },
  requestCard: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16 },
  requestTime: { width: 85, alignItems: 'center', paddingRight: 14, borderRightWidth: 1, borderRightColor: colors.border },
  requestActions: { flexDirection: 'row', gap: 8 },
  assignmentRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 10 },
  assignmentChip: { paddingHorizontal: 9, paddingVertical: 6, borderRadius: 99, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceAlt },
  assignmentChipActive: { backgroundColor: colors.navy, borderColor: colors.navy },
  assignmentText: { color: colors.navy, fontSize: 10, fontWeight: '800' },
  notification: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  notificationUnread: { borderColor: colors.aqua, backgroundColor: colors.cyanSoft },
  notificationIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceAlt },
  formGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  field: { flex: 1, minWidth: 165, gap: 6 },
  fieldLabel: { color: colors.muted, fontSize: 10, fontWeight: '900', letterSpacing: 0.6 },
  input: { minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 13, paddingHorizontal: 14, backgroundColor: colors.surface, color: colors.text, fontFamily: font.body, fontSize: 14 },
  stationPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stationChip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 13, borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.surface },
  stationChipActive: { backgroundColor: colors.navy, borderColor: colors.navy },
  visibilityRow: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 11, borderRadius: 14, padding: 12, backgroundColor: colors.surfaceAlt },
  toggle: { width: 46, height: 26, padding: 3, borderRadius: 14, backgroundColor: colors.border },
  toggleActive: { backgroundColor: colors.success },
  toggleKnob: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff' },
  toggleKnobActive: { alignSelf: 'flex-end' },
  availabilityRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 13 },
  calendarTile: { width: 58, height: 58, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.navy },
  calendarDay: { color: '#fff', fontSize: 20, fontWeight: '900' },
  calendarMonth: { color: colors.cyan, fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },
  manualIcon: { width: 64, height: 64, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: '#123A56' },
  staffAvatar: { width: 56, height: 56, borderRadius: 19, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  staffInitials: { color: colors.cyan, fontSize: 17, fontWeight: '900' },
  settingRow: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  settingIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  dividerDark: { height: 1, backgroundColor: '#2A4762', marginVertical: 18 },
});
