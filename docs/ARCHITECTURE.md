# System Architecture — CampusSMS v2.0

## High-Level Overview

```text
Browser (React 18 + Vite SPA)
        │  REST / JSON + CSV downloads
        ▼
Express.js v4 Server (backend/server.js)
  ├── Middleware: CORS, JSON parser, Request Logger, Token Auth, Error Normalizer
  ├── /api/health            (always available for Render health checks)
  ├── /api/*                 (10 modular routers guarded by MongoDB readyState)
  └── /*                     (serves built React bundle from frontend/dist)
        │  Mongoose ODM v8
        ▼
MongoDB (Local or Atlas M0 Cluster)
  ├── students        ├── courses         ├── faculty
  ├── attendances     ├── grades          ├── fees
  ├── announcements   ├── users           └── auditlogs
```

## Key Design Decisions
1. **Single-Service Deployment:** Express serves both `/api/*` and the compiled Vite SPA (`frontend/dist`) from one origin — avoiding CORS issues and requiring only a single Render web service.
2. **Zero Extra Native Crypto Dependencies:** Password hashing uses Node.js built-in `crypto.pbkdf2Sync` with random per-user salts, and tokens use HMAC-SHA256 verified with `crypto.timingSafeEqual`.
3. **Resilient Startup:** The HTTP server binds immediately so `/api/health` responds even if MongoDB is still connecting or unconfigured; database endpoints cleanly return `503 DB_DISCONNECTED`.
4. **Domain Utilities:** Reusable modules for GPA/weighted grades, attendance thresholds, RFC-4180 CSV export/import, pagination/sorting, and structured validation are covered by `node:test` unit tests.
