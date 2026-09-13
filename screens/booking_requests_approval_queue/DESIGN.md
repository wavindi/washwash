---
name: WashNow Precision Automotive
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#43474d'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#74777e'
  outline-variant: '#c4c6ce'
  surface-tint: '#49607e'
  primary: '#000f22'
  on-primary: '#ffffff'
  primary-container: '#0a2540'
  on-primary-container: '#768dad'
  inverse-primary: '#b0c8eb'
  secondary: '#006b59'
  on-secondary: '#ffffff'
  secondary-container: '#55fcd8'
  on-secondary-container: '#00725f'
  tertiary: '#001115'
  on-tertiary: '#ffffff'
  tertiary-container: '#002830'
  on-tertiary-container: '#0098b2'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d2e4ff'
  primary-fixed-dim: '#b0c8eb'
  on-primary-fixed: '#001c37'
  on-primary-fixed-variant: '#314865'
  secondary-fixed: '#55fcd8'
  secondary-fixed-dim: '#27dfbc'
  on-secondary-fixed: '#002019'
  on-secondary-fixed-variant: '#005142'
  tertiary-fixed: '#acedff'
  tertiary-fixed-dim: '#4cd7f6'
  on-tertiary-fixed: '#001f26'
  on-tertiary-fixed-variant: '#004e5c'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  display-lg:
    fontFamily: Outfit
    fontSize: 44px
    fontWeight: '700'
    lineHeight: 52px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Outfit
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.015em
  headline-lg-mobile:
    fontFamily: Outfit
    fontSize: 26px
    fontWeight: '700'
    lineHeight: 34px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Outfit
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Outfit
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 14px
    letterSpacing: 0.04em
  currency-display:
    fontFamily: Outfit
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 34px
    letterSpacing: -0.02em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  touch-min: 3rem
  gutter-mobile: 1rem
  gutter-tablet: 1.5rem
  gutter-desktop: 2rem
  margin-mobile: 1rem
  margin-tablet: 2rem
  margin-desktop: 3rem
  gap-xs: 0.25rem
  gap-sm: 0.5rem
  gap-md: 1rem
  gap-lg: 1.5rem
  gap-xl: 2rem
  section-gap: 3rem
---

## Brand & Style

This design system delivers a high-precision, performance-driven automotive utility experience. Built to operate seamlessly across bi-directional markets (supporting French, Arabic, and English), it pairs the authoritative reliability of maritime sapphire navy with the kinetic energy of hyper-clean electric cyan. The emotional target is immediate trust, clinical cleanliness, and effortless logistics—replacing chaotic queue times with streamlined slot reservations.

The aesthetic direction fuses modern corporate clarity with tactile automotive instrument styling: high-contrast typography, precision-milled badges, generous ergonomic tap zones (minimum 48px), and polished surface tiers. It communicates prompt, professional service while offering distinct, instant role recognition across Customer, Service Partner, and Fleet Administrator interfaces.

## Colors

The palette is engineered around nautical sapphire depth, luminous aqua highlights, and crisp status semantics optimized for immediate outdoor sunlight visibility.

### Palette Roles & Values
- **Primary (`#0A2540`)**: Dominant brand anchor used for navigation headers, structural frames, primary CTAs, and authoritative typographic anchors.
- **Deep Navy Base (`#0F172A`)**: High-contrast text color, dark-mode surfaces, and active selection tokens.
- **Secondary Accent (`#00D4B2`)**: High-luminance electric cyan applied to live queue pulses, interactive active states, slot selection highlights, and conversion triggers.
- **Tertiary Cyan (`#06B6D4`)**: Supporting technical accent for water service tiers, maps, route markers, and informative highlights.
- **Neutral Core (`#64748B`)**: Balanced cool slate for secondary metadata, stroke dividers, and inactive icons.
- **Surface Canvas (`#F8FAFC`)**: Cool tint neutral backdrop that eliminates glare and reduces eye fatigue.
- **Pure Surface (`#FFFFFF`)**: Card surfaces, elevated sheets, and form containment.

### Functional Status & Semantic Tokens
- **Confirmed / Success**: `#10B981` (Emerald) paired with subtle `#ECFDF5` container fills for confirmed wash bays, completed cycles, and paid vouchers in TND.
- **Pending / Active Cycle**: `#F59E0B` (Amber) paired with `#FFFBEB` container fills for bay assignment, in-progress foam wash, and waiting queues.
- **Alert / Declined**: `#EF4444` (Carmine) paired with `#FEF2F2` container fills for slot cancellations, expired holds, and payment retries.

### Bi-Directional & Multi-Language Guidelines
Color indicators and badges must not rely solely on text length or directional arrows. Ensure status tags maintain symmetrical visual weight whether rendered with French nomenclature, English strings, or right-to-left Arabic script.

## Typography

The typographic hierarchy merges the geometric modernity of **Outfit** for structural headings and dynamic price displays with the warmth, legibility, and broad Unicode support of **Plus Jakarta Sans** for body copy, micro-labels, and interactive form fields.

### Localization & Bidirectionality (LTR / RTL)
- Arabic text leverages the native OpenType kerning features of Plus Jakarta Sans/system Arabic fallbacks with normalized baseline shifts so that badges and vertical alignments do not jump between French, English, and Arabic views.
- Line heights across Arabic text components must strictly adhere to the defined `lineHeight` parameters with a minimum 4px safety ceiling to prevent diacritic clipping.
- Currency strings must format explicitly based on locale: `35.500 TND` (English/French) and `35.500 د.ت` (Arabic), with `currency-display` maintaining numeric tabular figures for scannability in pricing tables and receipt summaries.

## Layout & Spacing

Layout geometry follows an 8pt architectural rhythm, augmented by 4pt sub-increments for compact operational modules like bay timers and license-plate inputs. 

### Grid Configuration
- **Mobile (<768px)**: 4-column fluid layout, `16px` outer margins, `16px` gutters. Critical actions occupy full-width bottom pinned sheets or stacked rows.
- **Tablet (768px - 1024px)**: 8-column fluid layout, `32px` outer margins, `24px` gutters. Split-pane booking view with calendar/service list on left and instant receipt cart on right.
- **Desktop (>1024px)**: 12-column fixed container (max-width `1280px`), `48px` outer margins, `32px` gutters. Partner/Admin control rooms utilize fluid edge-to-edge dashboard workspaces with a fixed `260px` operational sidebar.

### Ergonomics & Safe Tap Zones
Every interactive element adheres to the `touch-min` token (`48px` / `3rem`). On mobile devices, key reservation actions (such as "Confirmer la réservation", "احجز الآن", or "Book Wash") anchor to bottom mobile navigation bars with safe-area padding accounted for across iOS and Android hardware standards.

## Elevation & Depth

Visual hierarchy uses ambient, cool-tinted sapphire diffusion rather than heavy black shadows, sustaining a fresh, clean aesthetic reflective of automotive detailing.

### Elevation Levels
- **Level 0 (Flat)**: Baseline canvas (`#F8FAFC`). No shadow. Outlines use 1px solid `#E2E8F0` for subtle containment.
- **Level 1 (Resting Cards & Service Units)**: `box-shadow: 0 2px 8px -2px rgba(10, 37, 64, 0.05), 0 1px 4px -1px rgba(10, 37, 64, 0.03)`. Surface `#FFFFFF` with a crisp 1px stroke (`#F1F5F9`).
- **Level 2 (Hover & Active Booking Slots)**: `box-shadow: 0 10px 20px -3px rgba(10, 37, 64, 0.08), 0 4px 6px -2px rgba(10, 37, 64, 0.04)`. Indicates actionable presence or active selection.
- **Level 3 (Modals, Overlays, & Bottom Checkout Sheets)**: `box-shadow: 0 20px 25px -5px rgba(10, 37, 64, 0.12), 0 10px 10px -5px rgba(10, 37, 64, 0.04)`. Accompanied by a semi-transparent sapphire backdrop wash (`rgba(15, 23, 42, 0.6)` with `backdrop-filter: blur(4px)`).
- **Active Glow (Cyan Accent)**: Applied to selected vehicle package toggles and in-progress bays: `box-shadow: 0 0 0 2px #00D4B2, 0 4px 14px 0 rgba(0, 212, 178, 0.25)`.

## Shapes

The design system standardizes on a fluid, aerodynamic curve language. Key container cards, service selection tiers, and reservation cards utilize an authoritative `16px` (`rounded-lg` / 1rem to 1.5rem) border radius to reflect automotive form factors.

- **Micro Badges, Chips & Pills**: Fully rounded (`9999px`) to create striking status contrasts against rectilinear card layouts.
- **Inputs & Secondary Controls**: `12px` (0.75rem) corner curvature, delivering high tactile comfort without sacrificing form structure.
- **Primary Buttons**: `12px` or `16px` depending on screen viewport, creating visual cohesion with surrounding cards.

## Components

### Buttons
- **Primary CTA**: Deep Sapphire (`#0A2540`) background, crisp white label (`Outfit`, 600 weight), minimum height 48px, 12px border-radius. On hover: shifts to `#0F172A` with an ambient navy glow. Focus states present a 2px offset ring of Cyan (`#00D4B2`).
- **Accent CTA (Instant Book)**: Electric Cyan (`#00D4B2`) background, Deep Navy text (`#0A2540`), 600 weight. Used for immediate booking confirmations and active timer actions.
- **Ghost / Outlined**: Transparent background, 1.5px solid border (`#E2E8F0`), Navy text. Active states highlight with `#F1F5F9`.

### Cards & Service Packages
- Built on `16px` corner radius with pure white surface fill and 1px border (`#E2E8F0`).
- Features a header zone specifying wash tiers (e.g., Express Exterior, Full Detailing, Ceramic Shield), duration counters (e.g., "30 min"), and dynamic currency figures styled with `currency-display` token (e.g., "25.000 TND").
- RTL layout automatically shifts pricing from top-right to top-left and realigns vehicle icon groups without breaking edge padding.

### Chips & Status Badges
- **Status Pills**: Compact, uppercase tracking (`label-sm`).
  - *Confirmed*: Emerald green text (`#047857`) on `#ECFDF5` ground with a 6px static status dot.
  - *In Progress*: Amber orange text (`#B45309`) on `#FFFBEB` ground with a pulsing amber ring indicator.
  - *Cancelled*: Carmine red text (`#B91C1C`) on `#FEF2F2` ground.
- **Interactive Service Filter Chips**: Pill-shaped (`9999px`), 36px height, subtle cool-grey border. Selected state swaps to solid Navy with Cyan icon accents.

### Form Inputs & Plate Recognition Fields
- **Height**: Standard 48px baseline for inputs, with uppercase vehicle registration license fields formatted for standard Tunisian plates (`[123] تونس [4567]` or `123 TUN 4567`).
- **States**: Resting border `#CBD5E1`, Active Focus border 2px `#00D4B2` with zero layout shift.
- Labels stay top-aligned for universal readability across French, Arabic, and English.

### Dual-Role Indicators
- Multi-role badge positioned at the header/app-bar level to indicate context:
  - **Customer**: Clean Slate-tint badge with water-drop glyph.
  - **Business Partner**: Deep Navy badge with Cyan wrench/bay glyph.
  - **Administrator**: Polished Slate badge with high-contrast crown/shield glyph.

### List Items & Slot Selectors
- Time-slot grids render as segmented 48px minimum blocks. Inactive/Sold-out slots display at 40% opacity with slashed lines. Active selections trigger the full Electric Cyan glow and Deep Navy typography.