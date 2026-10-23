# NAIRAHELP — Production Architecture, Security Audit & Deployment Guide

**NAIRAHELP** is a Nigerian-focused digital service marketplace and financial empowerment platform built for everyday Nigerians, skilled service providers, freelancers, students, and small businesses.

---

## 1. Executive Codebase Audit & Remediation Summary

### A. Critical Security Vulnerabilities Identified & Fixed
1. **Horizontal Privilege Escalation (IDOR) in Profile & Services APIs**:
   - *Before*: `PATCH /api/profile` accepted an arbitrary `userId` in the JSON request body without verifying that the authenticated caller owned that account, and `DELETE /api/provider/services/:id` deleted any service by ID without checking provider ownership.
   - *Remediated*: Added strict ownership verification in `PATCH /api/profile` and `DELETE /api/provider/services/:id`, plus prevented privilege escalation to `admin` in `POST /api/auth/update-role`.
2. **Unsigned Bearer Token Spoofing**:
   - *Before*: Authentication accepted raw `Bearer user-<id>` tokens without cryptographic signatures.
   - *Remediated*: Implemented HMAC-SHA256 signed session tokens (`src/lib/security.ts`) alongside Firebase Admin JWT verification and active account status checks (`suspended`/`banned` users are immediately rejected at the middleware layer).
3. **Payment Verification & Webhook Integrity**:
   - *Before*: `/api/payments/verify` lacked idempotency protection and Paystack HMAC webhook verification.
   - *Remediated*: Upgraded `src/lib/payments.ts` and `/api/payments/*` with integer-only Naira/Kobo validation, idempotency checks (preventing double-crediting), and `x-paystack-signature` HMAC-SHA512 webhook verification (`POST /api/payments/webhook`).
4. **HTTP Security Headers & Endpoint Rate Limiting**:
   - *Remediated*: Added `securityHeadersMiddleware` (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) and endpoint rate limiters (`authRateLimiter`, `aiRateLimiter`, `financialWriteLimiter`).

---

## 2. Core Product Modules

1. **Verified Nigerian Service Marketplace & Escrow**:
   - Browse verified local professionals (Electricians, Plumbers, AC Technicians, Generator Engineers, Cleaners, Solar Installers) with real-time search by service name, specialty, or neighborhood.
   - 100% Paystack Escrow protection with 5-digit customer completion codes before provider payout release.
   - Real-time WhatsApp-style messaging with read receipts (`✓` sent, `✓✓` read) and unread counters.
2. **Nigerian Financial Hub, Budgeting & Savings Suite (`₦ Financial Hub & Grants`)**:
   - **Income & Expense Ledger**: Track salary, side-hustle, business revenue, and daily expenses (Food, Transport/Fuel, Power/NEPA/Gen, Data/Airtime, Rent, Family/Black Tax).
   - **Monthly Naira Budget Planner**: Set monthly spending limits, allocate category budgets, and monitor live progress bars with 80%+ overspending alerts.
   - **Target Savings Goals**: Track Emergency Funds, Rent Reserves, Japa/Tuition, or Business Equipment goals with instant contribution top-ups.
   - **Interactive Financial Calculators**:
     - *Emergency Fund Calculator* (3–6 months essential survival target).
     - *50/30/20 Naira Rule Splits* (Needs, Financial Goals/Savings, Lifestyle/Family Support).
     - *Debt Payoff Estimator* (Monthly repayment schedule & interest estimation).
     - *Target Goal Date Calculator* (Months required to hit a Naira target).
   - **AI Financial Literacy & Budgeting Coach**: Server-side Gemini 2.5 Flash advisor tailored to Nigerian economic realities with strict compliance guardrails and zero PII transmission.
   - **Verified Nigerian Opportunities Hub**: Curated, scam-free directory of official grants, fellowships, and credit schemes (3MTT, SMEDAN, TEF, BOI, NELFUND, LSETF) with bookmarking and status tracking.
3. **Isolated Multi-Layer Root Admin System (`/admin/*`)**:
   - Accessible only via the hidden 30%-opacity footer shield (3 rapid clicks or 3-second long press) or `/admin-access-secure-vicado-2025`.
   - 4-Factor authentication (Email/Bcrypt Password -> 6-Digit PIN -> OTP -> Secret Security Key) with 3-strike lockout and full audit trail logging.

---

## 3. Local Development & Setup

### Prerequisites
- Node.js 20+
- PostgreSQL 15+ (Cloud SQL, Supabase, or local PostgreSQL)

### Installation
```bash
npm install
cp .env.example .env
```

### Database Schema Sync
```bash
npx drizzle-kit push --config=src/db/drizzle.config.ts
```

### Start Development Server
```bash
npm run dev
```
The full-stack Express + Vite server starts on `http://localhost:3000`.

### Production Build & Verification
```bash
npm run lint
npm run build
npm start
```

---

## 4. Production Deployment Checklist (GitHub + Cloud Run / Render / Railway / Vercel)

- [ ] Set `NODE_ENV=production`
- [ ] Configure `DATABASE_URL` pointing to your production PostgreSQL instance with SSL enabled
- [ ] Set strong 64-character hex secrets for `SESSION_SECRET` and `ROOT_ADMIN_JWT_SECRET`
- [ ] Set `GEMINI_API_KEY` on the server environment (never prefix with `VITE_`)
- [ ] Set `PAYSTACK_SECRET_KEY` and `VITE_PAYSTACK_PUBLIC_KEY` and configure Paystack Webhook URL to `https://<your-domain>/api/payments/webhook`
- [ ] Verify `/api/health` returns HTTP 200 `{ "status": "healthy" }`
