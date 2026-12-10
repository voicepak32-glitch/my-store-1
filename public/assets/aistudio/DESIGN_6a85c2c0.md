---
name: YOUR STORE
colors:
  surface: '#f7f9fc'
  surface-dim: '#d8dadd'
  surface-bright: '#f7f9fc'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f7'
  surface-container: '#eceef1'
  surface-container-high: '#e6e8eb'
  surface-container-highest: '#e0e3e6'
  on-surface: '#191c1e'
  on-surface-variant: '#44474d'
  inverse-surface: '#2d3133'
  inverse-on-surface: '#eff1f4'
  outline: '#74777e'
  outline-variant: '#c4c6cd'
  surface-tint: '#4e5f79'
  primary: '#001126'
  on-primary: '#ffffff'
  primary-container: '#14263d'
  on-primary-container: '#7c8da9'
  inverse-primary: '#b6c8e5'
  secondary: '#006c4f'
  on-secondary: '#ffffff'
  secondary-container: '#88f4c9'
  on-secondary-container: '#007153'
  tertiary: '#1c0d00'
  on-tertiary: '#ffffff'
  tertiary-container: '#391f00'
  on-tertiary-container: '#c57c18'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d4e3ff'
  primary-fixed-dim: '#b6c8e5'
  on-primary-fixed: '#091c33'
  on-primary-fixed-variant: '#374860'
  secondary-fixed: '#8bf7cc'
  secondary-fixed-dim: '#6edab1'
  on-secondary-fixed: '#002116'
  on-secondary-fixed-variant: '#00513b'
  tertiary-fixed: '#ffdcbb'
  tertiary-fixed-dim: '#ffb869'
  on-tertiary-fixed: '#2b1700'
  on-tertiary-fixed-variant: '#673d00'
  background: '#f7f9fc'
  on-background: '#191c1e'
  surface-variant: '#e0e3e6'
typography:
  headline-xl:
    fontFamily: Inter, Noto Naskh Arabic, sans-serif
    fontSize: 40px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter, Noto Naskh Arabic, sans-serif
    fontSize: 32px
    fontWeight: '600'
    lineHeight: '1.25'
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter, Noto Naskh Arabic, sans-serif
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.3'
  headline-sm:
    fontFamily: Inter, Noto Naskh Arabic, sans-serif
    fontSize: 18px
    fontWeight: '600'
    lineHeight: '1.4'
  body-lg:
    fontFamily: Inter, Noto Naskh Arabic, sans-serif
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.5'
  body-md:
    fontFamily: Inter, Noto Naskh Arabic, sans-serif
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.5'
  body-sm:
    fontFamily: Inter, Noto Naskh Arabic, sans-serif
    fontSize: 12px
    fontWeight: '400'
    lineHeight: '1.5'
  label-md:
    fontFamily: Inter, Noto Naskh Arabic, sans-serif
    fontSize: 14px
    fontWeight: '500'
    lineHeight: '1.4'
  label-sm:
    fontFamily: Inter, Noto Naskh Arabic, sans-serif
    fontSize: 12px
    fontWeight: '500'
    lineHeight: '1.4'
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 24px
  margin: 32px
  space-xs: 4px
  space-sm: 8px
  space-md: 16px
  space-lg: 24px
  space-xl: 32px
---

## Brand & Style

This design system establishes a premium, trustworthy, and modern multi-category retail experience. The brand personality balances institutional reliability with refined editorial curation, fostering immediate consumer trust and engagement. 

The visual style embraces a **Corporate / Modern** framework, prioritizing extreme functional clarity, structured information hierarchy, and professional restraint. Every interface element is meticulously aligned to eliminate friction, putting the spotlight directly on product imagery and essential data.

## Colors

The palette is engineered around an authoritative deep navy foundation, accented by precise emerald action states and warm amber highlights. The underlying architecture utilizes crisp white surfaces contrasted against a soft, premium page background to maximize legibility and product focus.

- **Primary (`#14263D`) & Hover (`#0E1B2B`):** Establishes institutional trust, navigation headers, and primary branding moments.
- **Brand Action (`#0B8F6B`) & Hover (`#087456`):** Directs high-intent conversion actions, key CTAs, and trust badges.
- **Warm Highlight (`#F4A340`):** Draws attention to promotional badges, ratings, and curated alerts.
- **Background (`#F6F8FB`) & Surface (`#FFFFFF`):** Delivers clean editorial whitespace and structured separation.
- **Text & Borders:** Optimized contrast ratios using `#1F2937` for main copy, `#64748B` for secondary details, and `#E2E8F0` for subtle structural dividers.

## Typography

Typography relies on **Inter** as the foundational modern sans-serif, offering universal clarity, neutral aesthetic balance, and exceptional readability across all viewports. 

For localized multilingual support and Urdu RTL readiness, **Noto Naskh Arabic** serves as the seamless fallback font family, matching typographic weights and visual densities to maintain structural harmony across language switches. Large scale headings scale responsively to prevent wrapping anomalies on mobile viewports.

## Layout & Spacing

A strict **12-column fluid grid** system organizes the viewport, ensuring precise alignment of product catalogs, editorial blocks, and promotional banners. Generous whitespace and a disciplined 4px/8px spacing rhythm govern layout density.

- **Gutters & Margins:** Columns are separated by consistent 24px gutters, framed by responsive outer canvas margins starting at 16px on mobile and scaling to 32px on desktop.
- **Adaptability:** On mobile devices, multi-column grids collapse into single-column or horizontal swipe carousels. Tablet views utilize condensed two-to-three column flows while preserving touch targets and safe padding areas.

## Elevation & Depth

Visual hierarchy is communicated through restrained, low-opacity shadows and high-precision borders that feel tactile yet lightweight. 

- **Subtle Layering:** Surface elements utilize low-diffusion shadows (`0 1px 3px rgba(20, 38, 61, 0.08)`) combined with precise 1px borders (`#E2E8F0`) to establish clear boundary separation without visual clutter.
- **Interactive Depth:** Elevated states (such as active dropdowns, modal dialogs, and hovered product cards) introduce a slightly deeper, soft-tinted shadow (`0 10px 25px -5px rgba(20, 38, 61, 0.12)`) to indicate interactive capability and focus.

## Shapes

The design system employs a structured, institutional **roundedness level of 2**, which translates to a baseline border radius of `0.5rem` (8px) for standard interactive controls, and scales up to `10px`-`14px` for prominent product cards and modal containers. 

This specific curvature eliminates aggressive sharp corners while avoiding overly casual pill-form factors, projecting a clean, accessible, and high-end enterprise retail standard.

## Components

Components are engineered for high predictability, swift interaction, and pristine visual feedback.

- **Buttons:** Primary actions utilize the brand action emerald (`#0B8F6B`) with sharp, accessible focus states and hover transitions to `#087456`. Secondary actions leverage deep navy borders with transparent or surface-white fills.
- **Chips & Badges:** Compact pill-shaped and rounded rectangle tags utilized for category filters, stock statuses, and discount highlights. They pair neutral surface backgrounds with primary text or warm highlight accents.
- **Lists:** Clean typographic rows featuring consistent vertical padding, subtle divider lines (`#E2E8F0`), and clear metadata alignment for order histories and address selections.
- **Checkboxes & Radio Buttons:** Custom-styled square and circular inputs featuring the primary deep navy fill upon selection, paired with accessible focus rings.
- **Input Fields:** Form controls feature generous padding, clear placeholder typography (`#64748B`), and unmistakable validation states (error borders in `#DC2626`, success in `#15803D`).
- **Cards:** Product and category cards feature a controlled 12px border radius, subtle border outlines, and smooth image zoom transitions on hover.
- **Specialized Additions:** Floating WhatsApp action triggers (`#25D366`) for instant customer support, multi-currency price toggles, and localized RTL-compatible layout wrappers.