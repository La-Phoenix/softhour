# Soft Hour: agent instructions

Read this file first. Full product detail is in `docs/BRIEF.md`; read it only when a task needs it.

## What we are building
An online store for **Soft Hour**, a one-person thrift sleepwear and loungewear business in Sagamu, Ogun State, Nigeria. One Next.js (App Router, TypeScript) repo holds the storefront and the admin. The owner is the only admin. Customers never create accounts.

## Non-negotiable rules
1. **Guest checkout only.** No customer sign-up or login. Collect name, phone, email (Paystack needs it), address at checkout. Order tracking = order number + phone.
2. **Paystack for payments.** Before writing any payment code, read the current docs at https://paystack.com/docs and follow them. Never trust the browser: verify every transaction server-side and confirm orders from the signed webhook (check the `x-paystack-signature` header). Amounts are in kobo. Keep secret keys server-side in env vars only.
3. **Product images are required, video is optional.** Block publishing a product with no image. Validate on the server too, not just in the form.
4. **Admin is single-owner.** One account, password hashed, session cookie `httpOnly`. Every `/admin` page and API route must check the session on the server.
5. **WhatsApp everywhere.** Product pages and the bag have "Ask on WhatsApp" links (`https://wa.me/2349041567901?text=...`, text pre-filled with product, size and link).
6. **Light theme by default.** Dark theme and "system" option. Persist the choice.
7. **Installable app (PWA).** Web manifest, icons from the logo, service worker for caching static assets. Do not cache checkout or admin responses.
8. **Fast and light.** Server Components by default, `next/image` for photos, one priority image per page, no heavy UI libraries. Targets: LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1 on a mid-range phone.
9. **Honest content.** No invented reviews, stock counts or policies. Use placeholders and ask the owner.

## Brand
- Colours: cream `#F9F0E3`, blush `#F7C9CD`, ink black `#151111`, accent pink `#E8798B`. Dark theme: bg `#151010`, text cream, buttons blush.
- Fonts (Google): Playball (script "Soft"), Bodoni Moda 800 (headings), Montserrat (UI/body), Allura (handwritten notes).
- Voice: warm, playful, short. Tagline: "Softness you can feel, comfort you can live in." Also "Good outfits for lazy days", "Comfy · Cute · Affordable".
- Logo and mailer artwork are in `brand/`. Use the real logo, do not redraw it.
- Contact: WhatsApp +234 904 156 7901, Instagram @soft_hour.07, TikTok @soft.hour6, GRA, Sagamu, Ogun State.

## Design principles
Editorial, calm, feminine, uncluttered. Big Bodoni headings, small spaced caps labels, hairline dividers, generous space, arch-shaped image masks echoing the logo. Motion must feel fluid but cheap: CSS transforms/opacity, scroll-reveals, drawer slide-ins. Always honour `prefers-reduced-motion`. Touch targets ≥ 44px, text contrast ≥ 4.5:1, real `<button>`/`<a>`, labelled inputs.
The approved prototype is the visual reference: the Claude artifact "Soft Hour – Storefront" (storefront `Main.dc.html`, admin `Admin.dc.html`). Match it.

## Architecture (defaults; change only with a reason)
- Next.js 16 App Router + TypeScript + plain CSS (`src/app/globals.css`, `admin.css`; no Tailwind). No component library. Route protection lives in `src/proxy.ts` (Next 16's name for middleware).
- DB: Drizzle ORM + libSQL (local file in dev, Turso in production). Migrations in `drizzle/`, run with `npm run db:migrate`. Money stored as integer kobo.
- Media: Cloudinary (signed direct uploads; dev-only local fallback to `public/uploads`) (direct-to-cloud uploads; images auto-resized; video optional, capped ~60s / 50 MB).
- Email receipts: Resend. Admin new-order alerts: email + WhatsApp link.
- Auth (admin only): Auth.js credentials provider or a small signed-cookie session.
- Hosting: Vercel. Secrets in env vars. `.env.example` committed, `.env` never.
- Pages: `/`, `/shop`, `/product/[slug]`, `/checkout`, `/order/[no]` (confirmation), `/track`, `/admin` (dashboard, orders, products, delivery).
- Order statuses: New → Packed → Out for delivery → Delivered (or Cancelled). Payment status separate: Pending, Paid, Failed.
- Thrift items are one-of-a-kind: stock is usually 1. Decrement stock on payment confirmation, reserve during checkout to avoid double-selling, show "Last one" and "Sold out".

## How to work (token-efficient)
- Plan in a few lines, then build in **vertical slices**: scaffold → product listing/detail → bag → checkout + Paystack (test mode) → admin auth → admin products (uploads) → admin orders/delivery → PWA/theme polish → audit.
- Read only the files you need. Use targeted edits, not full rewrites. Do not re-read a file you just edited. Do not paste large files into chat.
- Search before creating: reuse existing components, tokens and helpers.
- Keep dependencies minimal; justify each new one in one line.
- Run `npm run lint`, type-check and a production build after each slice; fix before moving on. Test Paystack only with test keys and test cards.
- Keep replies short: what changed, what to check, what's next. Ask the owner only for things you cannot decide (real prices, photos, policies, delivery fees).
- Commit small, with clear messages, only when asked.

## Testing (run before every handoff)
- `npm test` unit/integration (Vitest, temp libSQL DB per test file) · `npm run typecheck` · `npm run build` · `npm run e2e` (Playwright, desktop + mobile Pixel 7, then admin; seeds `data/e2e.db`, demo Paystack page, no real keys).
- Project order matters: shop specs run first on a pristine seed, the admin spec edits shared data and runs last.
- Lessons: derive form errors from current state (no stale errors); test with `page.url()` not CSS-transformed text; Next's route announcer has `role=alert`, so scope alert selectors; fixed off-screen drawers can cause horizontal overflow (`html{overflow-x:clip}`); count only failed logins toward the rate limit.
- Paystack docs were not fetchable (Cloudflare) when written: re-read https://paystack.com/docs when real keys are added, especially the webhook signature header.

## Audit checklist (run before launch)
Server-side validation on all forms and APIs · admin routes protected · webhook signature verified and idempotent · no secrets in client bundles · image alt text · keyboard navigation · reduced motion · Lighthouse ≥ 90 mobile · 404/500 pages · privacy and returns pages · test full purchase, failed payment, abandoned payment, sold-out race, and refund/cancel flow.
