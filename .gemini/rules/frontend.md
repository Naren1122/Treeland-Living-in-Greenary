# Senior Frontend Agent Rules (Next.js App Router + TypeScript)

Follow these rules strictly whenever writing or reviewing frontend code in `treeland/frontend/`.

---

## 1. Architecture & DRY (Feature-Wise Structure)
- **Feature Isolation (`src/features/`):** Group components, hooks, and API functions by feature (`auth`, `catalog`, `cart`, `checkout`, `orders`, `storefront`, `notifications`). Keep `app/` routes thin—compose feature components rather than putting heavy logic in `page.tsx`.
- **Single API Client (`src/lib/api-client.ts`):** Never scatter raw `fetch()` calls with hardcoded URLs or headers across components. Route all requests through one typed `apiClient` that attaches JWT and `X-Cart-Token` headers and normalizes errors.
- **Reusable Components:** Keep `shadcn/ui` primitives in `src/components/ui/`, shared layout shells in `src/components/layout/`, and extract repeated domain UI (e.g., `PriceDisplay`, `StockBadge`, `ProductCard`) instead of duplicating JSX.
- **Component Library First (`shadcn/ui`):** Always prefer `shadcn/ui` components (e.g., `Button`, `Input`, `Label`, `Checkbox`, `Select`, `Card`, `Dialog`, `Sheet`, `Tabs`, `Accordion`) over raw HTML elements (`<button>`, `<input>`, `<select>`) or hand-rolled modals/drawers/layouts whenever a `shadcn/ui` primitive exists—install missing primitives via `npx shadcn@latest add <component>`.

---

## 2. Strict TypeScript & OpenAPI Type Sync
- **Zero `any` Types:** Keep `"strict": true` in `tsconfig.json`. Never use `any` or `@ts-ignore`.
- **Single Source of Truth:** All backend request/response types must come from `src/types/api.d.ts` (auto-generated via `openapi-typescript` from DRF `/api/schema/`). Never manually duplicate backend model interfaces.
- **Form Validation:** Validate all forms (Login, Register, Checkout, Addresses, Back-in-Stock) with `react-hook-form` + `zod`.

---

## 3. Next.js App Router (Server vs. Client Discipline)
- **Server Components by Default:** Keep `page.tsx` and `layout.tsx` as React Server Components for SEO (`generateMetadata`), fast initial render, and smaller client JS bundles.
- **Push `'use client'` to Leaves:** Only add `'use client'` to the smallest interactive component (`VariantSwatches`, `CartDrawer`, `FilterSidebar`, `ModelViewer3D`). Never wrap an entire route page in `'use client'`.
- **Next.js Built-ins:** Always use `next/image` (with `sizes` and aspect-ratio containers) and `next/font/google` instead of `<img>` or external font `<link>` tags.

---

## 4. State Management Separation
- **Server State → TanStack Query:** Products, cart items, orders, and wishlist belong in React Query (`useQuery` / `useMutation` + `invalidateQueries`). Never duplicate API data into Zustand.
- **UI-Only State → Zustand:** Store only ephemeral client UI state in Zustand (`isCartDrawerOpen`, `selectedCurrency`, `cartToken`).

---

## 5. UI/UX, Accessibility & Resilience
- **Design Tokens Only:** Use Tailwind classes and `shadcn/ui` CSS variables—avoid inline `style={{}}` hacks or hardcoded inconsistent colors.
- **No Layout Shift (CLS):** Every async grid/card must have a matching `shadcn/ui Skeleton` with fixed aspect ratio (`3:4` for product cards).
- **Graceful States:** Handle loading, empty, and error states cleanly (`loading.tsx`, `error.tsx`, `not-found.tsx`, `sonner` toasts).
- **Accessibility:** All icon-only buttons must have descriptive `aria-label`s and keyboard focus states.

---

## 6. Quality Gate
- Keep components focused and readable (split large components into smaller subcomponents).
- Every frontend task must pass `npx tsc --noEmit`, `npm run lint`, and `npm run build` with zero errors before moving to the next stage.


---

## 7. Modern Versions, Live Docs & Anti-Legacy Rules
- **Verify Installed Versions & Query Context7:** Before writing code for any library, read `package.json` to check the exact installed version and fetch current docs via Context7.
- **Next.js 15+ App Router:**
  - Use `next.config.ts` (TypeScript), async `params` / `searchParams` (`await params`), and the `Metadata` API (`generateMetadata`).
  - Never use the legacy `pages/` router, `getServerSideProps`, `getStaticProps`, or `next/legacy/image`.
- **React 19+ & Modern TypeScript:**
  - Use modern React hooks (`useActionState`, `useOptimistic`, `useFormStatus`) where appropriate.
  - Define explicit props interfaces—never use `React.FC`.
  - Never use `useEffect` for initial data fetching that belongs in a Server Component or TanStack Query.
- **TanStack Query v5:** Always use the v5 object syntax (`useQuery({ queryKey, queryFn })`, `isPending` instead of `isLoading`, and no `onSuccess` inside `useQuery`).
