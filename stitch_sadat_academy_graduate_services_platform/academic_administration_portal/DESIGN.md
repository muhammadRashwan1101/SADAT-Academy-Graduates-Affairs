---
name: Academic Administration Portal
colors:
  surface: '#faf8ff'
  surface-dim: '#d2d9f4'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f3ff'
  surface-container: '#eaedff'
  surface-container-high: '#e2e7ff'
  surface-container-highest: '#dae2fd'
  on-surface: '#131b2e'
  on-surface-variant: '#44474e'
  inverse-surface: '#283044'
  inverse-on-surface: '#eef0ff'
  outline: '#74777f'
  outline-variant: '#c4c6cf'
  surface-tint: '#485f84'
  primary: '#001c3c'
  on-primary: '#ffffff'
  primary-container: '#183153'
  on-primary-container: '#8299c1'
  inverse-primary: '#b0c8f1'
  secondary: '#396285'
  on-secondary: '#ffffff'
  secondary-container: '#aed6ff'
  on-secondary-container: '#345d80'
  tertiary: '#161c22'
  on-tertiary: '#ffffff'
  tertiary-container: '#2b3137'
  on-tertiary-container: '#9299a0'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d5e3ff'
  primary-fixed-dim: '#b0c8f1'
  on-primary-fixed: '#001b3c'
  on-primary-fixed-variant: '#30476b'
  secondary-fixed: '#cee5ff'
  secondary-fixed-dim: '#a3cbf3'
  on-secondary-fixed: '#001d32'
  on-secondary-fixed-variant: '#1f4a6c'
  tertiary-fixed: '#dde3eb'
  tertiary-fixed-dim: '#c1c7cf'
  on-tertiary-fixed: '#161c22'
  on-tertiary-fixed-variant: '#41474e'
  background: '#faf8ff'
  on-background: '#131b2e'
  surface-variant: '#dae2fd'
typography:
  display-lg:
    fontFamily: Cairo
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 48px
  display-lg-mobile:
    fontFamily: Cairo
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 38px
  headline-lg:
    fontFamily: Cairo
    fontSize: 30px
    fontWeight: '700'
    lineHeight: 42px
  headline-lg-mobile:
    fontFamily: Cairo
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 34px
  headline-md:
    fontFamily: Cairo
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 36px
  headline-sm:
    fontFamily: Cairo
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 30px
  title-lg:
    fontFamily: Cairo
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 28px
  title-md:
    fontFamily: IBM Plex Sans Arabic
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 26px
  body-lg:
    fontFamily: IBM Plex Sans Arabic
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: IBM Plex Sans Arabic
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: IBM Plex Sans Arabic
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 20px
  label-lg:
    fontFamily: IBM Plex Sans Arabic
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 22px
  label-md:
    fontFamily: IBM Plex Sans Arabic
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 20px
  label-sm:
    fontFamily: IBM Plex Sans Arabic
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 16px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  margin: 2rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

This design system delivers an Arabic-first administrative environment tailored for the Graduate Affairs Directorate at Sadat Academy for Management Sciences (أكاديمية السادات للعلوم الإدارية - إدارة شؤون الخريجين). Built upon an institutional modern design aesthetic, it prioritizes legibility, procedural clarity, and operational dignity.

### Visual Philosophy
- **Institutional Authority:** Grounded in a serious, dependable corporate aesthetic with Egyptian higher education standards.
- **RTL-Native Architecture:** Visual flow, directional hierarchy, typographic rhythm, and iconography operate natively from right to left.
- **Cognitive Calm:** High data density is managed through generous whitespace, high contrast ratios (WCAG AAA for text), and deliberate reduction of decorative clutter.
- **Tactile Accessibility:** High-contrast boundaries, substantial touch/click targets (minimum 44px), and clear surface elevations support non-fatiguing, full-shift administrative workflows.

## Colors

The color palette reinforces state-level academic authority, using deliberate contrast ratios and purposeful semantic signifiers.

### Palette Architecture
- **Primary (`#183153` - Deep Institutional Navy):** Represents authority, structure, and tradition. Applied to main navigation sidebars, major headlines, primary interactive states, and top-tier administrative framing.
- **Secondary (`#315A7D` - Slate Blue):** Provides balanced supporting tone. Used for active navigation links, secondary buttons, section headers, badges, and icon accents.
- **Background Layer (`#F8FAFC` - Slate Mist):** A cool, soft off-white canvas that prevents glare during prolonged data entry and prevents eye strain.
- **Surface Layer (`#FFFFFF` - Pure White):** Reserved for elevated functional cards, interactive panels, modals, and formal data tables.
- **Structural Outlines (`#E2E8F0` - Crisp Slate Border):** Used for subtle boundaries, crisp card borders, and table row dividers without creating harsh visual cages.
- **Text & Content Neutral (`#0F172A` - Rich Midnight Slate):** Applied to high-contrast body typography, ensuring absolute readability over light surfaces.

### Semantic Status Tokens
- **Success (`#166534` - Forest Green):** For degree certifications, completed verifications, and approved graduation dossiers. Paired with background `#F0FDF4` and border `#BBF7D0`.
- **Warning / Pending (`#92400E` - Deep Amber):** For missing documentation, pending registrar clearance, or required student signatures. Paired with background `#FEF3C7` and border `#FDE68A`.
- **Critical / Danger (`#991B1B` - Crimson Red):** For holds, blocked transcripts, administrative errors, and critical rejections. Paired with background `#FEF2F2` and border `#FECACA`.

## Typography

The typographic hierarchy pairs **Cairo** for structural headlines and titles with **IBM Plex Sans Arabic** for continuous textual data, labels, and forms.

### Typographic Rules & Arabic Script Nuances
- **Direction & Alignment:** Primary alignment defaults to `text-align: right` with `dir="rtl"`. Tabular numbers and National ID/Student code fields use `font-feature-settings: "tnum"` for aligned vertical scanning.
- **Line Heights:** Arabic glyph ascenders and descenders require increased vertical headroom; minimum line-height is set to 1.5x–1.7x to prevent diacritic and stroke clipping.
- **Weight Pairing:** Cairo's geometric architecture commands strong anchor points in weights 600 and 700. IBM Plex Sans Arabic ensures legibility at small sizes (11px–14px) without degradation across bureaucratic tables and document lists.

## Layout & Spacing

The layout model is built on an expansive 12-column fluid grid system optimized for information-dense administrative screens, side-by-side graduate document verification, and searchable registry archives.

### Responsive Breakpoints & Grid Structure
- **Desktop (1280px and above):** 12-column fluid grid, 24px (`1.5rem`) gutters, fixed right navigation sidebar (280px width), canvas margin 32px (`2rem`). Content reflows comfortably for multi-column record review.
- **Tablet (768px – 1279px):** 8-column grid, 20px gutters, collapsible drawer sidebar, canvas margin 24px. Data panels collapse from 3-wide to 2-wide arrangements.
- **Mobile (< 768px):** 4-column grid, 16px (`1rem`) gutters, canvas margin 16px (`1rem`). Complex administrative tables transform into expandable card stacks.

### Density & Touch Targets
All action targets, table action buttons, and form inputs enforce a minimum height of 44px (48px preferred) to prevent input errors during high-speed registry lookups. Internal container padding uses generous multiples of `space-md` (16px) and `space-lg` (24px) to retain breathing room.

## Elevation & Depth

Visual hierarchy utilizes low-contrast outlines combined with shallow, highly-diffused ambient drop shadows, maintaining an uncluttered and paper-like administrative aesthetic.

### Elevation Hierarchy
- **Level 0 (Base Canvas - `#F8FAFC`):** The default foundational background layer. No elevation or border.
- **Level 1 (Default Containers & Cards - `#FFFFFF`):** High-clarity white surface with a crisp 1px structural border in `#E2E8F0` and an ambient shadow: `0 1px 3px 0 rgba(15, 23, 42, 0.05), 0 1px 2px -1px rgba(15, 23, 42, 0.03)`.
- **Level 2 (Active Focus, Hovered Records, Dropdowns):** Subtle lift using a 1px border in `#CBD5E1` and ambient shadow: `0 4px 6px -1px rgba(24, 49, 83, 0.07), 0 2px 4px -2px rgba(24, 49, 83, 0.04)`.
- **Level 3 (Modals, Certificate Previews, Dialogs):** High-priority focus layer backed by a slate backdrop blur overlay (`rgba(15, 23, 42, 0.45)` with `backdrop-filter: blur(4px)`), framed with border `#E2E8F0` and shadow: `0 20px 25px -5px rgba(24, 49, 83, 0.12), 0 8px 10px -6px rgba(24, 49, 83, 0.08)`.

## Shapes

The design system incorporates a disciplined, restrained **Soft** shape language (`roundedness: 1`), conveying legal, certified, and academic credibility.

### Shape Tokens & Application
- **Base Components (Inputs, Buttons, Checkboxes):** `0.25rem` (4px) corner radius. Delivers clear, sharp geometric structure without feeling aggressive.
- **Medium Panels (Cards, Action Bars, Tables):** `0.5rem` (8px) corner radius (`rounded-lg`). Softens macro-containers while retaining structured document boundaries.
- **Modals & Overlays:** `0.75rem` (12px) corner radius (`rounded-xl`).
- **Interactive Tags & Badges:** `0.25rem` (4px) to preserve compact rectangular proportion alongside formal Arabic calligraphy. Fully rounded pill shapes are prohibited to avoid a playful or informal tone.

## Components

### Buttons & Interactive Triggers
- **Primary Action (اعتماد / حفظ / إصدار شهادة):** Background `#183153`, text `#FFFFFF`, radius 4px, height 44px, padding 0 24px. Hover state deepens to `#0F2139`. Focus ring: 2px offset with `#315A7D`.
- **Secondary Action (تعديل / معاينة):** Surface `#FFFFFF`, border 1px `#315A7D`, text `#315A7D`. Hover state transitions to background `#F1F5F9`.
- **Ghost Action (إلغاء / رجوع):** Surface transparent, text `#64748B`. Hover state background `#E2E8F0` with text `#0F172A`.
- **Destructive Action (رفض الطلب / إيقاف القيد):** Surface `#FEF2F2`, border 1px `#FECACA`, text `#991B1B`. Hover state transitions to background `#FEE2E2`.

### Form Input Fields & Selectors
- **Input Architecture:** Height 44px, background `#FFFFFF`, border 1px `#E2E8F0`, corner radius 4px, padding 0 16px. Typography: IBM Plex Sans Arabic 14px in `#0F172A`.
- **Placeholder:** `#94A3B8`.
- **Focus State:** Border transitions to `#315A7D` with an outer glow: `box-shadow: 0 0 0 3px rgba(49, 90, 125, 0.15)`.
- **RTL Icon Placement:** Action icons (search, date pickers) sit pinned to the right edge with 12px right padding; text indented accordingly.

### Cards & Record Panels
- **Structure:** Background `#FFFFFF`, border 1px `#E2E8F0`, border-radius 8px, padding 24px (`space-lg`).
- **Header Separator:** Card titles sit above an optional subtle border divider (`border-b: 1px solid #F1F5F9`) with 16px bottom margin.

### Status Chips & Badges
- **Approved / مـعتمد:** Background `#F0FDF4`, border `#BBF7D0`, text `#166534`, font size 12px, font weight 600, padding 4px 10px, radius 4px.
- **Pending Review / قيد المراجعة:** Background `#FEF3C7`, border `#FDE68A`, text `#92400E`, font size 12px, font weight 600.
- **Rejected / مرفوض:** Background `#FEF2F2`, border `#FECACA`, text `#991B1B`, font size 12px, font weight 600.

### Checkboxes & Radio Controls
- **Size:** 20px by 20px bounding box to support swift, error-free multi-selection across graduation lists.
- **Default State:** Border 1.5px `#CBD5E1`, background `#FFFFFF`, radius 4px.
- **Checked State:** Background `#183153`, border `#183153`, white checkmark glyph.

### Academic Registry Data Tables
- **Table Container:** Full-width `#FFFFFF` surface with 1px outer border `#E2E8F0` and `overflow-hidden`.
- **Table Head (`<thead>`):** Background `#F8FAFC`, bottom border 2px `#E2E8F0`. Text: Cairo 13px bold in `#315A7D`, padded 14px 16px, aligned right.
- **Table Rows (`<tr>`):** Alternating clean rows with bottom border 1px `#F1F5F9`. Hover state background shifts to `#F8FAFC`. Minimum row height 52px.
- **Student Code / National ID Columns:** Displayed using tabular numerals (`tnum`) in IBM Plex Sans Arabic, aligned right.