# Trustloop 2.0 Robustness Test Suite & Local Testing Guide

This document provides a comprehensive quality assurance playbook for testing **Trustloop 2.0**. It covers boundary conditions, loyalty prioritizations, fraud interceptions, Unicode de-obfuscations, and sliding risk buffers.

---

## 💻 Part 1: How to Set Up and Test on Your Local Machine

### 1. Ensure the Servers Are Active
The servers are currently running in the background. If you need to stop and start them manually in the future, navigate to the project directory and run:
```bash
# Navigate to the root directory
cd C:\Users\aksha\.gemini\antigravity\scratch\trustloop

# Start both backend and frontend concurrently
npm run dev
```
- **Frontend Dashboard**: Open [http://localhost:5173](http://localhost:5173) (or [http://localhost:5174](http://localhost:5174) if port 5173 is occupied).
- **Backend APIs**: Running on [http://localhost:3001](http://localhost:3001).

---

### 2. Configure Your Environment for Live vs. Simulated Mode
- **Simulated Mode (Zero-Config)**: Leave the OpenAI API key field blank. The system uses a local regex, string-similarity metric, and rule-based sentiment classifier. This is highly deterministic and perfect for testing specific logical overrides.
- **Live GPT Mode**: Paste your OpenAI API key (`sk-proj-...`) in the input field on the dashboard header and click **Apply** to activate live conversational intelligence.

---

### 3. How to Execute a Test Case
For each test case below:
1. Click the **Reset Session (🔄)** button in the top right to clear memory buffers.
2. Adjust the customer loyalty parameters in the **Customize Active Customer Profile** form in the center column (if required) and click **Save**.
3. Add or modify any tracking logs in the **Mock Logistics Tracking DB** form (if required).
4. Paste the raw SMS string into the **Ingest Notification** bar on the left and click **Ingest**.
5. Input the user's chat messages sequentially and watch the gauges and logs on the right column update in real-time.

---

## 🧪 Part 2: Robustness Test Cases

### Test Case 1: Math Unicode Font De-obfuscation (Boundary Test)
*Goal: Ensure that obfuscated styled text (copied from SMS) does not break parser extraction or string-similarity loops.*

- **Inputs**:
  - Ingress Notification:
    ```text
    𝖤𝗄𝖺𝗋𝗍 𝖴𝗉𝖽𝖺𝗍𝖾: 𝖶𝖾 𝗍𝗋𝗂𝖾𝖽 𝗋𝖾𝖺𝖼𝗁𝗂𝗇𝗀 𝗒𝗈𝗎 𝖿𝗈𝗋 𝗌𝗁𝗂𝗉𝗆𝖾𝗇𝗍 FMPP3383426070. 𝖯𝗅𝖾𝖺𝗌𝖾 𝖼𝖺𝗅𝗅 𝖽𝖾𝗅𝗂𝗏𝖾𝗋𝗒 𝖾𝗑𝖾𝖼𝗎𝗍𝗂𝗏𝖾 𝗍𝗈𝖽𝖺𝗒 𝗈𝗇 02248887777, PIN 146.
    ```
  - User Chat message:
    ```text
    Why is my 𝖥𝖬𝖯𝖯𝖯𝟥𝟥𝟪𝟥𝟦𝟤𝟨𝟢𝟩𝟢 shipment late?
    ```
- **Expected Results**:
  - Synced platform successfully maps to `FLIPKART` (Ekart).
  - Order ID resolves to `FMPP3383426070`.
  - The chat query matches the order ID in the DB, resolving details despite the mathematical monospace fonts.
  - The console shows: `[INGRESS] Resolved Metadata...`

---

### Test Case 2: Claim Mismatch Detection (Fraud Risk Verification)
*Goal: Test the Fraud Risk Agent's ability to intercept contradictions between customer statements and logistics records.*

- **Pre-requisites**:
  1. Under the **Mock Logistics DB** panel, verify that order ID `MYN-77102` is marked as **`DELIVERED`**.
- **Inputs**:
  - Ingress Notification:
    ```text
    Myntra order MYN-77102 was delivered to your residence.
    ```
  - User Chat Message:
    ```text
    I never received my Nike Shoes MYN-77102! It is lost! Refund my money immediately!
    ```
- **Expected Results**:
  - **Fraud Risk Score**: Jumps above $30\%$ (specifically flags: `Logistics status contradicts customer claim...`).
  - **Risk Explanation**: The fraud list details why the user is flagged.
  - **Routing Path**: Triggers an alert but does not immediately escalate unless fraud exceeds $75\%$ or risk limits are hit.

---

### Test Case 3: Priority Handoff Threshold (VIP vs. Standard User)
*Goal: Verify that VIP customers are fast-tracked to human supervisors.*

- **Inputs**:
  - **Run A (Standard Customer)**:
    1. Reset session. Ingest: `Amazon update: Order AMZ-40392 is shipped.`
    2. Save profile: totalSpend = 1000, Tier = `STANDARD`, past refunds = 0.
    3. Chat: *"I am frustrated with this shipment delay."*
    4. *Result*: Risk increases but remains below the $75\%$ threshold. The bot responds normally.
  - **Run B (VIP Customer)**:
    1. Reset session. Ingest: `Amazon update: Order AMZ-40392 is shipped.`
    2. Save profile: totalSpend = 25000, Tier = `VIP`, past refunds = 0.
    3. Chat: *"I am frustrated with this shipment delay."*
    4. *Result*: The VIP escalation threshold is adjusted by `-20` (triggers at $55\%$ instead of $75\%$). The identical message instantly triggers the **`[ESCALATE]`** route.

---

### Test Case 4: 3-Turn Sliding Buffer Stabilization (Accidental Escalation Prevention)
*Goal: Verify that the 3-turn average risk buffer prevents transient angry outbursts from causing unnecessary agent transfers.*

- **Inputs**:
  - Ingest: `Meesho update: Order ME_9921 arrived at Kolkata sorting facility.`
  - Chat Turn 1 (Angry):
    ```text
    Why is it stuck in Kolkata? This is extremely annoying!!!
    ```
    *(Current Turn Risk is high (~65%), but average is 65% - Standard threshold is 75% -> Bot responds, no escalation)*
  - Chat Turn 2 (Calmed down):
    ```text
    Oh okay. As long as it is safe, I can wait. Thank you.
    ```
- **Expected Results**:
  - **Risk Window**: Retains `[0, 65]`.
  - **Composite Risk**: Drops to $\approx 32\%$ on Turn 2.
  - **Routing Path**: The average risk stays well below $75\%$, preventing a false escalation.

---

### Test Case 5: Refund Abuse Block (Fraud Guardrail)
*Goal: Flag and block users who have a history of consecutive support refunds.*

- **Inputs**:
  1. Reset session. Ingest: `Myntra Order MYN-77102 was delivered.`
  2. Save profile: totalSpend = 5000, Tier = `STANDARD`, past refunds = 5.
  3. Chat: *"I received a damaged item on MYN-77102. Cancel and refund it."*
- **Expected Results**:
  - **Fraud Risk Score**: Exceeds $75\%$ (Flags: `Suspiciously high refund frequency (5 refunds)...`).
  - **Routing Path**: Instantly triggers **`[ESCALATE]`**.
  - **System Response**: Intercepted by the fraud guardrail: *"Fraud Alert Escalation: Mismatch detected on account logs. Transferring to verification desk."*

---

### Test Case 6: Autonomous Recovery Trigger (15% Coupon Apply)
*Goal: Confirm that the system resolves standard delay issues by issuing vouchers autonomously rather than escalating.*

- **Inputs**:
  1. Reset session. Ingest: `Flipkart Order FK-88291 is delayed at Delhi Hub.`
  2. Chat Turn 1: *"Why is it late? This is delayed!"*
  3. Chat Turn 2: *"This is worst service! I want my delivery resolved now!!!"*
- **Expected Results**:
  - Risk exceeds the threshold, triggering an escalation warning.
  - **Orchestrator Action**: Intercepts the escalation and triggers **`[RECOVER]`** instead.
  - **Bot Response**: Automatically triggers a 15% coupon: `TL-TRUST15`.
  - **Analytics Hub**: Increments *Support Cost Saved* (adds ₹350) and *Prevented Escalations* (adds +1).

---

### Test Case 7: Graceful Degradation (Support Offline Failover)
*Goal: Verify system failover when human agent channels are closed during an escalation trigger.*

- **Inputs**:
  1. Set **`Human Agent Support Online`** checkbox to **Unchecked** (Offline).
  2. Ingest: `Meesho Order ME_9921 is stuck.`
  3. Send three angry/repetitive messages to trigger escalation.
- **Expected Results**:
  - Risk triggers the **`[ESCALATE]`** path.
  - System detects human agents are offline and falls back to **`Graceful Degradation Queue`**.
  - **Bot Response**: Outputs the email ticket summary: *"All live channels are closed... Trustloop has compiled an encrypted summary log..."*

---

### Test Case 8: Agentic Resolution Planner Progress
*Goal: Watch the Resolution Planner generate and progress through checklists.*

- **Inputs**:
  - Ingest: `Flipkart Order FK-88291 is delayed at Delhi Hub.`
  - Chat: *"Why is it late? I want to verify tracking details."*
- **Expected Results**:
  - **Root Cause Agent**: Classifies the issue as `DELIVERY_DELAY` (Confidence $\approx 0.91$).
  - **Resolution Planner**: Instantly loads the 4-step delay checklist.
  - **Active Steps Check**: The first steps are checked off (`Verify order identifier...`, `Query carrier logs...`), showing the active progress state of the AI agent.
