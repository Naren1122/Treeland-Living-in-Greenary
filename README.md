<div align="center">
  <img src="./treeland%20logo.webp" alt="Treeland Logo" width="120" />

  <h1>Treeland — Living in Greenery</h1>

  <p>
    A full-stack botanical e-commerce platform built with <strong>Django REST Framework</strong> and <strong>Next.js (App Router)</strong>, featuring an editorial storefront, interactive 3D plant viewer, multi-currency pricing, guest-to-user cart merging, coupons, restock alerts, and an integrated admin dashboard.
  </p>

  <p>
    <a href="https://treeland-frontend.vercel.app/">
      <img src="https://img.shields.io/badge/Live%20Demo-treeland--frontend.vercel.app-1E3A2F?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" />
    </a>
    <a href="https://github.com/Naren1122/Treeland-Living-in-Greenary">
      <img src="https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub Repo" />
    </a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Django-5.1-092E20?style=flat-square&logo=django&logoColor=white" alt="Django 5.1" />
    <img src="https://img.shields.io/badge/DRF-REST%20API-A30000?style=flat-square" alt="DRF" />
    <img src="https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL 16" />
    <img src="https://img.shields.io/badge/Redis-7-DC382D?style=flat-square&logo=redis&logoColor=white" alt="Redis 7" />
    <img src="https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  </p>
</div>

---

## Live Demo

**Frontend:** [https://treeland-frontend.vercel.app/](https://treeland-frontend.vercel.app/)

---

## Overview

**Treeland** is a modern, full-stack e-commerce web application designed for browsing and purchasing plants, planters, and greenery essentials. It pairs a high-performance, botanical-themed **Next.js** storefront with a modular, OpenAPI-documented **Django REST Framework** backend.

### Key Highlights

- **Editorial Storefront:** Hero carousel, promotional banner popups with countdown timers, shoppable lookbook sections with interactive pins, and a before/after transformation slider.
- **Catalog & Discovery:** Hierarchical category tree, curated collections, multi-faceted filtering (`django-filter`), sorting, stock badges, variant swatches, and customer reviews.
- **Interactive 3D Viewer:** Built-in product 3D inspection powered by `@google/model-viewer`.
- **Smart Cart & Wishlist:** Persistent guest carts via `X-Cart-Token`, automatic guest-to-authenticated cart merge on login, slide-over cart drawer, and wishlist toggling.
- **Promotions & Checkout:** Live coupon code preview and application, saved shipping addresses, and streamlined checkout with order history tracking.
- **Multi-Currency Support:** Dynamic currency switcher backed by the `/api/v1/currencies/rates/` endpoint.
- **Notifications & Growth:** Back-in-stock subscriptions, in-app restock alert center with read tracking, and newsletter subscriptions.
- **Authentication & Roles:** JWT authentication (`SimpleJWT` with access/refresh tokens) supporting Guest, Customer, and Admin (`is_staff` / `is_superuser`) workflows.
- **Admin Management:** Custom storefront admin dashboard (`/admin`) plus full Django Admin (`/admin/`) for managing products, orders, coupons, banners, and lookbooks.
- **End-to-End Type Safety:** Auto-generated TypeScript API definitions (`src/types/api.d.ts`) synced directly from the DRF OpenAPI schema (`drf-spectacular` + `openapi-typescript`).

---

## Tech Stack

### Backend
| Layer | Technology |
| :--- | :--- |
| Framework | Django 5.1+, Django REST Framework |
| Authentication | `djangorestframework-simplejwt` (JWT) |
| API Docs | `drf-spectacular` (OpenAPI 3 + Swagger UI) |
| Database | PostgreSQL 16 (`psycopg`, `dj-database-url`) |
| Cache & Queue | Redis 7 (`django-redis`, Celery) |
| Filtering & CORS | `django-filter`, `django-cors-headers` |
| Media & Static | Cloudinary (`django-cloudinary-storage`), WhiteNoise |
| Production Server | Gunicorn |
| Quality & Testing | `pytest`, `pytest-django`, `ruff` |

### Frontend
| Layer | Technology |
| :--- | :--- |
| Framework | Next.js 16 (App Router), React 19, TypeScript 5 |
| Styling & UI | Tailwind CSS 4, `shadcn/ui` (`@base-ui/react`), Lucide React |
| State & Data Fetching | TanStack Query v5, Zustand v5 |
| Forms & Validation | React Hook Form, Zod v4 |
| Animations & Media | Framer Motion, Embla Carousel, `@google/model-viewer` |
| Notifications | Sonner |
| API Type Sync | `openapi-typescript` |

### Infrastructure & Deployment
- **Local Development:** Docker Compose (`postgres:16-alpine`, `redis:7-alpine`, `backend`)
- **Production Hosting:** Vercel (Frontend), Render (Backend), Neon (PostgreSQL), Upstash (Redis), Cloudinary (Media)

---

## Project Structure

```text
treeland/
├── docker-compose.yml            # Local PostgreSQL 16, Redis 7, and Django backend
├── docs/                         # Project planning & architecture docs
├── backend/
│   ├── config/
│   │   ├── settings/             # Split settings (base, dev, test, prod)
│   │   └── urls.py               # Root URL & Swagger/OpenAPI routing
│   ├── apps/
│   │   ├── core/                 # Shared base models, mixins, permissions, health check
│   │   ├── accounts/             # Custom user auth (JWT), profile & saved addresses
│   │   ├── catalog/              # Categories, collections, products, reviews, seed command
│   │   ├── cart/                 # Guest/user cart, cart merge service, wishlist
│   │   ├── promotions/           # Coupons & discount preview/application
│   │   ├── orders/               # Checkout workflow & order management
│   │   ├── storefront/           # Banners, lookbooks, pins & currency rates
│   │   └── notifications/        # Back-in-stock alerts & newsletter subscriptions
│   ├── .env.example
│   ├── Dockerfile
│   ├── manage.py
│   └── requirements.txt
└── frontend/
    └── src/
        ├── app/
        │   ├── page.tsx                  # Storefront homepage
        │   ├── collections/[slug]/       # Filterable collection catalog
        │   ├── products/[slug]/          # Product detail, swatches, 3D viewer & reviews
        │   ├── checkout/                 # Checkout flow
        │   ├── account/                  # Orders, addresses & wishlist
        │   ├── admin/                    # Storefront admin dashboard
        │   └── (auth)/                   # Login & registration pages
        ├── components/                   # Reusable UI primitives & layout components
        ├── features/                     # Feature-sliced UI, hooks & types
        │   ├── accounts/
        │   ├── admin/
        │   ├── cart/
        │   ├── catalog/
        │   ├── checkout/
        │   ├── notifications/
        │   ├── orders/
        │   └── storefront/
        ├── lib/                          # API client, Zustand store & utility hooks
        └── types/api.d.ts                # OpenAPI-generated TypeScript types
```

---

## API Overview

Interactive Swagger documentation is available locally at **`http://localhost:8000/api/docs/`** (raw schema at `/api/schema/`).

| Domain | Base Endpoints |
| :--- | :--- |
| **Health** | `GET /api/v1/health/` |
| **Auth & Accounts** | `POST /api/v1/auth/register/`, `POST /api/v1/auth/login/`, `POST /api/v1/auth/refresh/`, `GET /api/v1/auth/me/`, `/api/v1/accounts/addresses/` |
| **Catalog** | `GET /api/v1/categories/tree/`, `/api/v1/collections/`, `/api/v1/products/`, `/api/v1/products/<slug>/reviews/` |
| **Cart & Wishlist** | `GET /api/v1/cart/`, `POST /api/v1/cart/items/`, `POST /api/v1/cart/coupon/`, `POST /api/v1/cart/merge/`, `/api/v1/wishlist/` |
| **Promotions** | `POST /api/v1/promotions/preview/`, `/api/v1/admin/coupons/` |
| **Orders & Checkout** | `POST /api/v1/checkout/`, `/api/v1/orders/`, `/api/v1/admin/orders/` |
| **Storefront** | `GET /api/v1/storefront/home/`, `GET /api/v1/currencies/rates/`, `/api/v1/storefront/admin/*` |
| **Notifications** | `POST /api/v1/notifications/back-in-stock/`, `POST /api/v1/notifications/newsletter/`, `/api/v1/notifications/my-alerts/` |

---

## Getting Started

### Prerequisites

- **Docker & Docker Compose** (recommended for backend services)
- **Node.js 20+** and **npm**
- **Python 3.12+** (if running the backend outside Docker)

### 1. Clone the Repository

```bash
git clone https://github.com/Naren1122/Treeland-Living-in-Greenary.git
cd Treeland-Living-in-Greenary
```

### 2. Backend Setup (Docker Compose)

Start PostgreSQL, Redis, and the Django API server:

```bash
docker compose up --build -d
```

Run migrations, seed sample botanical catalog data, and optionally create an admin user:

```bash
docker compose exec backend python manage.py migrate
docker compose exec backend python manage.py seed_treeland
docker compose exec backend python manage.py createsuperuser
```

The backend API will be running at:
- API Base: `http://localhost:8000/api/v1/`
- Swagger UI: `http://localhost:8000/api/docs/`
- Django Admin: `http://localhost:8000/admin/`

> **Running without Docker?** Create a virtual environment in `backend/`, install `pip install -r requirements.txt`, configure your `.env` from `backend/.env.example`, and run `python manage.py migrate && python manage.py runserver`.

### 3. Frontend Setup

In a new terminal:

```bash
cd frontend
npm install
```

Create a `frontend/.env.local` file pointing to your backend API (adjust the variable name if your environment uses a custom base URL):

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Environment Variables

See [`backend/.env.example`](./backend/.env.example) for production configuration:

| Variable | Description |
| :--- | :--- |
| `DJANGO_SETTINGS_MODULE` | `config.settings.dev` (local) or `config.settings.prod` (production) |
| `DJANGO_SECRET_KEY` | Strong secret key for Django |
| `ALLOWED_HOSTS` | Comma-separated allowed hostnames |
| `CORS_ALLOWED_ORIGINS` | Allowed frontend origins (e.g., `https://treeland-frontend.vercel.app`) |
| `CSRF_TRUSTED_ORIGINS` | Trusted origins for CSRF protection |
| `DATABASE_URL` | PostgreSQL connection string (e.g., Neon) |
| `REDIS_URL` | Redis connection string (e.g., Upstash) |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name for media uploads |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

---

## Testing & Code Quality

### Backend
```bash
# Run test suite
docker compose exec backend pytest

# Lint with Ruff
docker compose exec backend ruff check .
```

### Frontend
```bash
cd frontend

# Type-check & lint
npx tsc --noEmit
npm run lint

# Production build
npm run build
```

---

## Design Aesthetic

Treeland uses a calm, editorial botanical palette paired with expressive typography:

- **Background:** Warm Alabaster (`#FAF9F6`)
- **Primary:** Deep Forest Green (`#1E3A2F`)
- **Accent / Secondary:** Sage Green (`#6B8E78`)
- **Highlight:** Terracotta (`#C86D51`)
- **Typography:** *Cormorant Garamond* (display headings) & *Plus Jakarta Sans* (body UI)

---

## Author

**Naren Maharjan**  
- Live Demo: [https://treeland-frontend.vercel.app/](https://treeland-frontend.vercel.app/)
- GitHub: [@Naren1122](https://github.com/Naren1122)

---

<div align="center">
  <sub>Built with care for greenery lovers.</sub>
</div>
