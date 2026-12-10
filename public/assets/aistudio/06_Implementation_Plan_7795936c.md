# 06 — Implementation Plan for Google AI Studio

## 1. Execution Mode

Google AI Studio will receive all six project documents together with the approved Stitch UI ZIP. Build the complete application in one coordinated pass. **Do not ask the user to execute a series of phase-by-phase prompts.** Use the implementation order below internally, preserve the Stitch UI, and keep Supabase integration ready without creating the Supabase project/database in AI Studio.

## 2. Source of Truth and Pre-Build Checks

1. Read all six project documents before editing code.
2. Inspect the attached Stitch ZIP and extract the HTML, screenshots, and `your_store/DESIGN.md`.
3. Treat the exported UI as the visual source of truth; do not substitute a generic template.
4. Reconcile the exported design tokens with the rendered screens. Preserve the actual exported appearance where `DESIGN.md` prose and HTML values conflict.
5. Map all 31 available screen exports to their exact routes.
6. Add the missing Admin Orders screen at `/admin/orders`, reusing the existing admin layout and components. Do not omit it.
7. Create complete responsive mobile/tablet layouts because separate mobile exports are not in this ZIP. Use existing responsive utilities where available and visually test all breakpoints.
8. Implement the explicit website-order CTA and checkout requirements in `01_PRD.md` and `04_UI_UX_Design_Brief.md` without changing unrelated Stitch layouts.

If a requirement cannot be implemented from supplied information, use a clear configurable placeholder and report it. Do not invent the store's real phone number, address, merchant credentials, brand identity, or courier account.

## 3. Internal Build Order

### A. Project foundation

- Create/complete React + TypeScript + Vite setup.
- Confirm `package.json`, scripts, router, and dependency compatibility.
- Import Stitch HTML as reusable components; preserve semantic hierarchy, imagery, styles, spacing, colors, and interaction appearance.
- Move CDN-based prototype styles/config into the local app build; the production app must not depend on the Tailwind CDN runtime.
- Create shared tokens, storefront shell, admin shell, reusable buttons/forms/cards/tables/badges/dialogs, toast and feedback patterns.
- Keep actual exported visual styles; no unrelated redesign.

### B. Routing and page construction

Implement all 32 routes and screen states from the PRD and App Flow. Make navigation functional and consistent. Build the missing Admin Orders page based on the existing admin shell.

### C. Product catalogue and discovery

- Connect product/category listing, search, filtering, sorting, product detail, variants, images, stock state, reviews, comparison, and wishlist to typed service boundaries.
- Use safe demo data only as a temporary development fallback; do not hard-code demo product values as production business data.
- Add the defined `Shop Now`, `Order Now`, `Add to Cart`, and WhatsApp actions at the correct points.

### D. Cart and dual order channels

- Implement cart persistence and quantity/variant logic.
- `Order Now` must use the website checkout route.
- `Order on WhatsApp` / `Order via WhatsApp` must prepare an accurate pre-filled WhatsApp message.
- Website `Place Order` must submit to a trusted backend service contract, create a real `website_checkout` order, then display the saved order number and pending status.
- Provide `Confirm on WhatsApp` after the website order has been saved.
- Ensure the saved website order remains in Admin Orders even if WhatsApp is not opened.
- Direct WhatsApp conversations must be entered manually by staff until the official WhatsApp API/webhook is implemented.
- Keep the order source visible across Admin Orders, Admin Order Details, and Admin WhatsApp Orders.

### E. Customer features

Implement auth UI, guest checkout, customer profile, addresses, account dashboard, order history/details, wishlist, comparison, and review submission/moderation flow. Enforce ownership in services and RLS-ready code.

### F. Admin application

Implement secure admin route guards and the shared admin shell. Build product/category editors, unified Admin Orders, Admin Order Details, WhatsApp Orders, inventory, customer directory, coupons/promotions, homepage content, reviews, shipping, store/payment settings, analytics, team/roles, and notifications.

Ensure every admin action has validation, success/error feedback, permission checks, and appropriate audit/status history handling.

### G. Supabase-ready service layer

- Create a single Supabase client using `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (or the selected publishable-key variable).
- Use the exact table, column, enum, and function names in `05_Backend_Schema.md`.
- Keep data access in typed services, not scattered across page components.
- Do not create a Supabase project or database inside AI Studio.
- Do not put service-role or provider secrets in browser code.
- Implement trusted function contracts for order creation, tracking, stock updates, and status changes.
- If the actual Supabase backend is not yet connected, use typed mock adapters behind the same interfaces and clearly label them as development-only. Do not represent mock orders as real persisted orders.

### H. External integration boundaries

- WhatsApp initial mode: configured store number + URL-encoded `wa.me` prefilled link. Never claim automatic inbound message syncing.
- Payment initial mode: COD active. Other methods are disabled until a gateway is selected, credentials are installed server-side, webhook verification is implemented, and an end-to-end test succeeds.
- Courier initial mode: allow admin to enter carrier/tracking reference manually. Add API adapter interfaces for future provider setup; do not fabricate successful bookings.
- No AI chatbot/AI Gateway unless separately requested.

### I. Responsive, accessibility, and polish

- Verify 360px, 390px, 768px, 1024px, 1440px.
- Verify Urdu RTL layout and font support, even if English is the launch language.
- Verify focus states, keyboard access, labels, alt text, button targets, contrast, loading/empty/error/success states.
- Verify that mobile sticky purchase actions do not cover page content or browser safe areas.
- Keep promotions honest: no fake countdowns, stock warnings, fabricated reviews, or false popularity labels.

## 4. Required Order UX (Must Not Be Missed)

| Location | Action | Expected result |
|---|---|---|
| Home hero | `Shop Now` | Open/scroll to product catalogue |
| Product card | `Order Now` | Open website checkout with that product selected |
| Product card | Add to Cart | Add item to cart |
| Product details | `Order Now` | Website checkout, not WhatsApp |
| Product details | `Order on WhatsApp` | WhatsApp handoff with product details |
| Cart | `Proceed to Checkout` | Website checkout |
| Cart | `Order via WhatsApp` | WhatsApp order handoff |
| Checkout | `Place Order` | Save a real website order in Supabase/backend; show order number and pending confirmation |
| Saved order success | `Confirm on WhatsApp` | Open pre-filled WhatsApp message containing saved order number and summary |

A WhatsApp redirect alone is not the website order implementation. The website order must be saved first and remain visible in Admin Orders even when the WhatsApp app is not opened.

## 5. Consistent Order Status and Channel Values

Use exactly:

- Sources: `website_checkout`, `whatsapp_handoff`, `manual_whatsapp`.
- Statuses: `pending_confirmation`, `confirmed`, `processing`, `shipped`, `out_for_delivery`, `delivered`, `cancelled`, `returned`.
- WhatsApp confirmation: `pending`, `link_opened`, `customer_message_confirmed`, `store_confirmed`, `not_required`.
- Payment: `pending`, `paid`, `failed`, `refunded`, `partially_refunded`.

Do not mark an order confirmed merely because the customer opened a WhatsApp link. Only an authorised staff action after actual verification can mark the order as store-confirmed.

## 6. Testing Checkpoints

- Route check: every route loads and refreshes without 404.
- UI check: available exports visually match Stitch; new Admin Orders screen matches the shared admin shell.
- Responsive check: all required viewport widths, no overflow or hidden actions.
- Product check: active/inactive, variants, prices, discounts, stock and image states.
- Cart check: quantity changes, deletion, totals, coupon validation, empty state.
- Website order check: valid order persists; invalid/unavailable item is rejected; double-click/refresh does not duplicate; order appears in Admin Orders with `website_checkout` source.
- WhatsApp check: correct configured phone, correctly encoded message, exact product/cart/order details; no false claim of message delivery.
- Admin check: permissions, status transitions, stock updates, audit records, manual WhatsApp order entry.
- Auth/RLS check: customers cannot access other customers' data or admin pages.
- Payment check: COD works as configured; unavailable online methods cannot be selected or falsely marked paid.
- Storage check: upload/read permissions and file limits.
- Build check: `npm run build` succeeds.

## 7. Build and Cloudflare Compatibility

- Build: `npm run build`
- Output: `dist`
- Add `public/_redirects` with `/* /index.html 200` or equivalent Cloudflare SPA fallback.
- Ensure `package-lock.json` exists.
- Remove `bun.lock` and `bun.lockb` if present.
- Root `.npmrc` must contain:

```ini
legacy-peer-deps=true
```

- Document every required environment variable and distinguish public Vite variables from Cloudflare server-side secrets.
- No secrets in frontend bundle, source code, screenshots, or GitHub.
- Cloudflare Workers & Pages is the only hosting target. Do not introduce Vercel.

## 8. Output and Change Report

At completion, provide:
1. Implemented route/screen list and any remaining omissions.
2. Components/features implemented and which are connected to real backend vs development mock adapters.
3. Exact environment-variable list with public/secret classification and where each value is configured.
4. Supabase readiness report: tables/functions expected, auth wiring, RLS dependencies, and anything not yet created.
5. WhatsApp status: `wa.me` link functionality vs official API/webhook (never conflate them).
6. Payment/courier integration status, including anything waiting for merchant credentials.
7. Responsive and visual QA report, including the missing Stitch Admin Orders export and mobile adaptations.
8. Build result and any build warnings/errors.
9. Any unresolved risks or user-supplied details required next.

Do not claim a feature is complete unless its real behaviour has been implemented and tested.
