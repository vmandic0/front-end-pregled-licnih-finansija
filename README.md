# Personal Finance Tracker: Frontend

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)

React single-page client for a personal finance app: track income and expenses, set limits, manage loans and savings, and view reports.

- **Backend repository:** https://github.com/vmandic0/pregled-licnih-finansija-backend
- **Live demo:** https://front-end-pregled-licnih-finansija.onrender.com/login
  - Demo account: `demo@fintrack.test` / `demo1234`

> The app runs on a free hosting tier, so the first load can take 30–60 seconds while the instance wakes up.

## Screenshots

[Screenshots are not added yet. Planned folder: `docs/screenshots/`.]

<!--
![Login](docs/screenshots/login.png)
![Dashboard](docs/screenshots/dashboard.png)
![Transactions](docs/screenshots/transakcije.png)
![Loans](docs/screenshots/krediti.png)
![Group savings](docs/screenshots/grupna-stednja.png)
![Report](docs/screenshots/izvestaj.png)
-->

## Features

- **Authentication:** registration, login, password change, password reset, terms of service page.
- **Dashboard** with charts (Recharts) and notification center.
- **Transactions:** add, edit and delete income and expenses; cash/bank source picker, month picker.
- **Transfers** between cash and bank, **currency exchange** and foreign-currency balances.
- **Categories** and **spending limits**.
- **Subscriptions** (also reachable at `/pretplate`).
- **Currencies:** conversion and preferred currency selection.
- **Premium pages:** loans, reports, group savings.
- **Settings:** profile, profile image, data export (JSON), account deletion with restore.
- **Admin pages:** dashboard, users, analytics.
- Light/dark theme.

Access is guarded in the router: pages need a logged-in user, premium pages need a premium account, admin pages need an admin.

## Tech stack

| Area | Technology |
|---|---|
| Framework | React 19, React Router 7 |
| Build tool | Vite 8 |
| Styling | Tailwind CSS 3 (PostCSS), custom CSS |
| HTTP | Axios (cookie-based sessions with CSRF handling) |
| Charts / icons | Recharts, lucide-react |
| State | React Context (auth, currency, theme) |
| Linting | Oxlint |
| Hosting | Render |

## Project structure

The app lives in `fintrack-frontend/`.

```
fintrack-frontend/
├── public/          Static assets (favicon, icons)
├── src/
│   ├── api/         Axios instance (CSRF, credentials, timezone header) and data export helper
│   ├── components/  Shared UI: Sidebar, modals, route guards (Protected/Premium/Admin), notifications
│   ├── context/     AuthContext, CurrencyContext, ThemeContext
│   ├── pages/       One file per screen; admin/ holds the admin screens
│   ├── utils/       Date helpers
│   ├── App.jsx      Routes and providers
│   └── main.jsx     Entry point
├── index.html
├── vite.config.js
└── tailwind.config.js
```

## Running locally

### Prerequisites

- Node.js and npm. `package.json` has no `engines` field; Vite 8 needs a current Node LTS, [VERIFY MINIMUM NODE VERSION].
- The backend running locally (see the backend repository). By default it is expected at `http://localhost:8000`.

### Setup

```bash
git clone https://github.com/vmandic0/front-end-pregled-licnih-finansija.git
cd front-end-pregled-licnih-finansija/fintrack-frontend
npm install
npm run dev
```

The dev server runs at http://localhost:5173 (Vite default).

### Configuration

There is no `.env.example` in the repo. The only variable the code reads is:

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | API base URL in development, e.g. a local backend ending in `/api`. Defaults to `http://localhost:8000/api` when unset. |

Create `fintrack-frontend/.env.local` only if your backend is not on the default address. In a production build, the API base URL is the relative path `/api` (the variable is ignored).

For local development, the backend must allow this origin: set its `FRONTEND_URL` and `SANCTUM_STATEFUL_DOMAINS` to `localhost:5173` (these are the backend's own settings; see its README).

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run Oxlint |

There are no automated tests.

## Deployment

The app is deployed on Render as a static site built with `npm run build` (publish directory `dist/`). [VERIFY RENDER SETTINGS: root directory, build command, publish directory]

In production the client calls the relative path `/api`, so the hosting layer has to forward `/api` (and `/sanctum`) requests to the backend. There is no `render.yaml` or redirect/rewrite file in this repository, so [DESCRIBE HOW /api IS PROXIED TO THE BACKEND ON RENDER]. Because there are no `VITE_*` variables used in production, no build-time environment variables are required.

## Authors

Started as a university project at FON together with [IME KOLEGINICE / GITHUB PROFIL]. After the course ended, I continued developing it on my own.

## License

[IZABERI LICENCU]
