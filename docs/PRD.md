# Product Requirements Document (PRD): Treeland Storefront Clone

**Project:** Treeland — Plants & Gardening E-Commerce Platform  
**Reference:** `https://treeland-demo.myshopify.com/`  
**Version:** 1.0  
**Status:** Ready for Development  

---

## 1. Executive Summary

Treeland is a modern, full-stack e-commerce web application for plants, pots, gardening tools, and eco-friendly home decor. It replicates the editorial aesthetic and conversion-focused UX of the Treeland Shopify OS 2.0 theme using a decoupled architecture:

- **Backend:** Python, Django, Django REST Framework (DRF), PostgreSQL, Redis
- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, `shadcn/ui`
- **Deployment (\$0 Production Tier):** Vercel (Frontend), Render (Backend), Neon (PostgreSQL), Upstash (Redis), Supabase Storage / Cloudinary (Media & 3D `.glb`), GitHub Actions (CI/CD)

---

## 2. Goals & Success Criteria

1. **Feature Parity with Core Treeland UX:** Mega-menu navigation, variant swatches (size/pot color), 3D/AR plant preview, AJAX filtering, slide-out cart drawer, lookbook shop-the-look hotspots, before/after showcase, pre-orders, back-in-stock alerts, and countdown promotions.
2. **Production-Grade Engineering:**
   - Zero overselling via atomic database row-locking (`select_for_update()`).
   - Server-side price, discount, and total calculation (never trust client totals).
   - End-to-end type safety via OpenAPI (`drf-spectacular`) → TypeScript (`openapi-typescript`).
   - Automated CI pipeline (linting, unit/integration tests, type checking, build verification).
3. **Zero-Cost Infrastructure:** Runs locally via Docker Compose and deploys 100% free with no credit-card-gated subscriptions.

---

## 3. Target Users & Personas

| Persona | Needs & Actions |
| :--- | :--- |
| **Guest Shopper** | Browse collections, filter by plant care/light/pet-friendliness, preview 3D models, add items to slide-out cart drawer, subscribe to back-in-stock alerts, complete guest checkout. |
| **Registered Customer** | Persist cart across devices (automatic guest-to-user cart merge on login), manage saved addresses, manage wishlist, view order history, submit verified product reviews. |
| **Store Admin** | Manage categories, collections, products, variants, stock levels, lookbooks, coupons, and order fulfillment via Django Admin. |

---

## 4. Functional Requirements

### 4.1 Storefront & CMS (`storefront`)
- **Homepage Sections:** Hero carousel banners, featured collections, flash-sale countdown banner, before/after garden comparison slider, lookbook ("Shop the Look") interactive image pins, trust badges.
- **Navigation:** Hierarchical category tree powering the desktop mega-menu and mobile drawer.
- **Multi-Currency Display:** Currency switcher (e.g., USD, EUR, GBP) converting display prices using cached exchange rates (orders settle in base currency).

### 4.2 Catalog, Variants & Discovery (`catalog`)
- **Products & Variants:** Each `Product` supports multiple `ProductVariant` records (e.g., Size: Small/Medium/Large, Pot Color: Terracotta/Charcoal/Cream) with independent SKUs, prices, `compare_at_price`, and `stock_qty`.
- **Plant Metadata:** `care_level` (Easy/Moderate/Expert), `light_requirement` (Low/Indirect/Bright), `pet_friendly` (boolean).
- **Rich Media:** Multiple images per product, optional variant-linked images (clicking a swatch swaps the image), and 3D `.glb`/`.usdz` model URLs for interactive 3D/AR viewing.
- **Stock & Pre-Order States:**
  - In stock (`stock_qty > low_stock_threshold`)
  - Low stock counter (`"Only X left!"`)
  - Out of stock (`stock_qty == 0`) → triggers "Notify Me" back-in-stock form
  - Pre-order (`is_preorder == True` with `preorder_release_date`)
- **AJAX Filtering & Search:** Filter by category, collection, price range, availability, care level, light, pet-friendly; sort by price, newest, or popularity; live search.
- **Reviews:** Authenticated users can post 1–5 star ratings and comments; marked `is_verified_purchase` if they bought the product.

### 4.3 Cart & Wishlist (`cart`)
- **Slide-Out Cart Drawer:** Accessible from any page without full-page reload.
- **Guest Cart Persistence:** Uses an `X-Cart-Token` UUID stored in client cookie/`localStorage`.
- **Cart Merge on Login:** Logging in automatically merges guest `CartItem`s into the user's account cart (capping quantities at available stock).
- **Sticky Add-to-Cart Bar:** Appears on Product Detail Pages when scrolling past the main buy button.
- **Wishlist:** Save/remove favorite products for authenticated users.

### 4.4 Promotions (`promotions`)
- **Coupons:** Percentage or fixed-amount discount codes with `min_order_amount`, `valid_from`/`valid_until`, `max_uses`, and `is_active`.
- **Flash-Sale Collections:** Collections with an `ends_at` timestamp rendered as live countdown timers on the frontend.

### 4.5 Checkout & Orders (`orders`)
- **Server-Side Validation:** Re-validates stock, variant prices, and coupon eligibility at checkout.
- **Snapshots:** `Order` and `OrderItem` store immutable snapshots of shipping address, product/variant title, SKU, and unit price.
- **Payments:**
  - **Stripe Test Mode** (`PaymentIntent` + verified Webhook as source of truth for marking `Order` as `paid` and deducting stock).
  - **Demo / Cash on Delivery** option for frictionless portfolio testing.
- **Order Lifecycle:** `pending` → `paid` → `processing` → `shipped` → `delivered` (or `cancelled` / `refunded`).

### 4.6 Notifications (`notifications`)
- **Back-in-Stock Alerts:** Users submit email for an out-of-stock variant; triggered automatically when `stock_qty` transitions from `0` to `> 0`.
- **Newsletter:** Footer email subscription.

---

## 5. Non-Functional Requirements

- **Performance:** Homepage and collection pages served via Next.js SSR/ISR; DRF endpoints use `select_related`/`prefetch_related` (no N+1 queries) and Redis caching on `/storefront/home/` and `/categories/tree/`.
- **Concurrency & Data Integrity:** Checkout stock deduction wrapped in `transaction.atomic()` with `select_for_update()`.
- **Security:** JWT authentication, CORS restricted to frontend origin, environment-based secrets (`django-environ`), Stripe webhook signature verification, non-root Docker user.
- **Testing:**
  - Local dev uses PostgreSQL + Redis (Docker).
  - Automated tests run against an isolated `test_` PostgreSQL database with `DummyCache`/`LocMemCache`.

---

## 6. High-Level API Contract (`/api/v1/`)

- `POST /auth/register/`, `POST /auth/login/`, `POST /auth/refresh/`, `GET/POST /auth/addresses/`
- `GET /categories/tree/`, `GET /collections/{slug}/`, `GET /products/`, `GET /products/{slug}/`, `POST /products/{slug}/reviews/`
- `GET /cart/`, `POST /cart/items/`, `PATCH/DELETE /cart/items/{id}/`, `POST /cart/apply-coupon/`
- `GET/POST/DELETE /wishlist/`
- `POST /checkout/create-intent/`, `POST /webhooks/stripe/`, `GET /orders/`, `GET /orders/{order_number}/`
- `GET /storefront/home/`, `GET /storefront/lookbooks/`, `GET /currencies/rates/`
- `POST /notifications/back-in-stock/`, `POST /notifications/newsletter/`
- `GET /api/schema/` & `GET /api/docs/` (OpenAPI 3.0 / Swagger)
