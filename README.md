# MIRAGE — Adaptive Cyber-Deception Prototype

> **“Firewalls tell attackers they've been caught. Mirage lets them think they're winning.”**

**Event:** DUNESDAY — Track 1: Project Doomsday – The Multiverse Protocol  
**Status:** Build-ready, audited end-to-end prototype

MIRAGE is a **self-contained cyber-deception simulation prototype** that detects suspicious behaviour inside a virtual network, raises a device's explainable suspicion score, dynamically routes **new sessions** from flagged devices to synthetic decoy services, estimates likely attack intent, and keeps legitimate users routed to real simulated services.

---

## Architecture

MIRAGE keeps the **FastAPI backend as the single source of truth**. The React dashboard never computes scores, intent probabilities, or routing decisions — it sends commands over REST and renders live updates delivered over WebSockets.

```text
React + Vite + TypeScript + Tailwind + React Flow (http://127.0.0.1:5173)
   │  REST (/api/*, /health) + WebSocket (/ws/events) via Vite proxy
   ▼
FastAPI Backend (http://127.0.0.1:8000)
   ├── core/        Config defaults, Pydantic domain schemas, synthetic seed topology
   ├── devices/     Endpoint registry, status transitions, score reasons, release
   ├── detection/   Transparent rule-based scoring engine (0–100, default threshold 50)
   ├── intent/      Bayesian-inspired probability estimator (always sums to 100%)
   ├── routing/     Deterministic REAL vs DECOY dynamic routing controller
   ├── services/    Synthetic REAL & DECOY web, database, and file-share responders
   ├── events/      Bounded in-memory event store (500 events) & WebSocket broadcaster
   ├── metrics/     KPI calculator derived strictly from recorded simulation events
   └── simulation/  Orchestrator & deterministic scenarios (recon_db, ransomware_spread)
```

### Key Design Decisions
- **Backend-enforced routing:** `RoutingController.decide_route()` resolves every new session to either the real or decoy service instance. The frontend only reflects the backend's decision and response payload.
- **Session-switching policy:** Once a device crosses the suspicion threshold, its **new** simulated sessions route to decoy services. Existing sessions are not migrated.
- **Swappable event store:** `backend/app/events/store.py` isolates storage behind clean methods so SQLite run history can be added later without changing engine or API logic.
- **Safe offline/error handling:** If the backend is unreachable, the dashboard shows an explicit offline banner with a retry button and never fabricates live events.

---

## Fresh Installation & Run Commands

### Prerequisites
- **Python 3.9+** (verified on Python 3.9.6)
- **Node.js 18+** and npm (verified on Node 24.22.0 / npm 11.19.1)

### 1. Backend Setup & Start

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- Health check: `http://127.0.0.1:8000/health`
- Interactive API docs: `http://127.0.0.1:8000/docs`

Run automated backend tests:

```bash
cd backend
.venv/bin/pytest -W default
```

### 2. Frontend Setup & Start

In a second terminal:

```bash
cd frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

Open **`http://127.0.0.1:5173`**.

TypeScript check and production build:

```bash
cd frontend
npm run typecheck && npm run build
```

*(Vite automatically proxies `/api`, `/health`, and `/ws` to `http://127.0.0.1:8000` during local development.)*

---

## API & WebSocket Contract

| Endpoint | Method | Description |
|---|---|---|
| `/health` | `GET` | Service liveness check and active WebSocket client count |
| `/api/state` | `GET` | Full snapshot: devices, services, topology links, events, intent, metrics, demo state |
| `/api/rules` | `GET` | Transparent list of detection rules, point weights, and active threshold |
| `/api/demo/start` | `POST` | Start scenario (`{"scenario_id": "recon_db" \| "ransomware_spread", "interval_seconds": 1.5}`) |
| `/api/demo/pause` | `POST` | Pause the currently running scenario |
| `/api/demo/resume` | `POST` | Resume a paused scenario |
| `/api/demo/reset` | `POST` | Cancel any running scenario and reset devices, services, events, intent, and metrics |
| `/api/devices/{device_id}/release` | `POST` | Release a flagged device back to `REAL` routing for new sessions (logs audit event) |
| `/api/devices/{device_id}/session` | `POST` | Open a new simulated session (`web`, `database`, or `fileshare`) through the router |
| `/api/settings/threshold` | `POST` | Update suspicion threshold (`1`–`100`) and re-evaluate un-released devices |
| `/api/simulate/normal-request` | `POST` | Send a legitimate employee request through the backend routing controller |
| `/ws/events` | `WS` | Sends initial `snapshot`, then live `event`, `demo_status`, `snapshot`, and `error` frames |

---

## Detection Rules & Intent Estimation

### Explainable Scoring Rules (`backend/app/detection/rules.py`)
Scores are clamped to **0–100**. Default redirect threshold is **50**. Devices are labelled **watching** or **flagged** — never "malicious" with certainty.

| Rule ID | Signal | Score Delta |
|---|---|---|
| `host_sweep` | Rapid multi-host probing | `+25` |
| `port_scan` | Multi-port probe on one host | `+20` |
| `failed_auth` | Repeated simulated failed logins | `+15` |
| `fileshare_spread` | Cross-host file-share access | `+25` |
| `sensitive_db_access` | Sensitive database access attempt | `+15` |
| `record_enumeration` | Bulk table enumeration | `+10` |
| `normal_activity` | Routine baseline request | `+0` |

### Intent Heuristic (`backend/app/intent/estimator.py`)
Uses equal priors (`33.33%` each) and Bayes-style likelihood updates across three hypotheses: **Reconnaissance**, **Data Theft**, and **Ransomware Spread**, normalized so the sum is always **100.0%**.

> **Disclaimer:** This is an explainable **Bayesian-inspired prototype heuristic** for demonstration transparency — it is **not** a trained or validated machine learning model.

---

## Prototype Limitations & Safety Boundary

- **Self-contained simulation only:** Does not scan external systems, redirect real LAN/Wi-Fi traffic, run endpoint agents, or alter firewall/kernel routes.
- **Synthetic data only:** All IP addresses (`10.10.0.x`), hostnames (`*.internal.demo`, `*.mirage.demo`), users, credentials, and database records (`REAL_SYNTHETIC` vs watermarked `DECOY_HONEYPOT`) are fictional.
- **New-session switching:** Redirection applies to new simulated sessions after threshold crossing; existing sessions are not migrated.
- **In-memory state:** State persists only while the backend process runs (up to `500` events). Use **Reset** between demos.
- **No production auth/multi-tenancy:** Designed strictly for local hackathon demonstration.
- **Optional stretch goal:** Isolated Mininet/Open vSwitch packet redirection is out of scope for v1.

---

## Reliable 3-Minute Demonstration Sequence

> **Pre-flight (15 seconds before presenting):**
> 1. Confirm backend is running on `127.0.0.1:8000` and frontend on `127.0.0.1:5173`.
> 2. Open `http://127.0.0.1:5173` and verify the top-right badge shows green **`LIVE FEED`**.
> 3. Click **`Reset`** so metrics show `—` and the timeline is empty.

| Time | Action in UI | Talking Point for Judges |
|---|---|---|
| **0:00 – 0:25** | Show the empty topology (**Clients → Mirage Core → Real vs Decoy**). | *“Firewalls tell attackers they've been caught. Mirage lets them think they're winning. Real infrastructure is green; our adaptive decoy environment is violet.”* |
| **0:25 – 0:45** | Click **`Verify Real DB`** (or **`Normal DB Check`**). Inspect the event or the green *Real* response card. | *“First, a normal employee queries the database and gets `REAL_SYNTHETIC` records. Zero suspicion, zero false positives.”* |
| **0:45 – 1:25** | Keep scenario on **`Reconnaissance → Database Access`** and click **`Start Demo`**. Narrate as **Lab Test Client** probes hosts (`+25`), ports (`+20`), and fails logins (`+15` → `60 ≥ 50`). | *“Everything streams from FastAPI over WebSockets. Each rule adds an explainable score. The moment it crosses threshold 50, Mirage switches new sessions from this device to DECOY.”* |
| **1:25 – 2:00** | Wait for completion. Point at the **violet `REDIRECT → DECOY` edge**, **Live Response Verification** card (`MRG-DECOY-DB-99`), **Intent Intelligence** (`Data Theft` leading, `Σ 100%`), and metrics (`Post-Detection Decoy: 100%`, `Normal False Positives: 0`). | *“The attacker receives watermarked decoy records instead of the real database — while Employee Workstation A still reaches the real DB uninterrupted.”* |
| **2:00 – 2:30** | Click **`Lab Test Client`** → click **`Release Device`** → click **`DB`** under *Open New Session From Endpoint*. Show the new `REAL_SYNTHETIC` hit. | *“If an analyst flags a false positive, releasing the endpoint restores normal routing for subsequent sessions and logs an audit event.”* |
| **2:30 – 2:55** | *(Optional quick wow)* Select **`Ransomware-like File-Share Spread`** and click **`Start Demo`** to show intent shifting to **`Ransomware Spread`** and the decoy file share engaging. | *“Different behaviour patterns dynamically shift both decoy engagement and our Bayesian-inspired intent estimate.”* |
| **2:55 – 3:00** | Click **`Reset`** to leave a clean slate for Q&A. | *“Every metric is derived from actual events — no hardcoded numbers, and ready to reset in one click.”* |

---

## Troubleshooting

- **Header shows `OFFLINE` / red banner:** Confirm the backend is running on `http://127.0.0.1:8000/health`, then click **Retry**.
- **Port already in use:** Stop old servers or run Vite/Uvicorn on alternate ports (updating `frontend/vite.config.ts` proxy target if the backend port changes).
- **Resetting mid-demo:** Clicking **`Reset`** safely cancels any running/paused scenario and restores initial state immediately.

---

## Repository Structure

```text
MIRAGE/
├── PRD_Mirage.md
├── README.md
├── backend/
│   ├── requirements.txt
│   ├── pytest.ini
│   ├── app/
│   │   ├── main.py
│   │   ├── api/          # REST routes & WebSocket handler
│   │   ├── core/         # Config, schemas, synthetic seed data
│   │   ├── detection/    # Rule-based suspicion scoring
│   │   ├── devices/      # Endpoint registry & release logic
│   │   ├── events/       # Event store & WebSocket manager
│   │   ├── intent/       # Bayesian-inspired intent heuristic
│   │   ├── metrics/      # Event-derived KPI calculator
│   │   ├── routing/      # Dynamic REAL vs DECOY router
│   │   ├── services/     # Synthetic real & decoy responders
│   │   └── simulation/   # Scenarios & async orchestrator
│   └── tests/            # 16 automated pytest checks
└── frontend/
    ├── package.json
    ├── vite.config.ts
    └── src/
        ├── App.tsx
        ├── api/          # REST client & WebSocket URL helper
        ├── hooks/        # Live state & StrictMode-safe WS hook
        ├── types/        # TypeScript mirror schemas
        ├── utils/        # Formatting & semantic badge helpers
        └── components/   # layout, topology, metrics, intent, devices, timeline, controls
```
