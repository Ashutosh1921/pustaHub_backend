# PustakHub Backend — Astrology, Kundli & Spiritual E-Library API (`pustakhub_backend`)

`pustakhub_backend` is the **Node.js, MongoDB, Express/Next.js API, and Payload CMS** backend powering both the **PustakHub Jyotish Web Portal (`kundli_web`)** and the **PustakHub Mobile Application**. It handles high-precision Vedic astrology ephemeris calculations, 36-Guna Ashtakoota marriage matching, MongoDB persistence, authentication, protected PDF streaming, and Razorpay payments.

---

## Simple Project Overview

At its core, this backend serves two purposes:
1. **Real-Time Free Astrology Engine for Web (`kundli_web`):** Exposes public, CORS-enabled JSON endpoints (`/api/kundli_web/kundli` and `/api/kundli_web/milan`) that compute astronomical planetary positions, North Indian chart houses, doshas, and 36-Guna Ashtakoota match scores on demand.
2. **Full E-Library & Report Fulfillment Backend for Mobile:** Manages MongoDB collections for Users, E-Books, Bundles, Kundli Reports, Milan Reports, Orders, and Reading Progress, along with OTP/Google authentication, AWS S3 protected PDF streaming, and Razorpay payment verification.

---

## Table of Contents

- [Features & Functionality](#features--functionality)
- [Technologies Used](#technologies-used)
- [Application Architecture](#application-architecture)
- [MongoDB Collections](#mongodb-collections)
- [API Endpoints](#api-endpoints)
- [Setup & Installation Instructions](#setup--installation-instructions)
- [Running the Application](#running-the-application)
- [Testing, Debugging & Known Limitations](#testing-debugging--known-limitations)
- [AI Development Experience (Code0 VS Code Extension)](#ai-development-experience-code0-vs-code-extension)

---

## Features & Functionality

- **Astronomical Ephemeris Engine (`vedicKundli.ts`):** Uses `astronomy-engine` (VSOP87 & ELP2000) and Chitrapaksha (Lahiri) Ayanamsha to compute Lagna, Sun/Moon signs, Nakshatras, Padas, 12 Bhavas, Mangal Dosha, Shani Sade Sati, Kaal Sarp Yoga, and gemstone/mantra recommendations.
- **36-Guna Ashtakoota Engine (`ashtakootaMilan.ts`):** Computes Varna, Vashya, Tara, Yoni, Graha Maitri, Gana, Bhakoot, and Nadi scores along with classical Nadi/Bhakoot/Manglik cancellation rules.
- **Dedicated Web Namespaced APIs (`/api/kundli_web/*`):** Cleanly separates public web portal requests from mobile app endpoints with full CORS & `OPTIONS` preflight support.
- **MongoDB Data Persistence:** 10 Mongoose-backed Payload collections with role-based access control (`isAdmin`, `isAstrologer`, `authenticated`, `isPurchasedOwner`).
- **Authentication & Order Fulfillment:** Google Sign-In, phone OTP verification, JWT sessions, Razorpay order creation/verification/webhooks, and automated PDF generation (`pdf-lib`) for Kundli & Milan reports.

---

## Technologies Used

- **Runtime & Framework:** Node.js, Next.js 16 (App Router API Routes), TypeScript
- **CMS & ODM:** Payload CMS 3, `@payloadcms/db-mongodb` (Mongoose), Lexical Rich Text Editor
- **Database:** MongoDB (Local / MongoDB Atlas)
- **Astrology & PDF:** `astronomy-engine`, `pdf-lib`, `sharp`
- **Payments, Auth & Storage:** Razorpay SDK, Firebase Admin / Auth, JSON Web Tokens (`jsonwebtoken`), AWS S3 (`@aws-sdk/client-s3`)
- **AI Tooling:** Code0 VS Code Extension (`frigga.code0`)

---

## Application Architecture

```text
pustakhub_backend/
├── src/
│   ├── payload.config.ts               # MongoDB connection, collections, S3 plugin & admin config
│   ├── access/                         # Role & ownership guards (isAdmin, authenticated, isPurchasedOwner)
│   ├── collections/                    # MongoDB schemas (Users, Books, Bundles, Kundlis, MilanReports, Orders, etc.)
│   ├── globals/
│   │   └── AppInfo.ts                  # Global app metadata & config
│   ├── services/
│   │   ├── vedicKundli.ts              # VSOP87 + Lahiri Ayanamsha Kundli calculator
│   │   ├── ashtakootaMilan.ts          # 36-Guna Ashtakoota matching service
│   │   ├── kundliPdfGenerator.ts       # PDF generator for Birth Kundli reports
│   │   ├── milanPdfGenerator.ts        # PDF generator for Match Making reports
│   │   ├── orderFulfillment.ts         # Idempotent payment & report fulfillment engine
│   │   ├── razorpay.ts                 # Payment gateway integration
│   │   ├── firebase.ts                 # Auth verification helpers
│   │   ├── sms.ts                      # OTP delivery service
│   │   └── storage.ts                  # S3 / local storage helpers
│   └── app/
│       └── api/
│           ├── kundli_web/             # Dedicated Web APIs (CORS enabled)
│           │   ├── kundli/route.ts     # POST /api/kundli_web/kundli
│           │   └── milan/route.ts      # POST /api/kundli_web/milan
│           ├── kundli/                 # App Kundli calculation & PDF download
│           ├── milan/                  # App Milan calculation, history & PDF download
│           ├── auth/                   # Google login, OTP send/verify, profile update
│           ├── payments/               # Razorpay create-order, verify, status, webhook
│           ├── bundles/                # Book bundle endpoints
│           ├── pdf/                    # Protected PDF stream & view endpoints
│           └── appinfo/                # App metadata endpoint
├── .env.example
└── package.json
```

---

## MongoDB Collections

Configured via Mongoose in `src/payload.config.ts`:
- `Users` — Seekers, astrologers, and admins
- `Kundlis` — Generated birth chart records and coordinates
- `MilanReports` — Stored 36-Guna match reports
- `Books` & `Bundles` — Sacred digital library catalog
- `Orders` — Payment status, Razorpay order IDs, and fulfillment tracking
- `UserLibrary` & `ReadingProgress` — Unlocked books and reading state
- `Media` & `ProtectedMedia` — Public assets and S3-protected PDF documents

---

## API Endpoints

### Web Portal Endpoints (`/api/kundli_web/*`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` / `OPTIONS` | `/api/kundli_web/kundli` | Calculates full Birth Kundli (`{ fullName, dob, tob, pob, gender }`) |
| `POST` / `OPTIONS` | `/api/kundli_web/milan` | Calculates 36-Guna Ashtakoota Match Making (`{ groom, bride }`) |

### Mobile App & Platform Endpoints
| Group | Endpoints | Description |
| :--- | :--- | :--- |
| **Auth** | `/api/auth/google`, `/api/auth/send-otp`, `/api/auth/verify-otp`, `/api/auth/profile` | User authentication & profile management |
| **Kundli & Milan** | `/api/kundli/calculate`, `/api/kundli/download`, `/api/milan`, `/api/milan/history`, `/api/milan/download` | Calculation, history & PDF report download |
| **Payments** | `/api/payments/create-order`, `/api/payments/verify`, `/api/payments/status`, `/api/payments/webhook` | Razorpay checkout & idempotent fulfillment |
| **Library** | `/api/bundles`, `/api/pdf/stream/[fileId]`, `/api/pdf/view/[fileId]`, `/api/appinfo` | Catalog & protected PDF streaming |

---

## Setup & Installation Instructions

### Prerequisites
- **Node.js** v20+ and **npm** (or `pnpm`)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017/pustakhub`) or a MongoDB Atlas connection string

### 1. Install Dependencies
```bash
cd pustakhub_backend
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your values:
```bash
cp .env.example .env
```
Minimum required variables to run locally:
```env
DATABASE_URL=mongodb://127.0.0.1:27017/pustakhub
PAYLOAD_SECRET=your-random-secret-key
```
*(Optional for full S3, Razorpay, and Firebase features: configure `AWS_*`, `RAZORPAY_*`, and `FIREBASE_*` as listed in `.env.example`.)*

---

## Running the Application

### Development Server (Port `4000`)
```bash
cd pustakhub_backend
npm run dev
```
- API Base URL: `http://localhost:4000/api`
- Payload Admin Portal: `http://localhost:4000/admin`

### Typecheck, Lint & Production Build
```bash
npx tsc --noEmit
npm run build
npm run start
```

---

## Testing, Debugging & Known Limitations

### Major Workflows Tested
- **TypeScript & Schema Validation:** Verified `npx tsc --noEmit` passes with zero errors across all services, collections, and API routes.
- **API Input Validation:** Verified `POST /api/kundli_web/kundli` and `POST /api/kundli_web/milan` reject missing `dob` or missing `groom`/`bride` payloads with `400 Bad Request`, and return `200 OK` with `{ ok: true, source: 'kundli_web', data }` on valid input.
- **CORS Preflight Verification:** Added `OPTIONS` handlers and `Access-Control-Allow-Origin: *` headers so cross-origin browser requests from `kundli_web` (`localhost:3000`) succeed without browser blocking.

### Known Limitations
- **City Coordinate Dictionary:** `vedicKundli.ts` resolves cities from an internal dictionary (`CITY_COORDINATES`) unless explicit `latitude` and `longitude` are sent in the request body; unrecognized cities default to Varanasi coordinates.
- **Timezone Default:** Defaults to IST (`timezoneOffset: 5.5`) when not explicitly supplied.
- **E2E Suite Setup:** While Vitest and Playwright configs exist in `package.json`, full automated regression coverage for the new `/api/kundli_web/*` routes has been verified manually via API requests and TypeScript checks rather than automated specs.

---

## AI Development Experience (Code0 VS Code Extension)

During development of the web-ready backend routes and architecture, I used the **Code0 VS Code Extension** (`https://marketplace.visualstudio.com/items?itemName=frigga.code0`) and independently verified every change:

1. **Web API Route Namespacing (`/api/kundli_web/*`):** Used Code0 to scaffold dedicated `POST` endpoints (`kundli/route.ts` and `milan/route.ts`) wrapping `generateVedicKundli` and `matchKundlis` without disrupting mobile app endpoints; verified responses via HTTP POST tests and inspected the `source: 'kundli_web'` tag.
2. **CORS & Browser Preflight Handling:** Used Code0 to add `OPTIONS` handlers and consistent `corsHeaders` across success and error (`400`/`500`) branches; verified browser DevTools Network tab calls no longer fail preflight checks.
3. **Input Validation & Error Boundary Standardization:** Used Code0 to review request body parsing (`dob`, `groom`, `bride`, numeric `latitude`/`longitude`/`timezoneOffset` coercion) and ensure clean JSON errors; verified with malformed requests.
4. **Type Safety & Static Analysis:** Used Code0 while aligning TypeScript types between backend services (`vedicKundli.ts`, `ashtakootaMilan.ts`) and frontend API clients (`kundli_web/src/lib/api.ts`); verified with `npx tsc --noEmit`.
