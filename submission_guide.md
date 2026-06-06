# Trustloop 2.0 Hackathon Submission & Deployment Guide

This guide outlines how to package your project, push it to a GitHub repository, and deploy a live link using Render (free tier) for the hackathon judges.

---

## 📁 Part 1: Preparing Your Code for GitHub

### 1. Create a Root `.gitignore`
Create a `.gitignore` file in your root folder: [C:\Users\aksha\.gemini\antigravity\scratch\trustloop\.gitignore](file:///C:/Users/aksha/.gemini/antigravity/scratch/trustloop/.gitignore)
```text
node_modules/
dist/
build/
.env
.env.local
.env.development
.env.production
.DS_Store
*.log

# Local mock database files (so they don't overwrite each other)
backend/orders_db.json
backend/audit_logs.json
backend/analytics_data.json
backend/customer_twin_state.json
```

---

### 2. Push Your Code to GitHub
Open your terminal inside the root directory `C:\Users\aksha\.gemini\antigravity\scratch\trustloop` and run the following commands:

```bash
# Initialize git repository
git init

# Add all files to staging
git add .

# Create the initial commit
git commit -m "feat: implement Trustloop 2.0 Customer Trust OS"

# Create a new repository on GitHub (https://github.com/new) and rename your branch to main
git branch -M main

# Link your local folder to your GitHub repo
git remote add origin https://github.com/your-username/your-repo-name.git

# Push your code to main
git push -u origin main
```

---

## 🌐 Part 2: Hosting the Live Deployed Link (Render.com)

To make deployment extremely simple and avoid **CORS issues** or dealing with two separate hosting services, we will build the React frontend and configure NestJS to serve it as static files. This creates a **single unified app** that runs on a single URL.

### Step 1: Tell NestJS to Serve Static Frontend Assets
1. Go to the backend: [C:\Users\aksha\.gemini\antigravity\scratch\trustloop\backend\src\app.module.ts](file:///C:/Users/aksha/.gemini/antigravity/scratch/trustloop/backend/src/app.module.ts)
2. Import `ServeStaticModule` from `@nestjs/serve-static` and configure it to point to our compiled frontend files (which Vite builds into `frontend/dist`).
3. Add `@nestjs/serve-static` to the backend dependencies in `package.json` and run `npm install`.

### Step 2: Build the React Frontend
Run the build script in the root directory:
```bash
# Compile and build the React Vite static assets
cd frontend
npm run build
```
This will compile the frontend and place all HTML, JS, and CSS files in `frontend/dist/`.

### Step 3: Deploy to Render.com (Free Web Service)
1. Sign up/Log in to [Render.com](https://render.com).
2. Click **New +** and select **Web Service**.
3. Connect your GitHub repository.
4. Configure the Web Service settings:
   - **Name**: `trustloop-os`
   - **Language**: `Node`
   - **Branch**: `main`
   - **Root Directory**: `backend` (or leave empty and run from root)
   - **Build Command**: `npm run install:all && cd frontend && npm run build && cd ../backend && npm run build`
   - **Start Command**: `cd backend && npm run start:prod`
5. Click **Deploy Web Service**. Render will build both projects and give you a public URL (e.g. `https://trustloop-os.onrender.com`).
6. Opening this URL will load your React frontend dashboard, which communicates with the NestJS API server on the same domain.

---

## 📝 Part 3: Copy-Paste README Template

Create a `README.md` in your root folder: [C:\Users\aksha\.gemini\antigravity\scratch\trustloop\README.md](file:///C:/Users/aksha/.gemini/antigravity/scratch/trustloop/README.md). Paste this template to impress the evaluators:

```markdown
# Trustloop 2.0 — Real-Time Customer Trust Operating System

Trustloop 2.0 is a stateful, failure-aware multi-agent e-commerce customer support supervisor. Instead of simply reacting to customer messages, the platform continuously predicts churn risk, protects customer trust indices, autonomously resolves logistics issues, and optimizes human support resources.

## 🚀 Live Demo & Repository
- **GitHub Repository**: [Your GitHub Link]
- **Live Deployed Link**: [Your Render Deployed Link]

## 🌟 Key Features & Modular Agents
1. **Customer Trust Score (CTS) Engine**: Continuous CTS calculation (0-100) using weighted multi-turn frustration, duplication, and delay metrics.
2. **Escalation Prediction Engine**: Risk forecasting models calculating supervisor handoff likelihood before irritation peaks.
3. **Root Cause Classifier**: Heuristic taxonomy mapping issues (Refund delays, delivery delays, damaged items).
4. **Autonomous Recovery Agent**: Automatically issues discount vouchers (`TL-TRUST15`), replacement orders, or priority tickets to defuse issues.
5. **Customer Priority Engine**: Prioritizes VIP/Gold users by dropping their escalation thresholds, routing them to humans faster.
6. **Cross-Channel Memory Layer**: Consolidates customer histories across Email, WhatsApp, and SMS into a single timeline.
7. **Explainable AI System**: Displays exact risk score contributors (e.g. `+45 Repetition`, `+22 Frustration`) so managers see the reason behind the risk.
8. **Trust Protection / Fraud desk**: Flags accounts abusing refund limits or creating log contradictions.
9. **Executive Command Center Dashboard**: Dynamic split-screen displaying customer twin moods, resolution steps, cost savings analytics, and platform heatmaps.

## 🛠️ Local Installation & Testing
Clone the repository and run:
```bash
# Install dependencies for both frontend and backend
npm install
npm run install:all

# Launch concurrently (React on port 5173/5174, NestJS on port 3001)
npm run dev
```

## 🧪 Interactive Preset Scenarios (For Evaluators)
We have built-in 5 interactive buttons on the header bar to immediately test guardrails:
- **Preset 1 (Normal Amazon status query)**: Normal query, high trust score, standard `RESPOND` route.
- **Preset 2 (Clarification)**: Ambiguous query, lowers confidence, triggers `CLARIFY`.
- **Preset 3 (Frustrated Meesho)**: User becomes angry, trust falls, mood shifts to `FRUSTRATED`, and the system automatically triggers a **₹200 apology gift voucher (`TL-SORRY200`)** before escalating.
- **Preset 4 (Repetitive Loop)**: Loops trigger the **Confidence Calibration Override**, forcing an escalation.
- **Preset 5 (VIP Offline Recovery)**: Customer is prioritized as a VIP (escalating 20% faster). Since human support is offline, it triggers a recovery action and degrades gracefully to an encrypted ticket.
```
