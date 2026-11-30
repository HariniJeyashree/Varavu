# VARAVU — Voice-First AI Business Operating Assistant
> **Tagline:** Your Entire Business, Managed by Voice.  
> **Target Audience:** Indian Kirana Stores, Tea Stalls, Street Vendors, Independent Retailers & Small Service Businesses.

---

## 1. Project Overview

**VARAVU** (meaning *"Income / Revenue"* in Tamil) is a multilingual, voice-first AI business operating assistant built specifically for Indian micro and small businesses. 

Instead of forcing merchants to navigate complex accounting menus, decipher dropdowns, or type on smartphone keyboards with greasy hands, VARAVU enables business owners to manage everyday operations through natural conversation in **Tamil (Tanglish)**, **Hindi (Hinglish)**, and **English**.

### The Core Interaction
A shop owner says:
> *"Inniku 20 tea and 10 coffee sale panninen. Cash 500 vanginen."*

VARAVU:
1. Understands the code-mixed sentence.
2. Matches "tea" and "coffee" in the shop's product database.
3. Retrieves database unit prices (₹10/tea, ₹15/coffee) and calculates total (₹350).
4. Detects cash received (₹500) and change to return (₹150).
5. Checks stock levels and flags shortages.
6. Displays an **editable confirmation card**.
7. Updates sales, cash drawer, product stock, and customer ledgers in an atomic transaction upon owner approval.

---

## 2. Key Differentiators

1. **Connected Business Operations:** Not an isolated digital ledger. Recording a sale simultaneously logs revenue, deducts product inventory, records inventory movement, updates customer debt (if credit/Udhaar), and recalculates gross/net profit.
2. **Natural Code-Mixed Language Understanding:** Natively understands Tamil mixed with English words (**Tanglish**), Hindi mixed with English words (**Hinglish**), and Indian English. Tanglish and Hinglish are properly treated as natural vernacular usage of Tamil and Hindi, respectively.
3. **Business Memory & Q&A:** Answers questions about actual stored business data:
   - *"How much did Kumar pay today?"*
   - *"What should I restock right now?"*
   - *"Which product sold the most this week?"*
   - *"How much money do customers owe me?"*
4. **Explainable Financials:** Strictly separates Gross Sales Revenue, Cash in Drawer, Outstanding Credit, Cost of Goods Sold (COGS), and Estimated Net Profit.
5. **Human-in-the-Loop Confirmation:** Never silently guesses ambiguous amounts or missing customers. Asks focused clarifications and requires owner approval before saving.
6. **100% Offline Demo Mode:** **Zero external API keys required to start.** Starts immediately out-of-the-box with pre-seeded realistic Indian retail store data.

---

## 3. The 10 Application Screens

| # | Screen | Description |
| :--- | :--- | :--- |
| **1** | **Login & Onboarding** | 4-step shop setup (Shop Name, Owner Name, Category, Language). Includes 1-click **"Try Demo (No Login Needed)"** bypass. |
| **2** | **Home Dashboard** | Today's sales, cash received, expenses, estimated profit, pending credit, low-stock strip, weekly sales bar chart, AI insight card, and prominent mic trigger. |
| **3** | **AI Voice Assistant** | Large 80px mic button, audio waveform, transcript bubble, localized assistant explanation, editable confirmation card, and 1-click voice scenario chips. |
| **4** | **Sales & Transactions** | 2x2 Bento metrics, search bar, date filter pills (Today, Yesterday, Week, Month), Voice/Manual source badges, Add Transaction modal, and Reversal with audit trail. |
| **5** | **Inventory Management** | Product catalog with stock status badges (In Stock, Low Stock), minimum thresholds, Restock modal, Add Product modal, and stock movement history timeline. |
| **6** | **Customers & Credit (Udhaar)** | Customer khata ledger, total credit tally, Record Payment modal (partial payments supported), and WhatsApp Payment Reminder generator with copyable template. |
| **7** | **Expense Management** | Operating outflows categorized into Transport, Electricity, Rent, Staff Wages, Stock Wholesale, and Maintenance, with daily and weekly breakdown charts. |
| **8** | **Business Insights & Reports** | Weekly P&L breakdown (Revenue, COGS, Gross Profit, Operating Expenses, Net Result), best-selling & slow-moving items, and interactive Business Q&A assistant. |
| **9** | **Notifications & Smart Alerts** | Actionable cards with *"What happened"*, *"Why it matters"*, and *"Suggested next action"* for low stock, high debt, and expense spikes. |
| **10** | **Settings & Profile** | Language preferences (Tamil/Tanglish, Hindi/Hinglish, English), shop details, API status monitor, JSON data export, and 1-click **"Reset Demo Data"**. |
| **+** | **Public Landing Page** | Public product showcase at `/landing` explaining voice operating benefits, code-mixing philosophy, and feature previews. |

---

## 4. Architecture & Technology Stack

```
[ Frontend: React 19 + TypeScript + Vite + Tailwind CSS ] (Port 3000)
                           │
                 REST / JSON Requests
                           ▼
[ Backend: Python FastAPI + Pydantic + Uvicorn ] (Port 8000)
    │                      │                      │
    ▼                      ▼                      ▼
[ Replaceable STT ]   [ Replaceable NLU ]   [ SQLAlchemy Database ]
- Browser Speech API  - OpenAI API Adapter  - SQLite (Local Dev)
- Demo STT Adapter    - Deterministic NLP   - PostgreSQL (Docker Prod)
- Wispr Placeholder   - Business Memory     - Isolated per Business
```

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS (Calm Ledger design tokens), Material Symbols Outlined, Recharts, React Router.
- **Backend:** Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.0.
- **Database:** SQLite with WAL mode by default, fully compatible with PostgreSQL.
- **Speech Recognition:** Replaceable STT abstraction (`STTProviderBase`) supporting Web Speech API, simulated audio presets, and OpenAI Whisper. Wispr adapter placeholder ready for official developer API keys.
- **Intelligence Engine:** Replaceable LLM interface (`LLMProviderBase`) with OpenAI structured JSON output support and a deterministic rule-based NLP engine for offline execution.

---

## 5. Docker Setup (Mandatory Submission Requirement)

The application starts without requiring any API keys or `.env` file.

### Prerequisites
- Docker & Docker Compose installed.

### Start the Application
Clone the repository and run:

```bash
docker compose up --build
```

### Accessing the Ports
- **Frontend Application:** Open **`http://localhost:3000`** in your browser.
- **Backend Health Endpoint:** Check **`http://localhost:8000/health`**.
- **Interactive API Documentation:** Open **`http://localhost:8000/docs`**.

---

## 6. Local Development Setup (Without Docker)

### Backend
```bash
cd backend
python -m venv .venv
# On Windows:
.venv\Scripts\activate
# On Linux/macOS:
source .venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Open **`http://localhost:3000`** in your browser.

---

## 7. Demo Mode & Testing Main Workflows

When launched without API keys, the dashboard displays **"AI service not configured – Demo Mode is active"** and uses realistic pre-seeded store data for **Sri Murugan Tea & Kirana**.

### How to Test the 8 Core Hackathon Workflows:

1. **A. Record a Sale via Voice:**
   - Go to **AI Voice Assistant** (`/voice`).
   - Tap the microphone or click the sample chip:  
     `"Inniku 20 tea and 10 coffee sale panninen. Cash 500 vanginen."`
   - Observe the editable confirmation card: 20 Teas (₹200) + 10 Coffees (₹150) = ₹350, Cash ₹500.
   - Click **"Confirm and Save"**. Notice stock for Tea and Coffee decrements immediately.
2. **B. Record an Expense via Voice:**
   - In Voice Assistant, say or click: `"Morning auto transport fare 250 rupees kuduthen."`
   - Confirm and verify it appears under **Expenses** (`/expenses`).
3. **C. Record Customer Credit (Udhaar):**
   - Say or click: `"Kumar 350 rupees udhaar vangittu porar."`
   - Confirm the transaction. Go to **Customers** (`/customers`) and verify Kumar's outstanding balance increased by ₹350.
4. **D. Record Customer Payment:**
   - In Customers or Voice, select customer Ravi and record ₹500 payment. Notice his balance drops by ₹500 and a credit ledger entry is written.
5. **E. Verify Stock Updates:**
   - Check **Inventory** (`/inventory`). Verify items sold had their stock reduced and movements logged.
6. **F. Ask a Business Question (Business Memory):**
   - Go to **Insights & Reports** (`/insights`).
   - Ask: *"Which product sold the most this week?"* or *"How much did I sell today?"*
   - Verify the assistant answers using real stored database transactions.
7. **G. Check Low-Stock Intelligence:**
   - Check **Smart Alerts** (`/notifications`) or Inventory.
   - Notice Milk (3L) and Sugar (2kg) have critical low-stock alerts with recommended re-order quantities.
8. **H. Reset Demo Data:**
   - Go to **Settings** (`/settings`) and click **"Reset Demo Data to Fresh"** to reset the store anytime.

---

## 8. Environment Variables (`.env.example`)

To enable cloud API providers, copy `.env.example` to `.env`:

```ini
# OpenAI API Key (Optional — enables live GPT models)
OPENAI_API_KEY=

# Wispr API Key (Optional — placeholder for developer access)
WISPR_API_KEY=

# Database Connection (Optional — defaults to SQLite)
DATABASE_URL=sqlite:///./varavu.db

# Provider Selectors
STT_PROVIDER=demo
AI_PROVIDER=demo
OPENAI_MODEL=gpt-4o-mini
```

---

## 9. Known Limitations & Production Roadmap

- **Browser Microphone Permissions:** Web Speech API depends on browser mic access and active internet connection in Chrome/Safari. VARAVU includes an honest offline audio simulation so judges can test without mic permissions.
- **Hardware Integration:** Barcode scanner and Bluetooth thermal receipt printing are planned for the Phase 2 mobile hardware release.
- **Wispr API:** Ready behind `WisprVoiceInterfaceProvider` as a clean adapter once public developer API credentials are distributed.

---

## 10. License & Submission
Built with original code for the hackathon.  
**VARAVU — Your Entire Business, Managed by Voice.**
