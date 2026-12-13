# FINAXIS – Finance & Business Advisory
**Official Web Application (MERN Stack: MongoDB • Express.js • React.js • Node.js)**

> *"Clarity in your numbers. Confidence in your business."*

---

## 🚀 Quick Start for Teammates

> Clone the repo and get the full app running locally in under 5 minutes.

### Prerequisites
Make sure you have these installed on your machine:
- **Node.js** v18+ → https://nodejs.org
- **npm** v9+ (comes with Node.js)
- **MongoDB Community Server** *(optional but recommended)* → https://www.mongodb.com/try/download/community
  - If you skip MongoDB, the app automatically falls back to saving enquiries in a local JSON file.
- **Git** → https://git-scm.com

---

### Step 1 — Clone the repository

```bash
git clone https://github.com/Rajan257/Finvora.git
cd Finvora
```

---

### Step 2 — Install dependencies

Install root dependencies (the `concurrently` runner), server dependencies, and client dependencies all at once:

```bash
# Root
npm install

# Backend
cd server
npm install
cd ..

# Frontend
cd client
npm install
cd ..
```

---

### Step 3 — Set up environment variables

```bash
# Windows
copy .env.example .env

# Mac / Linux
cp .env.example .env
```

Open `.env` and check the values. The defaults work out-of-the-box if you have MongoDB running locally. If you don't have MongoDB installed, **no changes are needed** — the app automatically uses `server/data/enquiries.json` as a fallback store.

---

### Step 4 — Run in development mode

From the **project root** (not inside `client` or `server`):

```bash
npm run dev
```

This starts both servers simultaneously:

| Service | URL |
|---|---|
| **Frontend (React + Vite HMR)** | http://localhost:3055 |
| **Backend API (Express)** | http://localhost:5000 |
| **API Health Check** | http://localhost:5000/api/health |

Open **http://localhost:3055** in your browser. Any changes to React source files hot-reload instantly.

---

### Troubleshooting

| Problem | Fix |
|---|---|
| `port already in use` | Kill the process on that port: `npx kill-port 3055` or `npx kill-port 5000` |
| MongoDB not connecting | That's fine — the app falls back to `server/data/enquiries.json` automatically |
| `concurrently: command not found` | Run `npm install` from the project root again |
| React page shows blank | Check the terminal for Vite errors; run `npm install` inside the `client/` folder |

---

## 🏛️ Executive Summary

This repository contains the complete, production-ready official website, interactive financial calculators, service request workflows, and administrative platform for **FINAXIS – Finance & Business Advisory**.

The platform provides a modern, high-conversion, and functionally complete experience for founders, proprietors, freelancers, and enterprise managers seeking accounting, tax compliance, entity registrations, and profitability planning across Noida, Delhi NCR, and India.

---

## 🎨 Brand Identity & Design System

The application is styled with high-end financial editorial aesthetics adhering to the exact brand palette specified in the client brief:

| Brand Color Token | Hex Code | Visual Application |
|---|---|---|
| **Midnight Green** | `#091E16` | Institutional dark surfaces, hero backdrops, header & admin sidebar |
| **Deep Forest** | `#0F3325` | Primary brand actions, focus states, editorial emphasis |
| **Brushed Gold** | `#C5A253` | High-craft institutional accents, borders, highlighted tiers |
| **Warm Ivory** | `#F9F7F2` | Primary light reading surfaces, clean editorial contrast |
| **Charcoal Ink** | `#141A17` | Authoritative body typography and crisp tabular numerals |

Typography is powered by **Plus Jakarta Sans** and **Space Grotesk** for clean, institutional credibility.

---

## 📋 Comprehensive Coverage of Client Requirements

### 1. Brand Identity and Homepage (Page 1)
- **Top Category Strip:** `ACCOUNTING • TAXATION • COMPLIANCE • BUSINESS ADVISORY`
- **Main Headline:** *"Clarity in your numbers. Confidence in your business."*
- **Hero Body:** *"From everyday bookkeeping to tax compliance, business registrations and financial reporting, FINAXIS helps individuals and businesses stay organised, informed and ready for what comes next."*
- **Primary CTAs:** `BOOK A CONSULTATION ■` and `EXPLORE SERVICES ■`
- **One Coordinated Service Desk Card:**
  - `01 Accounting & Bookkeeping`
  - `02 Tax & Statutory Compliance`
  - `03 Registrations & Licences`
  - `04 MIS & Budgeting`
  - *Single point accountability with professional partner coordination.*
- **Website Layout At A Glance (Overview):**
  - `01 Services` (Four category groups with individual links)
  - `02 Packages` (Essential, Business, and MIS & Budgeting plans)
  - `03 Financial controls` (Scope, task tracking, review, evidence and billing)
  - `04 Contact & FAQs` (Enquiry form layout, FAQs and service process)
  - Interactive Brand Palette swatch showcase.

### 2. Services Catalog (Pages 2 & 3)
All four categories and all individual client services are fully represented, searchable, and linked directly to the intake form:
1. **Accounting:**
   - Books, records and reconciliations for better financial control.
   - Accounting & bookkeeping
   - Bank, ledger & payment gateway reconciliation
   - Monthly closing & financial statements
   - Individual, freelancer & proprietor accounts
2. **Tax & GST:**
   - Tax preparation, return support and ongoing compliance.
   - GST registration & return support
   - Input tax credit reconciliation
   - TDS support & tax compliance tracking
   - Income-tax return preparation
3. **Compliance & Business Setup:**
   - Entity filings, payroll, registrations and professional coordination.
   - Company, LLP & MCA/ROC compliance
   - Payroll, payslips, full & final and PF/ESI support
   - Udyam, IEC, FSSAI & business licences
   - Trademark search & application support
   - Financial documents, certificates & audit coordination
   - Audit schedules & notice coordination
4. **Profitability & Financial Planning:**
   - Turn business data into decisions, budgets and action plans.
   - Monthly MIS & management reports
   - Budget preparation & variance analysis
   - Cash-flow forecasts & expense monitoring
   - Profitability, KPI & trend dashboards
   - CMA data, projections & bank-loan financial packs

### 3. Packages and Pricing (Page 4)
Presents the exact starting prices, features, and conditions:
- **Essential:** `₹2,999 per month onwards`
  - Basic bookkeeping
  - Bank reconciliation
  - Income & expense summary
  - Compliance reminders
- **Business (Recommended):** `₹7,999 per month onwards`
  - Bookkeeping & ledger review
  - GST/TDS support
  - Monthly P&L and balance sheet
  - Receivables/payables tracking
  - Compliance calendar
- **MIS & Budgeting:** `₹14,999 per month onwards`
  - Monthly MIS reports
  - Budget preparation
  - Budget vs actual analysis
  - Cash-flow forecast
  - Profitability & KPI dashboards
  - Management review pack
- **Pricing Transparency Note:** Explains how transaction volume, entity type, and headcount influence final agreed retainers while keeping baseline starting rates firm.

### 4. Target Customers (Page 5)
Four targeted segments with specific operational value propositions:
- **Individuals & Freelancers:** Tax return preparation and organised personal records.
- **Proprietors & Partnerships:** Books, GST support, TDS and business reporting.
- **Startups, LLPs & Companies:** Accounting, recurring compliance and management reports.
- **SMEs & Manufacturers:** Inventory, costing, working capital and financial controls.

### 5. How It Works: Four-Stage Working Method (Page 4)
- **01 Understand:** Confirm entity, needs, deadlines and transaction volumes.
- **02 Scope & onboard:** Agree proposal, document checklist and timeline.
- **03 Prepare & review:** Prepare and reconcile records; review before submission.
- **04 Deliver & track:** Share reports, evidence and upcoming actions.

### 6. Built-in Operating Controls (Page 4)
All six client governance controls are prominently presented:
1. **Scope before work:** Written inclusions, exclusions, responsibilities and extra-work fees.
2. **One task register:** Owner, due date, reviewer, status, dependency and evidence link.
3. **Deadline & evidence:** Calendar, client cut-offs and proof of filing/payment.
4. **Review before release:** Maker-checker review and required client approval.
5. **Bill for all work:** Agreed advance/invoice, receivables and separate extra-work billing.
6. **Measure profitability:** Client-wise time, costs, collections and effective fee per hour.

### 7. Certificates & Documentation (Page 5)
- **Financial Documentation:** Turnover and sales reconciliation schedules, net worth statements, provisional/projected statements, CMA data & loan packs, stock/debtors/creditors schedules, fund utilisation records, tender packs, GST turnover & books reconciliation.
- **Professional Partner Coordination:** CA certificates and eligible attestations, statutory & tax audit coordination, cost certification, secretarial ROC work, legal opinions, and technical reports.
- **Professional Scope Note (Prominently styled):**
  > *"Certificates, audits, attestations and reserved professional functions are issued or performed only by appropriately qualified and authorised professionals where required. Fees and acceptance depend on eligibility, verification and the recipient's prescribed format."*

### 8. Contact & Functional Enquiry Form (Page 5)
- **Service Area:** Noida · Delhi NCR · Remote support across India
- **Business Details Pending Confirmation Tags:**
  - Official Email: `advisory@finaxis.in` `[Add official email before launch]`
  - Contact Number: `+91 (Pending)` `[Add contact number before launch]`
  - Business Hours: `Mon – Sat: 9:30 AM – 6:30 PM` `[Add confirmed hours before launch]`
- **Required Intake Form Fields:**
  - Full Name
  - Phone Number
  - Email Address
  - Business Type (Dropdown matching client segments)
  - Service Required (All client services selectable & pre-fillable)
  - Brief Requirement / Deadline
- **Backend Processing:**
  - Validation on client & server
  - Automatic Reference ID generation (`FNV-YYYY-XXXX`)
  - MongoDB database storage via Mongoose with JSON file fallback
  - Desk Enquiry Viewer drawer for testing & lead verification

### 9. Legal & Compliance Documentation
- **Privacy Policy:** Compliant with India's DPDP Act and IT Act regarding financial confidentiality.
- **Terms of Service:** Defines scope before work, document cut-off adherence, maker-checker sign-offs, and billing policies.
- **Professional Disclaimer:** Statutory disclosures on non-CA advisory positioning, partner network coordination, and indicative starting rates.

---

## 🛠️ Technology Stack & Architecture

```
FINVORA/
├── client/                     # Frontend (React 19, Vite, Lucide Icons)
│   ├── public/
│   │   └── favicon.svg         # Official FINAXIS midnight green & brushed gold brand favicon
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx              # Coordinated top banner & navigation
│   │   │   ├── Hero.jsx                # Page 1 headline, CTAs & service desk card
│   │   │   ├── Overview.jsx            # Layout at a glance & brand palette
│   │   │   ├── Services.jsx            # 4 categories, search & direct intake links
│   │   │   ├── Packages.jsx            # 3 packages with ₹ starting rates & estimator
│   │   │   ├── HowItWorks.jsx          # 4-stage business process
│   │   │   ├── OperatingControls.jsx   # 6 operational governance controls
│   │   │   ├── TargetCustomers.jsx     # 4 client business stages
│   │   │   ├── Certificates.jsx        # Financial docs, partner coordination & scope note
│   │   │   ├── EnquirySection.jsx      # On-page consultation form & contact info
│   │   │   ├── FAQSection.jsx          # Accordion FAQs
│   │   │   ├── Footer.jsx              # Brand footer, links, and disclosures
│   │   │   ├── EnquiryModal.jsx        # Pop-up consultation intake modal
│   │   │   ├── AdminEnquiriesModal.jsx # Lead inspection drawer for client preview
│   │   │   └── LegalModal.jsx          # Privacy, Terms & Disclaimer modals
│   │   ├── App.jsx                     # Master state & smooth link handlers
│   │   ├── App.css                     # Dedicated responsive component styling
│   │   ├── index.css                   # Global design tokens & typography
│   │   └── main.jsx
│   ├── vite.config.js
│   └── package.json
│
├── server/                     # Backend (Node.js, Express, MongoDB Mongoose & Better Auth)
│   ├── models/
│   │   └── Enquiry.js          # Mongoose schema with strict validation
│   ├── data/
│   │   ├── enquiries.json      # Persistent local fallback store for enquiries
│   │   └── auth.sqlite         # Persistent local fallback store for Better Auth
│   ├── auth.js                 # Better Auth server configuration (Dual MongoDB/SQLite)
│   ├── server.js               # REST API, Better Auth handler & static dist host
│   └── package.json
│
└── package.json                # Root orchestrator with concurrently
```

---

## 🛠️ Available npm Scripts

Run these from the **project root**:

| Script | Command | Description |
|---|---|---|
| Dev mode (recommended) | `npm run dev` | Starts API + Client together with hot reload |
| Build frontend | `npm run build` | Compiles React app into `client/dist/` |
| Production server | `npm start` | Serves built app via Express on port 5000 |
| Backend only | `npm run server` | Starts Express API alone |
| Frontend only | `npm run client` | Starts Vite dev server alone |

### Production Mode

```bash
npm run build   # Build the React frontend
npm start       # Serve everything via Express on http://localhost:5000
```

---

## 🔐 Better Auth (Email/Password & Google Authentication)

FINAXIS integrates **Better Auth** with both Email/Password (instant activation without email verification) and Google OAuth, alongside an isolated `/admin` portal with RBAC, 2FA, private document vaulting, and audit logging:

- **Email & Password**: Enabled out-of-the-box with `requireEmailVerification: false`. Users can register and sign in immediately.
- **Google OAuth**: Integrated via `socialProviders.google`. To enable live Google Sign-In, add your credentials in `.env`:
  ```env
  GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
  GOOGLE_CLIENT_SECRET=your-google-client-secret
  ```
  *Authorized Redirect URI for Google Cloud Console:* `http://localhost:5000/api/auth/callback/google`
- **Dual-Database Adapter**: Better Auth seamlessly connects to MongoDB if available, or automatically falls back to an embedded SQLite database (`server/data/auth.sqlite`) using Node.js's native `node:sqlite` driver so the authentication system works 100% offline and in all development environments.
- **Navbar Integration**: Includes a sleek **Log In / Sign Up** button that transitions into an active account profile dropdown (with avatar, user email, quick links, and **Sign Out** button) once authenticated.

---

## 🔍 Pre-Launch Client Checklist
Before taking the website live to the public:
1. **Confirm Business Email:** Replace temporary email with client's confirmed Google Workspace / corporate email.
2. **Confirm Phone / WhatsApp:** Insert confirmed customer service telephone number.
3. **Verify Registered Office:** Update physical registered office address in footer.
4. **Form Routing:** Optionally attach automated SMTP notification / Webhook to push new enquiries directly to client's CRM.
