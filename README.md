# Trustloop 2.0 — Real-Time Customer Trust Operating System

Trustloop 2.0 is a stateful, failure-aware multi-agent e-commerce customer support supervisor. Instead of simply reacting to customer messages, the platform continuously predicts churn risk, protects customer trust indices, autonomously resolves logistics issues, and optimizes human support resources.

## 🚀 Repository & Live Demo
- **GitHub Repository**: [https://github.com/ag-akshat03/tustloop_2.0](https://github.com/ag-akshat03/tustloop_2.0)
- **Vite React Frontend**: `http://localhost:5173`
- **NestJS Backend API**: `http://localhost:3001`

---

## 🌟 Key Features & Modular Agents

1. **Customer Trust Score (CTS) Engine**: Continuous calculation (0-100) using weighted multi-turn frustration, duplication, and delay metrics to map accounts to trust bands.
2. **Escalation Prediction Engine**: Risk forecasting models calculating supervisor handoff likelihood before irritation peaks.
3. **Root Cause Classifier**: Heuristic taxonomy mapping issues (Refund delays, shipping delays, wrong items, payment failures).
4. **Autonomous Recovery Agent**: Automatically issues discount vouchers (`TL-TRUST15`), replacement orders, or priority tickets to defuse issues.
5. **Customer Priority Engine**: Prioritizes VIP/Gold users by dropping their escalation thresholds, routing them to humans faster.
6. **Cross-Channel Memory Layer**: Consolidates customer histories across Email, WhatsApp, and SMS into a single timeline.
7. **Explainable AI System**: Displays exact risk score contributors (e.g. `+45 Repetition`, `+22 Frustration`) so managers see the reason behind the risk.
8. **Trust Protection / Fraud desk**: Flags accounts abusing refund limits or creating log contradictions.
9. **Executive Command Center Dashboard**: Dynamic split-screen displaying customer twin moods, resolution steps, cost savings analytics, and platform heatmaps.

---

## 🛠️ Local Installation & Running

Ensure you have **Node.js (v20+)** installed, then run the following in your terminal:

```bash
# 1. Install dependencies for root workspace and subprojects
npm install
npm run install:all

# 2. Launch concurrently (React on port 5173, NestJS on port 3001)
npm run dev
```

---

## 🧪 Interactive Preset Scenarios (For Demonstrations)
We have built-in 5 interactive buttons on the header bar to immediately test guardrails:
- **Preset 1 (Normal Amazon status query)**: Normal query, high trust score, standard `RESPOND` route.
- **Preset 2 (Clarification)**: Ambiguous query, lowers confidence, triggers `CLARIFY`.
- **Preset 3 (Frustrated Meesho)**: User becomes angry, trust falls, mood shifts to `FRUSTRATED`, and the system automatically triggers a **₹200 apology gift voucher (`TL-SORRY200`)** before escalating.
- **Preset 4 (Repetitive Loop)**: Loops trigger the **Confidence Calibration Override**, forcing an escalation.
- **Preset 5 (VIP Offline Recovery)**: Customer is prioritized as a VIP (escalating 20% faster). Since human support is offline, it triggers a recovery action and degrades gracefully to an encrypted ticket.
