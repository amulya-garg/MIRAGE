# Mirage — Prototype PRD

**Project:** Mirage  
**Event:** DUNESDAY — Track 1: Project Doomsday – The Multiverse Protocol  
**Document type:** Prototype Product Requirements Document  
**Version:** 1.0  
**Status:** Build-ready prototype scope

---

## 1. Product summary

Mirage is a **cyber-deception prototype** that detects suspicious behaviour inside a controlled virtual network and changes what the suspicious device sees. Normal users continue to see the simulated real services. A device whose activity crosses a configurable suspicion threshold is shown a separate decoy environment. Mirage records the activity, estimates the likely attack intent, and visualises the incident in a live dashboard.

**Pitch:** “Firewalls tell attackers they've been caught. Mirage lets them think they're winning.”

### Prototype boundary

This hackathon prototype demonstrates the deception workflow in a **self-contained simulation**. It must not redirect traffic on a real campus, office, home, or production network. Do not scan external systems or use real credentials/data. Use synthetic users, synthetic records, and simulated attacker actions.

The first deliverable is a convincing, working end-to-end simulation. Real Mininet/Open vSwitch packet redirection is an optional advanced integration only if the core prototype is complete and the team has the time and networking expertise.

---

## 2. Problem

Traditional monitoring can detect suspicious activity, but detection alone does not necessarily show what an intruder is trying to do or keep the intruder engaged away from valuable assets. Static honeypots also depend on an attacker discovering or interacting with a decoy.

Mirage demonstrates a response-oriented approach: detect suspicious behaviour, assign a suspicion score, and present a tailored decoy environment to that device in the simulation while legitimate users continue to use the real environment.

---

## 3. Goals and success criteria

### Must-have goals

1. Show a network containing normal clients, a suspicious test client, real services, and decoy services.
2. Let a user run a predefined attack simulation from the dashboard.
3. Detect suspicious behaviour using transparent, explainable rules.
4. Increase a device's suspicion score as suspicious events occur.
5. Switch the suspicious simulated client's **new sessions** to decoy services once the threshold is reached.
6. Keep normal simulated clients routed to real services.
7. Show an event timeline and live network state.
8. Display an explainable estimate of likely intent: reconnaissance, data theft, or ransomware spread.
9. Provide analyst controls to release a falsely flagged device and reset the simulation.
10. Show measurable demo metrics.

### Success criteria for the demo

- A normal client reaches the real database and sees clearly labelled synthetic real data.
- A suspicious client triggers the detector and crosses the configured threshold.
- After the threshold, the suspicious client's next simulated connection reaches a decoy database, not the real database.
- The dashboard visibly records detection, route change, decoy interaction, and intent updates.
- The analyst can release the client and restore normal simulated routing.
- All state changes are reflected in the dashboard without a page refresh.

### Non-goals

- Production network deployment.
- Transparent interception or redirection of real user traffic.
- Kernel-level networking, firewall rule changes, or endpoint agents.
- Production-grade identity management, multi-tenancy, or cloud deployment.
- A claim that the Bayesian intent estimate is a validated AI model.
- Undetectable decoys or guaranteed containment of every attack path.

---

## 4. Target users

- **Security analyst / judge:** watches the network, reviews suspicious activity, and controls release or reset.
- **Normal employee (simulated):** accesses real services normally.
- **Suspicious device (simulated attacker):** performs scripted reconnaissance and service-access actions in the isolated demo.

---

## 5. Core user journey

1. The dashboard opens in a clean network state.
2. A normal employee client requests the database service and receives a response from the real simulated database.
3. The presenter starts the “Reconnaissance → Database Access” demo scenario.
4. The suspicious client generates events such as rapid host probes, multiple port probes, and repeated login attempts.
5. The detector assigns points to events and updates the suspicion score.
6. When the score reaches the configurable threshold, the controller changes the suspicious client's simulated route for new sessions from `REAL` to `DECOY`.
7. The suspicious client attempts database access and receives synthetic decoy records.
8. The intent engine updates the probability distribution based on observed actions.
9. The dashboard shows the attack path, decoy interactions, event timeline, and metrics.
10. The analyst presses **Release device** or **Reset demo**.

---

## 6. Functional requirements

### FR-01 — Network overview

Display a clear topology with:
- Normal client(s)
- Suspicious test client
- Real web service
- Real database service
- Decoy web service
- Decoy database service
- Controller / detector

Use distinct visual states for normal, suspicious, redirected, and decoy nodes. The map must be understandable without reading documentation.

### FR-02 — Simulated traffic and routing

Implement a deterministic routing simulator:
- Normal clients always reach real services.
- Suspicious clients initially reach real simulated services.
- Once flagged, new sessions from that client reach corresponding decoy services.
- Existing sessions do not need to be migrated; explain that the demo switches new sessions.
- Every route decision must be recorded as an event with source, destination, route type, and timestamp.

Use a central routing function/service so the logic is testable. Do not fake the result only in the UI.

### FR-03 — Detection engine

Use explainable rule-based scoring. Suggested initial weights (tune after testing):
- Probe multiple hosts rapidly: +25
- Probe many ports on one host: +20
- Repeated failed authentication attempts: +15
- Access file-share-like service across multiple hosts: +25
- Attempt access to a sensitive database service: +15

Clamp score between 0 and 100. Use a configurable threshold, default 50. Add score decay only if it can be implemented clearly; otherwise omit it in v1.

Every score change must include a human-readable reason. Avoid labelling a device “malicious” with certainty; use “suspicious” or “flagged”.

### FR-04 — Intent estimation

Implement a simple Bayesian-inspired or weighted evidence model with three hypotheses:
- Reconnaissance
- Data theft
- Ransomware spread

Initial probabilities: equal prior probability. Update probabilities using event evidence, normalise so the total is 100%, and show the leading hypothesis plus confidence. Document that this is a prototype heuristic, not a trained or validated ML model.

Example evidence:
- Host/port probing → reconnaissance
- Database access and record enumeration → data theft
- Repeated file-share access across hosts → ransomware spread

### FR-05 — Decoy services

Provide at least:
- Decoy web service
- Decoy database service with clearly synthetic records

Optional:
- Decoy file-share service

The decoy should return plausible but fictional content. Do not use real credentials, personal information, or copied production data. A demo “successful” decoy login is simulated and must not authenticate against any real account.

### FR-06 — Dashboard and live updates

Dashboard sections:
1. Header with Mirage status and demo controls.
2. Network topology.
3. Device status and suspicion score.
4. Attack timeline / event feed.
5. Intent probability panel.
6. Metrics panel.
7. Analyst controls.

Use WebSockets or another simple real-time event mechanism. If the backend is unavailable, show a clear connection error and do not silently invent live events.

### FR-07 — Analyst controls

- Start demo scenario
- Pause / resume scenario if practical
- Release selected device
- Reset demo
- Adjust suspicion threshold (optional)

Release must return the simulated device to normal routing for new sessions and add an audit event.

### FR-08 — Metrics

Calculate from actual simulation events:
- Time from first suspicious event to redirect
- Percentage of post-detection simulated sessions sent to decoys
- Number of suspicious events
- Number of decoy interactions
- False-positive count in the normal-user scenario

Do not hardcode impressive numbers. Derive them from the current run and show “—” when unavailable.

---

## 7. Suggested architecture

### Recommended prototype stack

- **Frontend:** React + Vite + TypeScript + Tailwind CSS
- **Network map:** React Flow
- **Backend:** Python + FastAPI
- **Realtime:** FastAPI WebSockets
- **State:** in-memory simulation state for v1; optional SQLite for run history
- **Tests:** pytest for backend logic; frontend checks/build

### Logical architecture

```text
React Dashboard
   |  REST commands + WebSocket events
   v
FastAPI Backend
   |-- Simulation Orchestrator
   |-- Event Generator (scripted demo client)
   |-- Rule-based Detector
   |-- Intent Estimator
   |-- Routing Simulator
   |-- Real Service Simulator
   |-- Decoy Service Simulator
   `-- Metrics / Event Store
```

### Important design decision

Keep detection, intent estimation, and routing as separate backend modules. The UI must call backend APIs and consume backend events; it must not independently decide whether a device is suspicious or whether a request is real/decoy.

### Optional networking extension

Only after the simulation is stable, investigate a lab-only Mininet/Open vSwitch environment. Keep it isolated and use dedicated virtual hosts. Do not modify host machine routes, the user's Wi-Fi/LAN, or any external network. Treat OS-Ken/OpenFlow integration as a separate stretch goal, not a blocker for the hackathon prototype.

---

## 8. API contract (suggested)

- `GET /api/state` — current topology, devices, services, scores, routes, metrics.
- `POST /api/demo/start` — start the predefined safe simulation.
- `POST /api/demo/pause` — pause simulation.
- `POST /api/demo/resume` — resume simulation.
- `POST /api/demo/reset` — reset all state.
- `POST /api/devices/{device_id}/release` — release a flagged simulated device.
- `POST /api/settings/threshold` — update suspicion threshold.
- `POST /api/simulate/normal-request` — create a normal client request.
- `WS /ws/events` — stream event, score, route, intent, and metric updates.

Use typed request/response models and return useful errors. Add a health endpoint such as `GET /health`.

---

## 9. Data model (minimum)

### Device
- `id`
- `name`
- `role` (`normal`, `suspicious_test`)
- `status` (`normal`, `watching`, `flagged`, `released`)
- `suspicion_score` (0–100)
- `route_mode` (`real`, `decoy`)
- `first_suspicious_at`
- `redirected_at`

### Service
- `id`
- `name`
- `kind` (`web`, `database`, `fileshare`)
- `environment` (`real`, `decoy`)
- `status`

### Event
- `id`
- `timestamp`
- `device_id`
- `event_type`
- `description`
- `score_delta`
- `score_after`
- `destination_service`
- `route_mode`
- `evidence`

### Intent
- `reconnaissance_probability`
- `data_theft_probability`
- `ransomware_probability`
- `leading_intent`
- `updated_at`

---

## 10. UX and visual direction

Create a premium security operations centre (SOC) interface:
- Dark graphite/navy background.
- Restrained cyan/blue accents for normal infrastructure.
- Amber for suspicious/warning states.
- Red only for high-severity alerts.
- Green for healthy/real services.
- Clear typography, generous spacing, crisp cards, subtle borders.
- Animated connection paths and status transitions, but no distracting constant motion.
- Responsive layout for laptop screens and smaller screens.
- Strong empty, loading, disconnected, and error states.

Avoid a generic admin template. The network map and attack timeline should be the visual centrepieces. Prioritise legibility over decorative effects.

---

## 11. Demo scenarios

### Scenario A — Normal user
- Normal client requests the real web service and database.
- Real service responds.
- No suspicion score increase.
- Route remains `REAL`.

### Scenario B — Suspicious reconnaissance and data access
- Suspicious test client probes multiple hosts and ports.
- Detector raises score and provides reasons.
- Threshold is crossed.
- New sessions are routed to decoy services.
- Client requests database records and receives synthetic decoy records.
- Intent estimate shifts toward data theft.

### Scenario C — False-positive recovery
- Analyst releases the device.
- New sessions return to real simulated routing.
- Release is recorded in the event feed.

### Optional Scenario D — Ransomware-like behaviour
- Simulated client touches file-share-like services across several virtual hosts.
- Intent estimate shifts toward ransomware spread.
- Mirage activates the decoy file-share service.

---

## 12. Acceptance checklist

- [ ] Fresh install instructions work on a clean machine.
- [ ] Frontend and backend start using documented commands.
- [ ] Dashboard loads without console errors.
- [ ] Network topology shows all required nodes.
- [ ] Normal client request is served by the real simulated service.
- [ ] Scripted suspicious scenario produces detector events.
- [ ] Suspicion score is calculated by backend rules.
- [ ] Threshold crossing changes backend routing state.
- [ ] A subsequent suspicious-client request receives decoy data.
- [ ] Normal client still receives real data after the redirect.
- [ ] Intent probabilities update and sum to approximately 100%.
- [ ] Timeline updates without refresh.
- [ ] Release and reset work.
- [ ] Metrics are calculated from events.
- [ ] Tests cover scoring, threshold routing, intent normalisation, and release.
- [ ] README explains prototype limitations and safe lab-only scope.

---

## 13. Build phases

### Phase 0 — Inspect and plan
Inspect the current workspace. Do not overwrite or delete existing work. Propose the file structure and confirm the implementation plan.

### Phase 1 — Backend simulation first
Implement data models, event bus, detector, intent estimator, routing simulator, demo scenario, REST API, and tests. Prove the real-vs-decoy routing decision with automated tests.

### Phase 2 — Dashboard
Build the React dashboard, topology, event timeline, device status, intent panel, and metrics. Connect it to real backend state and WebSocket events.

### Phase 3 — Demo polish
Add animations, clear labels, responsive layout, loading/error states, and a guided demo flow. Verify the acceptance checklist.

### Phase 4 — Optional networking research
Only if all prior phases work, explore an isolated Mininet/OVS lab integration behind a separate adapter. Keep the deterministic simulator as the reliable demo fallback.

---

## 14. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Real packet redirection takes too long | Build and validate the routing simulator first |
| UI becomes a mockup disconnected from logic | Backend owns all detection and route state |
| False positives | Adjustable threshold and analyst release |
| Intent model overclaims AI | Label it explainable heuristic/Bayesian-inspired estimate |
| Too many features | Protect the core end-to-end flow |
| Unreliable live demo | Deterministic scripted scenario and reset button |
| Unsafe network behaviour | Keep all traffic synthetic and confined to the application/lab |

---

## 15. Final product definition

Mirage v1 is complete when a judge can press **Start Demo**, watch a suspicious simulated device get detected, see its new sessions switch from real simulated services to adaptive decoys, inspect the evidence and intent estimate, and verify that a normal user still reaches the real simulated service.

**Do not sacrifice this working end-to-end flow for extra features.**
