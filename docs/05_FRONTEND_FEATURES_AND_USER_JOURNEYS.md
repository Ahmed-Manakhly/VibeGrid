# VibeGrid Seeding Engine & Database Operations Manual

A complete guide to the HTTP seeding engine, the 8 user evaluation personas, port resets, and targeted bot wiping vs nuclear disaster recovery.

---

## 1. Pre-Bootstrapped Platform Credentials

These accounts are pre-verified (`isEmailVerified: true`) in MongoDB and available immediately upon bootstrapping or seeding:

| Role | Email | Password | Purpose |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@vibegrid.manakhly.tech` | `V1b3Gr1d_Adm!n2026` | Platform administration, taxonomy management |
| **Developer / Super Admin** | `dev@vibegrid.manakhly.tech` | `V1b3Gr1d_D3v!2026` | Full administrative privileges, root debugging |
| **Email Register Test** | `manakhly.tech@gmail.com` | `A@0141410190a` | Manual UI registration & OTP verification |
| **OAuth Test Account** | `aelmnakhly@gmail.com` | *Social Login* | Google / GitHub OAuth workflow verification |

---

## 2. Port Management & Emergency Port Resets

When switching between native development and Docker composition, conflicting background processes on microservice ports can be inspected and cleared:

### 2.1 View Active Port Listeners
```bash
lsof -i :3000,8000,8001,8002,8003,8004,8005
```

### 2.2 Kill Specific Service Ports via `fuser`
```bash
# Kill Auth Service (:8001)
fuser -k 8001/tcp

# Kill Media Service (:8002)
fuser -k 8002/tcp

# Kill Next.js BFF (:3000)
fuser -k 3000/tcp

# Kill ALL VibeGrid microservice + BFF ports in a single command:
fuser -k 3000/tcp 8000/tcp 8001/tcp 8002/tcp 8003/tcp 8004/tcp 8005/tcp

# Alternative via lsof + kill -9
kill -9 $(lsof -t -i:3000,8000,8001,8002,8003,8004,8005)
```

---

## 3. Microservice Dev & Monorepo Commands (`~/projects/VibeGrid_Services`)

### 3.1 Workspace Monorepo Shortcuts
```bash
# Install workspace dependencies
pnpm install

# Recursive build and typecheck across all packages
pnpm -r build
pnpm -r typecheck

# Run test suites (158 passing tests across 32 suites)
pnpm -r test
```

### 3.2 Running Microservices (Native vs Docker)

#### Option A: Run Datastores in Docker & Microservices Natively
```bash
cd ~/projects/VibeGrid_Services

# 1. Start MongoDB, Redis, RabbitMQ, and MinIO in Docker
bash infrastructure/start-db-only.dev.sh

# 2. Run all 5 microservices in parallel simultaneously from root:
npm run dev:all
# (Runs: npx pnpm --parallel --filter "./services/*" dev)

# OR run individual services independently:
npm run dev:auth          # Auth Service (:8001)
npm run dev:media         # Media Service (:8002)
npm run dev:realtime      # Realtime Service (:8005)
npm run dev:onboarding    # Onboarding Worker (:8004)
npm run dev:email         # Email Worker (:8003)
```

#### Option B: Run ALL Microservices in Docker with API Gateway (Recommended)
```bash
cd ~/projects/VibeGrid_Services
bash infrastructure/deploy.dev.sh
```

---

## 4. Next.js BFF Commands (`~/projects/VibeGrid`)

```bash
cd ~/projects/VibeGrid

# Generate Prisma Client & Run Dev Server
npx prisma generate
npm run dev:fast

# Run tests
npm test

# Production Docker Run
bash ./deploy.sh
```

---

## 5. The HTTP Seeding Engine & 8 Bot Personas

The seeding system (`~/projects/VibeGrid/seeding_scripts/`) operates as a **100% standalone HTTP seeding engine**:
1. **Zero Direct DB Access in Forward Bots**: All bots interact strictly through public `/api/*` endpoints, guaranteeing local and remote VPS consistency.
2. **Consumable 2-File Queue**:
   - `data_reference.json`: Immutable ground truth.
   - `data_input.json`: Working queue that pops records on success.
   - `session_state.json`: Persists dynamic JWTs, user IDs, and post IDs across flows.

### 5.1 Orchestration Commands
```bash
# Seed all standard flows (01 -> 06 -> 02 -> 03 -> 04 -> 05 -> 07)
node seeding_scripts/run_all.js

# Seed ALL flows including Flow 00 Taxonomy
node seeding_scripts/run_all.js all

# Seed remote production VPS
node seeding_scripts/run_all.js prod all
```

### 5.2 Flow Summary & Verification Checklist

| Flow ID | Domain | Entities Generated | UI Verification Route |
| :--- | :--- | :--- | :--- |
| **Flow 00** | **Taxonomy** | 15 Categories & 12 Vibes | Category filter pills on `/` and `/explore` |
| **Flow 01** | **Auth & Profiles** | 8 Personas with MinIO avatars | User profile pages (`/profile/[username]`) |
| **Flow 06** | **Communities** | 5 Developer Guilds (Auto-enrolls all 8 personas) | `/communities` shows 5 guilds with "Joined" status |
| **Flow 02** | **Posts & Media** | 34 Posts (23 images, 4 polls, 3 Q&A, 4 code snippets) | Global feed (`/`) renders media, polls, & snippets |
| **Flow 03** | **Social Graph** | 21 Follow relations across personas | Profile follower/following counts & Following feed |
| **Flow 04** | **Engagement** | 40 Likes, 7 Threads, 13 Poll Votes, 4 Re-Grids | Like counters, poll vote %, nested comment trees |
| **Flow 05** | **Bookmarks & Alerts**| 14 Bookmarks, activity notification delivery | `/bookmarks` and `/notifications` delivery cards |
| **Flow 07** | **Direct Messaging** | 3 multi-turn 1:1 chat conversation channels | `/messages` active chat channels & bubble history |

---

## 6. Targeted Bot Resets vs Nuclear Disaster Recovery

| Reset Level | Command | Scope & Effect |
| :--- | :--- | :--- |
| **Targeted Bot Reset** (Local) | `node seeding_scripts/reset_all.js` | Deletes **only** bot records (`@vibegrid.manakhly.tech`). Preserves real manual accounts and UI posts. Refills `data_input.json`. |
| **Targeted Bot Reset** (Remote VPS) | `bash seeding_scripts/remote_reset_all.sh --confirm` | Executes reset via SSH in container workspace without touching real user accounts. |
| **Nuclear Wiper** (Local) | `node seeding_scripts/raw_db_wipers/wipe_postgres_redis.js --confirm` | ⚠️ Wipes 100% of PostgreSQL tables and flushes Redis. |
| **Nuclear Wiper** (Remote VPS) | `bash seeding_scripts/raw_db_wipers/remote_wipe_raw_db.sh --confirm` | ⚠️ Bare-metal wipe across PostgreSQL, MongoDB, and Redis. |
