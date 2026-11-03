# Rashmed — Catering & Bespoke Cakes

A Next.js App Router, React, TypeScript and Tailwind CSS application. GSAP and ScrollTrigger drive the floating navigation and the 600-frame cinematic homepage. The supplied video was interpolated from 24 fps to 60 fps and rendered in Blender to desktop and mobile WebP sequences. Includes a Sites-compatible Vinext build configuration alongside standard Next.js scripts.

## Run locally

1. Use Node.js 22.13 or newer.
2. Install locked dependencies with `npm ci`.
3. Run `npm run dev` for standard Next.js with Webpack, or `npm run dev:sites` for the Sites adapter. Webpack avoids a Windows Turbopack hot-reload failure observed during visual QA.
4. Open the printed local address. The vendor studio is available through the footer or `/#admin`.

## Production builds

- `npm run build:next` builds standard Next.js. Run with `npm run start:next` or deploy to a Next.js host.
- `npm run build` builds the Sites/Cloudflare adapter.
- `npx tsc --noEmit` checks TypeScript.
- `npm run lint` checks source.
- `node tests/domain.mjs` verifies pricing, validation, draft isolation, publishing, revisions and inquiry snapshots in demo mode.

## Important current state

The site has Rashmed branding and WhatsApp number +234 813 378 0225. Menu items, prices, photography and portfolio entries are illustrative and must be reviewed by the business owner. No fabricated client testimonials are included.

Without Supabase environment variables the app explicitly operates in browser-local demo mode. Demo studio entry is not authentication. Demo edits and inquiries are not shared across devices or delivered to Rashmed. WhatsApp opens a prepared inquiry for the customer to review and send.

## Connect Supabase for live operation

1. Create or select your Supabase project.
2. Run `supabase/migrations/001_royal.sql` once in its SQL editor as the project owner. This creates CMS draft/published state, revision history, audit logs, inquiry records, RPC functions, storage buckets and row-level security policies.
3. Create the vendor's Supabase Auth account using the Supabase dashboard. Add that account's UUID to `public.admin_users` using the commented SQL at the end of the migration. Do not expose an account-creation role picker to the public.
4. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the hosting environment. These are public connection settings, not the service-role secret. The app does not require a service-role key in the browser.
5. Enable Supabase anonymous sign-ins if customers should upload private cake inspiration before submitting their inquiry. The private bucket restricts uploads to the authenticated customer's UUID folder; administrators can review signed image links. Configure Auth abuse protections in Supabase before public launch.
6. Rebuild/redeploy once to connect infrastructure. Normal content changes thereafter require only the studio's Publish action.
7. Open `/#admin`, sign in with the administrator account, review all seeded content and prices, save a draft, preview it, and publish the first live collection.
8. Run live acceptance tests with a non-admin account and an anonymous visitor before changing site access to public.

For local Next.js, copy `.env.example` to `.env.local` and fill the two public connection values. Never commit passwords, private service keys, or real customer information.

## Owner workflow

- **Food Management:** Add/edit food; set price, minimum quantities, availability, allergen details, images, featured status, category and multiple cuisine tags. Add/rename/hide/reorder categories and cuisines. Renaming a cuisine or food category reassigns matching foods. Hiding does not delete dishes or inquiry history.
- **Drinks Management / Catering Services:** Manage products, prices, categories and availability. Service quantities support staff, tableware and delivery estimates.
- **Cake Management:** Manage shape, size, tiers, flavour, filling and frosting options and their additive prices. Configure cake availability and minimum notice.
- **Website Editor:** Edit, add, hide and reorder supported sections. Edit hero image/headline/CTA, supported content pages and safe navigation destinations. Restore an earlier publication to a draft.
- **Theme Studio:** Six skins, custom colours, approved fonts, spacing, corners and button style. Text/background contrast is checked before save/publish.
- **Media Library:** Upload public marketing images, captions and portfolio categories. Hide assets rather than deleting referenced files.
- **Bookings:** View immutable submitted prices/selections, change inquiry status, and configure blocked dates. A submitted inquiry is not automatically a confirmed booking.
- **Business Settings:** Update public contact details, branding, notice, policies, metadata and currency. Currency changes do not perform exchange-rate conversion.

## Data/security design

Public visitors can read only published content. The CMS stores supported collections in a versioned JSON document in PostgreSQL, allowing atomic publication and rollback. Write functions check `is_admin()`. Direct table writes are not granted to public roles. The administrator allowlist is not publicly editable.

The inquiry RPC calculates prices from published products and cake options, validates availability/notice/quantities, and stores historical product names, unit prices and cake configuration. The browser estimate is advisory. Shareable summaries use a cryptographically random 256-bit capability token, store only its SHA-256 hash, and expire after 30 days. Anyone holding that link can view the summary; treat it as private.

Marketing media is public; inspiration media is private and accepts JPG, PNG or WebP up to 5 MB. Existing content references are retained when items are hidden. Important admin actions are logged.

## Verification limits

Local and browser-demo tests do not verify Supabase Auth, PostgreSQL functions, RLS, private storage or multi-device publication. The supplied public Supabase connection is configured, and a published collection is reachable. Anonymous RLS reads returned no private records. Those live tests and final business-content approval remain necessary before a real customer launch. See `VERIFICATION.md` for the actual test record.
