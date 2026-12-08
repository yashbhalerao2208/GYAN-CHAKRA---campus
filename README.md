# GYAN-CHAKRA---campus
<div align="center">

<!-- Animated Header Banner -->
<img src="https://capsule-render.vercel.app/api?type=waving&color=0:060A14,50:312E81,100:06B6D4&height=210&section=header&text=GyaanChakra&fontSize=58&fontColor=F8FAFC&animation=fadeIn&fontAlignY=38&desc=Self-Balancing%20Campus%20Skill%20Clearinghouse&descAlignY=60&descSize=18" alt="GyaanChakra Banner" width="100%" />

<!-- Animated Typing Tagline -->
<a href="[LIVE_URL_PLACEHOLDER]">
  <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=18&duration=2600&pause=900&color=22D3EE&center=true&vCenter=true&width=750&lines=Multi-Hop+Campus+Skill+Clearinghouse+(2%E2%80%934+Hop+Rings);Accessibility-First+Peer+Learning+Economy;Hash-Chained+Double-Entry+Escrow+%2B+Anti-Collusion+Guard;Zero+Backend+%E2%80%A2+Zero+Login+Wall+%E2%80%A2+68%2F68+Vitest+Tests+Passing" alt="Animated Typing Tagline" />
</a>

<br />

<!-- Shields.io Status Badges -->
![PROMPTWARS x ABC NMIET](https://img.shields.io/badge/PROMPTWARS%20×%20ABC%20NMIET-Campus%20Vertical-6366F1?style=for-the-badge&logo=hackthebox&logoColor=white)
![Tests Passing](https://img.shields.io/badge/Vitest-68%2F68%20Passing-10B981?style=for-the-badge&logo=vitest&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict%20Mode-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![React 18](https://img.shields.io/badge/React-18%20+%20Vite%206-06B6D4?style=for-the-badge&logo=react&logoColor=white)
![WCAG AA](https://img.shields.io/badge/Accessibility-WCAG%20AA-8B5CF6?style=for-the-badge)
![Zero Backend](https://img.shields.io/badge/Architecture-100%25%20Client%20Deterministic-F59E0B?style=for-the-badge)

<br />

**[🚀 Launch Live Demo]([LIVE_URL_PLACEHOLDER])** · **[🧠 Architecture & Math](#-6-approach-and-logic)** · **[⚡ 7 Interactive Views](#-8-how-it-works)** · **[🧪 Verified Tests](#-9-deployment-instructions)**

</div>

---

## ☸️ 1. Project Title

**GyaanChakra — Self-Balancing Campus Skill Clearinghouse**  
*Zero-cost, zero-backend, accessibility-first peer learning economy built for **PROMPTWARS × ABC NMIET**.*

---

## 🎯 2. Chosen Vertical

**Campus** *(Build Smarter Ecosystems — PROMPTWARS × ABC NMIET)*

---

## 🚨 3. Problem Identified

Traditional campus peer-tutoring boards collapse under four structural failures:

| Failure Mode | What Breaks on Campus |
|---|---|
| 🔁 **Double-Coincidence Failure** | Student A knows Python and needs Engineering Mechanics, while Student B knows Mechanics and needs CAD. Direct 1-on-1 swaps stall because mutual coincidence is rare. |
| 🧊 **First-Year Cold Start** | Incoming First-Year (FY) students lack senior curriculum expertise to barter and start with zero credits—getting locked out of peer learning on Day 1. |
| 👻 **Domino Ghosting & Credit Farming** | When one student drops out of a multi-party chain, downstream learners are stranded; conversely, friends can farm fake credits via reciprocal ping-pong claims. |
| 🕶️ **Institutional Blind Spots** | HODs and technical clubs discover mass student bottlenecks (like pre-exam surges in Basic Electrical) only *after* semester results drop. |

---

## 👥 4. Target Audience

- 🎓 **Undergraduate Engineering Students (FY, SY, TY, Final Year):** Across Computer, AI&DS, E&TC, Mechanical, Civil, and IT departments seeking zero-cost exam prep and inclusive study modalities.
- ♿ **Neurodivergent, Screen-Reader & Regional-Language Learners:** Students needing *Quiet 1-on-1* pods, *Async Text* pacts, *Screen-Reader* structured notes, or *Bilingual English/Marathi/Hindi* explanations.
- 🏛️ **Department HODs & Student Technical Clubs:** Seeking aggregate, privacy-preserving early warnings on pre-exam subject deficits before results fall.

---

## 💡 5. Proposed Solution

**GyaanChakra** replaces brittle 1-on-1 tutoring boards with a deterministic, self-balancing campus clearinghouse:

- 🔄 **Multi-Hop Market Clearing:** Discovers optimal 2-way, 3-way, and 4-way directed skill-barter rings alongside **Altruistic Credit Chains**.
- 🌉 **Accessibility Bridge:** Unlocks First-Year students via 5 verified campus inclusion micro-tasks that mint `1.00` Starter Credit from `CAMPUS_INCLUSION_TREASURY`.
- 🔐 **Double-Entry Hash-Chained Escrow:** Integer-scaled accounting (`100 = 1.00 credit = 10 GP`) with `cyrb53` hash-chain tamper detection and 5% pay-it-forward inclusion levies.
- 🛡️ **Domino-Ghosting Re-Router & 4-Rule Anti-Collusion Guard:** Automatically patches broken cycles with vetted substitutes (or degrades cleanly to escrow-backed priority chains) while blocking ping-pong farming and Sybil clusters.
- 📡 **HOD Skill-Desert Radar:** Surfaces aggregate-only **Deficit Severity Index (DSI)** bottlenecks and lets clubs deploy 1-click Bridge Workshops.

```mermaid
flowchart LR
    A["🎓 Student A<br/>Teaches Python<br/>Needs Mechanics"] -->|Edge Weight w_AB| B["🎓 Student B<br/>Teaches Mechanics<br/>Needs CAD"]
    B -->|Edge Weight w_BC| C["🎓 Student C<br/>Teaches CAD<br/>Needs Python"]
    C -->|Closes 3-Way Ring| A

    FY["♿ First-Year Student<br/>0 Credits"] -->|Completes Inclusion Task| T["🏛️ Inclusion Treasury<br/>Mints +1.00 Credit"]
    T -->|Altruistic Chain| M["⚡ Weighted Clearinghouse<br/>src/engine/"]
    M -->|Double-Entry + cyrb53| L["🔐 Hash-Chained Ledger"]
    M -->|Unmatched Demand| R["📡 HOD Skill-Desert Radar"]
```

---

## 🧠 6. Approach and Logic

> [!IMPORTANT]
> **100% Pure Deterministic Engine:** All domain logic lives in pure TypeScript modules under `src/engine/` with **zero React, DOM, or non-deterministic calls**, ensuring auditable math and 100% reproducible test runs.

### ⚙️ A. Weighted Market-Clearing Solver (`src/engine/clearingSolver.ts`)
- Builds directed compatibility graph $G = (V, E)$ where edge $(u \to v)$ exists iff $u \neq v$, $u.\text{teachSubjects}$ matches $v.\text{needSubject}$, and they share $\ge 1$ slot or both support **Async Text**.
- Default `PolicyWeights` (`urgency: 40`, `slotOverlap: 30`, `accessibility: 20`, `reliability: 10`), auto-normalized to `100` via `normalizePolicyWeights`:

$$w(u,v) = \text{round}\big(W_u \cdot U(v) + W_o \cdot O(u,v) + W_a \cdot A(u,v) + W_r \cdot R(u)\big)$$

- $U(v) = \text{clamp}(1 - v.\text{daysUntilExam} / 14,\; 0.15,\; 1.0)$
- $O(u,v) = \text{sharedSlots} / \max(1,\; \min(\vert{}u.\text{freeSlots}\vert{}, \vert{}v.\text{freeSlots}\vert{}))$ *(or $0.75$ for Async Text fallback)*
- $A(u,v) = 1.0$ if $u$ supports $v.\text{preferredMode}$, else $0.35$
- $R(u) = \text{clamp}(u.\text{reliabilityScore},\; 0.0,\; 1.0)$
- **Bounded DFS** enumerates simple directed cycles of length $k \in \{2, 3, 4\}$, canonicalized by lexicographically smallest student ID (`canonicalizeCycle`).
- **Maximum-Weight Vertex-Disjoint Cycle Packing** (`selectVertexDisjointCycles`) uses exact branch-and-bound for $\le 30$ candidates and deterministic weight-descending greedy fallback if larger.
- **Dynamic Skill Pricing:**

$$\text{priceFor}(s) = \text{round}\!\left(10 \times \text{clamp}\!\left(\frac{\text{demand}}{\max(1,\; \text{supply})},\; 0.5,\; 2.0\right)\right)\text{ GP}$$

### 🌉 B. Accessibility Bridge (`src/engine/accessibilityBridge.ts`)
- 5 inclusion micro-tasks (*CAD alt-text, dyslexia-friendly Markdown notes, Robotics captions, WCAG audit, bilingual Basic Electrical glossary*) validated via `MicroTaskProofSchema` (Zod + `sanitizeText`).
- Prevents double-claiming and mints `100` scaled (`1.00` credit) from `CAMPUS_INCLUSION_TREASURY` to unlock Altruistic Credit Chains.

### 🔐 C. Double-Entry Hash-Chained Ledger (`src/engine/escrowLedger.ts`)
- Integer-scaled arithmetic (`100 = 1.00 credit`, `50 = 0.50 reliability stake`) across `CAMPUS_INCLUSION_TREASURY`, `ESCROW_HOLD`, `PLATFORM_RESERVE`, `QUARANTINE`, and `USER:<id>`.
- Enforces $\sum \text{Debits} \equiv \sum \text{Credits}$ and a zero-sum trial balance on every transaction.
- Every entry computes a deterministic 64-bit `cyrb53` hash chaining `prevHash | txId | timestamp | debitAccount | creditAccount | amountScaled | reason` from `GENESIS_GYAANCHAKRA_0000`.
- `verifyLedgerIntegrity()` immediately pinpoints any imbalance or tampered transaction ID (`simulateTamperOnTx`).

### 🚑 D. Domino-Ghosting Fallback Re-Router (`src/engine/ghostingRouter.ts`)
- Slashes ghost's `reliabilityScore` by `0.25` (floored at `0.1`), forfeits their `0.50` stake to `PLATFORM_RESERVE`, compensates the upstream helper `1.00` credit, and refunds non-ghosted peers' stakes.
- Searches for a substitute tutor with `reliabilityScore >= 0.6` passing `evaluateAntiCollusion`:
  - ✅ Substitute Found $\rightarrow$ `PATCHED_WITH_SUBSTITUTE`
  - 🛡️ None Found $\rightarrow$ `DEGRADED_TO_ESCROW_CHAIN` *(boosts victim urgency for priority next-round matching)*

### 🛡️ E. 4-Rule Anti-Collusion Guard (`src/engine/antiCollusion.ts`)
| Rule Code | Enforcement Condition |
|---|---|
| `SELF_TRADE_BLOCKED` | Rejects `giver.id === receiver.id` |
| `PAIRWISE_PING_PONG_LIMIT` | Blocks $\ge 2$ completed sessions between the same pair within 7 days |
| `DAILY_VELOCITY_CAP` | Blocks $\ge 4.0$ credit-hours logged in the past 24 hours |
| `CLOSED_SYBIL_CLUSTER` | Flags $\ge 3$ mutual sessions between a pair with `0` external campus interactions |

### 📡 F. Skill-Desert Radar (`src/engine/skillDesertRadar.ts`)
Aggregates unmatched learners only (**privacy-preserving aggregate counts, zero individual names**):

$$\text{DSI}(s) = \frac{\text{round}\!\left(\frac{\text{unmatchedLearners}}{\max(1,\; \text{activeTutors})} \times (1 + \text{avgUrgency}) \times 10\right)}{10}$$

- 🔴 **CRITICAL:** $\text{DSI} \ge 5.0$ · 🟠 **HIGH:** $\text{DSI} \ge 2.5$ · 🔵 **MODERATE:** $< 2.5$

---

## 🛠️ 7. Technology Stack

| Layer | Technologies |
|---|---|
| 🎨 **Frontend & Motion** | React 18, TypeScript (`strict: true`), Vite 6, Tailwind CSS 3, Framer Motion (`<MotionConfig reducedMotion>`), Lucide React |
| 🔒 **Security & Validation** | Zod schemas, pure-TS `sanitizeText` XSS stripper, RFC-4180 CSV formula-injection neutralization, strict CSP headers (`vercel.json` & `netlify.toml`) |
| 🧪 **Automated Testing** | Vitest — **68 deterministic unit tests** across **10 test suites** under `tests/` |
| 🌐 **Browser APIs** | `window.speechSynthesis` (Web Speech API) & `localStorage` (with `try/catch` fallback) — **zero backend or paid APIs** |

---

## ⚡ 8. How It Works

### 🧭 7 Instant Views *(Zero Login Wall · Midnight Command `#060A14` Dark & Light Themes)*

1. **☸️ Clearinghouse Live:** Opens directly into the 24-student NMIET dataset across 6 departments (*Computer, AI&DS, E&TC, Mechanical, Civil, IT*) featuring:
   - **Animated Impact Banner:** Rolling odometer KPIs (`useSpring`), animated SVG radial progress rings, and an interactive **Campus Impact Scale Projector** (`24 → 500 / 1,500 / 3,000` students).
   - **Living Animated Chakra Network:** Crisp solid inner nodes + color-blind-safe department halo patterns, curved Bezier chords with `<animateMotion>` glowing light-packet dots, hover/focus spotlight dimming, crimson ghosting shockwaves, 3-way view toggle (*Ring, Department Clusters, Text Table*), rotating Chakra Core Hub with **"▶ Live Pulse"** (3s deterministic simulator + Live Ticker), Slide-Over Student Inspector, and Live Policy-Weight Sliders + Clearing Efficiency Sparkline.
   - **Accessible Session Handshake Cards & Peer Session Room:** Glassmorphic modal with a `25:00` Pomodoro timer, checkable agenda, bilingual `EN/MR/HI` glossary, dual sign-off settlement, and RFC-5545 `.ics` download.
2. **🌉 Accessibility Bridge & Escrow Ledger:** First-Year inclusion micro-tasks + visual **Cryptographic Hash-Chain Block Explorer** (connected TX blocks that shake & display snapped links on *"Simulate Tamper Attack"*) + Anti-Collusion Guard tester + CSV/JSON exports.
3. **📡 HOD Skill-Desert Radar:** **Tactical Polar Radar Scope** (concentric `CRITICAL/HIGH/MODERATE` rings + rotating sweep beam + clickable pulsing blips) paired with aggregate-only Intervention Cards and 1-click **"Deploy Bridge Workshop"** (`estimatedCohortValueINR = unmatchedLearners * 500`).
4. **📊 Campus Directory & Analytics:** Searchable/filterable 24-student directory, pure-SVG **Subject Supply vs. Demand Diverging Bar Chart**, and Department Inclusion Breakdown.
5. **🎧 Helpdesk, Vault & Escalations:** Deterministic 24×7 Campus Helpdesk (*Hybrid Rule + Token-Jaccard Similarity*), EduBox Peer Study Resource Vault, and Academic & Pod Escalation Tracker.
6. **🏛️ Campus Services Hub:** Accessible Study Pod & Lab Reservations (conflict-checked), Peer Mentor Karma Leaderboard, Zero-Cost Campus Perks Store (settled in the Hash-Chained Ledger), and Exam Readiness & PYQ Diagnostic Arena with 1-click *Auto-Request Peer Mentor*.
7. **🎯 Study Studio & Squads:** Interactive Peer Flashcard Quick-Revision Studio (flip + mastery tracking), Prioritized Exam Countdown Planner, and deterministic Cross-Department Hackathon & Project Squad Matcher.

<details>
<summary><b>📦 Click to view Sample Add-Request Input & Clearing Output JSON</b></summary>

```json
{
  "name": "Siddharth Bhosale",
  "year": "SY",
  "department": "Computer",
  "teachSubject": "Basic Electrical",
  "needSubject": "Data Structures",
  "daysUntilExam": 3,
  "freeSlot": "Thu 6PM",
  "preferredMode": "Quiet 1-on-1"
}
```

**Deterministic Output:** Returns matched `ClearingCycle` / `AltruisticChain` objects with `0–100` weight breakdown, `solverExecutionMs`, balanced hash-chained `LedgerEntry` records, and an RFC-5545 `.ics` calendar invite.

</details>

---

## 🚀 9. Deployment Instructions

```bash
# 1. Install dependencies
npm install

# 2. Run local development server
npm run dev

# 3. Run typecheck, lint, and full 68-test Vitest suite
npm run typecheck
npm run lint
npm test -- --run

# 4. Build production bundle (dist/)
npm run build
```

> [!TIP]
> **Verified Test Summary:** `10 test files passed (10)` • `68 tests passed (68)`  
> `clearingSolver.test.ts` (10) · `escrowLedger.test.ts` (9) · `ghostingRouter.test.ts` (6) · `antiCollusion.test.ts` (6) · `bridgeAndRadar.test.ts` (6) · `exportsAndValidation.test.ts` (6) · `liveSimulator.test.ts` (8) · `helpdeskAndVault.test.ts` (6) · `servicesAndPerks.test.ts` (6) · `studioAndTeams.test.ts` (5)

Ready for zero-config static deployment on **Vercel** (`vercel.json`) or **Netlify** (`netlify.toml`).

---

## ⚠️ 10. Assumptions and Limitations

- 💾 **Client-Side Persistence:** State persists locally in browser `localStorage` with a 1-click **Reset Demo Data** action; multi-device institutional sync connects `src/engine/` to campus SSO & PostgreSQL in Phase 2.
- 💸 **Estimated Savings Benchmark:** Coaching fee savings are estimated at `₹500` per matched study hour based on local Pune/Talegaon engineering coaching benchmarks.
- 🔊 **Browser Audio Support:** Web Speech API narration depends on host OS/browser speech synthesis support and gracefully displays a fallback notice when unavailable.

---

## 🌐 11. Live Application Link

> 🚀 **Live Deployment:** **https://agent-6b17c41c8501460c6--gyan-chakra-campus-xopj.netlify.app**

---

### ✅ Hackathon Rule Compliance Checklist

- [x] 🌍 Public repository (`gyaan-chakra`) on strictly single branch (`main`)
- [x] 📦 Repository size well under **10 MB** (no videos, heavy binaries, or `node_modules` committed)
- [x] 🔐 Zero hardcoded secrets, zero paid API keys, zero `dangerouslySetInnerHTML`
- [x] 🧪 Pure TypeScript engine under `src/engine/` + **68/68 passing Vitest unit tests**
- [x] 🛡️ `vercel.json` & `netlify.toml` configured with SPA fallback and strict CSP headers

<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:06B6D4,50:312E81,100:060A14&height=100&section=footer" width="100%" alt="Footer Wave" />
</div>

