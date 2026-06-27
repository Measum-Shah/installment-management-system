# Installment Management System (IMS)

Full-stack MERN web application for managing customer installment accounts, payments, receipts, reports, backups, and notifications.

## Tech Stack

- **Frontend:** React (Vite), React Router v6, Tailwind CSS, TanStack React Query, Recharts
- **Backend:** Node.js, Express (ES Modules)
- **Database:** MongoDB + Mongoose
- **Auth:** JWT in httpOnly cookies + bcrypt
- **Uploads:** Multer + Cloudinary
- **PDF:** Puppeteer
- **Excel:** ExcelJS
- **Scheduler / Backup:** node-cron + Google Drive API v3

## Prerequisites

- Node.js 18+
- MongoDB Atlas account (or local MongoDB)
- Cloudinary account (for CNIC/photo uploads)
- Google Cloud Console project (for Drive backup sync)

## Project Structure

```
ims-app/
├── backend/     # Express REST API
└── frontend/    # React Vite app
```

## Local Setup

### 1. Clone and install dependencies

```bash
cd ims-app/backend
npm install

cd ../frontend
npm install
```

### 2. Configure backend environment

Edit `backend/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_64_character_random_secret
JWT_EXPIRES_IN=8h
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
GOOGLE_DRIVE_CLIENT_ID=
GOOGLE_DRIVE_CLIENT_SECRET=
GOOGLE_DRIVE_REFRESH_TOKEN=
GOOGLE_DRIVE_FOLDER_ID=
FRONTEND_URL=http://localhost:3000
```

### 3. Configure frontend environment

Edit `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 4. Run the application

Terminal 1 (backend):

```bash
cd backend
npm run dev
```

Terminal 2 (frontend):

```bash
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Default Admin Credentials

On first server start, a default admin user is created automatically:

| Field    | Value      |
|----------|------------|
| Username | `admin`    |
| Password | `Admin@123`|

Change this password immediately after first login.

## Google Drive API Refresh Token

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a project and enable **Google Drive API**
3. Create OAuth 2.0 credentials (Desktop or Web app)
4. Add scope: `https://www.googleapis.com/auth/drive.file`
5. Use [OAuth 2.0 Playground](https://developers.google.com/oauthplayground/) or a small script to obtain a refresh token
6. Create a folder in Google Drive and copy its folder ID
7. Set `GOOGLE_DRIVE_CLIENT_ID`, `GOOGLE_DRIVE_CLIENT_SECRET`, `GOOGLE_DRIVE_REFRESH_TOKEN`, and `GOOGLE_DRIVE_FOLDER_ID` in `backend/.env`

## Deploy Backend to Render.com

1. Push the repo to GitHub
2. Create a new **Web Service** on Render
3. Root directory: `ims-app/backend`
4. Build command: `npm install`
5. Start command: `npm start`
6. Add all environment variables from `backend/.env`
7. Set `NODE_ENV=production` and update `FRONTEND_URL` to your Vercel URL
8. Ensure `JWT_SECRET` is a strong random string

## Deploy Frontend to Vercel

1. Import the GitHub repository in Vercel
2. Root directory: `ims-app/frontend`
3. Framework preset: Vite
4. Build command: `npm run build`
5. Output directory: `dist`
6. Environment variable:
   - `VITE_API_URL=https://your-render-backend.onrender.com/api`
7. Deploy

## API Overview

| Module        | Base Path           |
|---------------|---------------------|
| Auth          | `/api/auth`         |
| Employees     | `/api/employees`    |
| Customers     | `/api/customers`    |
| Guarantors    | `/api/guarantors`   |
| Plans         | `/api/plans`        |
| Accounts      | `/api/accounts`     |
| Payments      | `/api/payments`     |
| Receipts      | `/api/receipts`     |
| Reports       | `/api/reports`      |
| Backup        | `/api/backup`       |
| Notifications | `/api/notifications`|

## Role Permissions

| Role     | Access |
|----------|--------|
| Admin    | Full access to all modules |
| Employee | View customers/accounts/plans, record payments, view receipts, search, notifications, dashboard |

## Scheduled Jobs

- **Midnight:** Overdue account detection (30+ days → defaulted)
- **2:00 AM:** Daily JSON backup + optional Google Drive upload

## Scripts

### Backend
- `npm run dev` — start with file watch
- `npm start` — production start

### Frontend
- `npm run dev` — Vite dev server
- `npm run build` — production build
- `npm run preview` — preview production build

## License

MIT
