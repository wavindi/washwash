import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AnimatedBar, AnimatedProgress, AppText, Badge, Button, Card, Grid, Heading, LiveIndicator, Metric, NavItem, PortalShell, SectionTitle } from './components';
import { colors, font } from './theme';
import { Booking } from './types';
import { dashboardDate, liveTime } from './dates';

type BusinessTab = 'dashboard' | 'schedule' | 'requests' | 'staff' | 'settings';

const nav: NavItem<BusinessTab>[] = [
  { key: 'dashboard', label: 'Tableau de bord', icon: 'grid-outline' },
  { key: 'schedule', label: 'Planning', icon: 'calendar-outline' },
  { key: 'requests', label: 'Demandes', icon: 'file-tray-full-outline' },
  { key: 'staff', label: 'Équipe', icon: 'people-outline' },
  { key: 'settings', label: 'Centre', icon: 'storefront-outline' },
];

export function BusinessPortal({ bookings, onUpdateBooking, onChangeRole, sessionAction }: { bookings: Booking[]; onUpdateBooking: (id: string, status: Booking['status']) => Promise<void> | void; onChangeRole: () => void; sessionAction?: 'switch' | 'logout' }) {
  const { width } = useWindowDimensions();
  const narrow = width < 600;
  const [tab, setTab] = useState<BusinessTab>('dashboard');
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  const pending = bookings.filter((booking) => booking.status === 'pending').length;
  const title = nav.find((item) => item.key === tab)?.label ?? 'Tableau de bord';
  return (
    <PortalShell
      role="business"
      title={title}
      subtitle="AutoShine Detailing Lac · Centre partenaire Gold"
      nav={nav}
      active={tab}
      onNavigate={setTab}
      onChangeRole={onChangeRole}
      sessionAction={sessionAction}
      right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><LiveIndicator label={narrow ? liveTime(now) : `Direct · ${liveTime(now)}`} />{pending && !narrow ? <Badge label={`${pending} demandes`} tone="warning" /> : null}</View>}
    >
      {tab === 'dashboard' ? <Dashboard bookings={bookings} onNavigate={setTab} /> : null}
      {tab === 'schedule' ? <Schedule bookings={bookings} /> : null}
      {tab === 'requests' ? <Requests bookings={bookings} onUpdateBooking={onUpdateBooking} /> : null}
      {tab === 'staff' ? <Staff /> : null}
      {tab === 'settings' ? <CentreSettings /> : null}
    </PortalShell>
  );
}

function Dashboard({ bookings, onNavigate }: { bookings: Booking[]; onNavigate: (tab: BusinessTab) => void }) {
  const { width } = useWindowDimensions();
  const compact = width < 760;
  const active = bookings.filter((item) => !['declined', 'cancelled'].includes(item.status));
  const dateLabel = dashboardDate();
  return (
    <>
      <View style={[styles.welcome, compact && styles.welcomeMobile]}>
        <View style={{ flex: 1, minWidth: compact ? '100%' : 260 }}><AppText style={styles.eyebrow}>{dateLabel}</AppText><Heading size={30} style={{ color: '#fff' }}>Bonjour, Kais 👋</Heading><AppText style={styles.welcomeText}>Votre centre est fluide. Trois pistes sont actives et la prochaine arrivée est dans 12 minutes.</AppText></View>
        <View style={[styles.score, compact && styles.scoreMobile]}><AppText style={styles.scoreLabel}>NOTE CENTRE</AppText><Heading size={31} style={{ color: '#fff' }}>4.9 ★</Heading><AppText style={styles.scoreDetail}>184 avis vérifiés</AppText></View>
      </View>
      <Grid min={210}>
        <Metric label="CA aujourd’hui" value="1 245 DT" detail="+18% vs. jeudi dernier" icon="cash-outline" tone="green" />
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
          {active.slice(0, 3).map((booking) => <View key={booking.id} style={styles.listRow}><View style={styles.timeBox}><Heading size={17}>{booking.time}</Heading><AppText style={styles.smallMuted}>{booking.date}</AppText></View><View style={{ flex: 1 }}><AppText style={{ fontWeight: '800' }}>{booking.customer}</AppText><AppText style={styles.smallMuted}>{booking.vehicle}</AppText></View><Badge label={statusLabel(booking.status)} tone={booking.status === 'pending' ? 'warning' : 'success'} /></View>)}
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

function Schedule({ bookings }: { bookings: Booking[] }) {
  const [day, setDay] = useState('Jeu. 24');
  const hours = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
  return <>
    <View style={styles.dayTabs}>{['Jeu. 24', 'Ven. 25', 'Sam. 26', 'Dim. 27'].map((item) => <Pressable key={item} onPress={() => setDay(item)} style={[styles.dayTab, day === item && styles.dayTabActive]}><AppText style={{ fontWeight: '800', color: day === item ? '#fff' : colors.muted }}>{item}</AppText></Pressable>)}</View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false}><Card style={{ padding: 0, overflow: 'hidden' }}>
      <View style={styles.scheduleHeader}><AppText style={styles.scheduleCellLabel}>HEURE</AppText>{['Baie 1', 'Baie 2', 'Baie 3', 'Baie 4'].map((bay) => <AppText key={bay} style={styles.scheduleCellLabel}>{bay}</AppText>)}</View>
      {hours.map((hour, row) => <View key={hour} style={styles.scheduleRow}><View style={styles.hourCell}><AppText style={{ fontWeight: '800' }}>{hour}</AppText></View>{[0, 1, 2, 3].map((bay) => { const occupied = (row + bay) % 3 !== 2; return <View key={bay} style={styles.scheduleCell}>{occupied ? <View style={[styles.slot, { backgroundColor: (row + bay) % 3 === 0 ? colors.infoSoft : colors.successSoft }]}><AppText numberOfLines={1} style={{ fontWeight: '800', fontSize: 11 }}>{bookings[(row + bay) % Math.max(bookings.length, 1)]?.customer ?? 'Client comptoir'}</AppText><AppText style={styles.day}>{(row + bay) % 3 === 0 ? 'Premium' : 'Express'}</AppText></View> : <View style={styles.freeSlot}><AppText style={styles.day}>Libre</AppText></View>}</View>})}</View>)}
    </Card></ScrollView>
  </>;
}

function Requests({ bookings, onUpdateBooking }: { bookings: Booking[]; onUpdateBooking: (id: string, status: Booking['status']) => Promise<void> | void }) {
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
  return <>
    <View style={styles.rowBetween}><View style={styles.segmented}><Pressable onPress={() => setFilter('pending')} style={[styles.segment, filter === 'pending' && styles.segmentActive]}><Text style={[styles.segmentText, filter === 'pending' && styles.segmentTextActive]}>À traiter</Text></Pressable><Pressable onPress={() => setFilter('all')} style={[styles.segment, filter === 'all' && styles.segmentActive]}><Text style={[styles.segmentText, filter === 'all' && styles.segmentTextActive]}>Toutes</Text></Pressable></View><Badge label={`${items.length} demandes`} tone="info" /></View>
    {error ? <Card style={{ backgroundColor: colors.dangerSoft }}><AppText style={{ color: colors.danger }}>{error}</AppText></Card> : null}
    <View style={{ gap: 12 }}>{items.map((booking) => <Card key={booking.id} style={styles.requestCard}><View style={styles.requestTime}><Heading size={23}>{booking.time}</Heading><AppText style={styles.smallMuted}>{booking.date}</AppText></View><View style={{ flex: 1, minWidth: 220 }}><View style={styles.row}><Heading size={18}>{booking.customer}</Heading><Badge label={statusLabel(booking.status)} tone={booking.status === 'pending' ? 'warning' : booking.status === 'declined' ? 'danger' : 'success'} /></View><AppText style={styles.muted}>{booking.vehicle}</AppText><AppText style={{ marginTop: 5, fontWeight: '700' }}>{booking.service} · {booking.total.toFixed(3)} DT</AppText></View>{booking.status === 'pending' ? <View style={styles.requestActions}><Button label="Refuser" kind="danger" compact disabled={busyId === booking.id} onPress={() => void update(booking.id, 'declined')} /><Button label={busyId === booking.id ? 'Traitement…' : 'Accepter'} icon="checkmark" kind="accent" compact disabled={busyId === booking.id} onPress={() => void update(booking.id, 'confirmed')} /></View> : null}</Card>)}</View>
  </>;
}

function Staff() {
  const staff = [
    { initials: 'KM', name: 'Kais M.', role: 'Chef de centre', score: '4.95', state: 'En service' },
    { initials: 'AB', name: 'Anis B.', role: 'Expert céramique', score: '4.93', state: 'Baie 1' },
    { initials: 'MK', name: 'Mehdi K.', role: 'Soins habitacle', score: '4.88', state: 'Baie 2' },
    { initials: 'SB', name: 'Sonia B.', role: 'Accueil & qualité', score: '4.91', state: 'Pause' },
  ];
  return <><SectionTitle title="Équipe du jour" subtitle="4 membres planifiés · couverture complète jusqu’à 20:00" action={<Button label="Ajouter" icon="person-add-outline" compact onPress={() => {}} />} /><Grid min={250}>{staff.map((person) => <Card key={person.name} style={{ gap: 12 }}><View style={styles.rowBetween}><View style={styles.staffAvatar}><Text style={styles.staffInitials}>{person.initials}</Text></View><Badge label={person.state} tone={person.state === 'Pause' ? 'warning' : 'success'} /></View><View><Heading size={20}>{person.name}</Heading><AppText style={styles.muted}>{person.role}</AppText></View><View style={styles.rowBetween}><AppText style={styles.smallMuted}>Satisfaction client</AppText><AppText style={{ fontWeight: '900' }}>★ {person.score}</AppText></View><Button label="Voir le planning" kind="outline" onPress={() => {}} /></Card>)}</Grid></>;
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
  staffAvatar: { width: 56, height: 56, borderRadius: 19, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  staffInitials: { color: colors.cyan, fontSize: 17, fontWeight: '900' },
  settingRow: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  settingIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  dividerDark: { height: 1, backgroundColor: '#2A4762', marginVertical: 18 },
});
