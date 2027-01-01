# Campus Cart

Campus Cart is a full-stack college marketplace for buying, selling and exchanging second-hand items within a campus community.

## Features

- Student registration and login with optional approved-domain restriction (domain restriction is not mailbox ownership verification)
- JWT authentication using secure HTTP-only cookies
- Product browsing, validated text search, category/condition/college/price filters and sorting
- Electronics, books, notes, fashion, accessories and hostel essentials categories; legacy categories remain supported
- Image uploads through a backend-proxied Cloudinary flow
- Listing creation, editing, status changes and deletion
- Persistent MongoDB wishlist
- Persistent recently viewed listings, capped per user
- Verified-transaction buyer reviews and aggregate seller ratings
- Authenticated buyer-seller chat with persistent messages, delivery/read receipts, typing indicators, and online presence
- Persisted notifications for messages and purchase-request updates
- Purchase requests with seller approval/decline and manual UPI or Cash on Pickup transaction history
- A separate Hugging Face product catalogue with searchable products, categories, brands, stock and linked variants
- Reporting and role-based admin tools
- Responsive desktop, tablet and mobile layouts

Optional AI features include provider-backed listing description drafts and price estimates, AI-ranked recommendations, embedding-reranked semantic search and a campus marketplace chat assistant. They use a configured OpenAI-compatible chat-completions and embeddings API. If provider configuration is absent or invalid, AI requests return an explicit service error; the app does not return fabricated AI results.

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

### Application architecture

```mermaid
flowchart LR
  Browser[React + Vite frontend] -->|HTTPS JSON / HttpOnly cookie| API[Express REST API]
  Browser -->|Socket.IO + short-lived JWT| Realtime[Socket.IO server]
  API --> Mongo[(MongoDB)]
  Realtime --> Mongo
  API --> Cloudinary[Cloudinary image storage]
  API -->|revision-pinned public dataset import| HF[Hugging Face catalogue]
  API --> Catalogue[(Catalogue products, variants and categories)]
  API --> Email[Resend password-reset email]
  API --> Realtime
```

The Express API owns authentication, student-listing validation, reviews, notifications and transaction state transitions. MongoDB stores users, student products, catalogue products/variants/categories/import state, wishlists, conversations/messages, transactions, reports, recent views, reviews and notifications. Catalogue records use separate collections and never enter student seller, wishlist, chat or payment workflows. Socket.IO shares the backend HTTP server, authenticates connections, authorizes conversation membership and delivers chat, presence and notification events. Media uploads are proxied through the backend to Cloudinary.

## Screenshots

These are real screenshots of the existing authentication screens captured from the local frontend; no seeded listing content or credentials are shown.

![Campus Cart sign-in screen](./frontend/docs/screenshots/login.png)

![Campus Cart registration screen](./frontend/docs/screenshots/register.png)

## Local setup

Requirements: Node.js 20+, npm and MongoDB.

```bash
cd backend
npm install
cp .env.example .env
npm run dev

cd ../frontend
npm install
cp .env.example .env
npm run dev
```

Set `MONGODB_URI`, `JWT_SECRET`, approved college domain, and Cloudinary values in `backend/.env`. The frontend runs at `http://localhost:5173`; the API and Socket.IO server run at `http://localhost:5000`.

> **Existing database safety:** `npm run seed` is a destructive development seed that deletes the `User` and student `Product` collections. Do not run it against a database containing existing Campus Cart data. The Hugging Face import command below is separate and only writes catalogue collections.

## Environment variables

Backend: `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `CLIENT_URL`, `FRONTEND_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `AI_BASE_URL`, `AI_API_KEY`, `AI_CHAT_MODEL`, `AI_EMBEDDING_MODEL`, `AI_TIMEOUT_MS`, `HUGGINGFACE_DATASET_REVISION`, `APPROVED_COLLEGE_EMAIL_DOMAIN`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`, `NODE_ENV`.

Frontend: `VITE_API_BASE_URL`, `VITE_SOCKET_URL`.

## Tests and checks

```bash
cd backend
npm test

cd ../frontend
npm test
npm run lint
npm run build
```

## API overview

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`
- `GET /api/v1/auth/socket-token` (short-lived credential for Socket.IO)
- `GET|PATCH /api/v1/users/profile`
- `GET|PATCH /api/v1/users/payment-preferences`
- `GET|POST /api/v1/products`
- `GET /api/v1/products?featured=true` (active student listings curated by an administrator)
- `GET /api/v1/products/new-sellers` (recently joined sellers with active listings; public profile fields only)
- `GET|PATCH|DELETE /api/v1/products/:id`
- `PATCH /api/v1/products/:id/status`
- `PATCH /api/v1/admin/products/:id/featured` (admin only; accepts `{ "isFeatured": true|false }`)
- `GET /api/v1/products/catalogue`
- `GET /api/v1/products/catalogue/categories`
- `GET /api/v1/products/catalogue/:id` (includes variants)
- `GET|POST|DELETE /api/v1/wishlist/:productId`
- `GET /api/v1/recently-viewed`
- `POST /api/v1/recently-viewed/:productId`
- `GET /api/v1/reviews/seller/:sellerId`
- `POST /api/v1/reviews` (buyer reviews a seller after a Paid transaction)
- `GET /api/v1/notifications`
- `PATCH /api/v1/notifications/:id/read`
- `PATCH /api/v1/notifications/read-all`
- `POST /api/v1/ai/listing/description`
- `POST /api/v1/ai/listing/price-suggestion`
- `POST /api/v1/ai/search`
- `GET /api/v1/ai/recommendations`
- `GET /api/v1/ai/catalogue/:productId/similar`
- `POST /api/v1/ai/chat`
- `POST /api/v1/uploads`
- `GET|POST /api/v1/messages/conversations`
- `GET /api/v1/messages/:conversationId`
- `POST|GET /api/v1/transactions`
- `PATCH /api/v1/transactions/:id/status`
- `POST /api/v1/reports` (reports a listing or a user)
- `PATCH /api/v1/admin/reports/:id/status`
- `GET /api/v1/admin/users`
- `GET /api/v1/admin/products`
- `GET /api/v1/admin/import/status`
- `POST /api/v1/admin/import/huggingface`
- `POST /api/v1/admin/import/retry`
- `DELETE /api/v1/admin/import/huggingface` (removes only imported catalogue records)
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
- Buyers create a pending purchase request using the product's server-stored price. Sellers can approve or decline; only one non-cancelled, non-rejected transaction can reserve a listing at a time. Buyer and seller can view the shared transaction from the dashboard.
- Sellers mark an approved transaction Paid only after independently confirming receipt of UPI funds or pickup cash. UPI is never auto-verified. Either participant may raise a dispute; status changes are authorization-checked.
- Transactions record buyer, seller, product, amount, method, status, manual provider, payment instructions, and timestamps. The provider field is an extension point for a future Razorpay Route adapter; no payment-specific environment variables are required, and no Razorpay payments or verification are implemented.
- This manual flow records a request and participant-confirmed status; it does not initiate or verify a bank transfer. Do not treat transaction status as external payment-provider evidence.

## Reviews, recent views and notifications

- A buyer may submit one 1–5 star review per transaction only after it is marked `Paid`. Public seller feedback includes the average, count and latest 20 reviews.
- Signed-in listing views are persisted per user and kept to the latest 30 records; the marketplace displays currently active listings from the latest 12.
- Message and purchase-request notifications are persisted for 90 days, delivered over the authenticated user's Socket.IO room when connected, and available through the notifications API/UI.

## Optional AI provider

- Set `AI_BASE_URL` to the provider API root (for example, the root ending in `/v1`), `AI_API_KEY`, and `AI_CHAT_MODEL`. `AI_EMBEDDING_MODEL` is additionally required for semantic search. `AI_TIMEOUT_MS` defaults to 20 seconds and accepts values from 1000 to 60000.
- The provider must implement OpenAI-compatible `POST /chat/completions` and, for semantic search, `POST /embeddings`. Production provider URLs must use HTTPS. Never prefix these variables with `VITE_`; only the backend receives the API key.
- AI routes are limited to 30 requests per client IP per 15 minutes. Provider/network errors and malformed model output are returned as errors, not success-shaped fallbacks.
- Semantic search expands the user's query and uses embeddings to rerank up to 50 active full-text candidates. Recommendations use actual recent views, saved categories, active same-college listings, and model ranking. Price suggestions include real comparable listings when available and remain estimates, not market guarantees.
- Listing titles/descriptions, search text, transaction-independent preference signals, and chatbot context are sent to the configured provider as needed. Review the provider's data retention and privacy terms before enabling AI in production.

## Hugging Face product catalogue

The separate **Explore Catalogue** section imports the public [`aptdot/ecommerce-product-catalog`](https://huggingface.co/datasets/aptdot/ecommerce-product-catalog) dataset. The inspected dataset contains **50 products, 135 variants and 5 categories**; the canonical JSON metadata and both nested and flat variant views are checked before any import is written. The imported revision defaults to `b1793126370cd5bd98b2e8a5ae845e448fb76559` through `HUGGINGFACE_DATASET_REVISION` so imports are reproducible; override it only with another 40-character Hugging Face commit SHA.

The dataset is synthetic/fictional and licensed CC0-1.0. Its source schema contains no product image URLs, so catalogue cards use a local visual fallback rather than generated image links. Product and variant price/stock, availability, ratings, options, tags, SKUs and packed dimensions are retained. The importer stores source products, categories, variants and progress in their own MongoDB collections, marks products and variants with `productSource: "HUGGINGFACE"` and `isDemoProduct: true`, and upserts by external IDs with unique SKU constraints. Re-imports are safe; failed product IDs can be retried without re-importing the successful rows.

Run a full import or retry previously failed products from `backend/`:

```bash
npm run import:huggingface
npm run import:huggingface -- --retry-failed
```

The importer connects to the configured `MONGODB_URI` (or the local development database default), downloads the pinned public JSON, validates its declared counts and product/variant relationships, and writes only the catalogue collections. Alternatively, an authenticated administrator can use **Admin → Catalogue import** to start/retry an import, inspect live progress, available/imported/failed/skipped counts and timestamps, or remove only the imported catalogue data. Never use the destructive seed command to reset catalogue data.

Catalogue entries are explicitly **demo-only**: they have no student seller and cannot be purchased, paid for, messaged, or added to the student wishlist. Their separate APIs and cards do not expose student marketplace transaction actions. Semantic AI search accepts `scope: "catalogue"` and searches actual imported MongoDB products; catalogue recommendations and similar-product suggestions are likewise ranked from database records. AI still requires the optional provider configuration above. Student-created listings and all existing seller, chat, wishlist and transaction flows remain separate.

### Shopify catalogue images

The admin console's **Catalogue images** tab can match and cache supplementary images from [`Shopify/product-catalogue`](https://huggingface.co/datasets/Shopify/product-catalogue). The Shopify dataset revision is pinned to `002ca15536bb015ebc47b99cc2d716d7040bb09e`; it contains 38,631 training rows and 9,658 test rows (48,289 total, about 9.5 GB). Since the viewer search API does not accept a revision filter, each synchronization first checks the current Hugging Face dataset revision and aborts if it has changed. It queries the viewer for each imported Aptdot product rather than downloading the full Parquet dataset.

Matches must have a compatible product category, a strong title match and a clear lead over other candidates. If the optional embedding provider is configured, its existing embedding API reranks candidates; otherwise strict title/description/category text matching is used. Ambiguous, unrelated, unavailable, or non-image candidates are left unmatched. Each Shopify image asset can be assigned only once, existing image URLs are not overwritten, and only Cloudinary-hosted durable URLs are stored; the viewer's signed URLs are not persisted. Source dataset, pinned revision, declared Apache-2.0 license, row identifier, image-path key, score, matching method, and Cloudinary public ID are retained for auditability. Product cards and details use lazy-loaded images with local, category-specific illustrations and broken-image handling.

The dataset declares Apache-2.0 and describes the rows as real products sampled from Shopify merchant catalogues; it does not provide per-image creator attribution. Confirm that your intended deployment and image use comply with the dataset's terms and applicable image rights before synchronizing. Cloudinary credentials already used for uploads (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`) are required to cache catalogue images. Admin-only API endpoints are `GET /api/v1/admin/images/status`, `POST /api/v1/admin/images/sync`, and `POST /api/v1/admin/images/retry`. Sync progress, matched/unmatched/failed counts, preserved image counts and the last run are visible in the admin panel.

Do not commit real secrets. Create initial admin credentials only through the server environment and seed script; ordinary registration cannot assign the admin role.
