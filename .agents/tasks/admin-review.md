# Admin Dashboard for GD Arena

The change adds a read-only admin dashboard — backend API routes plus a React frontend — that lets users with the ADMIN role monitor group discussions in real time or review transcripts from ended sessions. Four protected backend routes are added under `/admin`, fronted by both `authenticate` and `requireAdmin` middleware. A Prisma service layer queries rooms and transcripts directly from the database, deliberately decoupled from the ML pipeline. On the frontend, a separate layout, a room-card grid, and a transcript panel are wired into the existing React Router tree.

**Watch for:** The `adminApi` client in `api.ts` passes the `Bearer` token as an `Authorization` header but `apiRequest` also unconditionally sends `credentials: "include"` — these coexist harmlessly today, but dual-credential requests could cause confusion if cookie-based auth is added to the admin path later.

**Verdict**: APPROVED

## High-level view

All four admin routes are protected by `router.use(authenticate, requireAdmin)` at the router level, so no individual route can be accidentally unprotected. The SSE stream route is registered before `/:code/transcripts`, avoiding the Express path-match ambiguity where `stream` would be captured as a `:code` parameter.

The SSE controller skips `asyncHandler` intentionally. Pre-header errors fall through the outer `try/catch` to a JSON response; post-header errors in the poll interval are caught internally. The `req.on('close')` cleanup clears the interval on client disconnect. For already-completed rooms, the handler exits after the snapshot event without ever starting the interval.

The Prisma service uses the correct camelCase JS client field names (`startMs`, `endMs`) that map to the `start_ms`, `end_ms` DB columns; these match the `AdminTranscript` TypeScript interface. The `confidence` field (`Decimal?` in the schema) serialises to a plain JSON number via `res.json()`, matching the `number | null` type on the client.

The frontend `TranscriptPanel` uses `fetch` with a `ReadableStream` reader rather than `EventSource`, which is the only browser mechanism that supports a custom `Authorization` header over SSE. The `accessToken` is read from `localStorage` key `'accessToken'`, consistent with what the login flow stores. Auto-scroll only fires when `room.status === "ACTIVE" && !done`.

<details>
<summary>Issues (1)</summary>

1. **Dual credentials on admin API calls** — `apiRequest` unconditionally sets `credentials: "include"`, so every `adminApi` call sends both the `Bearer` token header and any session cookie. The backend currently authenticates via the `Authorization` header only, so this is harmless, but it couples admin token auth to cookie transport. If a future middleware inspects the cookie on the admin path, the two credentials may conflict. Consider overriding `credentials` to `"omit"` for admin calls, or document the dual-credential behavior as intentional.

</details>

<details>
<summary>Details</summary>

### SSE lifecycle: cleanup and completed-room fast-exit

The interval leak scenario is: client connects to an active room, room ends on the server before the client disconnects, poll loop keeps running. This is handled — every poll cycle calls `getRoomByCode` and checks `status !== "ACTIVE"`, then calls `clearInterval` and `res.end()`. A second path: client disconnects before the room ends — `req.on('close')` clears the interval. The only remaining edge case is a DB error inside the poll: the inner `try/catch` logs and continues, which means a persistent DB failure will keep firing every 3 seconds until the client disconnects. This is acceptable for an admin-only feature but worth noting.

For already-completed rooms, the handler sends a snapshot, then a `done` event, then calls `res.end()` and returns before `setInterval` is ever reached — no interval is created at all on this path.

### Frontend SSE parsing and state management

`TranscriptPanel` manually parses SSE frames from the `ReadableStream`. The buffer is split on `"\n\n"`, with the trailing partial frame preserved for the next chunk. Multi-line SSE fields are handled by iterating over `"\n"`-split lines and checking `event:` and `data:` prefixes. One subtle point: only the last `data:` line in a multi-line frame is captured (`dataStr` is reassigned, not appended). The server only emits single-data-line frames, so this is not a current bug, but it deviates from the SSE spec's concat semantics. If the server ever emits multi-line `data:` fields, the parser will silently drop all but the last line.

### `credentials: "include"` alongside Bearer token

`apiRequest` unconditionally sets `credentials: "include"` for all callers, including `adminApi`. The admin routes authenticate via `Authorization: Bearer`, so the cookie is never read today. The risk surfaces if a future middleware (e.g., CSRF protection, session validation) is added to the admin prefix — it would receive both credentials and might act on the cookie rather than the token. Stripping `credentials` for admin calls is the clean fix.

</details>

<details>
<summary>Files changed</summary>

| File | Change |
|------|--------|
| `apps/backend/src/middlewares/auth.middleware.js` | Added `requireAdmin` middleware |
| `apps/backend/src/services/admin.service.js` | New: Prisma queries for active/completed rooms and transcripts |
| `apps/backend/src/controllers/admin.controller.js` | New: handlers for all 4 admin routes including SSE |
| `apps/backend/src/routes/admin.route.js` | New: router with router-level auth+admin guard |
| `apps/backend/src/routes/index.js` | Mounted admin router under `/admin` |
| `apps/frontend/src/lib/api.ts` | Added `AdminRoom`, `AdminTranscript` types and `adminApi` client |
| `apps/frontend/src/components/admin/AdminLayout.tsx` | New: sidebar layout with active/completed tab nav |
| `apps/frontend/src/pages/admin/AdminDashboardPage.tsx` | New: dashboard page wiring tabs, room grid, transcript panel |
| `apps/frontend/src/components/admin/RoomCard.tsx` | New: card component for a single room |
| `apps/frontend/src/components/admin/TranscriptPanel.tsx` | New: fetch-based SSE transcript viewer with auto-scroll |
| `apps/frontend/src/App.tsx` | Added `/admin` route before catch-all `*` |

</details>
