# Environment Setup

## Prerequisites

- Node.js 20+
- pnpm 9+
- 48ID Spring Boot backend running on `localhost:8080`

---

## Quick Start

```bash
cd 48id-web
cp .env.example .env.local    # or create manually
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Environment Variables

| Variable              | Required | Default                                | Description                                                     |
| --------------------- | -------- | -------------------------------------- | --------------------------------------------------------------- |
| `BACKEND_URL`         | ✅       | `http://localhost:8080`                | 48ID backend base URL, without a trailing slash                 |
| `API_VERSION`         |          | `v1`                                   | Backend API version (`/api/v1`)                                 |
| `JWT_ISSUER`          |          | value of `BACKEND_URL`                 | Expected `iss` of access tokens; must match the backend's value |
| `JWKS_URL`            |          | `${BACKEND_URL}/.well-known/jwks.json` | Where the backend publishes its public signing keys             |
| `JWT_COOKIE_NAME`     |          | `auth-token`                           | Name of the HttpOnly access token cookie                        |
| `REFRESH_COOKIE_NAME` |          | `refresh-token`                        | Name of the HttpOnly refresh token cookie                       |

All variables are listed with comments in `.env.example`.

> **Token checks**: 48ID signs access tokens with RS256. The middleware verifies the signature with the backend's public keys (JWKS) and checks the issuer before it lets a request reach a protected page or BFF route, so the portal holds no signing secret. Server components still use `decodeJwt` to read the role for rendering, after the middleware has verified the token.

---

## Available Scripts

```bash
pnpm dev          # Start development server (Turbopack)
pnpm build        # Production build
pnpm start        # Start production server
pnpm lint         # ESLint with --fix
pnpm format       # Prettier formatting
pnpm test         # Vitest unit tests
pnpm test --run   # Run tests once (CI mode)
pnpm cy:open      # Cypress interactive
pnpm cy:run       # Cypress headless
```

---

## Authentication Flow

1. User submits matricule + password at `/login`
2. BFF calls backend `POST /api/v1/auth/login`
3. Backend returns `access_token` + `refresh_token`
4. BFF sets both as HttpOnly cookies and stores user data in auth store
5. The middleware verifies the access token against the backend's JWKS on every protected request
6. Server components read the cookie to get the role via `getServerUserRole()` (decode only, after the middleware check)
7. Client components read user from `useAuthStore()`

### Operator Mode

When a student creates or enters an operator account:

1. Frontend calls `POST /api/auth/refresh` to get a new JWT with `ROLE_OPERATOR`
2. `useOperatorContext().selectOperator(account)` sets `isOperatorMode = true` in sessionStorage
3. Sidebar switches to operator navigation tabs with `?accountId=xxx` in URLs
4. Server pages read `accountId` from `searchParams` to scope operator data

---

## Troubleshooting

| Issue                                    | Fix                                                                                                                                     |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 403 on operator endpoints                | Call `/api/auth/refresh` first — student JWT may not have `ROLE_OPERATOR` yet                                                           |
| Student sees operator tabs on login      | `logout()` now clears sessionStorage — if persisting, clear manually in DevTools → Application → Session Storage                        |
| Every BFF call returns 401               | Check that `JWT_ISSUER` matches the backend's `JWT_ISSUER` and that `${BACKEND_URL}/.well-known/jwks.json` is reachable from the portal |
| "No recognized role" in server logs      | Backend JWT encodes roles as `"STUDENT,ROLE_OPERATOR"` (comma-separated single string) — already handled by `server-role.ts`            |
| Build fails with `.next/dev` type errors | Run `rm -rf .next` then `pnpm build`                                                                                                    |
