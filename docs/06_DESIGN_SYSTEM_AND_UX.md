# 🎨 VibeGrid Frontend — Design System, Tokens, Copy & Mobile UX

This document outlines VibeGrid's semantic design tokens, dual-mode **British Racing Pine Emerald & Brand Gold** theme parity, externalized copy dictionaries, and mobile viewport scroll dynamics.

---

## 1. Design Philosophy & Dual-Mode Token System

VibeGrid's UI is engineered for high-density technical reading with accessible contrast ratios across both Light and Dark modes. Raw `#hex` colors or ad-hoc CSS/SCSS files are strictly prohibited in components—all surfaces consume semantic HSL custom properties defined in [`src/app/globals.css`](file:///home/manakhly/projects/VibeGrid/src/app/globals.css).

### 1.1 Semantic Emerald & Gold Design Tokens
```css
:root {
  --background: 220 20% 94%;
  --foreground: 222 50% 10%;
  --card: 0 0% 100%;
  --primary: 158 80% 30%;        /* British Racing Pine Emerald */
  --primary-foreground: 0 0% 98%;
  --accent: 158 75% 34%;         /* Vibrant Emerald Accent */
  --brand-gold: 44 65% 55%;      /* Signature Brand Gold */
  --muted: 220 14% 92%;
  --muted-foreground: 215 16% 47%;
  --border: 210 15% 87%;
  --ring: 158 80% 30%;
}

.dark {
  --background: 220 15% 6%;      /* Deep Obsidian Surface */
  --foreground: 0 0% 98%;
  --card: 220 14% 10%;           /* Elevated Slate Panel */
  --nav-surface: 220 20% 8%;     /* Sidebar & Top Chrome */
  --primary: 158 83% 38%;        /* Glowing Terminal Emerald (#10b981) */
  --accent: 158 83% 45%;
  --brand-gold: 44 65% 60%;
  --destructive: 0 91% 71%;
  --border: 220 16% 16%;
  --ring: 158 83% 38%;
}
```

---

## 2. Total Copy Externalization (Zero Raw JSX Text)

To eliminate hardcoded user-facing strings across JSX components and Server Actions, all text is externalized into structured JSON dictionaries:

```text
src/
├── content/
│   ├── copy.json             # Global navigation, home/explore headers, filters, auth & trending labels
│   └── seo-keywords.json     # Route & domain SEO keyword clusters
└── data/
    ├── auth.json             # Authentication, OTP verification, password reset alerts
    ├── common.json           # Shared buttons, dialogs, and accessibility labels
    ├── communities.json      # Guild directory, membership states, moderation
    ├── errors.json           # Centralized Server Action & validation error envelopes
    ├── feed.json             # Feed filters, post composer placeholders, reaction tooltips
    ├── messages.json         # Chat viewport labels, typing indicators, empty states
    ├── notifications.json    # Activity notification descriptions
    └── profile.json          # Developer profile headers, stat labels, settings tabs
```

### Usage Example:
```tsx
import copy from "@/content/copy.json";

export function ExploreHeader() {
  return (
    <header>
      <span>{copy.explore.eyebrow}</span>
      <h1>{copy.explore.title}</h1>
      <p>{copy.explore.subtitle}</p>
    </header>
  );
}
```

---

## 3. Mobile Viewport Dynamics & Chrome Consolidation

To maximize reading real estate on mobile viewports (`< 1024px`), VibeGrid implements coordinated directional scroll chrome via [`src/hooks/useScrollDirection.ts`](file:///home/manakhly/projects/VibeGrid/src/hooks/useScrollDirection.ts):

1. **Single-Row 64px Mobile Header (`h-16`):** Consolidates navigation and in-place expanding search (with `autoFocus`, live `/api/search/users` suggestions, and dedicated clear/close `X` control) into one top row.
2. **Directional Scroll Hysteresis & iOS Bounce Shield:**
   - **12px Hysteresis Threshold:** Ignores micro-jitter while scrolling.
   - **60px Top Boundary Lock:** Always keeps top chrome visible near the top of the page.
   - **iOS Overscroll Protection:** Ignores elastic scroll values (`currentScrollY < 0 || currentScrollY > maxScrollY`) so Safari bounce never flickers the header.
3. **Synchronized Sticky Tab Transitions:** Scrolling down translates the top header (`-translate-y-full`) and bottom nav (`translate-y-full`) smoothly (`300ms` cubic-bezier) while shifting `UnifiedTabsBar`, `ProfilePageClient`, and `SettingsPageClient` sticky tabs cleanly from `top-16` to `top-0` with zero layout gap.
