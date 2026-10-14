import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import { AppText, Badge, Button, Card, EmptyState, Entrance, Grid, Heading, LiveIndicator, NavItem, PortalShell, SearchField, SectionTitle, StationImage } from './components';
import { services as demoServices, stations as demoStations } from './data';
import { breakpoint, colors, font } from './theme';
import { Booking, CustomerProfile, Service, Station, Vehicle } from './types';
import { bookingDateOptions, bookingStartIso } from './dates';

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
  stationCatalog = demoStations,
  profile,
  onUpdateProfile,
  onCreateBooking,
  onCancelBooking,
  onRescheduleBooking,
  onAddVehicle,
  onChangeRole,
  sessionAction,
}: {
  bookings: Booking[];
  vehicles: Vehicle[];
  stationCatalog?: Station[];
  profile: CustomerProfile;
  onUpdateProfile: (profile: CustomerProfile) => Promise<void> | void;
  onCreateBooking: (booking: Booking) => Promise<void> | void;
  onCancelBooking: (id: string) => Promise<void> | void;
  onRescheduleBooking: (id: string, startsAt: string) => Promise<void> | void;
  onAddVehicle: (vehicle: Vehicle) => Promise<void> | void;
  onChangeRole: () => void;
  sessionAction?: 'switch' | 'logout';
}) {
  const [tab, setTab] = useState<CustomerTab>('home');
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [presetBooking, setPresetBooking] = useState<Booking | null>(null);
  const [nearestStation, setNearestStation] = useState<Station | null>(stationCatalog[0] ?? null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [search, setSearch] = useState('');
  const title = nav.find((item) => item.key === tab)?.label ?? 'Accueil';

  const openBooking = (station: Station) => {
    if (!vehicles.length) {
      setTab('garage');
      return;
    }
    setSelectedStation(station);
    setPresetBooking(null);
    setBookingOpen(true);
  };

  useEffect(() => {
    setNearestStation(stationCatalog[0] ?? null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const located = [...stationCatalog].filter((station) => station.latitude != null && station.longitude != null).sort((a, b) => distanceKm(coords.latitude, coords.longitude, a.latitude!, a.longitude!) - distanceKm(coords.latitude, coords.longitude, b.latitude!, b.longitude!))[0];
      if (located) setNearestStation(located);
    }, () => {}, { enableHighAccuracy: false, maximumAge: 300_000, timeout: 5_000 });
  }, [stationCatalog]);

  const rebook = () => {
    const last = bookings.find((booking) => booking.status === 'completed') ?? bookings[0];
    const station = stationCatalog.find((item) => item.id === last?.stationId || item.name === last?.station) ?? nearestStation;
    if (!station || !vehicles.length) return;
    setSelectedStation(station);
    setPresetBooking(last ?? null);
    setBookingOpen(true);
  };

  return (
    <PortalShell
      role="customer"
      title={title}
      subtitle={`Bonjour ${profile.fullName.split(' ')[0]} — votre voiture mérite le meilleur.`}
      nav={nav}
      active={tab}
      onNavigate={setTab}
      onChangeRole={onChangeRole}
      sessionAction={sessionAction}
      right={<Badge label="WashClub Gold" tone="warning" />}
    >
      {tab === 'home' ? <CustomerHome onBook={openBooking} onRebook={rebook} smartStation={nearestStation} onNavigate={setTab} vehicles={vehicles} bookings={bookings} stationCatalog={stationCatalog} /> : null}
      {tab === 'stations' ? <StationDirectory search={search} setSearch={setSearch} onBook={openBooking} stationCatalog={stationCatalog} /> : null}
      {tab === 'bookings' ? <Bookings bookings={bookings} onCancelBooking={onCancelBooking} onRescheduleBooking={onRescheduleBooking} /> : null}
      {tab === 'garage' ? <Garage vehicles={vehicles} onAddVehicle={onAddVehicle} onBook={() => stationCatalog[0] && openBooking(stationCatalog[0])} /> : null}
      {tab === 'profile' ? <Profile profile={profile} bookings={bookings} onSave={onUpdateProfile} /> : null}
      <BookingFlow
        visible={bookingOpen}
        station={selectedStation}
        vehicles={vehicles}
        customerName={profile.fullName}
        presetBooking={presetBooking}
        onClose={() => setBookingOpen(false)}
        onConfirm={async (booking) => {
          await onCreateBooking(booking);
          setBookingOpen(false);
          setTab('bookings');
        }}
      />
    </PortalShell>
  );
}

function CustomerHome({ onBook, onRebook, smartStation, onNavigate, vehicles, bookings, stationCatalog }: { onBook: (station: Station) => void; onRebook: () => void; smartStation: Station | null; onNavigate: (tab: CustomerTab) => void; vehicles: Vehicle[]; bookings: Booking[]; stationCatalog: Station[] }) {
  const { width } = useWindowDimensions();
  const compact = width < breakpoint.tablet;
  const active = bookings.find((item) => ['pending', 'confirmed', 'washing', 'ready'].includes(item.status));
  return (
    <>
      <Card style={[styles.hero, compact && styles.heroMobile]}>
        <View style={styles.heroCopy}>
          <Badge label="Sans attente • Réservation instantanée" tone="success" />
          <Heading size={compact ? 30 : 34} style={{ color: '#fff', marginTop: 16 }}>Un lavage impeccable,{`\n`}au bon moment.</Heading>
          <AppText style={styles.heroText}>Comparez les stations, réservez votre créneau et suivez votre voiture en temps réel.</AppText>
          <View style={styles.actionRow}>
            <Button label="Réserver maintenant" icon="calendar" kind="accent" disabled={!stationCatalog.length} onPress={() => stationCatalog[0] && onBook(stationCatalog[0])} />
            <Button label="Voir les stations" icon="map-outline" kind="outline" onPress={() => onNavigate('stations')} />
          </View>
        </View>
        {!compact ? <View style={styles.heroVisual}>
          <View style={styles.carBubble}><Ionicons name="car-sport" size={74} color={colors.cyan} /></View>
          <View style={styles.livePill}><LiveIndicator label="28 stations disponibles" /></View>
        </View> : null}
      </Card>

      <Card style={styles.rebookCard}>
        <View style={styles.rebookIcon}><Ionicons name="repeat" size={25} color={colors.navy} /></View>
        <View style={{ flex: 1, minWidth: 210 }}><AppText style={styles.eyebrow}>RÉSERVER EN UN GESTE</AppText><Heading size={20}>Reprendre votre dernier lavage</Heading><AppText style={styles.muted}>{vehicles[0] ? `${vehicles[0].make} ${vehicles[0].model}` : 'Votre véhicule principal'} · {smartStation?.name ?? 'Station la plus proche'} · prochain créneau</AppText></View>
        <Button label="Rebook" icon="flash" kind="accent" disabled={!vehicles.length || !smartStation} onPress={onRebook} />
      </Card>

      {active ? (
        <Card style={styles.activeBooking} onPress={() => onNavigate('bookings')}>
          <View style={styles.activeIcon}><Ionicons name="sparkles" size={24} color={colors.navy} /></View>
          <View style={{ flex: 1 }}>
            <View style={styles.rowBetween}><AppText style={styles.eyebrow}>PROCHAINE RÉSERVATION</AppText><Badge label={statusLabel(active.status)} tone={statusTone(active.status)} /></View>
            <Heading size={19}>{active.station}</Heading>
            <AppText style={styles.muted}>{active.date} à {active.time} · {active.vehicle}</AppText>
          </View>
          <Ionicons name="chevron-forward" size={22} color={colors.muted} />
        </Card>
      ) : null}

      <SectionTitle title="Stations recommandées" subtitle="Triées par proximité et disponibilité" action={<Button label="Tout voir" kind="ghost" compact onPress={() => onNavigate('stations')} />} />
      <Grid min={270}>{stationCatalog.slice(0, 3).map((station) => <StationCard key={station.id} station={station} onBook={onBook} />)}</Grid>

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

function StationDirectory({ search, setSearch, onBook, stationCatalog }: { search: string; setSearch: (value: string) => void; onBook: (station: Station) => void; stationCatalog: Station[] }) {
  const [filter, setFilter] = useState('Tous');
  const filtered = useMemo(() => stationCatalog.filter((station) => {
    const matchesSearch = `${station.name} ${station.area} ${station.services.join(' ')}`.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'Tous' || station.tier === filter || station.services.includes(filter);
    return matchesSearch && matchesFilter;
  }), [search, filter, stationCatalog]);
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
      {!filtered.length ? <EmptyState icon="search-outline" title={search ? 'Aucune station ne correspond' : 'Aucune station disponible'} body={search ? `Aucun centre ne correspond à « ${search} ». Essayez un autre nom, quartier ou service.` : 'Le réseau WashNow se prépare. Revenez bientôt pour découvrir les stations partenaires.'} action={search ? <Button label="Réinitialiser la recherche" kind="outline" icon="refresh" onPress={() => setSearch('')} /> : undefined} /> : <Grid min={300}>{filtered.map((station) => <StationCard key={station.id} station={station} onBook={onBook} />)}</Grid>}
    </>
  );
}

function StationCard({ station, onBook }: { station: Station; onBook: (station: Station) => void }) {
  return (
    <Card style={{ padding: 10 }}>
      <StationImage source={station.image} accessibilityLabel={`Photographie du centre ${station.name} à ${station.area}`} />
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

function Bookings({ bookings, onCancelBooking, onRescheduleBooking }: { bookings: Booking[]; onCancelBooking: (id: string) => Promise<void> | void; onRescheduleBooking: (id: string, startsAt: string) => Promise<void> | void }) {
  const [selected, setSelected] = useState<Booking | null>(bookings[0] ?? null);
  const [view, setView] = useState<'upcoming' | 'history'>('upcoming');
  const upcomingStatuses: Booking['status'][] = ['pending', 'confirmed', 'washing', 'ready'];
  const visibleBookings = bookings.filter((booking) => view === 'upcoming' ? upcomingStatuses.includes(booking.status) : !upcomingStatuses.includes(booking.status));
  const selectedBooking = visibleBookings.find((booking) => booking.id === selected?.id) ?? visibleBookings[0] ?? null;
  return (
    <>
      <SectionTitle title="Vos réservations" subtitle="Suivez, décalez ou annulez un lavage en quelques secondes." />
      <View style={styles.chips}><Pressable onPress={() => setView('upcoming')} style={[styles.chip, view === 'upcoming' && styles.chipActive]}><Text style={[styles.chipText, view === 'upcoming' && styles.chipTextActive]}>À venir</Text></Pressable><Pressable onPress={() => setView('history')} style={[styles.chip, view === 'history' && styles.chipActive]}><Text style={[styles.chipText, view === 'history' && styles.chipTextActive]}>Historique</Text></Pressable></View>
      <View style={styles.bookingLayout}>
        <View style={styles.bookingList}>
          {visibleBookings.map((booking) => (
            <Card key={booking.id} onPress={() => setSelected(booking)} style={[styles.bookingCard, selectedBooking?.id === booking.id && styles.selectedCard]}>
              <View style={styles.rowBetween}><Badge label={statusLabel(booking.status)} tone={statusTone(booking.status)} /><AppText style={styles.bookingRef}>#{booking.id}</AppText></View>
              <Heading size={18}>{booking.station}</Heading>
              <AppText style={styles.muted}>{booking.date} · {booking.time}</AppText>
              <AppText style={{ fontWeight: '700' }}>{booking.service}</AppText>
            </Card>
          ))}
          {!visibleBookings.length ? <Card style={styles.emptyBooking}><View style={styles.actionModalIcon}><Ionicons name={view === 'upcoming' ? 'calendar-outline' : 'receipt-outline'} size={28} color={colors.aqua} /></View><Heading size={19}>{view === 'upcoming' ? 'Aucun lavage à venir' : 'Aucun historique'}</Heading><AppText style={[styles.muted, { textAlign: 'center' }]}>{view === 'upcoming' ? 'Votre prochaine réservation apparaîtra ici.' : 'Vos lavages terminés apparaîtront ici.'}</AppText></Card> : null}
        </View>
        {selectedBooking ? <BookingDetail booking={selectedBooking} onCancelBooking={onCancelBooking} onRescheduleBooking={onRescheduleBooking} /> : null}
      </View>
    </>
  );
}

function BookingDetail({ booking, onCancelBooking, onRescheduleBooking }: { booking: Booking; onCancelBooking: (id: string) => Promise<void> | void; onRescheduleBooking: (id: string, startsAt: string) => Promise<void> | void }) {
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [passOpen, setPassOpen] = useState(false);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [nextDate, setNextDate] = useState('Demain');
  const [nextTime, setNextTime] = useState('15:15');
  const [rescheduling, setRescheduling] = useState(false);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);
  const cancellable = booking.status === 'pending' || booking.status === 'confirmed';
  const passAvailable = ['confirmed', 'washing', 'ready', 'completed'].includes(booking.status);
  const cancel = async () => {
    setCancelling(true); setCancelError(null);
    try { await onCancelBooking(booking.id); setCancelConfirmOpen(false); }
    catch (error) { setCancelError(error instanceof Error ? error.message : 'Annulation impossible.'); }
    finally { setCancelling(false); }
  };
  const reschedule = async () => {
    setRescheduling(true); setRescheduleError(null);
    try { await onRescheduleBooking(booking.id, bookingStartIso(nextDate, nextTime)); setRescheduleOpen(false); }
    catch (error) { setRescheduleError(error instanceof Error ? error.message : 'Modification impossible.'); }
    finally { setRescheduling(false); }
  };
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
      <Button label={passAvailable ? 'Afficher le pass borne' : 'Pass disponible après confirmation'} icon="qr-code-outline" disabled={!passAvailable} onPress={() => setPassOpen(true)} />
      {cancelError ? <AppText style={{ color: colors.danger }}>{cancelError}</AppText> : null}
      {cancellable ? <View style={styles.bookingActions}><Button label="Décaler le lavage" icon="time-outline" kind="outline" onPress={() => setRescheduleOpen(true)} /><Button label="Annuler" kind="danger" onPress={() => setCancelConfirmOpen(true)} /></View> : null}
      <Modal visible={passOpen} transparent animationType="fade" onRequestClose={() => setPassOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setPassOpen(false)}>
          <Pressable accessibilityRole="none" style={styles.passCard} onPress={() => {}}>
            <AppText style={styles.eyebrow}>PASS BORNE</AppText>
            <Heading size={23}>Présentez ce code à la station</Heading>
            <View style={styles.passQr}><QRCode value={`washnow://booking/${booking.id}`} size={190} color={colors.navy} backgroundColor="#FFFFFF" /></View>
            <AppText style={[styles.muted, { textAlign: 'center' }]}>Réservation #{booking.id}</AppText>
            <Button label="Fermer" kind="outline" onPress={() => setPassOpen(false)} />
          </Pressable>
        </Pressable>
      </Modal>
      <Modal visible={rescheduleOpen} transparent animationType="fade" onRequestClose={() => setRescheduleOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setRescheduleOpen(false)}>
          <Pressable accessibilityRole="none" style={styles.actionModal} onPress={() => {}}>
            <View style={styles.actionModalIcon}><Ionicons name="time-outline" size={28} color={colors.aqua} /></View>
            <Heading size={23}>Décaler votre lavage</Heading>
            <AppText style={[styles.muted, { textAlign: 'center' }]}>Choisissez un nouveau créneau. La station vérifiera automatiquement la disponibilité.</AppText>
            <View style={styles.choiceGrid}>{bookingDateOptions().slice(1).map((item) => <Pressable key={item.label} onPress={() => setNextDate(item.label)} style={[styles.dateChoice, nextDate === item.label && styles.choiceActive]}><AppText style={{ fontWeight: '800' }}>{item.label}</AppText><AppText style={styles.muted}>{item.dateText}</AppText></Pressable>)}</View>
            <View style={styles.choiceGrid}>{['09:00', '11:00', '14:30', '15:15', '17:30'].map((item) => <Pressable key={item} onPress={() => setNextTime(item)} style={[styles.timeChoice, nextTime === item && styles.choiceActive]}><Heading size={17}>{item}</Heading></Pressable>)}</View>
            {rescheduleError ? <AppText style={{ color: colors.danger }}>{rescheduleError}</AppText> : null}
            <View style={styles.modalActionRow}><Button label="Garder le créneau" kind="ghost" onPress={() => setRescheduleOpen(false)} /><Button label={rescheduling ? 'Modification…' : 'Confirmer le nouveau créneau'} disabled={rescheduling} onPress={() => void reschedule()} /></View>
          </Pressable>
        </Pressable>
      </Modal>
      <Modal visible={cancelConfirmOpen} transparent animationType="fade" onRequestClose={() => setCancelConfirmOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setCancelConfirmOpen(false)}>
          <Pressable accessibilityRole="none" style={styles.actionModal} onPress={() => {}}>
            <View style={[styles.actionModalIcon, { backgroundColor: colors.dangerSoft }]}><Ionicons name="close-circle-outline" size={30} color={colors.danger} /></View>
            <Heading size={23}>Annuler cette réservation ?</Heading>
            <AppText style={[styles.muted, { textAlign: 'center' }]}>Le créneau du {booking.date} à {booking.time} sera libéré. Cette action ne peut pas être annulée.</AppText>
            {cancelError ? <AppText style={{ color: colors.danger }}>{cancelError}</AppText> : null}
            <View style={styles.modalActionRow}><Button label="Non, garder" kind="outline" onPress={() => setCancelConfirmOpen(false)} /><Button label={cancelling ? 'Annulation…' : 'Oui, annuler'} kind="danger" disabled={cancelling} onPress={() => void cancel()} /></View>
          </Pressable>
        </Pressable>
      </Modal>
    </Card>
  );
}

function Garage({ vehicles, onAddVehicle, onBook }: { vehicles: Vehicle[]; onAddVehicle: (vehicle: Vehicle) => Promise<void> | void; onBook: () => void }) {
  const [formOpen, setFormOpen] = useState(false);
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [plate, setPlate] = useState('');
  const [color, setColor] = useState('Noir');
  const [category, setCategory] = useState('Berline');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = make.trim().length >= 2 && Boolean(model.trim()) && plate.trim().length >= 4 && Number(year) >= 1980;
  const add = async () => {
    if (!valid) return;
    setSaving(true);
    setError(null);
    try {
      await onAddVehicle({ id: `vehicle-${Date.now()}`, make: make.trim(), model: model.trim(), year: Number(year), plate: plate.trim().toUpperCase(), color: color.trim(), category: category.trim(), status: 'due' });
      setMake(''); setModel(''); setPlate(''); setFormOpen(false);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Impossible d’ajouter le véhicule.');
    } finally {
      setSaving(false);
    }
  };
  return (
    <>
      <SectionTitle title="Mon Garage" subtitle="Plaques, préférences et historique d’entretien." action={<Button label="Ajouter" icon="add" compact onPress={() => setFormOpen(!formOpen)} />} />
      {formOpen ? <Card><Heading size={18}>Ajouter un véhicule</Heading><AppText style={styles.muted}>Ces informations permettent à la station de préparer la baie adaptée.</AppText><View style={styles.vehicleForm}><InputGroup label="Marque" value={make} onChangeText={setMake} placeholder="Kia" /><InputGroup label="Modèle" value={model} onChangeText={setModel} placeholder="Sportage" /><InputGroup label="Année" value={year} onChangeText={setYear} placeholder="2024" keyboardType="number-pad" /><InputGroup label="Plaque" value={plate} onChangeText={setPlate} placeholder="218 تونس 5420" /><InputGroup label="Couleur" value={color} onChangeText={setColor} placeholder="Noir" /><InputGroup label="Catégorie" value={category} onChangeText={setCategory} placeholder="SUV" /></View>{error ? <AppText style={{ color: colors.danger, marginTop: 10 }}>{error}</AppText> : null}<View style={[styles.actionRow, { marginTop: 14 }]}><Button label="Annuler" kind="ghost" onPress={() => setFormOpen(false)} /><Button label={saving ? 'Enregistrement…' : 'Enregistrer'} onPress={add} disabled={!valid || saving} /></View></Card> : null}
      {!vehicles.length ? <EmptyState icon="car-sport-outline" title="Votre garage est vide" body="Ajoutez votre véhicule pour réserver un lavage. Les stations ont besoin de la marque, de la plaque et de la couleur pour préparer la bonne baie." action={<Button label="Ajouter un véhicule" icon="add" kind="accent" onPress={() => setFormOpen(true)} />} /> : <Grid min={300}>{vehicles.map((vehicle) => <Card key={vehicle.id} style={styles.vehicleCard}><View style={styles.rowBetween}><View style={styles.largeVehicleIcon}><Ionicons name="car-sport" size={34} color={colors.navy} /></View><Badge label={vehicle.status === 'due' ? 'Lavage requis' : vehicle.status === 'washing' ? 'En lavage' : 'Propre'} tone={vehicle.status === 'due' ? 'warning' : vehicle.status === 'washing' ? 'info' : 'success'} /></View><Heading size={21}>{vehicle.make} {vehicle.model}</Heading><AppText style={styles.plate}>{vehicle.plate}</AppText><AppText style={styles.muted}>{vehicle.year} · {vehicle.color} · {vehicle.category}</AppText><View style={styles.divider} /><Button label="Réserver un lavage" kind="outline" onPress={onBook} /></Card>)}</Grid>}
    </>
  );
}

function InputGroup({ label, ...props }: React.ComponentProps<typeof TextInput> & { label: string }) {
  return <View style={styles.inputGroup}><AppText style={{ fontSize: 11, fontWeight: '800' }}>{label}</AppText><TextInput {...props} placeholderTextColor="#94A3B8" style={styles.input} /></View>;
}

function Profile({ profile, bookings, onSave }: { profile: CustomerProfile; bookings: Booking[]; onSave: (profile: CustomerProfile) => Promise<void> | void }) {
  const [draft, setDraft] = useState(profile);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const completed = bookings.filter((booking) => booking.status === 'completed').length;
  const upcoming = bookings.filter((booking) => ['pending', 'confirmed', 'washing', 'ready'].includes(booking.status)).length;
  const totalSpent = bookings.filter((booking) => booking.status === 'completed').reduce((sum, booking) => sum + booking.total, 0);
  const initials = draft.fullName.split(/\s+/).filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'WN';
  const valid = draft.fullName.trim().length >= 2 && draft.phone.trim().length >= 8;
  const save = async () => {
    if (!valid) return;
    setSaving(true); setMessage(null);
    try { await onSave({ ...draft, fullName: draft.fullName.trim(), phone: draft.phone.trim(), invoiceName: draft.invoiceName.trim(), taxId: draft.taxId.trim() }); setMessage({ text: 'Vos modifications sont enregistrées.' }); }
    catch (error) { setMessage({ text: error instanceof Error ? error.message : 'Impossible d’enregistrer le profil.', error: true }); }
    finally { setSaving(false); }
  };
  return (
    <View style={styles.profileGrid}>
      <View style={styles.profileSidebar}>
        <Card style={styles.profileCard}><View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View><Heading size={23} style={{ textAlign: 'center' }}>{draft.fullName}</Heading><AppText style={[styles.muted, { textAlign: 'center' }]}>{draft.email}</AppText><Badge label="Compte client vérifié" tone="success" /><View style={styles.profileStats}><View style={styles.profileStat}><Heading size={21}>{completed}</Heading><AppText style={styles.muted}>Terminés</AppText></View><View style={styles.profileStat}><Heading size={21}>{upcoming}</Heading><AppText style={styles.muted}>À venir</AppText></View><View style={styles.profileStat}><Heading size={21}>{totalSpent.toFixed(0)}</Heading><AppText style={styles.muted}>DT dépensés</AppText></View></View></Card>
        <Card style={styles.privacyCard}><View style={styles.smallIcon}><Ionicons name="shield-checkmark-outline" size={20} color={colors.success} /></View><View style={{ flex: 1 }}><AppText style={{ fontWeight: '900' }}>Profil protégé</AppText><AppText style={styles.smallMuted}>Les stations voient uniquement le modèle, la plaque et la couleur du véhicule.</AppText></View></Card>
      </View>
      <View style={styles.profileContent}>
        <Card style={{ gap: 16 }}>
          <SectionTitle title="Informations personnelles" subtitle="Utilisées pour votre compte et vos confirmations de réservation." />
          <View style={styles.vehicleForm}><InputGroup label="Nom complet" value={draft.fullName} onChangeText={(fullName) => setDraft({ ...draft, fullName })} placeholder="Votre nom" autoComplete="name" /><InputGroup label="Téléphone" value={draft.phone} onChangeText={(phone) => setDraft({ ...draft, phone })} placeholder="+216 20 000 000" keyboardType="phone-pad" autoComplete="tel" /><InputGroup label="Adresse e-mail" value={draft.email} editable={false} placeholder="vous@exemple.tn" /></View>
          <View style={styles.infoNote}><Ionicons name="information-circle-outline" size={19} color={colors.aqua} /><AppText style={{ flex: 1 }}>L’adresse e-mail est liée à votre connexion et ne peut pas être modifiée depuis ce formulaire.</AppText></View>
        </Card>

        <Card style={{ gap: 14 }}>
          <SectionTitle title="Notifications & langue" subtitle="Choisissez uniquement les messages qui vous sont utiles." />
          <PreferenceToggle icon="notifications-outline" label="Rappels de réservation" detail="Confirmation, changement de statut et rappel avant le lavage" value={draft.bookingReminders} onChange={(bookingReminders) => setDraft({ ...draft, bookingReminders })} />
          <PreferenceToggle icon="megaphone-outline" label="Offres WashNow" detail="Promotions et nouveautés occasionnelles" value={draft.marketingUpdates} onChange={(marketingUpdates) => setDraft({ ...draft, marketingUpdates })} />
          <AppText style={styles.preferenceLabel}>LANGUE DE L’APPLICATION</AppText><View style={styles.languageRow}>{([['fr', 'Français'], ['ar', 'العربية'], ['en', 'English']] as const).map(([code, label]) => <Pressable key={code} onPress={() => setDraft({ ...draft, language: code })} style={[styles.languageChoice, draft.language === code && styles.languageChoiceActive]}><AppText style={{ fontWeight: '800', color: draft.language === code ? '#fff' : colors.navy }}>{label}</AppText></Pressable>)}</View>
        </Card>

        <Card style={{ gap: 14 }}>
          <SectionTitle title="Facturation professionnelle" subtitle="Facultatif — ces informations apparaîtront sur vos reçus." />
          <View style={styles.vehicleForm}><InputGroup label="Nom ou raison sociale" value={draft.invoiceName} onChangeText={(invoiceName) => setDraft({ ...draft, invoiceName })} placeholder="Entreprise Aymen SARL" /><InputGroup label="Matricule fiscal" value={draft.taxId} onChangeText={(taxId) => setDraft({ ...draft, taxId })} placeholder="1234567/A/M/000" /></View>
        </Card>

        {message ? <View style={[styles.profileMessage, message.error && styles.profileMessageError]}><Ionicons name={message.error ? 'alert-circle' : 'checkmark-circle'} size={20} color={message.error ? colors.danger : colors.success} /><AppText style={{ flex: 1, color: message.error ? colors.danger : colors.success }}>{message.text}</AppText></View> : null}
        <View style={styles.profileSave}><Button label={saving ? 'Enregistrement…' : 'Enregistrer les modifications'} icon="checkmark-circle-outline" kind="accent" disabled={saving || !valid} onPress={() => void save()} /></View>
      </View>
    </View>
  );
}

function PreferenceToggle({ icon, label, detail, value, onChange }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; detail: string; value: boolean; onChange: (value: boolean) => void }) {
  return <Pressable accessibilityRole="switch" accessibilityState={{ checked: value }} onPress={() => onChange(!value)} style={styles.preferenceRow}><View style={styles.smallIcon}><Ionicons name={icon} size={19} color={colors.navy} /></View><View style={{ flex: 1 }}><AppText style={{ fontWeight: '800' }}>{label}</AppText><AppText style={styles.smallMuted}>{detail}</AppText></View><View style={[styles.profileToggle, value && styles.profileToggleActive]}><View style={[styles.profileToggleKnob, value && styles.profileToggleKnobActive]} /></View></Pressable>;
}

function BookingFlow({ visible, station, vehicles, customerName, presetBooking, onClose, onConfirm }: { visible: boolean; station: Station | null; vehicles: Vehicle[]; customerName: string; presetBooking: Booking | null; onClose: () => void; onConfirm: (booking: Booking) => Promise<void> | void }) {
  const { width } = useWindowDimensions();
  const stationServices = station?.serviceOptions?.length ? station.serviceOptions : demoServices;
  const [service, setService] = useState<Service>(demoServices[0]!);
  const [vehicle, setVehicle] = useState<Vehicle>(vehicles[0]!);
  const [date, setDate] = useState("Aujourd’hui");
  const [time, setTime] = useState('14:30');
  const [ceramic, setCeramic] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const dateOptions = bookingDateOptions();
  const configuredSlots = station?.availabilitySlots?.filter((slot) => slot.visible) ?? [];
  const selectedIsoDate = dateOptions.find((item) => item.label === date)?.isoDate;
  const publishedTimes = configuredSlots.filter((slot) => slot.startsAt.slice(0, 10) === selectedIsoDate).map((slot) => new Intl.DateTimeFormat('fr-TN', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Tunis' }).format(new Date(slot.startsAt)));
  const timeOptions = configuredSlots.length ? publishedTimes : ['14:30', '15:15', '16:00', '17:30'];
  const timeOptionsKey = timeOptions.join('|');
  const total = service.price + (ceramic ? 10 : 0);
  useEffect(() => {
    const servicesForStation = station?.serviceOptions?.length ? station.serviceOptions : demoServices;
    const firstService = servicesForStation[0];
    if (firstService) setService(firstService);
    const presetVehicle = vehicles.find((item) => item.id === presetBooking?.vehicleId || presetBooking?.vehicle.includes(item.plate));
    setVehicle(presetVehicle ?? vehicles[0]!);
    const presetService = servicesForStation.find((item) => item.id === presetBooking?.serviceId || presetBooking?.service.includes(item.name));
    if (presetService) setService(presetService);
    const nextSlot = [...(station?.availabilitySlots?.filter((slot) => slot.visible) ?? [])].filter((slot) => new Date(slot.startsAt) > new Date()).sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
    if (nextSlot) {
      const matchingDate = bookingDateOptions().find((item) => item.isoDate === nextSlot.startsAt.slice(0, 10));
      if (matchingDate) setDate(matchingDate.label);
      setTime(new Intl.DateTimeFormat('fr-TN', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Tunis' }).format(new Date(nextSlot.startsAt)));
    }
  }, [presetBooking, station, vehicles]);
  useEffect(() => {
    const nextOptions = timeOptionsKey.split('|').filter(Boolean);
    if (nextOptions.length && !nextOptions.includes(time)) setTime(nextOptions[0]!);
  }, [time, timeOptionsKey]);
  const close = () => { setSubmitError(null); onClose(); };
  const submitBooking = async () => {
    if (!station) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await onConfirm({ id: `WN-${Date.now().toString().slice(-6)}`, customer: customerName, station: station.name, stationId: station.id, vehicle: `${vehicle.make} ${vehicle.model} · ${vehicle.plate}`, vehicleId: vehicle.id, service: `${service.name}${ceramic ? ' + Cire' : ''}`, serviceId: service.id, date, time, startsAt: bookingStartIso(date, time), total, status: 'pending' });
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Impossible de confirmer la réservation.');
    } finally {
      setSubmitting(false);
    }
  };
  if (!station) return null;
  return (
    <Modal visible={visible} animationType="slide" transparent={width >= breakpoint.tablet} onRequestClose={close}>
      <View style={[styles.modalBackdrop, width < breakpoint.tablet && { padding: 0 }]}>
        <View style={[styles.modalCard, styles.bookingSheet, width < breakpoint.tablet && styles.modalCardMobile]}>
          <View style={styles.modalHeader}>
            <View><AppText style={styles.eyebrow}>RÉSERVATION EXPRESS</AppText><Heading size={22}>{station.name}</Heading><AppText style={styles.muted}>Vos meilleurs choix sont déjà sélectionnés.</AppText></View>
            <Pressable onPress={close} style={styles.closeButton}><Ionicons name="close" size={24} color={colors.navy} /></Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} showsVerticalScrollIndicator={false}>
            <Entrance distance={8}>
              <View style={styles.smartDefault}><Ionicons name="sparkles" size={20} color={colors.aqua} /><AppText style={{ flex: 1 }}><AppText style={{ fontWeight: '900' }}>Choix intelligent :</AppText> véhicule principal, station proche et prochain créneau disponible.</AppText></View>
              <SectionTitle title="Véhicule" />
              <View style={styles.choiceGrid}>{vehicles.map((item) => <Pressable key={item.id} onPress={() => setVehicle(item)} style={[styles.choice, vehicle.id === item.id && styles.choiceActive]}><Ionicons name="car-sport" size={25} color={colors.navy} /><View style={{ flex: 1 }}><AppText style={{ fontWeight: '800' }}>{item.make} {item.model}</AppText><AppText style={styles.muted}>{item.plate}</AppText></View>{vehicle.id === item.id ? <Ionicons name="checkmark-circle" size={22} color={colors.cyan} /> : null}</Pressable>)}</View>
              <SectionTitle title="Formule" />
              <View style={{ gap: 10 }}>{stationServices.map((item) => <Pressable key={item.id} onPress={() => setService(item)} style={[styles.serviceChoice, service.id === item.id && styles.choiceActive]}><View style={{ flex: 1, gap: 3 }}><View style={styles.row}><Heading size={17}>{item.name}</Heading>{item.popular ? <Badge label="Populaire" tone="success" /> : null}</View><AppText style={styles.muted}>{item.description}</AppText><AppText style={styles.duration}>{item.duration}</AppText></View><Heading size={19}>{item.price.toFixed(3)} DT</Heading></Pressable>)}</View>
              <Pressable onPress={() => setCeramic(!ceramic)} style={[styles.addon, ceramic && styles.addonActive]}><Ionicons name="shield-checkmark" size={23} color={colors.aqua} /><View style={{ flex: 1 }}><AppText style={{ fontWeight: '800' }}>Cire céramique déperlante</AppText><AppText style={styles.muted}>Protection brillante pendant 30 jours</AppText></View><Heading size={16}>+10 DT</Heading><Ionicons name={ceramic ? 'checkbox' : 'square-outline'} size={22} color={ceramic ? colors.cyan : colors.muted} /></Pressable>
              <SectionTitle title="Date et créneau" subtitle="Fuseau horaire : Tunis (GMT+1)" />
              <View style={styles.choiceGrid}>{dateOptions.map((item) => <Pressable key={item.label} onPress={() => setDate(item.label)} style={[styles.dateChoice, date === item.label && styles.choiceActive]}><AppText style={{ fontWeight: '800' }}>{item.label}</AppText><AppText style={styles.muted}>{item.dateText}</AppText></Pressable>)}</View>
              <View style={styles.choiceGrid}>{timeOptions.map((item) => <Pressable key={item} onPress={() => setTime(item)} style={[styles.timeChoice, time === item && styles.choiceActive]}><Heading size={17}>{item}</Heading><AppText style={styles.muted}>{item === time ? 'Créneau choisi' : 'Disponible'}</AppText></Pressable>)}</View>
              {!timeOptions.length ? <Card><Heading size={18}>Aucun créneau publié</Heading><AppText style={styles.muted}>Choisissez une autre date ou revenez plus tard.</AppText></Card> : null}
              <SectionTitle title="Résumé et confirmation" />
              <Card style={styles.summaryCard}><SummaryRow label="Station" value={station.name} /><SummaryRow label="Véhicule" value={`${vehicle.make} ${vehicle.model}`} /><SummaryRow label="Prestation" value={service.name} /><SummaryRow label="Créneau" value={`${date}, ${time}`} /><SummaryRow label="Paiement" value="Sur place · Espèces ou TPE" /><View style={styles.divider} /><View style={styles.rowBetween}><Heading size={19}>Total TTC</Heading><Heading size={26}>{total.toFixed(3)} DT</Heading></View></Card>
              <View style={styles.secure}><Ionicons name="shield-checkmark" size={24} color={colors.success} /><AppText style={{ flex: 1 }}>Modifiable ou annulable avant le début du lavage. Pass QR généré après confirmation.</AppText></View>
            </Entrance>
          </ScrollView>
          <View style={styles.modalFooter}>
            <Button label="Annuler" kind="ghost" onPress={close} />
            {submitError ? <AppText style={{ color: colors.danger, flex: 1 }}>{submitError}</AppText> : null}
            <Button label={submitting ? 'Confirmation…' : 'Confirmer le lavage'} icon="checkmark-circle" kind="accent" disabled={submitting || !timeOptions.length} onPress={() => void submitBooking()} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) { return <View style={styles.summaryRow}><AppText style={styles.muted}>{label}</AppText><AppText style={{ fontWeight: '800', textAlign: 'right', flex: 1 }}>{value}</AppText></View>; }
function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number) { const radius = 6371; const dLat = (lat2 - lat1) * Math.PI / 180; const dLon = (lon2 - lon1) * Math.PI / 180; const value = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2; return 2 * radius * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value)); }
function statusLabel(status: Booking['status']) { return ({ pending: 'En attente', confirmed: 'Confirmée', washing: 'En lavage', ready: 'Prête au retrait', completed: 'Terminée', declined: 'Refusée', cancelled: 'Annulée' })[status]; }
function statusTone(status: Booking['status']): 'success' | 'warning' | 'danger' | 'info' { return status === 'declined' || status === 'cancelled' ? 'danger' : status === 'pending' ? 'warning' : status === 'washing' ? 'info' : 'success'; }

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.navy, borderColor: colors.navy, minHeight: 320, flexDirection: 'row', overflow: 'hidden', padding: 28 },
  heroMobile: { minHeight: 0, padding: 26, flexDirection: 'column' },
  heroCopy: { flex: 1, minWidth: 260, justifyContent: 'center', alignItems: 'flex-start' },
  heroText: { color: '#C7D5E5', fontSize: 16, lineHeight: 25, maxWidth: 590, marginTop: 12 },
  heroVisual: { width: '34%', minWidth: 180, alignItems: 'center', justifyContent: 'center' },
  carBubble: { width: 180, height: 180, borderRadius: 90, backgroundColor: '#103654', borderWidth: 1, borderColor: '#1C526F', alignItems: 'center', justifyContent: 'center' },
  livePill: { marginTop: -8 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.cyan },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 20 },
  activeBooking: { flexDirection: 'row', alignItems: 'center', gap: 14, borderColor: '#A7F3D0', backgroundColor: '#F5FFFB' },
  rebookCard: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14, borderColor: colors.cyan, backgroundColor: colors.cyanSoft },
  rebookIcon: { width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cyan },
  activeIcon: { width: 48, height: 48, borderRadius: 15, backgroundColor: colors.cyan, alignItems: 'center', justifyContent: 'center' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  muted: { color: colors.muted, marginTop: 3 },
  smallMuted: { color: colors.muted, fontSize: 11, lineHeight: 17 },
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
  emptyBooking: { minHeight: 220, alignItems: 'center', justifyContent: 'center', gap: 8 },
  selectedCard: { borderColor: colors.cyan, borderWidth: 2 },
  bookingRef: { color: colors.muted, fontWeight: '700', fontSize: 12 },
  bookingDetail: { flex: 1.25, minWidth: 300, gap: 18 },
  bookingActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  qr: { width: 66, height: 66, borderRadius: 12, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  passCard: { width: '100%', maxWidth: 380, alignItems: 'center', gap: 14, borderRadius: 22, padding: 26, backgroundColor: colors.surface },
  passQr: { padding: 16, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border },
  actionModal: { width: '100%', maxWidth: 560, alignItems: 'center', gap: 16, borderRadius: 22, padding: 26, backgroundColor: colors.surface },
  actionModalIcon: { width: 58, height: 58, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cyanSoft },
  modalActionRow: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 4 },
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
  vehicleForm: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 16 },
  inputGroup: { flex: 1, minWidth: 180, gap: 5 },
  profileGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' },
  profileSidebar: { width: 300, gap: 12 },
  profileContent: { flex: 1, minWidth: 300, gap: 12 },
  profileCard: { width: '100%', alignItems: 'center', gap: 8 },
  avatar: { width: 82, height: 82, borderRadius: 28, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  avatarText: { color: colors.cyan, fontSize: 24, fontWeight: '900' },
  profileStats: { width: '100%', flexDirection: 'row', justifyContent: 'space-around', marginTop: 22, paddingTop: 18, borderTopWidth: 1, borderTopColor: colors.border },
  profileStat: { flex: 1, alignItems: 'center' },
  privacyCard: { width: '100%', flexDirection: 'row', gap: 11, alignItems: 'flex-start', backgroundColor: colors.successSoft },
  smallIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  infoNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, padding: 12, borderRadius: 12, backgroundColor: colors.infoSoft },
  preferenceRow: { minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 11, borderBottomWidth: 1, borderBottomColor: colors.border },
  preferenceLabel: { color: colors.muted, fontSize: 10, fontWeight: '900', letterSpacing: 0.7, marginTop: 4 },
  languageRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  languageChoice: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 15, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  languageChoiceActive: { borderColor: colors.navy, backgroundColor: colors.navy },
  profileToggle: { width: 46, height: 26, padding: 3, borderRadius: 14, backgroundColor: colors.border },
  profileToggleActive: { backgroundColor: colors.success },
  profileToggleKnob: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff' },
  profileToggleKnobActive: { alignSelf: 'flex-end' },
  profileMessage: { flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 13, padding: 13, backgroundColor: colors.successSoft },
  profileMessageError: { backgroundColor: colors.dangerSoft },
  profileSave: { alignItems: 'flex-end' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,15,34,0.62)', padding: 28, justifyContent: 'center', alignItems: 'center' },
  modalCard: { width: '100%', maxWidth: 820, maxHeight: '92%', backgroundColor: colors.background, borderRadius: 22, overflow: 'hidden' },
  bookingSheet: { alignSelf: 'center', marginTop: 'auto', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  modalCardMobile: { maxHeight: '100%', height: '100%', borderRadius: 0 },
  modalHeader: { paddingHorizontal: 22, paddingTop: 20, paddingBottom: 14, backgroundColor: colors.surface, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  closeButton: { width: 42, height: 42, borderRadius: 13, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  stepBar: { height: 4, flexDirection: 'row', gap: 4, backgroundColor: colors.surface },
  stepSegment: { flex: 1, backgroundColor: colors.border },
  stepSegmentActive: { backgroundColor: colors.cyan },
  modalBody: { padding: 20, gap: 14 },
  modalFooter: { padding: 16, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border, flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  smartDefault: { flexDirection: 'row', gap: 10, alignItems: 'center', padding: 13, borderRadius: 13, backgroundColor: colors.cyanSoft },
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
  finalConfirm: { minHeight: 370, alignItems: 'center', justifyContent: 'center', gap: 13, paddingVertical: 24 },
  finalConfirmIcon: { width: 76, height: 76, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cyan },
  confirmPromise: { width: '100%', maxWidth: 540, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, padding: 14, backgroundColor: colors.cyanSoft },
});
