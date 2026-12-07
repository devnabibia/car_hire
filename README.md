# Car Hire

A vehicle rental marketplace and fleet-management application built with **React, TypeScript, Vite, Redux Toolkit Query, React Router and Tailwind CSS**.

## Current application areas

- Public landing page and vehicle discovery
- Vehicle catalogue with search and filters
- Vehicle detail pages
- Customer and partner authentication flows
- Partner/admin dashboard
- Fleet, user, partner, subscription, billing and notification screens
- Redux Toolkit Query integration for the API

## Requirements

- Node.js 18 or newer
- npm
- Access to the car-hire API used by the frontend

## Local development

```bash
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell, create the environment file with:

```powershell
Copy-Item .env.example .env
```

Set `VITE_BASE_URL` in `.env` to the base URL of the backend API. It should be the origin/base path only, without a trailing slash.

Example:

```env
VITE_BASE_URL=http://localhost:5000/api
```

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and create the production build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |

## Deployment

The frontend can be deployed to Vercel, Netlify or another static hosting provider.

1. Connect this repository to the hosting provider.
2. Set the project root to the repository root.
3. Set the build command to `npm run build`.
4. Set the output directory to `dist`.
5. Configure `VITE_BASE_URL` with the deployed API base URL.
6. Configure SPA rewrites so direct navigation to routes such as `/cars` and `/dashboard` serves `index.html`.

The API must be deployed separately and configured to allow the frontend's origin through CORS. Do not put private API keys or server secrets in `VITE_*` variables; Vite exposes those values in the browser bundle.

## Product completion checklist

- [ ] Confirm and document the backend API and production API URL
- [ ] Verify registration, login, logout and protected dashboard access end to end
- [ ] Verify vehicle creation, image upload, editing and deletion
- [ ] Verify booking creation, availability checks, cancellation and booking history
- [ ] Integrate and verify a real payment provider before accepting payments
- [ ] Add automated tests for critical customer and admin journeys
- [ ] Configure production CORS, rate limiting, validation and secure token handling
- [ ] Run a production build and smoke-test all public and dashboard routes

## Important

A successful frontend build does not by itself mean that bookings, authentication, payments or fleet operations work in production. Those flows depend on a reachable, correctly configured backend API.
