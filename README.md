<div align="center">

<img src="public/icon-192.png" alt="SecondServe Logo" width="76" height="76" />

# SecondServe — Food for Everyone
**Mangaud FoodHelp · Mumbai Surplus Food Rescue Platform**

[![License: MIT](https://img.shields.io/badge/License-MIT-233d2c?style=for-the-badge)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-233d2c?style=for-the-badge&logo=typescript&logoColor=white)](tsconfig.json)
[![React 19](https://img.shields.io/badge/React-19-233d2c?style=for-the-badge&logo=react&logoColor=white)](package.json)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-c86d51?style=for-the-badge&logo=firebase&logoColor=white)](firestore.rules)
[![Gemini AI](https://img.shields.io/badge/Gemini-Voice%20%26%20NLA-233d2c?style=for-the-badge&logo=googlegemini&logoColor=white)](server.ts)
[![SRS Tests](https://img.shields.io/badge/SRS%20Tests-6%2F6%20Passing-233d2c?style=for-the-badge)](src/utils/rescueEngine.test.ts)

*Good food belongs on tables, not in closing-shift bins.*

[Visual Preview](#-visual-showcase) • [Architecture](#-system-architecture) • [RBAC Matrix](#-role-based-access-control) • [API & Data](#-api--project-metrics) • [Quick Start](#-quick-start)

</div>

---

## Visual Showcase

| Open Community Thali | BYO Dabba Mess Batch | Enterprise Hotel Bulk | Banquet Non-Veg Bulk |
| :---: | :---: | :---: | :---: |
| <img src="src/assets/images/veg-thali.jpg" width="180" alt="Veg Thali"/> | <img src="src/assets/images/dal-khichdi.jpg" width="180" alt="Dal Khichdi"/> | <img src="src/assets/images/bulk-rice-dal.jpg" width="180" alt="Bulk Rice & Dal"/> | <img src="src/assets/images/chicken-biryani.jpg" width="180" alt="Chicken Biryani"/> |
| **Veg · 1–4 Portions**<br/>`K.E.S. Shroff Canteen` | **Veg · BYO Dabba**<br/>`Annapurna Mess` | **Veg · NGO Bulk**<br/>`BKC Grand Pavilion` | **Non-Veg · NGO Bulk**<br/>`Imperial Banquets` |

---

## System Architecture

```mermaid
flowchart LR
  Visitor["Public Visitor / User / NGO / Donor / Admin"] -->|React 19 + Tailwind CSS| App["SecondServe Web App"]
  App -->|Auth + Atomic Transactions| Firebase[("Firebase Auth & Cloud Firestore")]
  App -->|NLA / Voice / Translation| Server["Express API Server"]
  Server -->|Extraction & Translation| GeminiText["Gemini 3.5 Flash Lite"]
  Server -->|Native Voice TTS: Kore| GeminiTTS["Gemini 2.5 Flash Preview TTS"]
  App -->|Offline QR Cache| PWA["Service Worker + Manifest"]
```

### End-to-End Rescue Flow

```mermaid
sequenceDiagram
  autonumber
  participant D as Food Donor
  participant AI as Gemini NLA / Offline Parser
  participant DB as Cloud Firestore
  participant C as Student / Verified NGO
  D->>AI: Paste or speak surplus ("40 veg thalis till 8 PM")
  AI-->>D: Canonical English draft + allergens
  D->>DB: Confirm freshness & publish listing
  C->>DB: Atomic transaction (reserve portions)
  DB-->>C: Single-use SS-XXXXXX + QR Pass + Gate Notes
  C->>D: Present QR Pass at pickup counter
  D->>DB: Scan QR (jsQR) -> Mark Collected & update Impact
```

---

## Role-Based Access Control

| Role | Portal & Visibility | Portion & Channel Rules | Verification & Safety |
| :--- | :--- | :--- | :--- |
| **Public Visitor** | Culinary landing page, 3-meal preview, live rescue counters | Read-only preview; prompted to Sign In / Join | Masked gate notes; no direct DB writes |
| **Individual Claimer** | Open Community feed, 3D Mumbai Map, My Claims, Impact | **1–4 portions** per meal; blocked from `enterprise_bulk` | `SS-XXXXXX` QR pass + 7-min check-in + 1x pass transfer |
| **Verified NGO** | All open batches + Enterprise Hotel & Banquet bulk trays | **10–300+ portions**; Darpan ID KYC vetted | Team runner reassignment + arrival temperature rejection |
| **Food Donor** | Create Listing, My Listings, Verify Pickup, Impact | 10s dish presets, voice/NLA, zero-fail offline parser | Mandatory freshness & allergen sign-off + QR scanner |
| **Platform Trust Admin** | Trust Console, 3D Mumbai Map, Impact | Approves/revokes NGO & Donor KYC; suspends abuse | Anti-reselling & food-safety governance |

---

## API & Project Metrics

<details open>
<summary><strong>Backend API Endpoints (Express + Rate Limited)</strong></summary>

| Endpoint | Method | Purpose | Guardrails |
| :--- | :---: | :--- | :--- |
| `/api/health` | `GET` | Service readiness probe | Security headers (`nosniff`, `DENY`) |
| `/api/extract-listing` | `POST` | Converts EN/HI/MR/GU text into canonical English draft | Zod/schema validation, 45 req/min limit |
| `/api/translate-listings` | `POST` | Translates active food cards into `en`, `hi`, `mr`, `gu` | Bounded batch size (12 items max) |
| `/api/voice-assistant` | `POST` | Multi-turn NLA assistant with dynamic language switching | Strict RBAC & PII/prompt-injection filter |
| `/api/voice-audio` | `POST` | Native audio transcription + intent (`MediaRecorder`) | Role isolation enforced server-side |
| `/api/voice-tts` | `POST` | Humanized Gemini native audio (`Kore`, 24 kHz WAV) | 500-char cap, single consistent voice |

</details>

<details>
<summary><strong>Verified Build & Test Snapshot</strong></summary>

| Metric | Observed Result |
| :--- | :--- |
| TypeScript Check (`npm run lint`) | **0 errors** |
| SRS Acceptance Suite (`rescueEngine.test.ts`) | **6 / 6 passing** (incl. AT-09 simultaneous stock lock) |
| App Bundle (`vite build`) | **199.81 kB** (`46.92 kB` gzip) |
| Food Image Assets (4 JPEGs) | **83.5 kB – 127.8 kB** each (lazy-loaded) |
| Installable PWA | `manifest.webmanifest` + `sw.js` + `192px`/`512px` icons |

</details>

---

## Quick Start

<details>
<summary><strong>1. Configure Environment & Firebase</strong></summary>

```bash
git clone https://github.com/daksheshsingh2351-ship-it/foodseva.git
cd foodseva
cp .env.example .env
```

Add your Gemini API key in `.env`:
```env
GEMINI_API_KEY="your_gemini_api_key"
```

Ensure `firebase-applet-config.json` points to your Firebase project, deploy `firestore.rules`, and enable **Email/Password** + **Google** in Firebase Authentication.

</details>

<details>
<summary><strong>2. Run Locally & Test</strong></summary>

```bash
npm install --legacy-peer-deps
npm run lint
npx tsx --test src/utils/rescueEngine.test.ts
npm run dev
```

Open **http://localhost:3000** (includes 5 Quick Test Demo Accounts inside the Sign-In popup alongside live Firebase Auth).

</details>

<details>
<summary><strong>3. Production Build & Start</strong></summary>

```bash
npm run build
NODE_ENV=production npm start
```

</details>

---

## License

Released under the [MIT License](LICENSE).
