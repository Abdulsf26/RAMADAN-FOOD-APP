<h1 align="center">🌙 Ramadan Food Management System</h1>

<p align="center">
  <a href="https://github.com/DenverCoder1/readme-typing-svg"><img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=500&size=20&pause=1500&color=14B8A6&center=true&vCenter=true&width=600&lines=Order+Sahar+food+boxes+in+seconds;Track+payments,+bills+and+announcements;Built+with+React+and+Supabase" alt="Typing SVG"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Vite-7-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 7">
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/Supabase-v2-3ECF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase">
</p>

<p align="center"><strong>SSN / SNU Muslims</strong> — Sahar food box orders, payments, and announcements for Ramadan.</p>

Students pick their Sahar food boxes for the week, pay up, and upload the receipt. Admins approve payments, publish the daily distribution list, and push announcements. It's one React app talking straight to Supabase — no backend server to deploy or keep alive.

Full schema, auth flow, and module reference: [`DOCUMENTATION.txt`](DOCUMENTATION.txt)

## Contents

- [Tech Stack](#tech-stack)
- [Features](#features)
- [Architecture](#architecture)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Order Locking](#order-locking)
- [Security Notes](#security-notes)
- [Deployment](#deployment)
- [Project Stats](#project-stats)
- [License](#license)

## Tech Stack

**Frontend**

- React 19
- TypeScript
- Vite 7
- Tailwind CSS 3

**Backend**

- Supabase
  - PostgreSQL database
  - Realtime subscriptions
  - Storage for payment screenshots

**UI**

- shadcn/ui on Radix primitives
- Lucide icons

**Tooling**

- jsPDF for PDF bills
- xlsx for Excel exports
- Recharts for analytics charts
- date-fns for date handling

## Features

### Students

- **Home Dashboard** — tomorrow's order status, distribution schedule, and payment status at a glance.
- **Weekly Orders** — calendar picker for daily box counts, with auto-save.
- **Payments** — upload screenshots, review history, download a PDF bill anytime.
- **Chat** — real-time group chat with the admins.
- **Feedback** — raise an issue, get a reply, close it when it is resolved.
- **Announcements** — read updates and react with emoji.
- **Volunteers** — phone and WhatsApp contacts for the on-ground team.
- **Profile** — edit personal details and change your password.

### Admins

- **Dashboard** — student counts, order analytics, and revenue charts.
- **Students** — add, edit, and remove students; adjust per-date box counts.
- **Payments** — create payment periods, approve or reject with remarks.
- **Distribution** — daily lists, mark boxes as collected, track progress.
- **Announcements** — publish posts and see who reacted.
- **Feedback** — reply to tickets, then close or delete them.
- **Chat** — moderate the group chat and remove messages.
- **Excel Export** — students, orders, and payments to `.xlsx`.
- **Settings** — lock time, box price, venues, UPI ID, chat switches.
- **Volunteers** — manage the volunteer contact list.

## Architecture

The app is a static single-page application. There is no custom backend server.

- The browser talks directly to Supabase (PostgreSQL, Realtime, Storage) through `@supabase/supabase-js`.
- Auth state lives in React context; sessions persist in `localStorage`.
- Vite serves the app in development and builds a static `dist/` folder for hosting.

## Getting Started

### Prerequisites

- Node.js 20.19 or newer (Node 22 LTS recommended)
- npm
- A Supabase project with its URL and anon key

### 1. Clone the Repository

```bash
git clone https://github.com/Abdulsf26/RAMADAN-FOOD-APP.git
cd RAMADAN-FOOD-APP
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 4. Start the Development Server

```bash
npm run dev
```

The app runs at `http://localhost:5173`.

Other scripts: `npm run build` (type-check and build), `npm run lint`, `npm run preview`.

## Project Structure

```text
RAMADAN-FOOD-APP/
├── .github/
│   └── workflows/
│       └── snake.yml            # Contribution snake animation
├── public/
│   └── _redirects               # SPA fallback for static hosts
├── src/
│   ├── main.tsx                 # Entry point
│   ├── App.tsx                  # Root component and auth routing
│   ├── types/
│   │   └── index.ts             # Shared TypeScript interfaces
│   ├── lib/
│   │   ├── supabase.ts          # Supabase client
│   │   ├── database.types.ts    # Database type definitions
│   │   └── utils.ts             # cn(), getErrorMessage()
│   ├── hooks/
│   │   ├── useAuth.tsx          # Login, logout, session
│   │   ├── useSettings.tsx      # Settings and order lock logic
│   │   └── use-mobile.ts        # Mobile viewport helper
│   ├── components/
│   │   └── ui/                  # shadcn/ui components
│   ├── sections/
│   │   ├── LoginPage.tsx
│   │   ├── FirstTimePasswordChange.tsx
│   │   ├── student/             # 9 student screens
│   │   └── admin/               # 11 admin screens
│   └── assets/                  # Logos
├── index.html
├── vite.config.ts
├── tailwind.config.js
└── package.json
```

## Order Locking

Orders freeze automatically so nothing changes at the last minute.

- A date in the past is always locked.
- Tomorrow's date locks once the current time passes the lock time configured by an admin in Settings.
- Locked dates cannot be edited or deleted by students.

Example: with the lock time set to **10:00 PM**, all orders for the next day become read-only after 10:00 PM.

## Security Notes

Known limitations to be aware of before any production use:

- **Client-side auth** — login queries the database directly from the browser. Add Supabase Row-Level Security (RLS) policies to restrict access.
- **Plaintext passwords** — passwords are stored as-is today. Move to Supabase Auth or hash server-side with Edge Functions and pgcrypto.
- **Sessions in localStorage** — readable by any script on the same origin. HTTP-only cookies are the safer option.
- **No rate limiting** — login attempts are not throttled, so brute-force attempts are not blocked.

## Deployment

`npm run build` emits a static site in `dist/`, which runs on any static host:

- Render
- Vercel
- Netlify
- GitHub Pages

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the host's environment variables. The included `public/_redirects` file handles single-page routing on hosts that support it.

## Project Stats

<p align="center">
  <img src="https://github-readme-stats.vercel.app/api/pin/?username=Abdulsf26&repo=RAMADAN-FOOD-APP&show_owner=true" alt="Repository stats">
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Abdulsf26/RAMADAN-FOOD-APP/output/github-snake-dark.svg">
    <img src="https://raw.githubusercontent.com/Abdulsf26/RAMADAN-FOOD-APP/output/github-snake.svg" alt="Contribution snake animation">
  </picture>
</p>

<p align="center"><i>The snake munches through the contribution graph. It is regenerated by GitHub Actions every 12 hours.</i></p>

## License

Built for the SSN/SNU Muslim student community to run Ramadan food distribution, payments, and communication. No formal license file yet — talk to the maintainers before reusing any part of it.
