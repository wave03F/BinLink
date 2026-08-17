# Technical Debt Register

Last updated: 2026-08-11

---

## 🔴 High Priority

### 1. `as any` cast on JWT signAsync
**File:** `backend/src/auth/auth.service.ts` (lines ~222-230)  
**Reason:** `@nestjs/jwt` v11 changed `expiresIn` to `StringValue` type (not plain `string`). Our config reads from env as `string`.  
**Risk:** No compile-time warning if NestJS JWT changes types again in future versions.  
**Fix:** Pin `@nestjs/jwt` version or create a typed wrapper that handles the conversion.

### 2. ~~localStorage fallback for JWT tokens~~ — RESOLVED
**Status:** REMOVED. Auth store no longer stores tokens. Cookies are sole auth mechanism.  
**Remaining:** Backend still returns tokens in JSON response body (for Swagger testing). This is acceptable as long as frontend doesn't store them.

---

## 🟡 Medium Priority

### 3. Docker PostgreSQL on port 5433
**File:** `docker-compose.dev.yml`, `backend/.env`  
**Reason:** Host machine has PostgreSQL installed on 5432, Docker maps to 5433 to avoid clash.  
**Risk:** New team members may not know about the non-standard port. CI/deployment scripts need to match.  
**Fix:** Document in README (done). Consider adding to `.env.example` with comment. CI should use standard 5432 (no host PG clash).

### 4. autoLoadEntities: true
**File:** `backend/src/app.module.ts`  
**Reason:** Glob pattern `__dirname + '/**/*.entity{.ts,.js}'` failed on Windows with spaces in path. `autoLoadEntities` uses `TypeOrmModule.forFeature()` registrations instead.  
**Risk:** If a module forgets to register an entity in `forFeature()`, it won't be loaded. Production build path differences are eliminated (good), but dev-only entities could slip through.  
**Fix:** Acceptable as-is. All modules already register entities. Add E2E test that verifies all tables exist.

### 5. No E2E test against real database
**File:** `backend/test/`  
**Reason:** Current tests mock repositories. No test verifies actual PostgreSQL operations.  
**Fix:** Add docker-compose test environment + Supertest E2E tests that hit real DB.

---

## 🟢 Low Priority / Nice-to-have

### 6. Frontend test coverage is minimal
**Status:** Calculation logic + useDebounce tested. No component/integration tests.  
**Fix:** Add Vitest + React Testing Library. Priority: auth flow, DataTable, CustomerForm.

### 7. Recharts not used yet
**Status:** Installed but dashboard uses simple grid cards instead of charts.  
**Fix:** Add line/bar charts to Dashboard and Reports pages when data volume justifies it.

### 8. Zustand persist stores tokens redundantly
**File:** `frontend/src/lib/auth-store.ts`  
**Reason:** Stores `accessToken` + `refreshToken` in Zustand persist (which uses localStorage under the hood), plus `api.ts` also reads from localStorage directly.  
**Fix:** After httpOnly cookie migration is fully validated, remove token fields from Zustand persist entirely. Keep only `user` and `isAuthenticated`.

### 9. `docker-compose.dev.yml` version field
**Status:** Docker Compose shows warning about obsolete `version` field.  
**Fix:** Already removed in latest version. Verify all compose files.

---

## Decision Log

| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-08-11 | Use `autoLoadEntities` instead of glob | Windows path with spaces breaks glob |
| 2026-08-11 | Port 5433 for dev Docker PG | Avoid clash with host PostgreSQL |
| 2026-08-11 | httpOnly cookie + localStorage fallback | Gradual migration; Swagger still needs Bearer |
| 2026-08-11 | `as any` for JWT sign options | NestJS JWT v11 type incompatibility |
