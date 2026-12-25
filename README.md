# Soft Hour

Storefront and single-owner admin for Soft Hour (thrift sleepwear, Sagamu). Next.js 16, TypeScript, Drizzle + libSQL, plain CSS. Agent rules: `CLAUDE.md`; product detail: `docs/BRIEF.md`.

## Run locally
```
cp .env.example .env     # then fill in what you have; everything works without keys in dev
npm install
npm run db:migrate && npm run db:seed
npm run dev              # http://localhost:3000, admin at /admin (dev password: softhour-dev)
```
Without `PAYSTACK_SECRET_KEY` checkout uses a demo payment page. Without `CLOUDINARY_*` uploads go to `public/uploads` (dev only).

## Checks
`npm test` · `npm run typecheck` · `npm run build` · `npm run e2e`

## Going live
1. **Turso** (free): create a database, set `DATABASE_URL` and `DATABASE_AUTH_TOKEN`. Migrations run on `vercel-build`.
2. **Admin password**: `npm run admin:hash -- "your password"`, set `ADMIN_PASSWORD_HASH`; set a long random `SESSION_SECRET`.
3. **Cloudinary** (free): set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
4. **Paystack**: set `PAYSTACK_SECRET_KEY` (test first). Webhook URL: `https://<domain>/api/paystack/webhook`. Re-check the docs for the signature header before launch.
5. **Resend** (optional): `RESEND_API_KEY`, `OWNER_EMAIL` for receipts and new-order alerts.
6. Set `NEXT_PUBLIC_SITE_URL`, deploy to Vercel.

## Owner must confirm
Prices, delivery fees (editable in admin), return/delivery policy text on `/policies`, real product photos (seed images are logo crops).
