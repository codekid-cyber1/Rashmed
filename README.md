# Rashmed: Catering and Bespoke Cakes

A booking website for a catering and cake business. Customers build an event menu, design a cake and see an estimated price. The owner runs the whole site from a built-in studio.

**Live site:** https://rashmed.vercel.app

> The live site is a preview running in demo mode. The menu, prices and most photos are samples.

## What customers can do

- Browse food, drinks and catering services, with search, categories and cuisines
- Build an event menu and watch the estimated total change
- Design a cake by shape, size, tiers, flavour, filling and frosting
- Choose an event date that respects blocked dates and the minimum notice
- Send the enquiry on WhatsApp, with an invoice image

## What the owner can do

The studio is at `/#admin`.

- Manage food, drinks, services, cake options, prices and availability
- See bookings and change their status
- Edit page sections and navigation, and restore an earlier version
- Change the theme, with six ready-made styles and a text contrast check
- Save a draft and preview it before publishing

## How it works

- **Scroll animation:** on computers, scrolling plays a 600-frame Blender sequence on an HTML canvas with GSAP ScrollTrigger. Only nearby frames stay in memory. Phones get a lighter photo gallery.
- **Database (optional):** Supabase Postgres functions recalculate each price on the server, so a customer cannot change it in the browser.
- **Security rules:** Row Level Security lets the public read published content only. Changes need an account on the admin list.
- **Demo mode:** without a database, content and enquiries are saved only in the visitor's browser, and the studio has no real login.

## Built with

Next.js 16, React 19, TypeScript, Tailwind CSS 4, GSAP and Supabase.

## Run it on your computer

You need Node.js 22 or newer.

```bash
git clone https://github.com/codekid-cyber1/Rashmed.git
cd Rashmed
npm ci
npm run dev
```

Open http://localhost:3000. It starts in demo mode, so no database is needed.

| Command | What it does |
|---|---|
| `npm run build` | Makes the production build |
| `npm run lint` | Checks the code style |
| `node tests/domain.mjs` | Tests prices, validation, drafts and publishing |

## Connect a database

1. Create a [Supabase](https://supabase.com) project.
2. Run [`supabase/migrations/001_royal.sql`](supabase/migrations/001_royal.sql) once in the SQL Editor.
3. Create the owner's account in Supabase Auth. Add its ID to `admin_users` with the commented line at the end of that file.
4. Copy `.env.example` to `.env.local` and fill in both values. Add the same two values to your hosting settings.
5. To let customers upload cake inspiration photos, turn on anonymous sign-ins in Supabase.
6. Open `/#admin`, sign in, review the content and publish it.

Never put the Supabase service-role key in this project.

## Before using it for real customers

- Replace the sample menu, prices and photos with approved ones.
- Test a real booking from start to finish with the database connected. At the moment, a booking the database refuses is saved only in the customer's browser, so the owner would not see it in the studio.
- See [`VERIFICATION.md`](VERIFICATION.md) for what has been tested, and [`ASSETS.md`](ASSETS.md) for photo sources.

## Where things are

| Path | What it holds |
|---|---|
| `components/royal-app.tsx` | The public website |
| `components/royal-admin.tsx` | The owner's studio |
| `components/royal-experience.tsx` | The scroll animation |
| `components/royal-cake-builder.tsx` | The cake designer |
| `lib/royal.ts` | Content, prices and validation |
| `lib/royal-store.ts` | Saving and loading, in demo or live mode |
| `supabase/` | Database tables, functions and security rules |

## Author

Built by [Abdulmujeeb Awodi](https://codekid-dev.vercel.app).
