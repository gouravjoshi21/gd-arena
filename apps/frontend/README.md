
# GD Arena - Frontend Application

The modern client web application for **GD Arena**, built with React 19, Vite, TypeScript, Tailwind CSS v4, and shadcn/ui.

---

## Tech Stack

- **Framework:** [React 19](https://react.dev/)
- **Bundler & Tooling:** [Vite 6](https://vite.dev/) with Hot Module Replacement (HMR) & [Oxlint](https://oxc.rs/)
- **Language:** TypeScript 5.8
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/) with OKLCH color system & dark theme
- **UI Components:** [shadcn/ui](https://ui.shadcn.com/) built on [Radix UI](https://www.radix-ui.com/) primitives
- **Icons:** [Lucide React](https://lucide.dev/)
- **Routing:** [React Router v7](https://reactrouter.com/) (declarative client-side routing)
- **Form Management:** [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) validation
- **HTTP Client:** Fetch wrapper with centralized error handling and auth token management

---

## Directory Structure

```text
apps/frontend/
├── public/               # Static assets served as-is
├── src/
│   ├── assets/           # Bundled vector graphics (logo.svg)
│   ├── components/       # Reusable React components
│   │   ├── auth/         # Authentication forms (login-form.tsx, signup-form.tsx)
│   │   ├── layout/       # Application layout (header.tsx, footer.tsx)
│   │   ├── shared/       # Shared UI primitives (logo, gradient, social-button)
│   │   └── ui/           # Design system primitives (button, input, card, badge, label)
│   ├── lib/              # Core utilities & API layer
│   │   ├── api.ts        # Centralized HTTP client for backend communication
│   │   └── utils.ts      # Classnames merge helper (`cn`)
│   ├── pages/            # Page-level route views
│   │   ├── HomePage.tsx
│   │   ├── LoginPage.tsx
│   │   ├── SignupPage.tsx
│   │   └── DashboardPage.tsx
│   ├── schemas/          # Zod validation schemas
│   │   ├── auth/         # Login & registration validation
│   │   └── index.ts
│   ├── App.tsx           # Route declarations & navigation layout
│   ├── index.css         # Tailwind CSS v4 directives & OKLCH color tokens
│   └── main.tsx          # React DOM root initialization
├── .env.example          # Environment variables template
├── index.html            # Vite HTML template entrypoint
├── package.json          # Dependencies & scripts
├── tsconfig.json         # TypeScript compiler configuration
└── vite.config.ts        # Vite configuration (port 3000, `@/` path alias, plugins)
```

---

## Getting Started

### 1. Prerequisites
- **Node.js**: `>= 20.12.0`
- **npm**: `>= 10.0.0`

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Configuration
Copy the environment template:
```bash
cp .env.example .env
```

| Variable | Description | Default |
| :--- | :--- | :--- |
| `VITE_API_URL` | Base URL of the backend REST API | `http://localhost:3001/api` |

### 4. Run Development Server
```bash
npm run dev
```
The application will be running at [http://localhost:3000](http://localhost:3000) with hot-reloading.

### 5. Build for Production
```bash
# Type check and build bundle
npm run build

# Preview production build locally
npm run preview
```

### 6. Linting
```bash
npm run lint
```
Runs high-performance linting using `oxlint`.
