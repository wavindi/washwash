import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText, Badge, Button, Card, Grid, Heading, NavItem, PortalShell, SearchField, SectionTitle, StationImage } from './components';
import { services, stations } from './data';
import { breakpoint, colors, font } from './theme';
import { Booking, Service, Station, Vehicle } from './types';

type CustomerTab = 'home' | 'stations' | 'bookings' | 'garage' | 'profile';

const nav: NavItem<CustomerTab>[] = [
  { key: 'home', label: 'Accueil', icon: 'home-outline' },
  { key: 'stations', label: 'Stations', icon: 'location-outline' },
  { key: 'bookings', label: 'Réservations', icon: 'calendar-outline' },
  { key: 'garage', label: 'Garage', icon: 'car-sport-outline' },
  { key: 'profile', label: 'Profil', icon: 'person-outline' },
];

export function CustomerPortal({
  bookings,
  vehicles,
  onCreateBooking,
  onAddVehicle,
  onChangeRole,
}: {
  bookings: Booking[];
  vehicles: Vehicle[];
  onCreateBooking: (booking: Booking) => void;
  onAddVehicle: (vehicle: Vehicle) => void;
  onChangeRole: () => void;
}) {
  const [tab, setTab] = useState<CustomerTab>('home');
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [search, setSearch] = useState('');
  const title = nav.find((item) => item.key === tab)?.label ?? 'Accueil';

  const openBooking = (station: Station) => {
    setSelectedStation(station);
    setBookingOpen(true);
  };

  return (
    <PortalShell
      role="customer"
      title={title}
      subtitle="Bonjour Mehdi — votre voiture mérite le meilleur."
      nav={nav}
      active={tab}
      onNavigate={setTab}
      onChangeRole={onChangeRole}
      right={<Badge label="WashClub Gold" tone="warning" />}
    >
      {tab === 'home' ? <CustomerHome onBook={openBooking} onNavigate={setTab} vehicles={vehicles} bookings={bookings} /> : null}
      {tab === 'stations' ? <StationDirectory search={search} setSearch={setSearch} onBook={openBooking} /> : null}
      {tab === 'bookings' ? <Bookings bookings={bookings} /> : null}
      {tab === 'garage' ? <Garage vehicles={vehicles} onAddVehicle={onAddVehicle} /> : null}
      {tab === 'profile' ? <Profile /> : null}
      <BookingFlow
        visible={bookingOpen}
        station={selectedStation}
        vehicles={vehicles}
        onClose={() => setBookingOpen(false)}
        onConfirm={(booking) => {
          onCreateBooking(booking);
          setBookingOpen(false);
          setTab('bookings');
        }}
      />
    </PortalShell>
  );
}

function CustomerHome({ onBook, onNavigate, vehicles, bookings }: { onBook: (station: Station) => void; onNavigate: (tab: CustomerTab) => void; vehicles: Vehicle[]; bookings: Booking[] }) {
  const { width } = useWindowDimensions();
  const compact = width < breakpoint.tablet;
  const active = bookings.find((item) => ['confirmed', 'washing', 'ready'].includes(item.status));
  return (
    <>
      <Card style={[styles.hero, compact && styles.heroMobile]}>
        <View style={styles.heroCopy}>
          <Badge label="Sans attente • Réservation instantanée" tone="success" />
          <Heading size={compact ? 30 : 34} style={{ color: '#fff', marginTop: 16 }}>Un lavage impeccable,{`\n`}au bon moment.</Heading>
          <AppText style={styles.heroText}>Comparez les stations, réservez votre créneau et suivez votre voiture en temps réel.</AppText>
          <View style={styles.actionRow}>
            <Button label="Réserver maintenant" icon="calendar" kind="accent" onPress={() => onBook(stations[0]!)} />
            <Button label="Voir les stations" icon="map-outline" kind="outline" onPress={() => onNavigate('stations')} />
          </View>
        </View>
        {!compact ? <View style={styles.heroVisual}>
          <View style={styles.carBubble}><Ionicons name="car-sport" size={74} color={colors.cyan} /></View>
          <View style={styles.livePill}><View style={styles.liveDot} /><AppText style={{ color: '#D7FFF8', fontWeight: '800' }}>28 stations disponibles</AppText></View>
        </View> : null}
      </Card>

      {active ? (
        <Card style={styles.activeBooking} onPress={() => onNavigate('bookings')}>
          <View style={styles.activeIcon}><Ionicons name="sparkles" size={24} color={colors.navy} /></View>
          <View style={{ flex: 1 }}>
            <View style={styles.rowBetween}><AppText style={styles.eyebrow}>PROCHAINE RÉSERVATION</AppText><Badge label={active.status === 'ready' ? 'Prête' : 'Confirmée'} tone="success" /></View>
            <Heading size={19}>{active.station}</Heading>
            <AppText style={styles.muted}>{active.date} à {active.time} · {active.vehicle}</AppText>
          </View>
          <Ionicons name="chevron-forward" size={22} color={colors.muted} />
        </Card>
      ) : null}

      <SectionTitle title="Stations recommandées" subtitle="Triées par proximité et disponibilité" action={<Button label="Tout voir" kind="ghost" compact onPress={() => onNavigate('stations')} />} />
      <Grid min={270}>{stations.slice(0, 3).map((station) => <StationCard key={station.id} station={station} onBook={onBook} />)}</Grid>

      <SectionTitle title="Votre garage" subtitle={`${vehicles.length} véhicules enregistrés`} action={<Button label="Gérer" kind="ghost" compact onPress={() => onNavigate('garage')} />} />
      <View style={styles.vehicleStrip}>
        {vehicles.map((vehicle) => (
          <Card key={vehicle.id} style={styles.vehicleMini}>
            <View style={[styles.vehicleIcon, { backgroundColor: vehicle.status === 'due' ? colors.warningSoft : colors.cyanSoft }]}><Ionicons name="car-sport" size={25} color={vehicle.status === 'due' ? colors.warning : colors.navy} /></View>
            <View style={{ flex: 1 }}><Heading size={17}>{vehicle.make} {vehicle.model}</Heading><AppText style={styles.muted}>{vehicle.plate}</AppText></View>
            <Badge label={vehicle.status === 'due' ? 'Lavage requis' : 'Propre'} tone={vehicle.status === 'due' ? 'warning' : 'success'} />
          </Card>
        ))}
      </View>
    </>
  );
}

function StationDirectory({ search, setSearch, onBook }: { search: string; setSearch: (value: string) => void; onBook: (station: Station) => void }) {
  const [filter, setFilter] = useState('Tous');
  const filtered = useMemo(() => stations.filter((station) => {
    const matchesSearch = `${station.name} ${station.area} ${station.services.join(' ')}`.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'Tous' || station.tier === filter || station.services.includes(filter);
    return matchesSearch && matchesFilter;
  }), [search, filter]);
  return (
    <>
      <View style={styles.filterRow}>
        <SearchField value={search} onChangeText={setSearch} placeholder="Station, quartier ou service" />
        <View style={styles.chips}>{['Tous', 'Gold', 'Express', 'Céramique'].map((item) => <Pressable key={item} onPress={() => setFilter(item)} style={[styles.chip, filter === item && styles.chipActive]}><Text style={[styles.chipText, filter === item && styles.chipTextActive]}>{item}</Text></Pressable>)}</View>
      </View>
      <View style={styles.mapBanner}>
        <View><AppText style={styles.eyebrow}>RÉSEAU AGRÉÉ GRAND TUNIS</AppText><Heading size={25}>28 stations partenaires</Heading><AppText style={styles.muted}>Disponibilité et temps d’attente actualisés.</AppText></View>
        <View style={styles.mapPin}><Ionicons name="map" size={34} color={colors.cyan} /></View>
      </View>
      <Grid min={300}>{filtered.map((station) => <StationCard key={station.id} station={station} onBook={onBook} />)}</Grid>
    </>
  );
}

function StationCard({ station, onBook }: { station: Station; onBook: (station: Station) => void }) {
  return (
    <Card style={{ padding: 10 }}>
      <StationImage source={station.image} />
      <View style={{ padding: 8, gap: 9 }}>
        <View style={styles.rowBetween}><Badge label={station.tier} tone={station.tier === 'Express' ? 'info' : 'success'} /><AppText style={styles.rating}>★ {station.rating} <Text style={styles.review}>({station.reviews})</Text></AppText></View>
        <View><Heading size={18}>{station.name}</Heading><AppText style={styles.muted}>{station.area} · {station.distance}</AppText></View>
        <View style={styles.stationMeta}><AppText style={styles.meta}><Ionicons name="time-outline" size={14} /> {station.wait}</AppText><AppText style={styles.meta}><Ionicons name="water-outline" size={14} /> {station.bays} pistes</AppText></View>
        <View style={styles.tagRow}>{station.services.map((service) => <Badge key={service} label={service} />)}</View>
        <Button label="Choisir cette station" kind="primary" onPress={() => onBook(station)} />
      </View>
    </Card>
  );
}

function Bookings({ bookings }: { bookings: Booking[] }) {
  const [selected, setSelected] = useState<Booking | null>(bookings[0] ?? null);
  return (
    <>
      <SectionTitle title="Vos réservations" subtitle="Suivez chaque étape, du créneau à la remise des clés." />
      <View style={styles.bookingLayout}>
        <View style={styles.bookingList}>
          {bookings.map((booking) => (
            <Card key={booking.id} onPress={() => setSelected(booking)} style={[styles.bookingCard, selected?.id === booking.id && styles.selectedCard]}>
              <View style={styles.rowBetween}><Badge label={statusLabel(booking.status)} tone={statusTone(booking.status)} /><AppText style={styles.bookingRef}>#{booking.id}</AppText></View>
              <Heading size={18}>{booking.station}</Heading>
              <AppText style={styles.muted}>{booking.date} · {booking.time}</AppText>
              <AppText style={{ fontWeight: '700' }}>{booking.service}</AppText>
            </Card>
          ))}
        </View>
        {selected ? <BookingDetail booking={selected} /> : null}
      </View>
    </>
  );
}

function BookingDetail({ booking }: { booking: Booking }) {
  const steps = [
    { label: 'Réservation confirmée', done: true },
    { label: 'Arrivée & diagnostic', done: ['washing', 'ready', 'completed'].includes(booking.status) },
    { label: 'Lavage & soins', done: ['ready', 'completed'].includes(booking.status) },
    { label: 'Contrôle qualité', done: booking.status === 'completed' || booking.status === 'ready' },
  ];
  return (
    <Card style={styles.bookingDetail}>
      <View style={styles.rowBetween}><View><AppText style={styles.eyebrow}>PASS NUMÉRIQUE</AppText><Heading size={22}>{booking.station}</Heading></View><View style={styles.qr}><Ionicons name="qr-code" size={48} color={colors.navy} /></View></View>
      <View style={styles.detailHighlight}><Ionicons name="checkmark-circle" size={24} color={colors.success} /><View><Heading size={18}>{statusLabel(booking.status)}</Heading><AppText style={styles.muted}>{booking.bay ?? 'Baie attribuée à l’arrivée'} · {booking.time}</AppText></View></View>
      <View style={{ gap: 4 }}>{steps.map((step, index) => <View key={step.label} style={styles.timelineRow}><View style={[styles.timelineDot, step.done && styles.timelineDone]}>{step.done ? <Ionicons name="checkmark" size={12} color="#fff" /> : <Text style={styles.timelineNumber}>{index + 1}</Text>}</View><View style={{ flex: 1 }}><AppText style={{ fontWeight: '700' }}>{step.label}</AppText><AppText style={styles.muted}>{step.done ? 'Validé' : 'À venir'}</AppText></View></View>)}</View>
      <View style={styles.divider} />
      <View style={styles.rowBetween}><AppText style={styles.muted}>Total TTC</AppText><Heading size={24}>{booking.total.toFixed(3)} DT</Heading></View>
      <Button label="Afficher le pass borne" icon="qr-code-outline" onPress={() => {}} />
    </Card>
  );
}

function Garage({ vehicles, onAddVehicle }: { vehicles: Vehicle[]; onAddVehicle: (vehicle: Vehicle) => void }) {
  const [formOpen, setFormOpen] = useState(false);
  const [plate, setPlate] = useState('');
  const add = () => {
    if (!plate.trim()) return;
    onAddVehicle({ id: `vehicle-${Date.now()}`, make: 'Nouveau', model: 'Véhicule', year: 2024, plate: plate.trim(), color: 'À renseigner', category: 'Standard', status: 'due' });
    setPlate('');
    setFormOpen(false);
  };
  return (
    <>
      <SectionTitle title="Mon Garage" subtitle="Plaques, préférences et historique d’entretien." action={<Button label="Ajouter" icon="add" compact onPress={() => setFormOpen(!formOpen)} />} />
      {formOpen ? <Card><Heading size={18}>Ajouter un véhicule</Heading><AppText style={styles.muted}>Saisissez la plaque tunisienne ou utilisez le scanner dans l’application mobile.</AppText><View style={[styles.actionRow, { marginTop: 14 }]}><TextInput value={plate} onChangeText={setPlate} placeholder="218 تونس 5420" placeholderTextColor="#94A3B8" style={styles.input} /><Button label="Enregistrer" onPress={add} disabled={!plate.trim()} /></View></Card> : null}
      <Grid min={300}>{vehicles.map((vehicle) => <Card key={vehicle.id} style={styles.vehicleCard}><View style={styles.rowBetween}><View style={styles.largeVehicleIcon}><Ionicons name="car-sport" size={34} color={colors.navy} /></View><Badge label={vehicle.status === 'due' ? 'Lavage requis' : vehicle.status === 'washing' ? 'En lavage' : 'Propre'} tone={vehicle.status === 'due' ? 'warning' : vehicle.status === 'washing' ? 'info' : 'success'} /></View><Heading size={21}>{vehicle.make} {vehicle.model}</Heading><AppText style={styles.plate}>{vehicle.plate}</AppText><AppText style={styles.muted}>{vehicle.year} · {vehicle.color} · {vehicle.category}</AppText><View style={styles.divider} /><Button label="Réserver un lavage" kind="outline" onPress={() => {}} /></Card>)}</Grid>
    </>
  );
}

function Profile() {
  return (
    <View style={styles.profileGrid}>
      <Card style={styles.profileCard}><View style={styles.avatar}><Text style={styles.avatarText}>MB</Text></View><Heading size={23}>Mehdi Ben Salem</Heading><AppText style={styles.muted}>Membre WashClub Gold depuis 2023</AppText><View style={styles.profileStats}><View><Heading size={21}>18</Heading><AppText style={styles.muted}>Lavages</AppText></View><View><Heading size={21}>4.9</Heading><AppText style={styles.muted}>Note moyenne</AppText></View><View><Heading size={21}>120</Heading><AppText style={styles.muted}>Points</AppText></View></View></Card>
      <View style={{ flex: 1, gap: 12 }}>
        <Card><SectionTitle title="Compte & préférences" /><ProfileRow icon="person-outline" label="Informations personnelles" value="À jour" /><ProfileRow icon="card-outline" label="Moyens de paiement" value="2 enregistrés" /><ProfileRow icon="notifications-outline" label="Notifications" value="Activées" /><ProfileRow icon="language-outline" label="Langue" value="Français" /></Card>
        <Card><SectionTitle title="Facturation professionnelle" /><AppText style={styles.muted}>Matricule Fiscal</AppText><Heading size={18}>1458920/A/P/000</Heading><AppText style={styles.muted}>Vos factures sont compatibles avec les exigences fiscales tunisiennes.</AppText><Button label="Gérer les informations fiscales" kind="outline" style={{ marginTop: 14 }} onPress={() => {}} /></Card>
      </View>
    </View>
  );
}

function ProfileRow({ icon, label, value }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; value: string }) {
  return <View style={styles.profileRow}><View style={styles.smallIcon}><Ionicons name={icon} size={18} color={colors.navy} /></View><AppText style={{ flex: 1, fontWeight: '700' }}>{label}</AppText><AppText style={styles.muted}>{value}</AppText><Ionicons name="chevron-forward" size={18} color={colors.muted} /></View>;
}

function BookingFlow({ visible, station, vehicles, onClose, onConfirm }: { visible: boolean; station: Station | null; vehicles: Vehicle[]; onClose: () => void; onConfirm: (booking: Booking) => void }) {
  const { width } = useWindowDimensions();
  const [step, setStep] = useState(1);
  const [service, setService] = useState<Service>(services[0]!);
  const [vehicle, setVehicle] = useState<Vehicle>(vehicles[0]!);
  const [date, setDate] = useState("Aujourd’hui");
  const [time, setTime] = useState('14:30');
  const [ceramic, setCeramic] = useState(true);
  const total = service.price + (ceramic ? 10 : 0);
  const close = () => { setStep(1); onClose(); };
  if (!station) return null;
  return (
    <Modal visible={visible} animationType="slide" transparent={width >= breakpoint.tablet} onRequestClose={close}>
      <View style={[styles.modalBackdrop, width < breakpoint.tablet && { padding: 0 }]}>
        <View style={[styles.modalCard, width < breakpoint.tablet && styles.modalCardMobile]}>
          <View style={styles.modalHeader}>
            <View><AppText style={styles.eyebrow}>RÉSERVATION · ÉTAPE {step}/3</AppText><Heading size={22}>{station.name}</Heading></View>
            <Pressable onPress={close} style={styles.closeButton}><Ionicons name="close" size={24} color={colors.navy} /></Pressable>
          </View>
          <View style={styles.stepBar}>{[1, 2, 3].map((item) => <View key={item} style={[styles.stepSegment, item <= step && styles.stepSegmentActive]} />)}</View>
          <ScrollView contentContainerStyle={styles.modalBody} showsVerticalScrollIndicator={false}>
            {step === 1 ? <>
              <SectionTitle title="Choisissez votre véhicule" />
              <View style={styles.choiceGrid}>{vehicles.map((item) => <Pressable key={item.id} onPress={() => setVehicle(item)} style={[styles.choice, vehicle.id === item.id && styles.choiceActive]}><Ionicons name="car-sport" size={25} color={colors.navy} /><View style={{ flex: 1 }}><AppText style={{ fontWeight: '800' }}>{item.make} {item.model}</AppText><AppText style={styles.muted}>{item.plate}</AppText></View>{vehicle.id === item.id ? <Ionicons name="checkmark-circle" size={22} color={colors.cyan} /> : null}</Pressable>)}</View>
              <SectionTitle title="Choisissez une formule" />
              <View style={{ gap: 10 }}>{services.map((item) => <Pressable key={item.id} onPress={() => setService(item)} style={[styles.serviceChoice, service.id === item.id && styles.choiceActive]}><View style={{ flex: 1, gap: 3 }}><View style={styles.row}><Heading size={17}>{item.name}</Heading>{item.popular ? <Badge label="Populaire" tone="success" /> : null}</View><AppText style={styles.muted}>{item.description}</AppText><AppText style={styles.duration}>{item.duration}</AppText></View><Heading size={19}>{item.price.toFixed(3)} DT</Heading></Pressable>)}</View>
              <Pressable onPress={() => setCeramic(!ceramic)} style={[styles.addon, ceramic && styles.addonActive]}><Ionicons name="shield-checkmark" size={23} color={colors.aqua} /><View style={{ flex: 1 }}><AppText style={{ fontWeight: '800' }}>Cire céramique déperlante</AppText><AppText style={styles.muted}>Protection brillante pendant 30 jours</AppText></View><Heading size={16}>+10 DT</Heading><Ionicons name={ceramic ? 'checkbox' : 'square-outline'} size={22} color={ceramic ? colors.cyan : colors.muted} /></Pressable>
            </> : null}
            {step === 2 ? <>
              <SectionTitle title="Date & créneau" subtitle="Fuseau horaire : Tunis (GMT+1)" />
              <View style={styles.choiceGrid}>{["Aujourd’hui", 'Demain', 'Samedi'].map((item) => <Pressable key={item} onPress={() => setDate(item)} style={[styles.dateChoice, date === item && styles.choiceActive]}><AppText style={{ fontWeight: '800' }}>{item}</AppText><AppText style={styles.muted}>{item === "Aujourd’hui" ? '24 Oct.' : item === 'Demain' ? '25 Oct.' : '26 Oct.'}</AppText></Pressable>)}</View>
              <View style={styles.choiceGrid}>{['14:30', '15:15', '16:00', '17:30'].map((item) => <Pressable key={item} onPress={() => setTime(item)} style={[styles.timeChoice, time === item && styles.choiceActive]}><Heading size={17}>{item}</Heading><AppText style={styles.muted}>{item === time ? 'Créneau choisi' : 'Disponible'}</AppText></Pressable>)}</View>
              <Card style={styles.operator}><View style={styles.avatarSmall}><Text style={styles.avatarTextSmall}>AB</Text></View><View style={{ flex: 1 }}><AppText style={styles.eyebrow}>OPÉRATEUR RECOMMANDÉ</AppText><Heading size={18}>Anis B.</Heading><AppText style={styles.muted}>★ 4.95 · Expert céramique</AppText></View><Badge label="Disponible" tone="success" /></Card>
            </> : null}
            {step === 3 ? <>
              <SectionTitle title="Vérifiez et confirmez" subtitle="Paiement sécurisé — annulation gratuite jusqu’à 2 h avant." />
              <Card style={styles.summaryCard}><SummaryRow label="Station" value={station.name} /><SummaryRow label="Véhicule" value={`${vehicle.make} ${vehicle.model}`} /><SummaryRow label="Prestation" value={service.name} /><SummaryRow label="Créneau" value={`${date}, ${time}`} /><SummaryRow label="Paiement" value="Sur place · Espèces ou TPE" /><View style={styles.divider} /><View style={styles.rowBetween}><Heading size={19}>Total TTC</Heading><Heading size={26}>{total.toFixed(3)} DT</Heading></View></Card>
              <View style={styles.secure}><Ionicons name="shield-checkmark" size={24} color={colors.success} /><AppText style={{ flex: 1 }}>Garantie sans rayure WashNow et confirmation instantanée avec pass borne QR.</AppText></View>
            </> : null}
          </ScrollView>
          <View style={styles.modalFooter}>
            {step > 1 ? <Button label="Retour" kind="outline" onPress={() => setStep(step - 1)} /> : <Button label="Annuler" kind="ghost" onPress={close} />}
            <Button label={step === 3 ? `Confirmer · ${total.toFixed(3)} DT` : 'Continuer'} icon={step === 3 ? 'checkmark-circle' : 'arrow-forward'} kind={step === 3 ? 'accent' : 'primary'} onPress={() => step < 3 ? setStep(step + 1) : onConfirm({ id: `WN-${Date.now().toString().slice(-6)}`, customer: 'Mehdi Ben Salem', station: station.name, vehicle: `${vehicle.make} ${vehicle.model} · ${vehicle.plate}`, service: `${service.name}${ceramic ? ' + Cire' : ''}`, date, time, total, status: 'confirmed', bay: 'Baie 2' })} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) { return <View style={styles.summaryRow}><AppText style={styles.muted}>{label}</AppText><AppText style={{ fontWeight: '800', textAlign: 'right', flex: 1 }}>{value}</AppText></View>; }
function statusLabel(status: Booking['status']) { return ({ pending: 'En attente', confirmed: 'Confirmée', washing: 'En lavage', ready: 'Prête au retrait', completed: 'Terminée', declined: 'Refusée' })[status]; }
function statusTone(status: Booking['status']): 'success' | 'warning' | 'danger' | 'info' { return status === 'declined' ? 'danger' : status === 'pending' ? 'warning' : status === 'washing' ? 'info' : 'success'; }

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.navy, borderColor: colors.navy, minHeight: 320, flexDirection: 'row', overflow: 'hidden', padding: 28 },
  heroMobile: { minHeight: 0, padding: 26, flexDirection: 'column' },
  heroCopy: { flex: 1, minWidth: 260, justifyContent: 'center', alignItems: 'flex-start' },
  heroText: { color: '#C7D5E5', fontSize: 16, lineHeight: 25, maxWidth: 590, marginTop: 12 },
  heroVisual: { width: '34%', minWidth: 180, alignItems: 'center', justifyContent: 'center' },
  carBubble: { width: 180, height: 180, borderRadius: 90, backgroundColor: '#103654', borderWidth: 1, borderColor: '#1C526F', alignItems: 'center', justifyContent: 'center' },
  livePill: { marginTop: -8, backgroundColor: '#123A56', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 99, flexDirection: 'row', alignItems: 'center', gap: 8 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.cyan },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 20 },
  activeBooking: { flexDirection: 'row', alignItems: 'center', gap: 14, borderColor: '#A7F3D0', backgroundColor: '#F5FFFB' },
  activeIcon: { width: 48, height: 48, borderRadius: 15, backgroundColor: colors.cyan, alignItems: 'center', justifyContent: 'center' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  muted: { color: colors.muted, marginTop: 3 },
  eyebrow: { color: colors.aqua, fontSize: 10, fontWeight: '900', letterSpacing: 0.8 },
  vehicleStrip: { gap: 10 },
  vehicleMini: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  vehicleIcon: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  filterRow: { gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: { minHeight: 38, paddingHorizontal: 15, borderRadius: 99, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', backgroundColor: colors.surface },
  chipActive: { backgroundColor: colors.navy, borderColor: colors.navy },
  chipText: { fontFamily: font.body, color: colors.muted, fontSize: 12, fontWeight: '800' },
  chipTextActive: { color: '#fff' },
  mapBanner: { backgroundColor: colors.surfaceAlt, borderRadius: 18, padding: 22, minHeight: 130, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', overflow: 'hidden' },
  mapPin: { width: 76, height: 76, borderRadius: 26, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  rating: { fontWeight: '900', color: colors.navy },
  review: { color: colors.muted, fontWeight: '500' },
  stationMeta: { flexDirection: 'row', gap: 18 },
  meta: { color: colors.muted, fontWeight: '700' },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  bookingLayout: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' },
  bookingList: { flex: 1, minWidth: 280, gap: 10 },
  bookingCard: { gap: 7 },
  selectedCard: { borderColor: colors.cyan, borderWidth: 2 },
  bookingRef: { color: colors.muted, fontWeight: '700', fontSize: 12 },
  bookingDetail: { flex: 1.25, minWidth: 300, gap: 18 },
  qr: { width: 66, height: 66, borderRadius: 12, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  detailHighlight: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.successSoft, borderRadius: 14, padding: 15 },
  timelineRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12 },
  timelineDot: { width: 27, height: 27, borderRadius: 14, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  timelineDone: { backgroundColor: colors.success },
  timelineNumber: { fontSize: 11, fontWeight: '900', color: colors.muted },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 4 },
  vehicleCard: { gap: 12 },
  largeVehicleIcon: { width: 64, height: 64, borderRadius: 20, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  plate: { alignSelf: 'flex-start', backgroundColor: colors.navy, color: '#fff', borderRadius: 7, paddingVertical: 6, paddingHorizontal: 12, fontWeight: '900', letterSpacing: 1 },
  input: { flex: 1, minWidth: 190, minHeight: 48, borderRadius: 13, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 14, color: colors.text, fontFamily: font.body, fontSize: 15 },
  profileGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' },
  profileCard: { width: 300, alignItems: 'center' },
  avatar: { width: 82, height: 82, borderRadius: 28, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  avatarText: { color: colors.cyan, fontSize: 24, fontWeight: '900' },
  profileStats: { width: '100%', flexDirection: 'row', justifyContent: 'space-around', marginTop: 22, paddingTop: 18, borderTopWidth: 1, borderTopColor: colors.border },
  profileRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  smallIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,15,34,0.62)', padding: 28, justifyContent: 'center', alignItems: 'center' },
  modalCard: { width: '100%', maxWidth: 820, maxHeight: '92%', backgroundColor: colors.background, borderRadius: 22, overflow: 'hidden' },
  modalCardMobile: { maxHeight: '100%', height: '100%', borderRadius: 0 },
  modalHeader: { paddingHorizontal: 22, paddingTop: 20, paddingBottom: 14, backgroundColor: colors.surface, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  closeButton: { width: 42, height: 42, borderRadius: 13, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  stepBar: { height: 4, flexDirection: 'row', gap: 4, backgroundColor: colors.surface },
  stepSegment: { flex: 1, backgroundColor: colors.border },
  stepSegmentActive: { backgroundColor: colors.cyan },
  modalBody: { padding: 20, gap: 14 },
  modalFooter: { padding: 16, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border, flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  choiceGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  choice: { flex: 1, minWidth: 230, borderWidth: 1, borderColor: colors.border, borderRadius: 15, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface },
  choiceActive: { borderColor: colors.cyan, borderWidth: 2, backgroundColor: '#F4FFFC' },
  serviceChoice: { borderWidth: 1, borderColor: colors.border, borderRadius: 15, padding: 15, flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: colors.surface },
  duration: { color: colors.aqua, fontSize: 12, fontWeight: '800' },
  addon: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: 15, padding: 15, flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 },
  addonActive: { borderColor: colors.cyan, backgroundColor: colors.cyanSoft },
  dateChoice: { flex: 1, minWidth: 120, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: 14, padding: 14 },
  timeChoice: { flex: 1, minWidth: 120, alignItems: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: 14, padding: 14 },
  operator: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarSmall: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  avatarTextSmall: { color: colors.cyan, fontWeight: '900' },
  summaryCard: { gap: 14 },
  summaryRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 },
  secure: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.successSoft, borderRadius: 14, padding: 14 },
});
