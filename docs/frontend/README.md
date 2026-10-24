# GD Arena - Frontend Application

The modern single-page application (SPA) for GD Arena, built with React 19, Vite, TypeScript, Tailwind CSS v4, and shadcn/ui.

---

## Tech Stack

- **Framework:** [React 19](https://react.dev/) + [Vite](https://vite.dev/)
- **Language:** TypeScript 5.8
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/) + OKLCH design tokens (Dark Theme)
- **UI Components:** [shadcn/ui](https://ui.shadcn.com/) (Radix UI primitives)
- **Routing:** [React Router v7](https://reactrouter.com/)
- **Real-Time Video/Audio:** [LiveKit WebRTC Client](https://livekit.io/) (`@livekit/components-react`, `livekit-client`)
- **Forms & Validation:** React Hook Form + Zod
- **Icons:** Lucide React

---

## Project Structure

```text
apps/frontend/
├── public/          # Static assets served directly
├── src/
│   ├── assets/      # Static images & branding assets (logo.svg)
│   ├── components/  # Reusable UI & layout components
│   │   ├── admin/   # Admin dashboard tabs, dialogs, user details & room tables
│   │   ├── auth/    # Auth forms (login-form, signup-form)
│   │   ├── layout/  # Header, Footer, SiteHeader, AppSidebar
│   │   ├── room/    # Live group discussion, state screens, participant controls
│   │   ├── shared/  # Logo, Gradient, SocialButton
│   │   └── ui/      # shadcn primitives (Button, Input, Card, Badge, Label, Select)
│   ├── lib/         # Utilities (cn helper), Auth Context & API client (api.ts)
│   ├── pages/       # Route views (HomePage, RoomPage, RoomResultPage, ProfilePage, admin/)
│   ├── schemas/     # Zod validation schemas
│   ├── App.tsx      # Router configuration
│   ├── index.css    # Tailwind CSS v4 & theme variables
│   └── main.tsx     # Application entry point
├── .env.example     # Environment template
└── vite.config.ts   # Vite configuration (port 3000, `@/` alias)
```

---

## Key Features & Lifecycle Behaviors

1. **Room Lifecycle & Result Navigation**:
   - For live or pending rooms, users see options to enter the room or copy the invite code.
   - For completed rooms (`status === "COMPLETED"`), the "Copy Code" option is automatically hidden and the action button changes from "Enter Room" / "Go to Room" to **"See Result"** (linking directly to `/room/:code/results`).

2. **Admin User Detail Page**:
   - Inspecting a member in the Admin panel displays both their **Hosted Rooms** and their **Joined Discussion Rooms** (with role, participation status, join dates, and direct links to view the room or inspection results).

3. **Real-time Admin Analytics**:
   - The Overview tab visualizes real metrics derived directly from MySQL/MariaDB database records.
   - Interactive 90-day activity trends chart (`ChartAreaInteractive`) displays actual daily discussion and participant volumes.
   - Section cards provide real counts, status badges, and interactive drill-down navigation.

---

## Environment Variables

Configure `.env` in `apps/frontend/`:

| Variable | Description | Default |
| :--- | :--- | :--- |
| `VITE_API_URL` | Backend Express API base URL | `http://localhost:3001/api` |

---

## Getting Started

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

### 3. Run development server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Available Scripts

| Script | Command | Description |
| :--- | :--- | :--- |
| `npm run dev` | `vite` | Starts dev server on port 3000 with HMR |
| `npm run build` | `tsc -b && vite build` | Type-checks and creates production build in `dist/` |
| `npm run preview` | `vite preview` | Previews the production build locally |
| `npm run lint` | `oxlint` | Runs fast code analysis using Oxlint |
