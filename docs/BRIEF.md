# Soft Hour: product brief

## Business
Soft Hour sells thrift sleepwear and loungewear: thrift pyjamas, booty shorts, checkered lounge pants, singlets, long and short pyjama sets. One owner, based at GRA, Sagamu, Ogun State. Selling is moving from offline to online. Promise: *Comfy · Cute · Affordable.*

## Goals
Let customers browse and buy without friction; let one person run the shop alone from a phone; go live quickly and cheaply.

## Customers and decisions
- No customer accounts (they dislike signing up; guest checkout converts better, per Baymard research). Details collected at checkout only.
- Trust matters in Nigerian e-commerce: show contact details, a clear returns policy, real photos, WhatsApp chat, local payment methods. Pay-on-delivery is widely expected; **open question for the owner** (suggest Sagamu/Lagos only).
- Tracking without accounts: order number + phone.

## Customer features
Home (hero with logo, marquee, featured), Shop (category filter, sort), Product page (photo gallery, optional video, size picker, one-of-a-kind and sold-out states, WhatsApp ask, delivery/returns/care accordions, related pieces), Bag drawer, one-page guest Checkout (contact, delivery or pickup, area fee, note, payment), Paystack payment (card, bank transfer, USSD), Confirmation page, Track order, Wishlist (local only), light/dark/system theme, installable PWA.

## Admin features (single owner)
- Sign in (one account).
- Dashboard: new orders, to deliver, sales, live products, attention list.
- Orders: filter by status, detail panel, advance status (Packed → Out for delivery → Delivered), cancel, message customer on WhatsApp, payment badge.
- Products: list, publish/draft toggle, delete, add/edit. **Photos required (≥1, first is cover). Video optional.** Fields: name, description, price, quantity, category, sizes.
- Delivery: fee per area (Ogun, Lagos, other states), pickup, on/off per zone.
- Later: discount codes, customer WhatsApp broadcast list, sales reports.

## Payments
Paystack (works for an individual via its **Starter Business** tier: BVN, a personal bank account in the owner's name, matching ID; lifetime collection limit about ₦8,000,000 at last check). Local fee at last check: 1.5% + ₦100 (₦100 waived under ₦2,500), capped at ₦2,000. **Re-check current terms before launch.** Fallback providers: Monnify (supports starter businesses), Flutterwave. Keep the payment layer behind one small interface so a provider can be swapped.

## Open questions for the owner
Real prices and delivery fees · pay-on-delivery yes/no · returns/exchange window (prototype says 7 days) · photos of real pieces (flat-lay or mirror shots) · delivery time promises · domain name · Paystack account status.

## Prototype notes
The Claude artifact prototype has two screens-sets, storefront and admin, with sample data (prices, orders and sales are made up). Product images are crops of the logo artwork and are low-resolution; replace with real photos. The Paystack window is a mock, not Paystack's UI.

## Research sources (directional)
Baymard checkout research (guest checkout, fewer fields, show total cost early); Paystack support pages (pricing, Starter Business); Nigerian e-commerce trust and pay-on-delivery articles (Businessday, entrepreneurs.ng); Next.js Core Web Vitals guidance.
