# Car Hire API

Node.js + Express + MongoDB API for the Car Hire frontend.

## Local setup

1. Install Node.js 20 or newer and start a MongoDB database (local MongoDB or MongoDB Atlas).
2. Copy `.env.example` to `.env` and set `MONGODB_URI`, a random `JWT_SECRET` of at least 32 characters, your allowed frontend origins, and Cloudinary credentials for image uploads.
3. Install and run:

```bash
npm install
npm run dev
```

The API listens on port 5000 by default. Health check: `GET /health`.

## Implemented endpoints

- `POST /api/register`, `POST /api/login`, `POST /api/logout`, `GET /api/me`, `GET /api/user/:id`
- `GET /api/all-users`, `POST /api/suspend-account/:id`, `DELETE /api/remove-user/:id` (admin-only)
- `GET /api/all-vihicles-default`, `GET /api/all-vihicles-by-params`, `GET /api/all-vihicles`, `GET /api/get-vihicle/:id`
- `GET /api/all-vihicles-by-owner/:ownerId`, `POST /api/create-vihicle`, `POST /api/update-vihicle/:id`, `POST /api/delete-vihicle/:id`
- `POST /api/bookings`, `GET /api/bookings/mine`, `GET /api/bookings/received`, `GET /api/bookings/:id`, `PATCH /api/bookings/:id/status`

Booking requests are pending until the vehicle owner or an admin confirms them. Date overlaps with pending or confirmed requests are rejected. Prices are calculated on the server using the vehicle's stored daily hire rate.

## First administrator and partner approval

Create your first account through the normal registration screen, then promote that account once directly in MongoDB (replace the email with the intended administrator's email):

```javascript
db.users.updateOne(
  { email: "admin@example.com" },
  { $set: { role: "admin", active: true, partnerStatus: null } }
)
```

Partner signups are stored with `role: "partner"` and `partnerStatus: "pending"`. An administrator can approve or reject an application with `PATCH /api/partners/:id/status` and a JSON body containing `{"status":"approved"}` or `{"status":"rejected"}`. Only approved partners can create vehicle listings.

## Deployment

A Render Blueprint is provided at `render.yaml`. Set `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in the Render service environment. Cloudinary is used for durable vehicle image storage. Set the frontend's `VITE_BASE_URL` to the deployed API base ending in `/api`.

## Important limitations

This initial API does not yet include payment gateway integration, email/SMS notifications, or automated expiry of abandoned pending requests. Do not collect or store card details in this API. Add a payment provider through its hosted/secure checkout flow before accepting online payments.
