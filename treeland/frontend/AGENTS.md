<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Treeland UI/UX Design Rules

- **Design Philosophy:** Premium Botanical Editorial + Modern Organic + Minimal Luxury E-commerce (inspired by Aesop, The Sill, and Ferm Living).
- **Color System (use semantic tokens in `globals.css`):**
  - Forest Green `#243D30` (`--primary`) — primary CTAs and brand anchors
  - Sage Green `#526B50` (`--secondary`) — secondary actions and subtle highlights
  - Warm Ivory `#F8F7F2` (`--background`) — main page background
  - Linen `#E9E5D8` (`--muted`, `--color-linen`) — secondary surfaces and editorial bands
  - Terracotta `#B77B50` (`--accent`) — promotional badges sparingly
  - Charcoal `#292D29` (`--foreground`) — primary text
  - Muted Gray `#777B73` (`--muted-foreground`) — secondary text
  - White `#FFFFFF` (`--card`, `--popover`) — elevated cards and surfaces
- **Typography:**
  - `Cormorant Garamond` (`--font-serif`, `font-serif`) for editorial headings and selected promotional statements.
  - `DM Sans` (`--font-sans`, `font-sans`) for body text, buttons, navigation, labels, prices, and forms.
- **Visual & Layout Rules:**
  - Prioritize whitespace, restrained borders, soft shadows, and subtle corner rounding (4–12px).
  - Avoid glassmorphism, neon colors, excessive gradients, excessive drop shadows, and generic dashboard chrome.
  - Respect `prefers-reduced-motion`, maintain mobile-first responsiveness (320px+, no horizontal overflow), and use `next/image` with consistent aspect ratios.
