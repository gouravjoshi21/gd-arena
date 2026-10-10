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
│   │   ├── auth/    # Auth forms (login-form, signup-form)
│   │   ├── layout/  # Header, Footer
│   │   ├── shared/  # Logo, Gradient, SocialButton
│   │   └── ui/      # shadcn primitives (Button, Input, Card, Badge, Label)
│   ├── lib/         # Utilities (cn helper) & API client (api.ts)
│   ├── pages/       # Route views (HomePage, LoginPage, SignupPage, DashboardPage)
│   ├── schemas/     # Zod validation schemas (login, signup)
│   ├── App.tsx      # Router configuration
│   ├── index.css    # Tailwind CSS v4 & theme variables
│   └── main.tsx     # Application entry point
├── .env.example     # Environment template
└── vite.config.ts   # Vite configuration (port 3000, `@/` alias)
```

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
