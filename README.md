# Car Hire

A Kenyan vehicle-rental marketplace and fleet-management application built with **React, TypeScript, Vite, Redux Toolkit Query, React Router, Tailwind CSS, Node.js, Express and MongoDB**.

## Current product areas

- Responsive landing page and vehicle catalogue
- Vehicle search, filters and detail pages
- Customer and partner authentication UI
- Rental booking requests with date and location selection
- Server-side booking price calculation and overlapping-date protection
- Partner/admin dashboard foundation

## Requirements

- Node.js 20 or newer
- npm
- MongoDB database (local or MongoDB Atlas)

## Run the frontend

From the repository root:

```bash
npm install
Copy-Item .env.example .env
npm run dev
```

On macOS/Linux, use `cp .env.example .env` instead of `Copy-Item`.

Set the frontend API URL in `.env`:

```env
VITE_BASE_URL=http://localhost:5000/api
```

## Run the backend API

In a second terminal:

```bash
cd server
Copy-Item .env.example .env
npm install
npm run dev
```

On macOS/Linux, use `cp .env.example .env` for the environment file.

Configure these values in `server/.env`:

- `MONGODB_URI`: your MongoDB connection string
- `JWT_SECRET`: a random secret of at least 32 characters
- `CORS_ORIGIN`: comma-separated frontend origins, e.g. `http://localhost:5173`

The API listens on port 5000 by default. Check `http://localhost:5000/health`.

## API endpoints implemented

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/register` | Create a customer account |
| POST | `/api/login` | Sign in |
| GET | `/api/me` | Get current authenticated user |
| GET | `/api/all-vihicles-default` | Featured vehicle listings |
| GET | `/api/all-vihicles-by-params` | Search and paginate vehicles |
| GET | `/api/get-vihicle/:id` | Vehicle details |\n| POST | `/api/create-vihicle` | Create a partner vehicle listing with Cloudinary image upload |\n| POST | `/api/update-vihicle/:id` | Update an owned vehicle listing |\n| POST | `/api/delete-vihicle/:id` | Delete an owned vehicle listing |\n| GET | `/api/all-vihicles-by-owner/:ownerId` | List a partner’s vehicles |
| POST | `/api/bookings` | Request a rental booking |
| GET | `/api/bookings/mine` | Customer booking history |\n| GET | `/api/bookings/received` | Bookings for vehicles managed by the signed-in partner/admin |\n| PATCH | `/api/partners/:id/status` | Admin approves or rejects partner applications |
| GET | `/api/bookings/:id` | Booking details (authorized parties only) |
| PATCH | `/api/bookings/:id/status` | Owner/customer booking status updates |

Booking requests are created as **pending**. The backend calculates the rental duration and price from the saved vehicle rate, and rejects requests that overlap another pending or confirmed booking. A vehicle owner must confirm the request before it becomes confirmed.

## Deployment

- Frontend: deploy the repository root to Vercel or Netlify, build with `npm run build`, output `dist`.
- Backend: deploy the `server` directory to Render. A Render Blueprint is included at `server/render.yaml`.
- Set `VITE_BASE_URL` to the deployed API URL ending in `/api`.
- Set `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN`, and the three `CLOUDINARY_*` values in the backend service environment.
- Keep server secrets out of `VITE_*` variables; those are exposed in the browser bundle.

## Remaining product work

- [x] Add partner vehicle create/edit/delete endpoints and persistent image storage (requires Cloudinary credentials)
- [x] Add a customer bookings screen and partner booking-management screen
- [ ] Add email/SMS notifications for booking updates
- [ ] Integrate a payment provider using hosted checkout; never collect raw card details
- [ ] Add automated API and end-to-end tests
- [ ] Complete role-based admin operations and audit logging
- [ ] Configure production domains, secrets, monitoring and backups

A configured MongoDB database and deployed backend are required before the live booking flow can be used. Payment processing and notifications are not implemented yet.
