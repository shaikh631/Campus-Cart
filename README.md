# Campus Cart

Campus Cart is a full-stack college marketplace for buying, selling and exchanging second-hand items within a campus community.

## Features

- Student registration and login with college email policy support
- JWT authentication using secure HTTP-only cookies
- Product browsing, search, category/condition/price filters and sorting
- Image uploads through a backend-proxied Cloudinary flow
- Listing creation, editing, status changes and deletion
- Persistent MongoDB wishlist
- Buyer-seller conversations with Socket.IO real-time messages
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
        └── sockets/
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

Set `MONGODB_URI`, `JWT_SECRET`, approved college domain, and Cloudinary values in `backend/.env`. The frontend runs at `http://localhost:5173`; the API runs at `http://localhost:5000`.

## Environment variables

Backend: `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `CLIENT_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `APPROVED_COLLEGE_EMAIL_DOMAIN`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`, `NODE_ENV`.

Frontend: `VITE_API_BASE_URL`, `VITE_SOCKET_URL`.

## API overview

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`
- `GET|PATCH /api/v1/users/profile`
- `GET|POST /api/v1/products`
- `GET|PATCH|DELETE /api/v1/products/:id`
- `PATCH /api/v1/products/:id/status`
- `GET|POST|DELETE /api/v1/wishlist/:productId`
- `POST /api/v1/uploads`
- `GET|POST /api/v1/messages/conversations`
- `GET /api/v1/messages/:conversationId`
- `POST /api/v1/reports`
- `GET /api/v1/admin/users`
- `GET /api/v1/admin/products`
- `PATCH /api/v1/admin/users/:id/status`
- `DELETE /api/v1/admin/products/:id`
- `GET /api/health`

## Deployment

- MongoDB: create a MongoDB Atlas cluster and set its connection string as `MONGODB_URI`.
- Cloudinary: create an account and set the cloud name and API credentials in the backend environment.
- Render: deploy `backend/` as a Web Service, set the environment variables, and use `npm install && npm start`.
- Vercel: deploy `frontend/`, set `VITE_API_BASE_URL=/api/v1`, set `VITE_SOCKET_URL` to the Render origin, and keep `frontend/vercel.json`. Its `/api/*` rewrite proxies API requests through the frontend origin so HTTP-only auth cookies remain first-party in the browser.
- Set `CORS_ORIGIN` and `CLIENT_URL` to the deployed Vercel origin. For cross-site Socket.IO connections, use HTTPS and `sameSite=none`, `secure=true`; browser third-party-cookie restrictions may still affect socket authentication.

Do not commit real secrets. Create initial admin credentials only through the server environment and seed script; ordinary registration cannot assign the admin role.
