# Sales CRM Platform

A full-stack web application for managing sales pipelines, customers, leads, deals, and quotations. Built for sales teams who need visibility from first contact to closed deal.

## Features

- **Customer & Contact Management** — Companies, individuals, contacts with auto-generated codes
- **Lead Tracking & Scoring** — Configurable scoring rules, temperature calculation (Cold/Warm/Hot)
- **Deal Pipeline** — Kanban board, drag-and-drop stage changes, full stage history
- **Quotations** — Dynamic line items, automatic calculation, status workflow (Draft → Sent → Accepted)
- **Products & Categories** — SKU management, numeric pricing (no floating point issues)
- **Dashboard & Reports** — Revenue, conversion rates, pipeline value, salesperson performance
- **Activities & Tasks** — Timeline, priority management, polymorphic linking to any entity
- **Notifications** — Event-driven (lead scored hot, deal won, quotation accepted)
- **File Storage** — S3-compatible (MinIO), signed download URLs
- **RBAC** — 4 roles, 35 permissions, row-level data visibility
- **Security** — httpOnly cookie auth, CSP headers, rate limiting, bcrypt

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | NestJS 11, TypeScript, TypeORM, PostgreSQL 16 |
| Frontend | Next.js 15 (App Router), TypeScript, Tailwind CSS, shadcn/ui |
| State | Zustand (auth), TanStack React Query (server state) |
| Forms | React Hook Form + Zod validation |
| Auth | JWT in httpOnly cookies, Passport, bcrypt |
| Infra | Docker Compose, Redis, MinIO (S3), Nginx |

## Quick Start

### Prerequisites

- Node.js 22+
- Docker & Docker Compose

### 1. Clone and install

```bash
git clone <repo-url>
cd sales-crm-platform

# Backend
cd backend
cp .env.example .env
npm install

# Frontend
cd ../frontend
cp .env.example .env.local
npm install --legacy-peer-deps
```

### 2. Start infrastructure

```bash
# From project root
docker compose -f docker-compose.dev.yml up -d
```

This starts PostgreSQL (port 5433), Redis (6379), and MinIO (9000).

> **Note:** Port 5433 is used because 5432 is often occupied by a local PostgreSQL installation.

### 3. Run backend

```bash
cd backend
npx nest build --tsc
node dist/main.js
```

Backend runs at http://localhost:4000  
Swagger docs at http://localhost:4000/api/docs

### 4. Seed demo data

```bash
cd backend
npx ts-node -r tsconfig-paths/register src/database/seeds/run-seed.ts
```

### 5. Run frontend

```bash
cd frontend
npm run dev
```

Frontend runs at http://localhost:3001 (or 3000 if available)

### Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@example.com | Admin@123 |
| Sales Manager | manager@example.com | Manager@123 |
| Sales | sales@example.com | Sales@123 |

> These are demo credentials. Change all passwords before any production deployment.

## Project Structure

```
sales-crm-platform/
├── backend/
│   ├── src/
│   │   ├── auth/           # JWT + httpOnly cookie auth
│   │   ├── users/          # User CRUD + RBAC
│   │   ├── roles/          # Role management
│   │   ├── permissions/    # Permission management
│   │   ├── customers/      # Customer CRUD + auto codes
│   │   ├── contacts/       # Contact management
│   │   ├── leads/          # Lead + scoring + conversion
│   │   ├── lead-sources/   # Configurable lead sources
│   │   ├── lead-activities/# Activity tracking + scoring trigger
│   │   ├── deals/          # Deal CRUD + stage changes
│   │   ├── deal-stages/    # Pipeline & stage config
│   │   ├── products/       # Product catalog + categories
│   │   ├── quotations/     # Quotation + items (transactional)
│   │   ├── activities/     # Central activity + task system
│   │   ├── dashboard/      # Aggregation queries
│   │   ├── reports/        # 7 report types
│   │   ├── notifications/  # Event-driven notifications
│   │   ├── files/          # S3 file storage
│   │   ├── common/         # Guards, filters, decorators, DTOs
│   │   └── database/       # Migrations, seeds
│   ├── test/               # E2E tests
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/            # Next.js App Router pages
│   │   ├── components/     # Layout + shared components
│   │   ├── hooks/          # Custom React Query hooks
│   │   ├── services/       # API service layer
│   │   └── lib/            # Utils, auth store, validations
│   ├── Dockerfile
│   └── package.json
├── nginx/                  # Production reverse proxy
├── docker-compose.yml      # Full production stack
├── docker-compose.dev.yml  # Dev infrastructure only
├── docker-compose.prod.yml # Production with nginx
└── TECH_DEBT.md            # Known technical debt register
```

## API

All endpoints use prefix `/api/v1`. Full documentation available via Swagger UI at `/api/docs`.

### Response Format

```json
// Success
{ "success": true, "data": { ... }, "meta": { "page": 1, "totalItems": 50 } }

// Error
{ "success": false, "error": { "code": "CUSTOMER_NOT_FOUND", "message": "..." } }
```

### Key Endpoints

| Module | Endpoints | Auth |
|--------|-----------|------|
| Auth | login, refresh, logout, profile, change-password | Public / JWT |
| Customers | CRUD + search/filter/pagination | Permission-based |
| Leads | CRUD + convert to deal | Permission-based |
| Deals | CRUD + stage change + Kanban view | Permission-based |
| Quotations | CRUD + send/accept/reject + items | Permission-based |
| Dashboard | overview, pipeline, sales-performance | JWT |
| Reports | sales, leads, conversion, revenue, pipeline, salesperson, quotations | reports:read |

## Authentication Flow

```
Browser → POST /api/v1/auth/login (same-origin via Next.js proxy)
Backend → Sets httpOnly cookies (accessToken + refreshToken)
Browser → Auto-sends cookies on subsequent requests
Backend → Reads from req.cookies (fallback: Authorization header for Swagger)
```

- Tokens never stored in JavaScript/localStorage
- `sameSite: 'lax'` protects against CSRF (same-origin architecture)
- `secure: true` enforced in production (HTTPS)

## Testing

```bash
cd backend
npx jest --no-coverage --forceExit
```

55 unit tests covering: Auth, Customers, Leads (scoring), Deals (stage transitions), Quotations (calculation), RBAC Guards.

## Production Deployment

```bash
# Copy and configure environment
cp .env.production.example .env

# Start full stack
docker compose -f docker-compose.prod.yml up -d --build
```

Services: Nginx (port 80) → Frontend + Backend, PostgreSQL, Redis, MinIO.

## Environment Variables

### Backend (.env)

| Variable | Description | Default |
|----------|-------------|---------|
| PORT | Server port | 4000 |
| DATABASE_HOST | PostgreSQL host | localhost |
| DATABASE_PORT | PostgreSQL port | 5433 |
| DATABASE_NAME | Database name | sales_crm |
| DATABASE_USER | Database user | postgres |
| DATABASE_PASSWORD | Database password | postgres |
| JWT_SECRET | JWT signing key | (required) |
| JWT_REFRESH_SECRET | Refresh token key | (required) |
| REDIS_HOST | Redis host | localhost |
| S3_ENDPOINT | MinIO/S3 endpoint | http://localhost:9000 |
| CORS_ORIGIN | Allowed origins | http://localhost:3000,http://localhost:3001 |

### Frontend (.env.local)

| Variable | Description | Default |
|----------|-------------|---------|
| NEXT_PUBLIC_API_URL | Backend URL (used by proxy + SSR) | http://localhost:4000 |

## License

MIT
