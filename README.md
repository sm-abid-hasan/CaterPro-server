# CaterPro - Server

Express + MongoDB REST API for **CaterPro**.

- **Live URL:** https://your-server.vercel.app  *(replace after deployment)*
- **Client repository:** add your client repo link here

## Key features
- JWT verification (Better Auth tokens, `jose` + JWKS) and role middleware (admin / manager / customer)
- Packages with embedded menu items, backend search / filter / sort / pagination
- Bookings: the server calculates the total from the database price, strict status workflow
- Stripe Checkout, server-side payment verification, webhook, duplicate-payment protection
- MongoDB aggregation pipelines for dashboard statistics
- Gemini AI assistant that only uses real package data
- Notifications, reviews, admin management

## Folder structure
```
src/
  config/       env and MongoDB connection
  middleware/   authenticate, requireRole, error handler
  routes/       all API routes (routes/index.js)
  controllers/  request handlers per feature
  services/     payment verification
  validators/   input validation
  utils/        helpers
scripts/        seed.js, make-admin.js
api/index.js    Vercel entry
```

## Setup
```bash
cp .env.example .env
npm install
npm run dev
npm run seed                           # categories (+ sample packages once a manager exists)
npm run make-admin -- you@example.com  # promote a registered user to admin
```

## Main API routes
| Area | Routes |
|------|--------|
| Public | `GET /api/packages`, `/api/packages/featured`, `/api/packages/:id`, `/api/categories`, `/api/reviews/public`, `POST /api/contact`, `POST /api/ai/chat` |
| Customer | `POST /api/bookings`, `GET /api/bookings/my`, `PATCH /api/bookings/:id/cancel`, `POST /api/payments/checkout`, `POST /api/payments/verify`, `GET /api/payments/my`, `POST /api/reviews` |
| Manager | `/api/packages/mine`, `POST/PUT/DELETE /api/packages`, `GET /api/bookings/manager`, `PATCH /api/bookings/:id/decision`, `PATCH /api/bookings/:id/progress`, `GET /api/payments/manager`, `/api/profile/business` |
| Admin | `/api/admin/managers`, `/api/admin/users`, `/api/categories` CRUD, `GET /api/bookings/admin`, `GET /api/payments/admin`, `PATCH /api/packages/:id/visibility` |
| Stats | `/api/stats/customer`, `/api/stats/manager`, `/api/stats/admin` |

## npm packages used
express, cors, dotenv, mongodb, jose, stripe, express-rate-limit
