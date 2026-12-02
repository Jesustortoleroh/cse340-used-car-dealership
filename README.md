# ⚡ NeoMotor | Used Car Dealership

A full-stack, production-ready web application for a used car dealership. Built with modern Node.js (ESM), Express 5, EJS, and PostgreSQL (Neon). Users can browse inventory, leave reviews, manage favorites, track service requests, and compare vehicles side-by-side.

## 🛠️ Technology Stack

| Category                | Technology                                                    |
| ----------------------- | ------------------------------------------------------------- |
| **Runtime & Framework** | Node.js (v20+), Express.js 5                                  |
| **Database**            | PostgreSQL (hosted on [Neon](https://neon.tech)), `pg` (Pool) |
| **Templating**          | EJS (Server-Side Rendering)                                   |
| **Security**            | Helmet, CSRF-Sync, Express-Rate-Limit, Bcrypt                 |
| **Validation**          | Express-Validator                                             |
| **Logging & Env**       | Pino, Zod (Fail-fast environment validation)                  |
| **DevOps & Tooling**    | Render (Deployment), ESLint, Prettier, pnpm                   |

## 🌐 Live Demo

> **URL:** [https://cse340-used-car-dealership-ym5u.onrender.com](https://cse340-used-car-dealership-ym5u.onrender.com)

## ✨ Features

### 🔐 Authentication & Authorization

- Secure registration and login using **Bcrypt** for password hashing.
- **Google and GitHub OAuth** sign-in; identities are matched only by provider ID, never by email.
- **Role-Based Access Control (RBAC)**: Customers, Employees, and Owners.
- Persistent session management with PostgreSQL (`connect-pg-simple`).
- **CSRF Protection** on all state-changing routes (POST/PUT/DELETE).
- **Rate Limiting** to prevent brute-force and spam attacks.

### 🚗 Vehicle Management

- Browse vehicles with search, category, dealer, price, year, and mileage filters, sorting, and pagination.
- View detailed vehicle specifications and image galleries.
- See VIN, inspection reports, and service history maintained by dealership staff.
- Request a test-drive appointment and track its confirmation in service requests.
- Dealer inventory display.
- Side-by-side vehicle comparison (up to 3 vehicles).

### 📊 Dashboard Analytics

- **Customer:** Favorites count, reviews submitted, and service requests.
- **Employee:** Open inquiries, pending requests, inventory pricing, and request trends/statuses.
- **Owner:** Global stats (Total users, vehicles, dealers, and reviews).

The home page featured inventory and dealership statistics are loaded from PostgreSQL.
Vehicle details can be edited by employees and owners; test-drive requests are
created as service requests and remain pending until dealership staff confirms them.

### 🌙 Modern UI & Accessibility (A11y)

- Dark/Light mode toggle with `localStorage` persistence (no flash of unstyled content).
- Fully responsive, mobile-first design with a **futuristic glassmorphism** aesthetic.
- **Accessible (A11y):** ARIA labels, semantic HTML, keyboard navigation for the mobile menu, and `aria-expanded` states.

## 🏗️ Architecture & Best Practices

This project was refactored from a university assignment into a production-grade application. Key architectural decisions include:

1. **Strict MVC Pattern**: Separation of concerns between Routes, Controllers, Models, and Views.
2. **Fail-Fast Environment**: The server won't start if critical `.env` variables are missing, thanks to `zod`.
3. **Centralized Error Handling**: A global error handler middleware catches both 404s and 500s, rendering safe, user-friendly error pages.
4. **Structured Logging**: Replaced `console.log` with `pino` for production-ready, structured HTTP and server logs.
5. **Database Safety**: Additive app schema changes are applied at startup; existing inventory is not reseeded to add new fields.

## 🗄️ Database Schema

![ERD Diagram](./public/images/ERD_Diagram.png)

_Entity-Relationship Diagram showing the database structure and relationships._

### Core Tables

- `users`, `roles`, `oauth_identities`: User accounts, permissions, and Google/GitHub identity links.
- `vehicles`, `categories`, `dealers`, `listings`: The core inventory system.
- `favorites`, `reviews`, `service_requests`: User interactions.
- `contact_form`, `notifications`: Support and user engagement.

## 👤 User Roles

| Role            | Permissions                                                               |
| --------------- | ------------------------------------------------------------------------- |
| **Owner/Admin** | Full system control - manage users, vehicles, dealers, and all content.   |
| **Employee**    | Edit vehicles, moderate reviews, manage service requests, view inquiries. |
| **Customer**    | Browse vehicles, leave reviews, submit requests, manage favorites.        |

## 🧪 QA and Testing

The project uses Vitest for unit and browser-component tests, Playwright for
end-to-end browser tests, Zod for API response contracts, and k6 for
performance checks. Tests run against an isolated PostgreSQL database; never
use production credentials or data for test runs.

### Local test commands

```bash
pnpm install
pnpm test
pnpm test:unit
pnpm test:component
pnpm test:integration
pnpm test:coverage
pnpm typecheck
pnpm lint
```

Integration tests need the app running with `NODE_ENV=test`, a dedicated
`TEST_DB_URL`, a `SESSION_SECRET` of at least 32 characters, and
`TEST_BASE_URL` pointing at it. `TEST_DB_URL` is required in test mode and
overrides `DB_URL`; this avoids accidentally using the development database.
E2E tests need the same test-only environment. The fixture script initializes
the database and creates a random test customer:

PowerShell example for a local PostgreSQL test database:

```powershell
$env:NODE_ENV = 'test'
$env:PORT = '3333'
$env:DB_URL = 'postgresql://postgres:postgres@localhost:5432/dealership_test'
$env:TEST_DB_URL = 'postgresql://postgres:postgres@localhost:5432/dealership_test'
$env:SESSION_SECRET = 'local-test-session-secret-change-123456'
```

```bash
pnpm test:seed:e2e
pnpm test:e2e
```

The generated credentials are test-only. Locally, the fixture command writes
them to the ignored `.env.e2e.local`, which Playwright loads automatically. In
GitHub Actions it passes them through step outputs. Do not use a production
database or account for these tests.

### Performance

Install k6 separately and target an authorized test/staging environment:

```bash
winget install k6
pnpm test:load -- -e BASE_URL=https://staging.example.com
```

The GitHub Actions workflow runs lint, incremental typechecking, unit,
component, integration, and sharded Playwright tests. It uses ephemeral
PostgreSQL services and uploads coverage and browser reports as artifacts.

## 🚀 Installation & Setup

### Prerequisites

- Node.js (v20 or higher)
- [pnpm](https://pnpm.io/) (Package Manager)
- PostgreSQL Database (Local or [Neon](https://neon.tech) Cloud)

### Installation Steps

1. **Clone the repository**
    ```bash
    git clone https://github.com/jesustortoleroh/cse340-used-car-dealership.git
    cd cse340-used-car-dealership
    ```

### OAuth setup (Google and GitHub)

Copy `.env.example` to `.env`, set the PostgreSQL connection string, and create
a session secret of at least 32 characters (for example,
`node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`).
Add the provider credentials from the Google and GitHub developer consoles:

```dotenv
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
SESSION_SECRET=
APP_URL=http://localhost:3000
```

Register `http://localhost:3000/auth/google/callback` and
`http://localhost:3000/auth/github/callback` as the respective provider callback
URLs. Set `APP_URL` to the public HTTPS origin in production. Keep `.env`
private; `.env.example` contains placeholders only.

OAuth accounts are matched only by provider and provider user ID. An email
match never links an OAuth identity to an existing local account. OAuth-only
accounts have no local password; users with an existing account must continue
using that account's sign-in method.
