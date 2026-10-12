# Implementation Plan — Admin Dashboard

## Key Decisions

1. **No shadcn Tabs component** — The `/components/ui/` directory only has `badge.tsx`, `button.tsx`, `card.tsx`, `input.tsx`, and `label.tsx`. Tabs are not installed. Use a simple inline tab switcher built with `Button` variants (active = default, inactive = outline) instead of a dedicated Tabs component. This avoids adding a new dependency mid-task.

2. **SSE auth via fetch + ReadableStream** — `EventSource` cannot send Authorization headers. The TranscriptPanel uses `fetch()` to open the SSE stream with `Authorization: Bearer <token>` and reads `response.body.getReader()` line-by-line, parsing `event:` / `data:` pairs manually.

3. **`requireAdmin` lives in auth.middleware.js** — It's a one-function guard that follows the exact same pattern as `authenticate`: synchronous check on `req.user.role`, calls `next(ApiError.forbidden(...))` if not ADMIN.

4. **SSE controller does NOT use asyncHandler** — Per the spec. Errors are caught inline with try/catch around the streaming logic; the polling interval is cleared on `req.on('close', ...)`.

5. **Admin layout uses `dark` class on root div** — Same pattern as `LoginPage`. The sidebar uses CSS-variable-backed Tailwind tokens (`bg-sidebar`, `border-sidebar-border`, etc.) which are already defined in `index.css` for the dark theme.

6. **Token reading in components** — `AdminDashboardPage` reads `localStorage.getItem('accessToken')` once on mount and passes it to all `adminApi.*` calls and to `TranscriptPanel` as a prop. This keeps token access in one place.

7. **Transcript sequence tracking in SSE** — The SSE handler tracks `lastSequence` in a closure. On each 3-second poll it queries `sequence > lastSequence`. This is safe because `sequence` is an Int index on `(roomId, sequence)` in the schema.

---

## Files to Create

### Backend
- `apps/backend/src/services/admin.service.js`
- `apps/backend/src/controllers/admin.controller.js`
- `apps/backend/src/routes/admin.route.js`

### Frontend
- `apps/frontend/src/components/admin/AdminLayout.tsx`
- `apps/frontend/src/components/admin/RoomCard.tsx`
- `apps/frontend/src/components/admin/TranscriptPanel.tsx`
- `apps/frontend/src/pages/admin/AdminDashboardPage.tsx`

## Files to Modify

- `apps/backend/src/middlewares/auth.middleware.js` — add `requireAdmin` export
- `apps/backend/src/routes/index.js` — add one import + one `router.use('/admin', adminRoute)` line
- `apps/frontend/src/lib/api.ts` — append `adminApi` export
- `apps/frontend/src/App.tsx` — add `/admin` route before the catch-all `*`

---

## Implementation Steps

- [ ] 1. Add `requireAdmin` middleware to `apps/backend/src/middlewares/auth.middleware.js`.

      Append a named export below the existing `authenticate` function:
      ```js
      export function requireAdmin(req, _res, next) {
        if (!req.user || req.user.role !== 'ADMIN') {
          return next(ApiError.forbidden('Admin access required.'));
        }
        next();
      }
      ```
      `req.user` is set by `authenticate` (which always runs first on admin routes), so no null-safety gap.

      Files: `apps/backend/src/middlewares/auth.middleware.js`
      Verify: `node --input-type=module < /dev/null` is not needed — verify at step 4 when the route compiles.

- [ ] 2. Create `apps/backend/src/services/admin.service.js`.

      Three exported async functions:

      **`getActiveRooms()`**
      ```js
      prisma.room.findMany({
        where: { status: 'ACTIVE' },
        select: {
          id, code, name, topic, status, startedAt, createdAt,
          host: { select: { id, name, email } },
          _count: { select: { participants: { where: { status: 'ACTIVE' } } } }
        },
        orderBy: { startedAt: 'desc' }
      })
      ```

      **`getCompletedRooms()`**
      Same shape but `where: { status: { in: ['COMPLETED', 'CANCELED'] } }` and add `endedAt` to select. Order by `endedAt: 'desc'`.

      **`getRoomTranscripts(code)`**
      1. `prisma.room.findUnique({ where: { code } })` → throw `ApiError.notFound` if null.
      2. `prisma.transcript.findMany({ where: { roomId: room.id }, orderBy: { sequence: 'asc' }, include: { participant: { select: { id, role, user: { select: { id, name, email } } } } } })`
      3. Return transcripts array.

      Files: `apps/backend/src/services/admin.service.js`
      Verify: No direct verify here; confirmed when controller compiles in step 3.

- [ ] 3. Create `apps/backend/src/controllers/admin.controller.js`.

      Four handlers:

      **`getActiveRoomsHandler`** — `asyncHandler` wrapping `getActiveRooms()`, responds with `ApiResponse.success(res, { data: { rooms } })`.

      **`getCompletedRoomsHandler`** — same with `getCompletedRooms()`.

      **`getRoomTranscriptsHandler`** — `asyncHandler` wrapping `getRoomTranscripts(req.params.code)`, responds with `ApiResponse.success(res, { data: { transcripts } })`.

      **`streamRoomTranscriptsHandler`** — NOT wrapped in `asyncHandler`. Implementation:
      ```js
      export async function streamRoomTranscriptsHandler(req, res) {
        const { code } = req.params;
        try {
          const room = await prisma.room.findUnique({ where: { code } });
          if (!room) {
            res.status(404).json({ success: false, message: 'Room not found.' });
            return;
          }

          // Set SSE headers
          res.setHeader('Content-Type', 'text/event-stream');
          res.setHeader('Cache-Control', 'no-cache');
          res.setHeader('Connection', 'keep-alive');
          res.setHeader('X-Accel-Buffering', 'no');

          // Helper to write SSE frames
          const send = (event, payload) => {
            res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
          };

          // Snapshot: all existing transcripts
          const existing = await prisma.transcript.findMany({
            where: { roomId: room.id },
            orderBy: { sequence: 'asc' },
            include: { participant: { select: { id, role, user: { select: { id, name, email } } } } },
          });
          send('snapshot', { transcripts: existing });

          let lastSequence = existing.length > 0
            ? existing[existing.length - 1].sequence
            : -1;

          // Poll every 3s
          const interval = setInterval(async () => {
            try {
              const currentRoom = await prisma.room.findUnique({
                where: { code }, select: { status: true }
              });
              if (!currentRoom || currentRoom.status !== 'ACTIVE') {
                send('done', { message: 'GD has ended.' });
                clearInterval(interval);
                res.end();
                return;
              }
              const newTranscripts = await prisma.transcript.findMany({
                where: { roomId: room.id, sequence: { gt: lastSequence } },
                orderBy: { sequence: 'asc' },
                include: { participant: { select: { id, role, user: { select: { id, name, email } } } } },
              });
              if (newTranscripts.length > 0) {
                lastSequence = newTranscripts[newTranscripts.length - 1].sequence;
                send('transcript', { transcripts: newTranscripts });
              }
            } catch (pollErr) {
              clearInterval(interval);
              res.end();
            }
          }, 3000);

          req.on('close', () => clearInterval(interval));
        } catch (err) {
          if (!res.headersSent) {
            res.status(500).json({ success: false, message: 'Internal server error.' });
          }
        }
      }
      ```
      Import `prisma` directly from `../lib/prisma.js` (SSE handler needs it without asyncHandler).

      Files: `apps/backend/src/controllers/admin.controller.js`
      Verify: Confirmed when route mounts in step 4.

- [ ] 4. Create `apps/backend/src/routes/admin.route.js` and mount in index.

      **admin.route.js**:
      ```js
      import { Router } from 'express';
      import { authenticate, requireAdmin } from '../middlewares/auth.middleware.js';
      import {
        getActiveRoomsHandler,
        getCompletedRoomsHandler,
        getRoomTranscriptsHandler,
        streamRoomTranscriptsHandler,
      } from '../controllers/admin.controller.js';

      const router = Router();
      router.use(authenticate, requireAdmin);

      router.get('/rooms/active', getActiveRoomsHandler);
      router.get('/rooms/completed', getCompletedRoomsHandler);
      router.get('/rooms/:code/transcripts/stream', streamRoomTranscriptsHandler);
      router.get('/rooms/:code/transcripts', getRoomTranscriptsHandler);

      export default router;
      ```
      Note: the `/stream` route is registered BEFORE `/:code/transcripts` to prevent Express matching "stream" as the `:code` param.

      **index.js** — add two lines:
      ```js
      import adminRoute from './admin.route.js';   // add after roomRoute import
      router.use('/admin', adminRoute);              // add after rooms line
      ```

      Files: `apps/backend/src/routes/admin.route.js`, `apps/backend/src/routes/index.js`
      Verify: Start the backend (`npm run dev` in apps/backend) and confirm no import errors in the console. Then: `curl -X GET http://localhost:PORT/api/admin/rooms/active` returns 401 (no token), confirming the route is mounted and protected.

- [ ] 5. Add `adminApi` to `apps/frontend/src/lib/api.ts`.

      Append to the end of the file (do NOT rewrite — the existing `authApi` and `livekitApi` exports must stay):
      ```ts
      export const adminApi = {
        getActiveRooms: (token?: string) =>
          apiRequest('/admin/rooms/active', {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          }),
        getCompletedRooms: (token?: string) =>
          apiRequest('/admin/rooms/completed', {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          }),
        getTranscripts: (code: string, token?: string) =>
          apiRequest(`/admin/rooms/${code}/transcripts`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          }),
      };
      ```
      `apiRequest` already does `new Headers(options.headers || {})`, so passing a plain object `{ Authorization: ... }` works correctly.

      Files: `apps/frontend/src/lib/api.ts`
      Verify: `cd apps/frontend && npm run build` — TypeScript compiles without errors.

- [ ] 6. Create `apps/frontend/src/components/admin/AdminLayout.tsx`.

      Structure:
      - Root div: `dark min-h-screen w-full bg-background text-foreground flex` (matches LoginPage dark pattern).
      - **Left sidebar** (fixed width `w-64`, shrink-0, `bg-sidebar border-r border-sidebar-border flex flex-col`):
        - Top: `<Logo size={32} />` (import from `@/components/shared/logo`)
        - Middle (flex-1): navigation section with label "Navigation" and two items rendered as buttons passed via `activeTab` / `onTabChange` props.
        - Bottom: small badge div reading "Admin Panel" with `text-muted-foreground text-xs`.
      - On mobile (below `lg:`): sidebar collapses to a top bar with a hamburger button that toggles a `useState` open/close; sidebar slides in as an overlay (`fixed inset-y-0 left-0 z-50`).
      - **Main content** (`flex-1 overflow-auto p-6`): renders `{children}`.
      - Props interface:
        ```ts
        interface AdminLayoutProps {
          children: React.ReactNode;
          activeTab: 'active' | 'completed';
          onTabChange: (tab: 'active' | 'completed') => void;
        }
        ```
      - Navigation items use `Button` with `variant="ghost"` for inactive and a highlighted style (add `bg-accent text-accent-foreground` via `className`) for active. Use `Radio` or `Activity` icon from lucide-react for Active GDs, `CheckCircle` for Completed GDs.

      Files: `apps/frontend/src/components/admin/AdminLayout.tsx`
      Verify: `npm run build` in `apps/frontend` — compiles clean.

- [ ] 7. Create `apps/frontend/src/components/admin/RoomCard.tsx`.

      Props:
      ```ts
      interface RoomCardProps {
        room: ActiveRoom | CompletedRoom;
        onOpen: (room: ActiveRoom | CompletedRoom) => void;
      }
      ```
      Define `ActiveRoom` and `CompletedRoom` types locally (or in a shared types file if preferred):
      ```ts
      type ActiveRoom = {
        id: number; code: string; name: string; topic: string;
        status: 'ACTIVE'; startedAt: string; createdAt: string;
        host: { id: number; name: string; email: string };
        _count: { participants: number };
      }
      type CompletedRoom = ActiveRoom & {
        status: 'COMPLETED' | 'CANCELED';
        endedAt: string | null;
      }
      ```

      Uses `Card`, `CardHeader`, `CardTitle`, `CardContent`, `Badge` from `@/components/ui/`.
      - Room code rendered as `<Badge variant="outline">`. 
      - Active participant count with a `Users` icon from lucide-react.
      - Start time formatted with `new Date(startedAt).toLocaleString()`.
      - Completed rooms: also show endedAt and a status badge (`variant="default"` for COMPLETED, `variant="destructive"` for CANCELED).
      - Entire card is `cursor-pointer` and calls `onOpen(room)` on click.

      Files: `apps/frontend/src/components/admin/RoomCard.tsx`
      Verify: `npm run build` in `apps/frontend`.

- [ ] 8. Create `apps/frontend/src/components/admin/TranscriptPanel.tsx`.

      Props:
      ```ts
      interface TranscriptPanelProps {
        room: ActiveRoom | CompletedRoom | null;
        token: string | null;
        onClose: () => void;
      }
      ```

      Behavior:
      - When `room` is null: renders nothing (`return null`).
      - Renders as a fixed right-side overlay: `fixed inset-y-0 right-0 w-full max-w-xl bg-card border-l border-border z-50 flex flex-col shadow-2xl`.
      - **Header**: room name + code badge + close button (`X` icon from lucide-react). For ACTIVE rooms, show a `<Badge variant="default" className="bg-destructive animate-pulse">LIVE</Badge>` badge.
      - **Body** (`flex-1 overflow-y-auto p-4 space-y-3`): list of transcript entries. Each entry: speaker name (bold), text, timestamp (`startMs` formatted as `${Math.floor(startMs/60000)}m${Math.floor((startMs%60000)/1000)}s`).
      - Auto-scroll: a `useRef<HTMLDivElement>` on the last entry; call `.scrollIntoView({ behavior: 'smooth' })` in a `useEffect` whenever transcripts array changes.

      **Data fetching logic (two branches)**:

      *Completed/Canceled rooms*: `useEffect` on `room` change → call `adminApi.getTranscripts(room.code, token)` once → set state.

      *Active rooms*: fetch-based SSE using `useEffect`:
      ```ts
      useEffect(() => {
        if (!room || room.status !== 'ACTIVE') return;
        let cancelled = false;
        const API_BASE = import.meta.env.VITE_API_URL || '/api';
        const url = `${API_BASE}/admin/rooms/${room.code}/transcripts/stream`;

        (async () => {
          const res = await fetch(url, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!res.ok || !res.body) return;
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          let currentEvent = '';

          while (!cancelled) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? '';
            for (const line of lines) {
              if (line.startsWith('event:')) {
                currentEvent = line.slice(6).trim();
              } else if (line.startsWith('data:')) {
                const payload = JSON.parse(line.slice(5).trim());
                if (currentEvent === 'snapshot') {
                  setTranscripts(payload.transcripts);
                } else if (currentEvent === 'transcript') {
                  setTranscripts(prev => [...prev, ...payload.transcripts]);
                } else if (currentEvent === 'done') {
                  reader.cancel();
                  break;
                }
              }
            }
          }
        })();

        return () => { cancelled = true; };
      }, [room, token]);
      ```

      Files: `apps/frontend/src/components/admin/TranscriptPanel.tsx`
      Verify: `npm run build` in `apps/frontend`.

- [ ] 9. Create `apps/frontend/src/pages/admin/AdminDashboardPage.tsx`.

      Structure:
      ```tsx
      export default function AdminDashboardPage() {
        const [activeTab, setActiveTab] = useState<'active' | 'completed'>('active');
        const [activeRooms, setActiveRooms] = useState<ActiveRoom[]>([]);
        const [completedRooms, setCompletedRooms] = useState<CompletedRoom[]>([]);
        const [loading, setLoading] = useState(true);
        const [selectedRoom, setSelectedRoom] = useState<ActiveRoom | CompletedRoom | null>(null);
        const token = localStorage.getItem('accessToken');

        useEffect(() => {
          const fetchData = async () => {
            setLoading(true);
            const [activeRes, completedRes] = await Promise.all([
              adminApi.getActiveRooms(token ?? undefined),
              adminApi.getCompletedRooms(token ?? undefined),
            ]);
            if (activeRes.success && activeRes.data) setActiveRooms(activeRes.data.rooms);
            if (completedRes.success && completedRes.data) setCompletedRooms(completedRes.data.rooms);
            setLoading(false);
          };
          fetchData();
        }, [token]);

        const rooms = activeTab === 'active' ? activeRooms : completedRooms;

        return (
          <AdminLayout activeTab={activeTab} onTabChange={setActiveTab}>
            {loading ? (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                Loading...
              </div>
            ) : rooms.length === 0 ? (
              <div className="text-muted-foreground text-center mt-20">
                No {activeTab === 'active' ? 'active' : 'completed'} GDs found.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {rooms.map(room => (
                  <RoomCard key={room.id} room={room} onOpen={setSelectedRoom} />
                ))}
              </div>
            )}
            <TranscriptPanel
              room={selectedRoom}
              token={token}
              onClose={() => setSelectedRoom(null)}
            />
          </AdminLayout>
        );
      }
      ```

      Import types from local definitions or inline them. Import `adminApi` from `@/lib/api`.

      Files: `apps/frontend/src/pages/admin/AdminDashboardPage.tsx`
      Verify: `npm run build` in `apps/frontend`.

- [ ] 10. Add the `/admin` route in `apps/frontend/src/App.tsx`.

      Add import and route before the catch-all:
      ```tsx
      import AdminDashboardPage from '@/pages/admin/AdminDashboardPage';
      // ...
      <Route path="/admin" element={<AdminDashboardPage />} />
      {/* Fallback to home */}
      <Route path="*" element={<Navigate to="/" replace />} />
      ```

      Files: `apps/frontend/src/App.tsx`
      Verify: `npm run build` in `apps/frontend` — full build passes with no TypeScript errors. Navigate to `/admin` in browser to confirm the dashboard renders.

---

## Risks & Edge Cases

1. **`tabs` / `separator` components referenced in spec are not installed** — Plan avoids them. Tab switching is implemented with existing `Button` component only.

2. **`User.role` is nullable in the schema** (`role Role?`) — `requireAdmin` checks `req.user.role !== 'ADMIN'`, which correctly rejects both `null`/`undefined` and any non-ADMIN value. No change needed to schema.

3. **SSE and Express response flushing** — Some Express setups buffer responses. The `X-Accel-Buffering: no` header handles nginx proxy buffering. If `res.flush` exists (compression middleware), call it after each `res.write`. Plan includes this as a note for the implementer: call `if (typeof res.flush === 'function') res.flush()` after each `send()` call in the SSE handler.

4. **`_count.participants` filter** — Prisma supports filtered relation counts: `_count: { select: { participants: { where: { status: 'ACTIVE' } } } }`. This is Prisma v4+ syntax and the project uses Prisma 7 (per `prisma.js`), so it is supported.

5. **SSE stream / room code param ordering** — `/rooms/:code/transcripts/stream` must be registered before `/rooms/:code/transcripts` in the router. The plan already specifies this order in step 4.

6. **Token from localStorage** — The spec says read `localStorage.getItem('accessToken')`. The `authApi.login` response returns `accessToken`; verify the login flow saves it to `localStorage` under that key. If it doesn't (i.e., it's only stored in memory), admin will need a one-time manual save. This is noted as a risk — check `LoginForm` / auth context for where the token is stored.

7. **Decimal fields in Transcript** — `confidence` is `Decimal` in Prisma. When serialized to JSON it comes through as a string (Prisma v7 behavior). The frontend should handle this as `string | null` rather than `number | null` in the type definition.

8. **CORS for SSE** — If the frontend dev server proxies `/api` (typical Vite setup), SSE will work. If there's no proxy and direct cross-origin fetch is used, the backend CORS config must allow the frontend origin. Check `apps/backend/src/app.js` for CORS settings and ensure `credentials: true` and the correct origin are set.
