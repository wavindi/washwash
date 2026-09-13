# WashNow screen map

## Product model

WashNow is a three-sided car-wash platform:

1. **Customer experience** — discover a station, register/select a vehicle, reserve and pay, enter with a FastPass, track the wash, and retrieve invoices.
2. **Fleet experience** — manage company vehicles and drivers, issue controlled wash passes, approve bookings, monitor quotas, and consolidate tax records.
3. **Partner operations** — operate bays and staff, manage the booking queue, and monitor day-to-day station performance.

The shared visual language is defined in `screens/washnow_precision_automotive/DESIGN.md`: navy `#0A2540`, electric cyan `#00D4B2`, Outfit headings, Plus Jakarta Sans body text, 48 px minimum touch targets, and strong confirmed/pending/error status semantics.

## Journey map

```mermaid
flowchart LR
  subgraph Customer
    C1[Customer Home & Discovery] --> C2[Station List / Interactive Map]
    C2 --> C3[Station Detail & Booking]
    C3 --> C4[Vehicle / Garage Selection]
    C4 --> C5[Reservation Confirmation & FastPass]
    C5 --> C6[Live Booking Tracker]
    C6 --> C7[Completed Wash & Pickup]
    C7 --> C8[Detailed Invoice]
    C8 --> C9[Billing History]
    C9 --> C10[Profile & Fiscal Details]
  end

  subgraph Fleet
    F1[Fleet Dashboard] --> F2[Declare Vehicle]
    F2 --> F3[Plate / Registration Scanner]
    F1 --> F4[Invite Driver]
    F4 --> F5[Drivers & Virtual Cards]
    F5 --> F6[Apple / Google Fleet Pass]
    F6 --> F7[Pass-ready Notification]
    F1 --> F8[Booking Approval Queue]
    F8 --> C3
    C8 --> F9[Consolidated Fiscal Records]
  end

  subgraph Partner
    P1[Partner Dashboard] --> P2[Multi-bay Calendar & Staff]
    P2 --> F8
    P2 --> C6
  end
```

## Main design groups

### Customer booking and service lifecycle

- **Discovery:** `customer_home_discovery`, `liste_28_stations_distance_affluence`, and `carte_interactive_28_stations` provide recommendation, list, and map views of the same station network.
- **Booking:** three station-detail variants plus `r_servation_station_golf_8_s_lectionn_e` explore service package, add-on, operator, time-slot, and payment selection.
- **Vehicle identity:** `customer_profile_account_management`, `mon_garage_gestion_de_v_hicule`, and the two scanner screens manage vehicles and Tunisian plate/registration data.
- **Visit execution:** `confirmation_pass_borne_station_qr_code` provides QR/LAPI access; `live_booking_tracker` shows in-progress work; `suivi_de_r_servation_lavage_termin_pr_t` is the completed/pickup state.
- **Post-service:** `facture_recu_fiscal_detaille`, `historique_de_facturation_justificatifs_fiscaux`, and `gestion_modification_du_matricule_fiscal` cover receipts, tax evidence, and fiscal identity.

### Fleet administration

- `tableau_de_bord_gestion_flotte_pro` is the fleet control center: active vehicles, budget, savings, quotas, compliance alerts, and accounting exports.
- `declarer_vehicule_pro_mon_garage` and both scanner designs form the vehicle-onboarding path.
- `inviter_chauffeur_generer_pass` and `chauffeurs_cartes_virtuelles_de_lavage` manage drivers, assigned vehicles, limits, and permissions.
- Apple Wallet and Google Wallet screens represent the driver's usable fleet credential; the push-notification screen communicates successful activation.
- `booking_requests_approval_queue` supports manager approval and exception handling.

### Partner operations

- `business_partner_dashboard` summarizes station KPIs and live bay state.
- `multi_bay_calendar_staff_schedule` provides scheduling across bays, services, and staff.
- Booking approvals and live trackers bridge partner operations with customer and fleet journeys.

## Product observations

- The design system is coherent across customer, fleet, and partner roles, with strong role/status recognition.
- The core booking lifecycle is covered end to end, including Tunisian payment, tax, license-plate, and bilingual requirements.
- Several station-detail screens are intentional variants; they should be consolidated into one canonical responsive booking flow during implementation.
- The PNG exports preserve the Stitch previews, while the HTML files are the higher-fidelity source of truth for responsive implementation.

