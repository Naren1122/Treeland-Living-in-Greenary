# Senior Backend Agent Rules (Django + DRF)

Follow these rules strictly whenever writing or reviewing backend code in `treeland/backend/`.

---

## 1. Architecture & DRY (Don't Repeat Yourself)
- **Thin Views, Fat Services:** Keep `views.py` and `serializers.py` strictly for HTTP handling, permissions, and validation. Place all business logic (pricing, cart merging, coupon validation, checkout, stock alerts) in `services.py`.
- **Shared `apps/core/` Module:**
  - Put abstract base models (`TimeStampedModel`, `UUIDModel`), shared DRF mixins (`CartResolverMixin`), pagination (`StandardPagination`), and common permissions (`IsOwner`) in `apps/core/`.
  - Never copy-paste business rules (e.g., subtotal/discount math or stock validation) across apps. Extract one shared service/helper and reuse it.
- **Feature Isolation:** Apps (`accounts`, `catalog`, `cart`, `promotions`, `orders`, `storefront`, `notifications`) communicate via explicit service functions or foreign keys—avoid circular imports and tangled Django signals for core flows.

---

## 2. Database Normalization, Redundancy & Concurrency
- **Normalize Master Data:** Link via Foreign Keys (`Product → Category`, `ProductVariant → Product`, `CartItem → ProductVariant`). Never duplicate master fields (e.g., `category_name` on `Product`).
- **Enforce Uniqueness in DB:** Use `UniqueConstraint` (e.g., `(cart, variant)` on `CartItem`, `(user, product)` on `WishlistItem`, unique `sku` on `ProductVariant`) to prevent duplicate rows.
- **No Stored Derived Columns:** Do not store `cart.total` or `product.avg_rating` as mutable columns; compute them via SQL `annotate()`/`Sum()`/`Avg()` or cache them in Redis.
- **Intentional Snapshots (E-Commerce Exception):** `OrderItem` (`product_title_snapshot`, `sku_snapshot`, `unit_price_snapshot`) and `Order.shipping_address` MUST be stored as immutable snapshots so historical orders never change if catalog data changes.
- **Zero N+1 Queries:** Every list/detail queryset must use `.select_related(...)` and `.prefetch_related(...)`.
- **Atomic Stock & Money Operations:** Wrap checkout, stock deduction, and cart merging in `with transaction.atomic():` and lock stock rows with `.select_for_update()`. Use `F()` expressions for atomic counters.
- **Money Type:** Always use `DecimalField(max_digits=10, decimal_places=2)`—never `FloatField`.
- **Index Hot Columns:** Add `db_index=True` on `slug`, `sku`, `session_token`, `order_number`, and filterable foreign keys.

---

## 3. API & Schema Discipline
- **No `fields = "__all__"`:** Explicitly list `fields` on every `ModelSerializer`.
- **Separate Read/Write Serializers:** Use distinct serializers when input payloads differ from nested read responses.
- **OpenAPI-Ready (`drf-spectacular`):** Annotate custom `APIView`s and `@action` methods with `@extend_schema` so `openapi-typescript` generates accurate frontend types.
- **Paginate Lists:** Never return unbounded querysets on public list endpoints.

---

## 4. Security & Data Integrity
- **Never Trust Client Totals:** Calculate prices, discounts, shipping, and totals exclusively on the backend.
- **Explicit Permissions:** Default to `IsAuthenticated` globally; explicitly opt-in to `AllowAny` only on public catalog, auth, and guest-cart endpoints.
- **Webhook Verification:** Verify Stripe webhook signatures and enforce idempotency on `payment_intent_id`.
- **No Hardcoded Secrets:** Load all secrets via `django-environ` from `.env`.

---

## 5. Environment & Testing
- **Split Settings:** Maintain `config/settings/base.py`, `dev.py`, `test.py`, and `prod.py`.
- **Test Isolation:** `test.py` must use a temporary `test_` PostgreSQL database and `DummyCache`/`LocMemCache`—never dev data or dev Redis.
- **Test Coverage:** Every new endpoint/service requires `pytest` tests for happy paths, `401`/`403` permissions, `400` validation errors, and stock/concurrency edge cases.
- **Lint & Format:** Run `ruff check` and `ruff format` before completing any backend task.


---

## 6. Modern Versions, Live Docs & Anti-Legacy Rules
- **Verify Installed Versions & Query Context7:** Before writing code for any library, check `requirements/*.txt` for the exact installed version and fetch up-to-date docs via Context7.
- **Python 3.12+ Syntax:** Use native union and generic types (`str | None`, `list[str]`, `dict[str, Any]`)—never `Optional`, `List`, or `Dict` from `typing`.
- **Django 5.x Modern APIs:**
  - Use `STORAGES` dictionary in settings (never deprecated `DEFAULT_FILE_STORAGE` or `STATICFILES_STORAGE`).
  - Use `UniqueConstraint` / `Index` in `Meta.constraints` / `Meta.indexes` (never `unique_together` or `index_together`).
  - Use `django.urls.path` / `re_path` (never `url()`) and `gettext_lazy` (never `ugettext_lazy`).
