# Campus Cart

Campus Cart is a full-stack college marketplace for buying, selling and exchanging second-hand items within a campus community.

## Features

- Student registration and login with college email policy support
- JWT authentication using secure HTTP-only cookies
- Product browsing, search, category/condition/price filters and sorting
- Image uploads through a backend-proxied Cloudinary flow
- Listing creation, editing, status changes and deletion
- Persistent MongoDB wishlist
- Authenticated buyer-seller chat with persistent messages, delivery/read receipts, typing indicators, and online presence
- Manual UPI and Cash on Pickup transactions with seller-managed payment preferences and transaction history
- Reporting and role-based admin tools
- Responsive desktop, tablet and mobile layouts

## Stack

- Frontend: React, Vite, React Router, Axios, Lucide React
- Backend: Node.js, Express, Mongoose
- Database: MongoDB / MongoDB Atlas
- Real-time: Socket.IO
- Media: Cloudinary
- Security: bcrypt, JWT, Helmet, CORS, rate limiting

## Structure

```text
Campus-Cart/
├── frontend/
│   ├── src/components/
│   ├── src/context/
│   ├── src/pages/
│   └── src/services/
└── backend/
    └── src/
        ├── config/
        ├── controllers/
        ├── middleware/
        ├── models/
        ├── routes/
        └── server.js (Socket.IO)
```

## Local setup

Requirements: Node.js 20+, npm and MongoDB.

```bash
cd backend
npm install
cp .env.example .env
npm run seed
npm run dev

cd ../frontend
npm install
cp .env.example .env
npm run dev
```

Set `MONGODB_URI`, `JWT_SECRET`, approved college domain, and Cloudinary values in `backend/.env`. The frontend runs at `http://localhost:5173`; the API and Socket.IO server run at `http://localhost:5000`.

## Environment variables

Backend: `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `CLIENT_URL`, `FRONTEND_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `APPROVED_COLLEGE_EMAIL_DOMAIN`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`, `NODE_ENV`.

Frontend: `VITE_API_BASE_URL`, `VITE_SOCKET_URL`.

## API overview

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`
- `GET /api/v1/auth/socket-token` (short-lived credential for Socket.IO)
- `GET|PATCH /api/v1/users/profile`
- `GET|PATCH /api/v1/users/payment-preferences`
- `GET|POST /api/v1/products`
- `GET|PATCH|DELETE /api/v1/products/:id`
- `PATCH /api/v1/products/:id/status`
- `GET|POST|DELETE /api/v1/wishlist/:productId`
- `POST /api/v1/uploads`
- `GET|POST /api/v1/messages/conversations`
- `GET /api/v1/messages/:conversationId`
- `POST|GET /api/v1/transactions`
- `PATCH /api/v1/transactions/:id/status`
- `POST /api/v1/reports`
- `GET /api/v1/admin/users`
- `GET /api/v1/admin/products`
- `PATCH /api/v1/admin/users/:id/status`
- `DELETE /api/v1/admin/products/:id`
- `GET /api/health`

Chat uses a short-lived JWT from `GET /api/v1/auth/socket-token` for the Socket.IO handshake. After joining a participant-validated conversation, clients exchange `message:send`, `message:new`, `message:delivered`, `message:read`, `message:status`, `typing:start`, `typing:stop`, and `presence:update` events. Message records include the sender, timestamp, delivery/read timestamps, and an optional client-generated idempotency key. Existing conversations/messages remain readable; new conversation records use a canonical participant key to avoid duplicate threads.

## Deployment

- MongoDB: create a MongoDB Atlas cluster and set its connection string as `MONGODB_URI`.
- Cloudinary: create an account and set the cloud name and API credentials in the backend environment.
- Render (or another Node host): deploy `backend/` as a Web Service, set the environment variables, and use `npm install && npm start`. Set `NODE_ENV=production`, `MONGODB_URI`, a strong `JWT_SECRET`, and `CORS_ORIGIN` to each exact deployed frontend origin (comma-separated for multiple origins). Set `CLIENT_URL` and `FRONTEND_URL` to the primary frontend origin. The server refuses to start in production if no frontend origin is configured.
- Vercel: deploy `frontend/`, keep `VITE_API_BASE_URL=/api/v1`, and set `VITE_SOCKET_URL` to the public HTTPS backend origin. The `/api/*` rewrite forwards API calls to Render while keeping the HttpOnly cookie first-party in the browser. Socket.IO connects directly to the backend with the short-lived socket token. The auth cookie is Secure and SameSite=None in production; keep the exact frontend origin in the backend CORS allowlist for Socket.IO.
- Use HTTPS for both deployed domains. Express and Socket.IO share the credentialed origin allowlist. Keep one backend instance for the in-memory online-presence map; a multi-instance deployment needs a shared Socket.IO adapter/presence store and the host's supported WebSocket/session-affinity configuration.
- `VITE_API_BASE_URL` is `/api/v1` for Vercel (never localhost); update the destination in `frontend/vercel.json` if the backend host changes. `VITE_SOCKET_URL` is required for a production chat connection. The Vite development proxy uses `VITE_API_BASE_URL` to choose the local backend origin.
- Authentication cookies are host-only, `HttpOnly`, scoped to `/`, and `Secure; SameSite=None` in production. `withCredentials` is enabled on the frontend API client. After deploying, users should sign in again to refresh their authentication cookie.

## Chat data and deployment notes

- `Conversation` stores the product and participants. New conversation writes are protected by a unique product/participant-key index.
- `Message` stores content, sender, creation time, `deliveredAt`, `readAt`, and an optional `clientMessageId` protected by a unique conversation/sender index.
- Mongoose creates the declared indexes when the models initialize. Confirm index creation in the production MongoDB logs before enabling chat traffic after a deployment.
- The Socket.IO server supports WebSocket first and polling fallback, reconnects clients, validates the socket JWT and conversation membership, and only broadcasts chat/typing events into the authorized conversation room.

## Manual payment transactions

- Sellers manage their UPI ID and enable UPI Payment and/or Cash on Pickup from the profile page. Cash on Pickup is enabled for existing accounts by default; UPI must be explicitly enabled with a valid UPI ID.
- Buyers create a pending transaction using the product's server-stored price. Only one non-cancelled transaction can reserve a listing at a time. Buyer and seller can view the shared transaction from the dashboard.
- Sellers mark a transaction Paid only after independently confirming receipt of UPI funds or pickup cash. UPI is never auto-verified. Either participant may raise a dispute; status changes are authorization-checked.
- Transactions record buyer, seller, product, amount, method, status, manual provider, payment instructions, and timestamps. The provider field is an extension point for a future Razorpay Route adapter; no payment-specific environment variables are required, and no Razorpay payments or verification are implemented.

Do not commit real secrets. Create initial admin credentials only through the server environment and seed script; ordinary registration cannot assign the admin role.
