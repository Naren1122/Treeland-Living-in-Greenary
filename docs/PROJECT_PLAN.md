# Stage-Wise Project Plan (Vertical Slice): Treeland Clone

**Workflow:** **Backend → Type Sync (`openapi-typescript`) → Frontend → Test** per stage (no waiting until the end to see the UI work).  
**Stack:** Django + DRF | Next.js (App Router) + TypeScript + `shadcn/ui`  
**Dev DB & Cache:** Docker Compose (`postgres:16-alpine` + `redis:7-alpine`)  
**Test DB & Cache:** Isolated `test_` PostgreSQL DB + `DummyCache` / `LocMemCache`  
**Hosting (\$0 No-Card):** Vercel + Render + Neon + Upstash + Supabase/Cloudinary + GitHub Actions

---

## Roles & Access Control

- **Guest (unauthenticated):** Browse categories, collections, products, and reviews; manage a guest cart via `X-Cart-Token`.
- **Customer (`is_staff=False`):** Saved addresses, product reviews, wishlist, cart merge on login, checkout, and order history.
- **Admin (`is_staff=True`, `is_superuser=True`):** Full access to Django Admin (`/admin/`) to upload/manage plants, variants, media, categories, coupons, orders, and storefront CMS. Uses Django's built-in `is_staff` / `is_superuser` flags (plus optional Django Groups if limited staff permissions are needed later).

---

## Feature-Wise File Structure

```text
treeland/
├── docker-compose.yml
├── .github/workflows/ci.yml
├── docs/
│   ├── PRD.md
│   └── PROJECT_PLAN.md
│
├── backend/
│   ├── Dockerfile
│   ├── manage.py
│   ├── requirements/ (base.txt, dev.txt, prod.txt)
│   ├── config/
│   │   ├── settings/ (base.py, dev.py, test.py, prod.py)
│   │   ├── urls.py
│   │   └── celery.py
│   └── apps/
│       ├── core/            # Abstract models (TimeStampedModel), mixins, permissions, pagination
│       ├── accounts/        # models.py, admin.py, serializers.py, views.py, urls.py, tests/
│       ├── catalog/         # models.py, admin.py, filters.py, serializers.py, views.py, urls.py, management/commands/seed_treeland.py, tests/
│       ├── cart/            # models.py, admin.py, services.py (merge), serializers.py, views.py, urls.py, tests/
│       ├── promotions/      # models.py, admin.py, services.py, serializers.py, views.py, urls.py, tests/
│       ├── orders/          # models.py, admin.py, services.py (checkout), webhooks.py, serializers.py, views.py, urls.py, tests/
│       ├── storefront/      # models.py (banners, lookbook), admin.py, serializers.py, views.py, urls.py, tests/
│       └── notifications/   # models.py, admin.py, services.py, tasks.py, serializers.py, views.py, urls.py, tests/
│
└── frontend/
    ├── package.json
    ├── next.config.ts
    └── src/
        ├── app/
        │   ├── layout.tsx               # Fonts, QueryProvider, Toaster, Header/Footer
        │   ├── page.tsx                 # Homepage (Storefront feature)
        │   ├── collections/[slug]/      # Catalog grid & AJAX filters
        │   ├── products/[slug]/         # Product detail, swatches, 3D viewer, reviews
        │   ├── checkout/                # Checkout + Stripe Elements
        │   ├── account/                 # Orders, Addresses, Wishlist
        │   └── (auth)/login|register/   # Auth pages
        ├── components/
        │   ├── ui/                      # shadcn/ui primitives (Button, Sheet, Dialog, etc.)
        │   └── layout/                  # Navbar, MegaMenu, Footer, CurrencySwitcher
        ├── features/                    # Feature-wise UI, hooks & API calls
        │   ├── auth/                    # LoginForm, RegisterForm, AddressBook, useAuth.ts
        │   ├── catalog/                 # ProductCard, VariantSwatches, FilterSidebar, ModelViewer3D, ReviewList, useProducts.ts
        │   ├── cart/                    # CartDrawer, CartItemRow, StickyAddToCart, CouponInput, useCart.ts
        │   ├── checkout/                # CheckoutForm, StripePayment, OrderSummary, useCheckout.ts
        │   ├── orders/                  # OrderHistory, OrderDetail, useOrders.ts
        │   ├── storefront/              # HeroCarousel, LookbookSection, BeforeAfterSlider, CountdownTimer
        │   └── notifications/           # BackInStockModal, NewsletterForm
        ├── lib/
        │   ├── api-client.ts            # Fetch wrapper (JWT + X-Cart-Token)
        │   └── store.ts                 # Zustand (cartDrawerOpen, cartToken, currency)
        └── types/
            └── api.d.ts                 # Auto-generated from DRF /api/schema/
```

---

## Stage 0 — Monorepo, Docker, Design System & CI Foundation
**Goal:** Both `backend/` and `frontend/` boot locally with Docker, CI runs green, and the UI design system is ready.

### Backend Setup
1. Initialize `backend/` with `config/settings/` (`base.py`, `dev.py`, `test.py`, `prod.py`), `drf-spectacular`, and `/api/v1/health/`.
2. Create `apps/core/` (`TimeStampedModel`, `UUIDModel`, `StandardPagination`, shared permissions/mixins) to enforce DRY from Day 1.
3. Set up `docker-compose.yml` (`postgres:16-alpine`, `redis:7-alpine`, `backend`).
4. Verify `pytest` runs against a `test_` Postgres DB with `DummyCache`.

### Frontend Setup
1. Initialize `frontend/` (Next.js App Router, TypeScript, Tailwind CSS) + `shadcn/ui` (`Button`, `Sheet`, `Dialog`, `Popover`, `Badge`, `Skeleton`, `Carousel`).
2. Configure botanical theme (`#FAF9F6` bg, `#1E3A2F` forest green, `#6B8E78` sage, `#C86D51` terracotta) + `next/font/google` (`Cormorant Garamond` + `Plus Jakarta Sans`).
3. Set up `lib/api-client.ts`, Zustand store, TanStack Query Provider, and `sonner` Toaster.

### Test & CI Gate
- Add `.github/workflows/ci.yml` (`ruff` + `pytest` for backend; `tsc --noEmit` + `eslint` + `next build` for frontend).
- **DoD:** `docker compose up` + `npm run dev` run cleanly; frontend pings `/api/v1/health/`; CI is green.

---

## Stage 1 — Feature: Auth & Accounts (`accounts` + `features/auth`)
**Goal:** Users can register, log in with JWT, and manage saved addresses end-to-end.

1. **Backend (`apps/accounts/`):** Custom `User` (email login), `Address` model, `admin.py` (`User`, `Address`), `SimpleJWT` login/register/refresh, `AddressViewSet`, and `pytest` API tests.
2. **Type Sync:** Export `/api/schema/` → regenerate `src/types/api.d.ts`.
3. **Frontend (`features/auth/`):** Build `LoginForm`, `RegisterForm`, `AddressBook`, and `/account` shell using `react-hook-form` + `zod`.
4. **Test & Verify:** Run backend `pytest` + manually test register → login → token refresh → add/delete address in the browser.

---

## Stage 2 — Feature: Catalog, Variants & Filtering (`catalog` + `features/catalog`)
**Goal:** Users can browse categories/collections, filter plants with AJAX, switch pot/size swatches, view 3D models, and read/write reviews.

1. **Backend (`apps/catalog/`):**
   - Models: `Category` (mega-menu tree), `Collection` (with `ends_at`), `Product`, `ProductVariant`, `ProductMedia` (images + `.glb`), `Review` (`rating` + `comment`).
   - `admin.py`: Register `Category`, `Collection`, `Product` (with inline `ProductVariant` + `ProductMedia`), and `Review` for merchant plant management in `/admin/`.
   - `ProductViewSet` (`select_related` / `prefetch_related`), `django-filter` FilterSet, `SearchFilter`, `OrderingFilter`, Redis-cached `CategoryTreeView`, and `django-debug-toolbar` in dev.
   - `seed_treeland` management command + `pytest` tests (filtering, N+1 query count, review permissions).
2. **Type Sync:** Regenerate `src/types/api.d.ts`.
3. **Frontend (`features/catalog/` + `components/layout/`):**
   - Header Mega-Menu & Live Search bar.
   - `/collections/[slug]` with `FilterSidebar`, sorting, `ProductCard` (with swatch-to-image switching), and `Skeleton` loaders.
   - `/products/[slug]` with image gallery, `@google/model-viewer` 3D preview, stock badge (`"Only X left"` / `"Pre-order"`), and `ReviewList`.
4. **Test & Verify:** Run `pytest` + verify live filtering, swatch switching, and 3D viewer in the browser.

---

## Stage 3 — Feature: Cart, Coupons & Wishlist (`cart`, `promotions` + `features/cart`)
**Goal:** Guest and logged-in shoppers can use the slide-out cart drawer, apply coupons, save wishlist items, and merge carts on login.

1. **Backend (`apps/cart/`, `apps/promotions/`):**
   - `Cart` (`user` or `session_token` UUID via `X-Cart-Token`), `CartItem`, `WishlistItem`, `Coupon` + `CouponValidationService`, `AdminCouponViewSet`, and `admin.py` (`Cart`, `Coupon`).
   - Login cart-merge service (caps quantities at `variant.stock_qty`).
   - `pytest` tests for guest cart, stock limits, expired/min-spend coupons, and login merge.
2. **Type Sync:** Regenerate `src/types/api.d.ts`.
3. **Frontend (`features/cart/`):**
   - `CartDrawer` (`shadcn/ui Sheet`) with optimistic quantity updates & `CouponInput`.
   - `StickyAddToCart` bar on Product Detail Pages + Wishlist heart toggle on `ProductCard` + `/admin` Promo Coupons manager UI.
4. **Test & Verify:** Run `pytest` + test guest add-to-cart → apply coupon → log in → verify cart items merged in the drawer.

---

## Stage 4 — Feature: Checkout & Orders (`orders` + `features/checkout`, `features/orders`)
**Goal:** Concurrency-safe checkout with Stripe Test Mode (plus Demo COD) and order history.

1. **Backend (`apps/orders/`):**
   - `Order` & `OrderItem` snapshot models + `CouponUsage(coupon, user, order)` (1-use-per-user / first-order enforcement) + `admin.py` (`Order`, `OrderItem`).
   - `CheckoutService` (`transaction.atomic()` + `select_for_update()`), server-side price/discount calculation, atomic coupon `used_count` increment, and Stripe `PaymentIntent`.
   - Verified `/api/v1/webhooks/stripe/` handler (idempotent stock deduction) + Demo COD endpoint.
   - `pytest` tests mocking Stripe webhooks, idempotency, and out-of-stock race conditions.
2. **Type Sync:** Regenerate `src/types/api.d.ts`.
3. **Frontend (`features/checkout/`, `features/orders/`):**
   - `/checkout` page with shipping form, `OrderSummary`, `@stripe/react-stripe-js` Payment Element, and Demo COD toggle.
   - `/account` Order History & Order Detail view.
4. **Test & Verify:** Run `pytest` + test full purchase with Stripe `4242...` test card (`stripe listen --forward-to` locally) → verify stock decrements and order appears in `/account`.

---

## Stage 5 — Feature: Storefront CMS & Notifications (`storefront`, `notifications` + `features/storefront`, `features/notifications`)
**Goal:** Complete Treeland's signature homepage sections and back-in-stock/newsletter alerts.

1. **Backend (`apps/storefront/`, `apps/notifications/`):**
   - `Banner`, `Lookbook`, `LookbookPin`, `BackInStockAlert`, `NewsletterSubscriber`, and `admin.py` for CMS/alert management.
   - Redis-cached `GET /api/v1/storefront/home/` and `/api/v1/currencies/rates/`.
   - Back-in-stock trigger when `stock_qty` goes `0` → `> 0` (Celery locally; QStash/sync fallback on free Render).
   - `pytest` tests for home payload, currency rates, and stock-alert triggers.
2. **Type Sync:** Regenerate `src/types/api.d.ts`.
3. **Frontend (`features/storefront/`, `features/notifications/`):**
   - Homepage (`/`): Hero Carousel (featuring seasonal/flash-sale promo codes), Flash-Sale `CountdownTimer`, `BeforeAfterSlider` (`react-compare-slider`), `LookbookSection` (hotspot `Popover`s), `CurrencySwitcher`.
   - `BackInStockModal` ("Notify Me" on out-of-stock variants) and Footer `NewsletterForm` (delivers `WELCOME10` welcome coupon on signup).
4. **Test & Verify:** Run `pytest` + verify homepage SSR/ISR, lookbook pins, currency switching, and out-of-stock alert submission.

---

## Stage 6 — Polish & \$0 Production Deployment
**Goal:** Harden security, SEO, and deploy live at \$0/month with automated CI/CD.

1. **Hardening:** Backend `Dockerfile` (`gunicorn` + `whitenoise` + non-root user), `django-storages` (Supabase Storage/Cloudinary), Next.js `generateMetadata` SEO, `loading.tsx`, `error.tsx`.
2. **Provision Free Cloud:** **Neon** (Postgres), **Upstash** (Redis), **Supabase Storage / Cloudinary** (Media), **Brevo / Resend** (Email), **Render** (Backend), **Vercel** (Frontend).
3. **CD & Smoke Test:** Add Render deploy webhook to `.github/workflows/ci.yml` on `main` push; run migrations & `seed_treeland` on Neon; verify live checkout & filtering end-to-end.

---

## Scaling & High-Traffic Strategy

### Early Development Stage (Build In Now — Stages 0–6)
- **Query Efficiency:** Enforce `select_related` / `prefetch_related` on all list/detail endpoints, verify with `django_assert_num_queries` and `django-debug-toolbar`, and paginate all collections (`StandardPagination`).
- **Indexes & Concurrency Safety:** Add DB indexes on frequently filtered/ordered fields (`slug`, `is_active`, `category`, `created_at`) and use `transaction.atomic()` + `select_for_update()` for checkout/stock updates.
- **Stateless Backend:** Keep auth stateless (JWT) and store uploaded media in external object storage (Supabase Storage / Cloudinary via `django-storages`) rather than local server disk.
- **Caching & Async Jobs:** Cache hot read-only endpoints in Redis (`catalog:category_tree`, `storefront:home`) and offload emails/notifications to Celery or QStash.
- **Rate Limiting:** Enable DRF throttling (`AnonRateThrottle`, `UserRateThrottle`) on auth and write endpoints to prevent brute-force and traffic-spike abuse.

### Post-Development / Advanced Scaling (Add As Traffic Grows)
- **CDN & Edge Caching:** Put Cloudflare / Vercel Edge in front of Next.js (ISR) and media assets so 80–90% of read traffic never hits Django or PostgreSQL.
- **Horizontal Scaling & Load Balancing:** Run multiple stateless Gunicorn/Django containers behind a Load Balancer with autoscaling.
- **Database Scaling:** Add `PgBouncer` connection pooling, route read traffic to PostgreSQL read replicas, denormalize `min_price` / `avg_rating` onto `Product`, and switch deep feeds from `OFFSET` to `CursorPagination`.
- **Dedicated Search Engine:** Offload `ILIKE` search and faceted filter counts to Meilisearch / Typesense / Elasticsearch for 1M+ SKU catalogs.
- **Observability:** Add Sentry error tracking, slow-query logging, and metrics (Prometheus/Grafana) to identify real bottlenecks before scaling hardware.
