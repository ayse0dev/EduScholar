# GOVSERVE UI Standard — reference kit for subsystems

This folder is a **reference snapshot** of the Citizen Connect (GOVSERVE · Quezon City)
layout, sidebar, landing page and design tokens. Other subsystems copy from here so
their screens look and behave the same. It is not imported by the app; the live
source of truth stays in `src/`. Re-copy when the originals change.

## Contents

| Folder | What it is | Live source |
|---|---|---|
| `styles/` | Tokens, base, components, portal chrome, dark theme, public pages | `src/styles/*.css` |
| `layouts/` | `PortalShell` (signed-in shell), `PublicLayout` (landing chrome), role layouts, `AuthShell` | `src/layouts/` |
| `sidebar/` | Rail, top bar, nav item, mobile bottom bar + More sheet, session banner, nav types | `src/components/navigation/` |
| `landing/` | `HomePage` (hero, stats, highlights, updates) and `PublicFooter` | `src/pages/public/`, `src/components/navigation/` |
| `hooks/` | Collapse/drawer state and session-expiry hooks used by the shell | `src/hooks/` |
| Interactive board | Visual spec at every device width | `design/layout-standard/index.html` (`python3 serve.py`) |

## Load order for CSS (cascade matters)
`tokens → globals → components → public-and-auth → theme-dark → chrome → pages-public`

## Design rules (must hold in every subsystem)
1. **Use tokens, never hex.** `var(--brand)`, `var(--surface)`… No `var(--x, #fallback)`.
2. **State colours:** only `--ok`, `--warn`, `--danger`, `--brand` (+ `-soft`). `--chart-*` is for charts only.
3. **Palette:** navy `--navy`, civic blue `--brand`, gold `--gold`; surfaces `--bg/--surface/--surface-2/--surface-3`.
4. **Type:** Inter stack (`--font-family-ui`); weights 400/500/600/700/800 only.
5. **Spacing** `--space-*` (4/8px), **radius** `--radius-xs/sm/md/lg/pill`, **motion** `--motion-*` + `--ease-*`.
6. **Controls** are at least `--control-height` (48px); focus uses `--focus-ring`.
7. Light and dark themes both supported via `:root[data-theme="dark"]`.
8. Reuse existing classes (`btn btn-primary`, `card`, `nav-pill`, `StatusPill`) — don't invent new components.

## Signed-in layout (PortalShell)
```text
┌────────────┬──────────────────────────────────────────┐
│ Seal +     │ TopBar (60px): toggle · page title ·     │
│ GOVSERVE   │ status · notifications · language · user │
│ portal name├──────────────────────────────────────────┤
│ ── GROUP ──│ SessionBanner (only when expiring)       │
│ • item     ├──────────────────────────────────────────┤
│ • item     │ <main id="main"> page content (.fade-in) │
│ (255px,    │                                          │
│ 68px when  │                                          │
│ collapsed) │                                          │
└────────────┴──────────────────────────────────────────┘
Phone: rail becomes a drawer; first 4 items = bottom bar; rest = "More" sheet.
```
- Rail: dark navy gradient (`--rail`, `--rail-2`, `--rail-active`, `--rail-ink`).
- Group labels: uppercase, .625rem, .12em tracking. Active item: `--rail-active`, semibold.
- Items are data (`NavItem[]` in `sidebar/types.ts`): `{ to, label, icon, group?, end? }`. The layout
  decides which items show (permission-gated); the shell only renders them.

## Landing layout (PublicLayout + HomePage)
```text
Sticky header: brand · nav pills · EN/TL switch · StatusPill · Sign in (btn-primary)
Hero: headline + CTA + live stats (never hand-typed numbers)
Highlights: 3 action cards (Apply / Book / Ask)
City updates feed
Footer: fixed dark surface in both themes (brand, AI card, 4 columns, trust badges)
```
- Nav must wrap/shrink for longer Filipino labels; Sign in stays visible.
- All copy goes through i18n (`t("key")`) with English and Filipino.

## Adoption checklist for a new subsystem
- [ ] Copy `styles/` in the order above; change no token values.
- [ ] Wrap signed-in pages in `PortalShell` with your own `title` and `NavItem[]`.
- [ ] Use `PublicLayout` + `PublicFooter` for public pages; swap the `NAV` list.
- [ ] Keep the seal, "GOVSERVE" lockup and your subsystem name as the rail subtitle.
- [ ] Check light, dark, 1440 / 820 / 390px widths against the board.
- [ ] Run `npm run design:lint` (no hex, no banned weights/radii).

## Dependencies the copied files expect
React 18, react-router-dom, lucide-react, gsap, plus app helpers (`useAuth`, `useT`/i18n,
`StatusPill`, `SystemBrand`, `LanguagePreference`, `AiAssistant`, `OfflineNotice`). Replace
those imports with your subsystem's equivalents or stub them.
