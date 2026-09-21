import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AnimatedBar, AppText, Badge, Button, Card, Grid, Heading, Metric, NavItem, PortalShell, SearchField, SectionTitle } from './components';
import { stations } from './data';
import { colors, font } from './theme';
import { Booking } from './types';

type AdminTab = 'overview' | 'bookings' | 'users' | 'partners' | 'stations' | 'analytics';

const nav: NavItem<AdminTab>[] = [
  { key: 'overview', label: 'Vue globale', icon: 'pulse-outline' },
  { key: 'bookings', label: 'Réservations', icon: 'calendar-outline' },
  { key: 'users', label: 'Utilisateurs', icon: 'people-outline' },
  { key: 'partners', label: 'Partenaires', icon: 'briefcase-outline' },
  { key: 'stations', label: 'Réseau', icon: 'map-outline' },
  { key: 'analytics', label: 'Rapports', icon: 'bar-chart-outline' },
];

type Partner = { id: string; name: string; owner: string; stations: number; status: 'active' | 'pending' | 'review'; revenue: string };
const initialPartners: Partner[] = [
  { id: 'p1', name: 'AutoShine Tunisia', owner: 'Kais Mansour', stations: 4, status: 'active', revenue: '28 450 DT' },
  { id: 'p2', name: 'AutoClean Pro', owner: 'Amine Trabelsi', stations: 7, status: 'active', revenue: '41 220 DT' },
  { id: 'p3', name: 'CleanDrive Sousse', owner: 'Ines Gharbi', stations: 2, status: 'pending', revenue: '—' },
  { id: 'p4', name: 'Sparkle Car Care', owner: 'Fares Ben Ali', stations: 3, status: 'review', revenue: '12 890 DT' },
];

export function AdminPortal({ bookings, onUpdateBooking, onChangeRole, sessionAction }: { bookings: Booking[]; onUpdateBooking: (id: string, status: Booking['status']) => Promise<void> | void; onChangeRole: () => void; sessionAction?: 'switch' | 'logout' }) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [partners, setPartners] = useState(initialPartners);
  const title = nav.find((item) => item.key === tab)?.label ?? 'Vue globale';
  const updatePartner = (id: string, status: Partner['status']) => setPartners((current) => current.map((item) => item.id === id ? { ...item, status } : item));
  return (
    <PortalShell role="super_admin" title={title} subtitle="Pilotage de la plateforme WashNow Tunisie" nav={nav} active={tab} onNavigate={setTab} onChangeRole={onChangeRole} sessionAction={sessionAction} right={<Badge label="Système opérationnel" tone="success" />}>
      {tab === 'overview' ? <Overview bookings={bookings} partners={partners} onNavigate={setTab} /> : null}
      {tab === 'bookings' ? <AdminBookings bookings={bookings} onUpdateBooking={onUpdateBooking} /> : null}
      {tab === 'users' ? <Users /> : null}
      {tab === 'partners' ? <Partners partners={partners} onUpdate={updatePartner} /> : null}
      {tab === 'stations' ? <Network /> : null}
      {tab === 'analytics' ? <Analytics /> : null}
    </PortalShell>
  );
}

function AdminBookings({ bookings, onUpdateBooking }: { bookings: Booking[]; onUpdateBooking: (id: string, status: Booking['status']) => Promise<void> | void }) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const statuses: Booking['status'][] = ['pending', 'confirmed', 'washing', 'ready', 'completed', 'declined', 'cancelled'];
  const override = async (id: string, status: Booking['status']) => { setBusyId(id); setError(null); try { await onUpdateBooking(id, status); } catch (nextError) { setError(nextError instanceof Error ? nextError.message : 'Modification impossible.'); } finally { setBusyId(null); } };
  return <><SectionTitle title="Contrôle des réservations" subtitle="Vue non masquée et changement de statut réservé au super administrateur." />{error ? <Card style={{ backgroundColor: colors.dangerSoft }}><AppText style={{ color: colors.danger }}>{error}</AppText></Card> : null}<View style={{ gap: 12 }}>{bookings.map((booking) => <Card key={booking.id} style={{ gap: 11 }}><View style={styles.rowBetween}><View><Heading size={19}>{booking.customer || 'Client non renseigné'}</Heading><AppText style={styles.smallMuted}>{booking.vehicle} · {booking.vehicleColor}</AppText></View><Badge label={booking.status} tone={booking.status === 'cancelled' || booking.status === 'declined' ? 'danger' : 'info'} /></View><AppText style={styles.smallMuted}>{booking.station} · {booking.date} à {booking.time} · {booking.service}</AppText><View style={styles.inline}>{statuses.filter((status) => status !== booking.status).map((status) => <Button key={status} label={status} compact kind="outline" disabled={busyId === booking.id} onPress={() => void override(booking.id, status)} />)}</View></Card>)}</View></>;
}

function Overview({ bookings, partners, onNavigate }: { bookings: Booking[]; partners: Partner[]; onNavigate: (tab: AdminTab) => void }) {
  const { width } = useWindowDimensions();
  const compact = width < 600;
  const pending = partners.filter((item) => item.status === 'pending').length;
  return <>
    <Card style={[styles.systemBanner, compact && styles.systemBannerMobile]}>
      {compact ? <View style={styles.bannerTop}><View style={styles.systemIcon}><Ionicons name="shield-checkmark" size={30} color={colors.cyan} /></View><Badge label="99,98% disponibilité" tone="success" /></View> : <View style={styles.systemIcon}><Ionicons name="shield-checkmark" size={30} color={colors.cyan} /></View>}
      <View style={compact ? styles.bannerContentMobile : styles.bannerContent}><AppText style={styles.eyebrow}>PLATEFORME NATIONALE</AppText><Heading size={27} style={{ color: '#fff' }}>WashNow est opérationnel</Heading><AppText style={styles.bannerText}>Tous les services critiques répondent normalement. Dernière synchronisation il y a 32 secondes.</AppText></View>
      {!compact ? <Badge label="99,98% disponibilité" tone="success" /> : null}
    </Card>
    <Grid min={210}>
      <Metric label="Utilisateurs actifs" value="12 842" detail="+8,4% ce mois" icon="people-outline" tone="navy" />
      <Metric label="Réservations / jour" value={`${bookings.length + 846}`} detail="91,2% confirmées" icon="calendar-outline" tone="cyan" />
      <Metric label="Volume mensuel" value="284K DT" detail="36,4K DT de commission" icon="cash-outline" tone="green" />
      <Metric label="Stations actives" value="28" detail="6 gouvernorats couverts" icon="storefront-outline" tone="orange" />
    </Grid>
    <View style={styles.twoColumns}>
      <Card style={{ flex: 1.35, minWidth: 310 }}>
        <SectionTitle title="Activité de la plateforme" subtitle="Réservations sur les 7 derniers jours" />
        <View style={styles.bigChart}>{[54, 61, 70, 64, 83, 96, 76].map((value, index) => <View key={index} style={styles.chartColumn}><AppText style={styles.chartValue}>{Math.round(value * 9.8)}</AppText><AnimatedBar value={value} delay={index * 65} style={styles.chartBar} /><AppText style={styles.day}>{['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'][index]}</AppText></View>)}</View>
      </Card>
      <Card style={{ flex: 0.8, minWidth: 280 }}>
        <SectionTitle title="Points d’attention" />
        <Attention icon="business-outline" title={`${pending} partenaire à valider`} body="Documents fiscaux reçus" tone="warning" onPress={() => onNavigate('partners')} />
        <Attention icon="alert-circle-outline" title="2 stations sous surveillance" body="Satisfaction inférieure à 4,2" tone="danger" onPress={() => onNavigate('stations')} />
        <Attention icon="card-outline" title="Versements hebdomadaires" body="Planifiés demain à 09:00" tone="info" />
      </Card>
    </View>
    <SectionTitle title="Dernières opérations" subtitle="Activité sensible et décisions récentes" />
    <Card style={{ paddingVertical: 5 }}>
      <AuditRow icon="checkmark-circle" color={colors.success} title="Centre AutoClean Pro Marsa vérifié" meta="Par Amel S. · il y a 18 min" />
      <AuditRow icon="person-add" color={colors.aqua} title="Nouveau gestionnaire flotte créé" meta="Ben Salem Consulting · il y a 42 min" />
      <AuditRow icon="warning" color={colors.warning} title="Alerte qualité ouverte" meta="Station Ariana Ennasr · il y a 1 h" />
      <AuditRow icon="cash" color={colors.success} title="Cycle de versement clôturé" meta="22 partenaires · 38 240 DT · il y a 3 h" />
    </Card>
  </>;
}

function Attention({ icon, title, body, tone, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; title: string; body: string; tone: 'warning' | 'danger' | 'info'; onPress?: () => void }) {
  const accent = tone === 'warning' ? colors.warning : tone === 'danger' ? colors.danger : colors.aqua;
  return <Pressable onPress={onPress} style={styles.attention}><View style={[styles.attentionIcon, { backgroundColor: `${accent}16` }]}><Ionicons name={icon} size={21} color={accent} /></View><View style={{ flex: 1 }}><AppText style={{ fontWeight: '800' }}>{title}</AppText><AppText style={styles.smallMuted}>{body}</AppText></View><Ionicons name="chevron-forward" size={17} color={colors.muted} /></Pressable>;
}

function AuditRow({ icon, color, title, meta }: { icon: React.ComponentProps<typeof Ionicons>['name']; color: string; title: string; meta: string }) { return <View style={styles.auditRow}><View style={[styles.auditIcon, { backgroundColor: `${color}16` }]}><Ionicons name={icon} size={18} color={color} /></View><View style={{ flex: 1 }}><AppText style={{ fontWeight: '800' }}>{title}</AppText><AppText style={styles.smallMuted}>{meta}</AppText></View><Button label="Détails" compact kind="ghost" onPress={() => {}} /></View>; }

function Users() {
  const [query, setQuery] = useState('');
  const users = [
    { name: 'Mehdi Ben Salem', email: 'mehdi@example.tn', role: 'Client Gold', activity: 'Aujourd’hui', bookings: 18, state: 'Actif' },
    { name: 'Sami Trabelsi', email: 'sami@example.tn', role: 'Chauffeur flotte', activity: 'Hier', bookings: 9, state: 'Actif' },
    { name: 'Kais Mansour', email: 'kais@autoshine.tn', role: 'Propriétaire', activity: 'Il y a 3 min', bookings: 412, state: 'Actif' },
    { name: 'Ines Gharbi', email: 'ines@cleandrive.tn', role: 'Propriétaire', activity: 'Il y a 2 j', bookings: 0, state: 'Vérification' },
  ];
  const filtered = users.filter((item) => `${item.name} ${item.email} ${item.role}`.toLowerCase().includes(query.toLowerCase()));
  return <><View style={styles.toolbar}><SearchField value={query} onChangeText={setQuery} placeholder="Nom, e-mail ou rôle" /><Button label="Exporter" icon="download-outline" kind="outline" onPress={() => {}} /></View><ScrollView horizontal showsHorizontalScrollIndicator={false}><Card style={{ padding: 0, overflow: 'hidden' }}><View style={styles.tableHeader}><AppText style={styles.tableHead}>UTILISATEUR</AppText><AppText style={styles.tableHead}>RÔLE</AppText><AppText style={styles.tableHead}>ACTIVITÉ</AppText><AppText style={styles.tableHead}>STATUT</AppText></View>{filtered.map((user) => <View key={user.email} style={styles.tableRow}><View style={styles.userCell}><View style={styles.userAvatar}><Text style={styles.userInitial}>{user.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}</Text></View><View style={{ flex: 1 }}><AppText style={{ fontWeight: '800' }}>{user.name}</AppText><AppText style={styles.smallMuted}>{user.email}</AppText></View></View><AppText style={styles.tableCell}>{user.role}</AppText><View style={styles.tableCell}><AppText style={{ fontWeight: '800' }}>{user.bookings}</AppText><AppText style={styles.smallMuted}>{user.activity}</AppText></View><View style={styles.tableCell}><Badge label={user.state} tone={user.state === 'Actif' ? 'success' : 'warning'} /></View></View>)}</Card></ScrollView></>;
}

function Partners({ partners, onUpdate }: { partners: Partner[]; onUpdate: (id: string, status: Partner['status']) => void }) {
  return <><SectionTitle title="Partenaires commerciaux" subtitle="Vérification, conformité et performance du réseau." action={<Button label="Inviter un partenaire" icon="add" onPress={() => {}} />} /><View style={{ gap: 12 }}>{partners.map((partner) => <Card key={partner.id} style={styles.partnerCard}><View style={styles.partnerLogo}><Ionicons name="business" size={25} color={colors.navy} /></View><View style={{ flex: 1, minWidth: 210 }}><View style={styles.inline}><Heading size={19}>{partner.name}</Heading><Badge label={partner.status === 'active' ? 'Actif' : partner.status === 'pending' ? 'À valider' : 'Sous revue'} tone={partner.status === 'active' ? 'success' : partner.status === 'pending' ? 'warning' : 'danger'} /></View><AppText style={styles.smallMuted}>{partner.owner} · {partner.stations} station{partner.stations > 1 ? 's' : ''}</AppText></View><View><AppText style={styles.smallMuted}>Volume mensuel</AppText><AppText style={{ fontWeight: '900' }}>{partner.revenue}</AppText></View>{partner.status === 'pending' ? <View style={styles.inline}><Button label="Rejeter" kind="danger" compact onPress={() => onUpdate(partner.id, 'review')} /><Button label="Valider" kind="accent" compact onPress={() => onUpdate(partner.id, 'active')} /></View> : <Button label="Ouvrir" kind="outline" compact onPress={() => {}} />}</Card>)}</View></>;
}

function Network() {
  const [filter, setFilter] = useState('Toutes');
  const visibleStations = stations.filter((_station, index) => filter === 'Toutes' || (filter === 'Alertes' ? index === 2 : filter === 'Actives' ? index !== 2 : false));
  return <><View style={styles.networkBanner}><View><AppText style={styles.eyebrow}>COUVERTURE DU RÉSEAU</AppText><Heading size={27}>28 stations dans 6 gouvernorats</Heading><AppText style={styles.smallMuted}>Grand Tunis représente 72% du volume WashNow.</AppText></View><Ionicons name="map" size={56} color={colors.cyan} /></View><View style={styles.inline}>{['Toutes', 'Actives', 'Alertes', 'En validation'].map((item) => <Pressable key={item} onPress={() => setFilter(item)} style={[styles.filterChip, filter === item && styles.filterChipActive]}><Text style={[styles.filterText, filter === item && styles.filterTextActive]}>{item}</Text></Pressable>)}</View>{visibleStations.length ? <Grid min={280}>{visibleStations.map((station) => { const sourceIndex = stations.findIndex((item) => item.id === station.id); return <Card key={station.id} style={{ gap: 12 }}><View style={styles.inline}><View style={styles.partnerLogo}><Ionicons name="storefront" size={22} color={colors.navy} /></View><View style={{ flex: 1 }}><Heading size={18}>{station.name}</Heading><AppText style={styles.smallMuted}>{station.area}</AppText></View><Badge label={sourceIndex === 2 ? 'Surveillance' : 'Active'} tone={sourceIndex === 2 ? 'warning' : 'success'} /></View><View style={styles.stationStats}><View><Heading size={20}>{station.rating}</Heading><AppText style={styles.smallMuted}>Satisfaction</AppText></View><View><Heading size={20}>{station.bays}</Heading><AppText style={styles.smallMuted}>Baies</AppText></View><View><Heading size={20}>{82 - sourceIndex * 6}%</Heading><AppText style={styles.smallMuted}>Occupation</AppText></View></View><Button label="Voir la station" kind="outline" onPress={() => {}} /></Card>; })}</Grid> : <Card><Heading size={18}>Aucune station</Heading><AppText style={styles.smallMuted}>Aucune station ne correspond à ce filtre.</AppText></Card>}</>;
}

function Analytics() {
  return <><SectionTitle title="Rapports & performance" subtitle="Indicateurs consolidés de la plateforme." action={<Button label="Exporter le rapport" icon="download-outline" onPress={() => {}} />} /><Grid min={220}><Metric label="GMV annuel" value="3,2M DT" detail="+24,7% sur 12 mois" icon="trending-up-outline" tone="green" /><Metric label="Panier moyen" value="38,4 DT" detail="+3,2 DT depuis janvier" icon="basket-outline" tone="cyan" /><Metric label="Rétention M3" value="68%" detail="Objectif annuel : 72%" icon="repeat-outline" tone="navy" /><Metric label="NPS plateforme" value="74" detail="Excellent · +6 points" icon="happy-outline" tone="orange" /></Grid><View style={styles.twoColumns}><Card style={{ flex: 1, minWidth: 300 }}><SectionTitle title="Répartition des revenus" /><DonutLegend color={colors.navy} label="Lavage intégral" value="46%" /><DonutLegend color={colors.cyan} label="Express extérieur" value="28%" /><DonutLegend color={colors.aqua} label="Detailing & céramique" value="18%" /><DonutLegend color={colors.warning} label="Options & abonnements" value="8%" /></Card><Card style={{ flex: 1, minWidth: 300 }}><SectionTitle title="Qualité du réseau" /><QualityRow label="Réservations honorées" value={94} /><QualityRow label="Délais respectés" value={88} /><QualityRow label="Satisfaction ≥ 4 étoiles" value={92} /><QualityRow label="Factures conformes" value={99} /></Card></View></>;
}

function DonutLegend({ color, label, value }: { color: string; label: string; value: string }) { return <View style={styles.legendRow}><View style={[styles.legendDot, { backgroundColor: color }]} /><AppText style={{ flex: 1, fontWeight: '700' }}>{label}</AppText><Heading size={18}>{value}</Heading></View>; }
function QualityRow({ label, value }: { label: string; value: number }) { return <View style={{ gap: 7, marginBottom: 15 }}><View style={styles.rowBetween}><AppText style={{ fontWeight: '700' }}>{label}</AppText><AppText style={{ fontWeight: '900' }}>{value}%</AppText></View><View style={styles.qualityTrack}><View style={[styles.qualityFill, { width: `${value}%` }]} /></View></View>; }

const styles = StyleSheet.create({
  systemBanner: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16, backgroundColor: colors.navy, borderColor: colors.navy, padding: 24 },
  systemBannerMobile: { flexDirection: 'column', alignItems: 'stretch', padding: 20 },
  bannerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  bannerContent: { flex: 1, minWidth: 220 },
  bannerContentMobile: { width: '100%' },
  systemIcon: { width: 62, height: 62, borderRadius: 21, backgroundColor: '#123A56', alignItems: 'center', justifyContent: 'center' },
  eyebrow: { color: colors.cyan, fontSize: 10, fontWeight: '900', letterSpacing: 0.8 },
  bannerText: { color: '#B7C8D9', marginTop: 5 },
  twoColumns: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' },
  bigChart: { height: 230, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8, paddingTop: 18 },
  chartColumn: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  chartValue: { color: colors.muted, fontSize: 10, marginBottom: 5 },
  chartBar: { width: '64%', minHeight: 8, borderRadius: 8, backgroundColor: colors.cyan },
  day: { color: colors.muted, fontSize: 10, marginTop: 6 },
  attention: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 11, borderBottomWidth: 1, borderBottomColor: colors.border },
  attentionIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  smallMuted: { color: colors.muted, fontSize: 11, marginTop: 2 },
  auditRow: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 11, borderBottomWidth: 1, borderBottomColor: colors.border },
  auditIcon: { width: 39, height: 39, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tableHeader: { minWidth: 680, flexDirection: 'row', padding: 15, backgroundColor: colors.surfaceAlt },
  tableHead: { flex: 1, color: colors.muted, fontSize: 10, fontWeight: '900', letterSpacing: 0.6 },
  tableRow: { minWidth: 680, flexDirection: 'row', alignItems: 'center', padding: 14, borderTopWidth: 1, borderTopColor: colors.border },
  tableCell: { flex: 1 },
  userCell: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  userAvatar: { width: 42, height: 42, borderRadius: 14, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  userInitial: { color: colors.cyan, fontSize: 12, fontWeight: '900' },
  partnerCard: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16 },
  partnerLogo: { width: 50, height: 50, borderRadius: 16, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  inline: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  networkBanner: { minHeight: 140, backgroundColor: colors.surfaceAlt, borderRadius: 19, padding: 22, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  filterChip: { paddingHorizontal: 15, paddingVertical: 10, borderRadius: 99, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  filterChipActive: { backgroundColor: colors.navy, borderColor: colors.navy },
  filterText: { fontFamily: font.body, color: colors.muted, fontSize: 12, fontWeight: '800' },
  filterTextActive: { color: '#fff' },
  stationStats: { flexDirection: 'row', justifyContent: 'space-around', borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border, paddingVertical: 14 },
  legendRow: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  legendDot: { width: 12, height: 12, borderRadius: 6 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  qualityTrack: { height: 8, borderRadius: 99, backgroundColor: colors.surfaceAlt, overflow: 'hidden' },
  qualityFill: { height: '100%', borderRadius: 99, backgroundColor: colors.cyan },
});
