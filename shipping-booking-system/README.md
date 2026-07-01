# Liners Booking Monitoring System

A full-stack shipping line booking monitoring application covering five departmental modules: **CSR**, **Dispatching**, **Documentation**, **Equipment Control (Branch)**, and **Billing**.

## Architecture

- **Backend:** Node.js + Express + MySQL
- **Frontend:** Vanilla HTML/CSS/JS (served by Express)
- **Auth:** Session-based login with department + branch RBAC

### Process Model (OUT/IN)

- **OUT (Outbound):** Processes at the booking's **origin branch** — CSR-OUT, DISP-OUT, DOCS-OUT
- **IN (Inbound):** Processes at the booking's **destination branch** — CSR-IN, DISP-IN, DOCS-IN, EC-IN
- **Billing:** Centralized; closes the booking after both branches complete

```
CSR-OUT → DISP-OUT → DOCS-OUT → [In Transit] → CSR-IN → DISP-IN → DOCS-IN → EC-IN → Billing → Closed
```

## Quick Start

### Prerequisites

- Node.js 18+
- MySQL 8.0+ (XAMPP or standalone)

### Setup

```bash
cd shipping-booking-system
cp .env.example .env
# Edit .env with your MySQL credentials

npm install
npm run db:setup    # Creates database, tables, and seed data
npm start           # http://localhost:3000
```

### Demo Accounts

| Username   | Department         | Branch | Password     |
|------------|--------------------|--------|--------------|
| admin      | CSR (superuser)    | MNL    | password123  |
| csr.mnl    | CSR                | MNL    | password123  |
| csr.ceb    | CSR                | CEB    | password123  |
| disp.mnl   | Dispatching        | MNL    | password123  |
| disp.ceb   | Dispatching        | CEB    | password123  |
| docs.mnl   | Documentation      | MNL    | password123  |
| docs.ceb   | Documentation      | CEB    | password123  |
| ec.ceb     | Equipment Control  | CEB    | password123  |
| billing    | Billing            | MNL    | password123  |

## Project Structure

```
shipping-booking-system/
├── public/                    # Frontend (login, dashboard, module UIs)
│   ├── index.html
│   ├── dashboard.html
│   ├── css/style.css
│   ├── js/api.js
│   └── modules/
│       ├── csr/
│       ├── dispatching/
│       ├── documentation/
│       ├── equipment-control/
│       └── billing/
├── server/
│   ├── server.js
│   ├── config/db.js
│   ├── middleware/auth.js
│   ├── routes/                # API routes per module
│   └── utils/helpers.js
├── database/
│   ├── schema.sql             # Full DDL
│   ├── seed_masterdata.sql    # Master data + demo users
│   └── setup.js               # One-command DB setup
└── package.json
```

## Database Schema

### Master Tables
`branches`, `departments`, `users`, `roles_permissions`, `ports`, `terminal_depots`, `places`, `vessels`, `customers`, `shippers`, `consignees`, `reference_number_sequences`

### Transactional Tables (per sub-process)
`bookings` (header), `booking_csr_in`, `booking_dispatch_out/in`, `booking_dispatch_hustling_out/in`, `booking_docs_out/in`, `booking_docs_hustling_out`, `booking_ec_hustling_in`, `booking_ec_in`, `billing`

### System Tables
`audit_log`, `attachments`

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST   | `/api/auth/login` | Login |
| GET    | `/api/auth/me` | Current session |
| GET    | `/api/bookings` | List bookings (branch-filtered) |
| POST   | `/api/bookings` | Create booking (CSR-OUT) |
| PUT    | `/api/bookings/:id/csr-out` | Update CSR-OUT |
| PUT    | `/api/bookings/:id/csr-in` | Update CSR-IN |
| PUT    | `/api/dispatching/:id/:subModule` | Update dispatch sub-process |
| PUT    | `/api/documentation/:id/:subModule` | Update docs sub-process |
| PUT    | `/api/equipment-control/:id/:subModule` | Update EC sub-process |
| PUT    | `/api/billing/:id` | Update billing |
| GET    | `/api/masterdata/*` | Ports, depots, places, vessels, etc. |

## RBAC

- Each user belongs to one **Department** (determines module access) and one **Branch** (determines OUT/IN side)
- Permission levels: None (0) → View (1) → Edit own branch (2) → Edit all branches (3)
- Billing has broad read access across modules

## Master Data

Seed data includes representative samples from the MASTERDATA_.xlsx structure:
- 9 ports, 8 branches, 5 vessels, ~40 terminal depots, 44 places (full 883-place list can be imported from Excel)
- 8 customers, 6 shippers, 7 consignees

## Open Items (from design doc)

- Confirm full branch list vs. port list
- Confirm whether Billing is centralized or per-branch
- Confirm Administrator role for master data maintenance
- Confirm Equipment Control on Outbound side (currently inbound-only per master data)
- Confirm numbering format conventions for auto-generated references
