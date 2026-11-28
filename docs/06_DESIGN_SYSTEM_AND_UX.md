# VibeGrid Frontend — Design System & Copy Architecture

This document outlines VibeGrid's design tokens, typography, dual-mode theme parity, and centralized copy dictionary structure.

---

## 1. Design Philosophy & Token System

VibeGrid's UI is designed specifically for technical workflows: high-density information layouts, accessible contrast ratios, and distraction-free dark mode styling.

### 1.1 Semantic Design Tokens
Raw hex codes are strictly prohibited in components. All colors consume semantic CSS custom properties defined in `src/app/globals.css`:

```css
:root {
  --background: 0 0% 100%;
  --foreground: 222.2 84% 4.9%;
  --primary: 221.2 83.2% 53.3%;
  --primary-foreground: 210 40% 98%;
  --muted: 210 40% 96.1%;
  --muted-foreground: 215.4 16.3% 46.9%;
  --border: 214.3 31.8% 91.4%;
}

.dark {
  --background: 222.2 84% 4.9%;
  --foreground: 210 40% 98%;
  --primary: 217.2 91.2% 59.8%;
  --primary-foreground: 222.2 47.4% 11.2%;
  --muted: 217.2 32.6% 17.5%;
  --muted-foreground: 215 20.2% 65.1%;
  --border: 217.2 32.6% 17.5%;
}
```

---

## 2. Centralized Copy Dictionaries (Millensys Pattern)

To eliminate hardcoded user-facing strings and prepare the platform for global internationalization, all UI text is externalized into domain-scoped JSON dictionaries under `src/data/`:

```text
src/data/
├── auth.json           # Authentication, password recovery, session alerts
├── common.json         # Navigation labels, search placeholders, global buttons
├── communities.json    # Guild directory, membership states, moderation
├── feed.json           # Feed filters, post composer placeholders, reaction tooltips
├── messages.json       # Chat viewport labels, typing indicators, empty states
├── notifications.json  # Activity notification descriptions
└── profile.json        # User profile headers, stat labels, settings tabs
```

### 2.1 Usage in Components
Components import copy dictionaries directly:

```tsx
import feedCopy from "@/data/feed.json";

export function PostComposer() {
  const copy = feedCopy.en;

  return (
    <textarea 
      placeholder={copy.placeholders.writePost}
      aria-label={copy.labels.postEditor}
    />
  );
}
```
