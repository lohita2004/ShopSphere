# ShopSphere Deployment Guide (Vercel + AWS EC2 with aaPanel + MongoDB)

## 1. Backend Deployment on AWS EC2 (aaPanel)

1. Upload the `backend/` folder to your EC2 instance (e.g. `/www/wwwroot/shopsphere-api`).
2. Create `/www/wwwroot/shopsphere-api/.env` from `backend/.env.example`:
   ```env
   PORT=5000
   NODE_ENV=production
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/shopsphere?retryWrites=true&w=majority
   JWT_SECRET=<strong-random-secret>
   CORS_ORIGIN=https://<your-vercel-app>.vercel.app,http://localhost:5173
   ADMIN_NAME=ShopSphere Admin
   ADMIN_EMAIL=admin@shopsphere.com
   ADMIN_PASSWORD=<strong-admin-password>
   ```
3. In the `backend/` directory on EC2:
   ```bash
   npm install --omit=dev
   npm run seed:admin
   # Optional if products aren't seeded yet:
   npm run seed:products
   ```
4. In **aaPanel → Website → Node Project → Add Node Project**:
   - **Path**: `/www/wwwroot/shopsphere-api`
   - **Run opt**: `start` (`node server.js`)
   - **Port**: `5000`
   - **Domain**: `api.your-domain.com` (recommended for HTTPS)
   - Enable **Mapping** so Nginx proxies HTTPS traffic (`443`) to `http://127.0.0.1:5000`.
5. Enable SSL in aaPanel (**Site → SSL → Let's Encrypt**) so the API is served over `https://`.
6. Ensure AWS EC2 Security Group allows inbound `80` and `443` (and `5000` only if testing directly without domain).
7. Verify health check:
   ```bash
   curl https://api.your-domain.com/api/health
   ```
   Expected JSON: `{"success":true,"status":"healthy","database":"connected","environment":"production"}`

## 2. Frontend Deployment on Vercel

1. Push the repository (or import `frontend/` as Root Directory) to Vercel.
2. Configure Vercel Project Settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add Environment Variable in Vercel Dashboard:
   - `VITE_API_URL` = `https://api.your-domain.com/api`
4. `frontend/vercel.json` is included to rewrite all SPA routes (`/orders`, `/admin`, `/checkout`, `/login`, `/register`) to `/index.html`.
5. Redeploy if `VITE_API_URL` was added after the first build.
6. Update `CORS_ORIGIN` in the EC2 `backend/.env` with the final `https://<your-app>.vercel.app` URL and restart the Node project in aaPanel.

## 3. End-to-End Verification Checklist

- `GET https://api.your-domain.com/api/health` returns `"database": "connected"`.
- Storefront loads products from MongoDB with search, category filter, and price filter.
- User can register, log in (JWT stored), add/update/remove cart items (persisted in MongoDB `/api/cart`), place an order (`/api/orders`), and track it on `/orders`.
- Admin (`role: "admin"`) can access `/admin` to add/edit/delete products, update inventory stock, and change customer order statuses.
