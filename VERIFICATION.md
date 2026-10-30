# Verification record — Royal

## Current animation and redesign checks (30 October 2026)

- Blender 5.2 completed desktop and mobile WebP renders: 600 frames each at 60 fps.
- All 1,200 files passed WebP integrity and expected-dimension checks: desktop 960 × 540, mobile 640 × 360.
- Standard Next.js production build passed after sequence integration. Final interface refinements are being checked again before packaging.
- Actual desktop browser: frame 0 at the start, frame 194 with the reveal chapter, frame 395 with the celebration chapter; reverse scrolling returned to frame 0.
- Actual phone viewport: 640-pixel sequence selected; no horizontal document overflow.
- Actual mobile browser: menu opened, Portfolio navigation succeeded, menu closed and page scrolling restored.
- Actual desktop browser: Menu, Cakes and Services navigation succeeded after leaving the animation.
- Actual redesigned catalog: adding Smoky Party Jollof updated the selection and NGN 2,500 estimate; switching to Drinks displayed all six drinks with the food selection retained.
- Source checks: no ESLint errors; existing dynamic CMS image optimization warnings remain.
- Domain regression checks passed for estimates, catering/cake/combined validation, invalid quantities, blocked dates, draft isolation, publishing, revisions, immutable local snapshots, statuses, WhatsApp formatting and colour contrast.
- Supabase public read now succeeds with one published content record. Anonymous reads of drafts, inquiries and the administrator allowlist returned no records under RLS.

## Earlier CMS browser checks

- Hide Asian cuisine, publish, verify the public filter disappears and dishes remain.
- Add Mexican cuisine and Citrus Chicken Tacos at NGN 4,200; publish, filter and add to estimate.
- Rename Vanilla to Royal Vanilla Bean with NGN 1,500 surcharge; verify NGN 26,500 cake estimate.
- Change theme, hide the homepage cake feature and edit the hero; verify public draft/publish behaviour in local demonstration mode.
- Save a catering-only demo inquiry and generate the WhatsApp URL. No WhatsApp message was sent.

## Remaining launch checks

Live administrator authentication and writes, live inquiry submission, private inspiration upload and protected summary links have not been verified end to end. Public-read checks alone do not establish those capabilities. Real menu photographs, prices, allergens, service areas and policies still need business-owner review. The video is an illustrative cinematic asset, not evidence of a specific dish offered by Royal.

The supplied video was recorded at 24 fps. Its 60 fps master uses motion interpolation. Actual browser display performance depends on hardware and connection.
