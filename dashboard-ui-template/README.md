# EduScholar Dashboard — UI template

A standalone copy of the EduScholar portal dashboard. It runs with no backend and no database: every screen uses built-in demo data.

## What's included

- **The portal shell**: collapsible sidebar, top bar, notification bell, account menu, light/dark theme toggle, language switcher, and mobile bottom navigation with a "More" sheet.
- **Dashboards for every role**: Student, Admin, System admin, Supervisor, School coordinator and Treasury. Use the **Demo role** pill in the bottom-left corner to switch.
- **Student dashboard**: hero banner, scholarship progress tracker, bursary and work-study status, and the announcements feed with program filters.
- **Kiko, the chat assistant** (student role): drag him around, open the chat panel, and ask about programs, grants or requirements. Replies type out while Kiko talks. Answers come from the built-in FAQ because there's no AI server.

## Animations

- The sidebar collapses and expands with GSAP: the width eases and the labels fade and slide.
- Pages fade and slide in on navigation, and sections reveal as you scroll.
- Cards lift on hover, and their icons scale.
- The weather icon in the hero banner pulses, and active tabs scale up.
- Kiko idles, talks and thinks, and his chat panel springs open.
- Menus and the mobile sheet pop in.

All motion respects the operating system's "reduce motion" setting.

## Run it

You need **Node.js 20.19 or newer** (Node 22 or 24 recommended).

```bash
npm install
npm run dev
```

Open http://localhost:3000.

To build static files for hosting (Vercel, Netlify or any static host):

```bash
npm run build
```

The output goes to `dist/`. Configure the host to serve `index.html` for every route, because the app uses client-side routing.

## Where things live

```
src/
  pages/DashboardPage.tsx          role dashboards
  components/dashboard/            hero banner
  components/navigation/           sidebar, top bar, menus, mobile nav
  components/student/              progress tracker, aid status, announcements
  components/layout/AIChatWidget   Kiko chat assistant
  hooks/useSidebarChrome.ts        GSAP sidebar animation
  components/ui/anim.tsx           GSAP helpers (magnetic, count-up, rotating text)
  styles/govserve/                 design tokens, components, dark theme
  api/  utils/systemNotifications  demo data (swap these for real API calls)
  demo/                            role switcher (not part of the real portal)
```

To connect real data, replace the functions in `src/api/` with calls to your own server. They return the same shapes as the real EduScholar API.

Links to screens outside the dashboard open a "not in the demo" page.
