# CaterPro Server

**CaterPro Server** is the backend REST API for the CaterPro catering service management platform. It provides the application with secure data management, authentication verification, catering package operations, booking management, payment processing, notifications, customer reviews, and administrative functionality.

The server is built with Node.js and Express.js, using MongoDB as its primary database. It integrates with Better Auth JWT for authentication verification, Stripe for online payment processing, and Google Gemini API for AI-powered catering assistance.

### CaterPro Live API: [https://caterpro-server-sable.vercel.app/](https://caterpro-server-sable.vercel.app/)

## Technology Stack

### Backend

- Node.js
- Express.js 4
- JavaScript (ES Modules)
- MongoDB
- MongoDB Node.js Driver
- Dotenv
- CORS
- Express Rate Limit

### Authentication and payment services

- Better Auth JWT plugin
- JOSE for JWT verification
- Stripe API
- Stripe Checkout
- Stripe Webhooks

### AI integration

- Google Gemini API
- Gemini 2.5 Flash

### Deployment

- Vercel

## Features

1. **RESTful API Development** — Provides structured REST API endpoints for communication between the CaterPro client application and backend services.

2. **Authentication and Authorization** — Verifies Better Auth JWT tokens using JOSE and implements role-based access control for customers, catering managers, and administrators.

3. **Catering Package Management** — Supports creating, retrieving, updating, and deleting catering packages, including package information, pricing, menu items, and visibility settings.

4. **Category Management** — Provides category creation, retrieval, updating, and deletion functionality for organizing catering services.

5. **Package Search and Filtering** — Supports package searching, category filtering, sorting, featured package retrieval, and pagination.

6. **Booking Management** — Handles customer booking requests, booking validation, booking details, booking acceptance or rejection, cancellation, and event progress updates.

7. **Payment Processing with Stripe** — Integrates Stripe Checkout to create payment sessions and process customer payments for completed catering bookings.

8. **Payment Verification and Transaction Management** — Verifies Stripe payment information, validates booking amounts, processes webhook events, and updates transaction and booking payment statuses.

9. **Customer and Manager Management** — Handles user information, customer records, manager profiles, and catering partner applications.

10. **Role-Based Dashboard Statistics** — Provides customer, manager, and administrator dashboard statistics, including booking information, transaction summaries, and revenue data.

11. **Notification Management** — Creates and manages in-app notifications for relevant booking, payment, and application activities.

12. **Customer Review Management** — Handles customer reviews and retrieves public review information for the platform.

13. **AI-Powered Catering Assistant** — Integrates Google Gemini API to provide catering-related assistance, package recommendations, menu suggestions, and booking guidance.

14. **Contact Message Management** — Accepts customer contact submissions and provides administrative functionality for managing contact messages.

15. **Database Management** — Uses MongoDB collections and database operations to store and retrieve users, packages, categories, bookings, transactions, reviews, notifications, and other application records.

16. **API Security and Error Handling** — Implements protected API routes, request validation, role-based permissions, rate limiting, CORS configuration, and centralized error handling.

17. **Environment-Based Configuration** — Uses environment variables to manage database connections, authentication configuration, payment credentials, AI integration, and deployment settings.
