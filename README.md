# Sahavaas - Development Guide

[![CI](https://github.com/VenkataSarma/Neighbour_connect/actions/workflows/ci.yml/badge.svg)](https://github.com/VenkataSarma/Neighbour_connect/actions/workflows/ci.yml)

## Project Status: Backend + Web + Mobile ✅

The backend, web app, admin dashboard and Expo mobile app are implemented against the
same REST/Socket.IO API. The mobile app is a full client (auth, dashboard, activities,
people, connections, history, messaging with requests, notifications, profile and
settings) and talks to the real backend — it contains no mocked data.

## Testing and CI

```bash
npm test              # backend + web unit tests
npm run test:backend  # Jest / ts-jest (no database required)
npm run test:web      # Vitest (pure client helpers)
```

Tests run without external services: backend tests mock Mongoose models, and web
tests exercise pure helpers in a Node environment. GitHub Actions runs the full
suite plus all three production builds on every push and pull request
(`.github/workflows/ci.yml`).

---

## Backend Architecture

### ✅ Completed Components

#### **Models (Database Schemas)**
All MongoDB models with proper indexes and validation:
- ✅ User (authentication, roles, verification)
- ✅ UserProfile (profile data, geospatial location, onboarding)
- ✅ Activity (events with geospatial queries)
- ✅ ActivityParticipant (join requests, participation management)
- ✅ Category (activity categories with subcategories)
- ✅ Connection (user connections, friend requests)
- ✅ Conversation (direct and group messaging)
- ✅ Message (chat messages with read receipts)
- ✅ Notification (in-app notifications with TTL)
- ✅ Report (user and activity reports)
- ✅ UserBlock (blocking functionality)

#### **Controllers**
All business logic implemented:
- ✅ Authentication (register, login, password reset, email verification)
- ✅ Profile Management (onboarding, privacy, location updates)
- ✅ Activity Management (CRUD, nearby search, today's activities)
- ✅ Participation (join, leave, approve, reject with atomic operations)
- ✅ Category Management (with seeding functionality)
- ✅ Connections (send, accept, reject connection requests)
- ✅ Messaging (conversations, send messages, real-time)
- ✅ Notifications (CRUD operations, unread counts)
- ✅ People Discovery (geospatial search, filters)
- ✅ Reports (user and activity reporting)

#### **Routes**
All API endpoints configured:
- ✅ `/api/v1/auth` - Authentication endpoints
- ✅ `/api/v1/profile` - Profile management
- ✅ `/api/v1/activities` - Activity CRUD and participation
- ✅ `/api/v1/categories` - Category management
- ✅ `/api/v1/connections` - User connections
- ✅ `/api/v1/messages` - Messaging system
- ✅ `/api/v1/notifications` - Notifications
- ✅ `/api/v1/people` - People discovery and blocking
- ✅ `/api/v1/reports` - Reporting system

#### **Middleware**
- ✅ Authentication (JWT token verification)
- ✅ Authorization (role-based access control)
- ✅ Validation (express-validator)
- ✅ File Upload (Multer with image filters)
- ✅ Error Handling (centralized error handler)
- ✅ Rate Limiting (API and auth rate limiters)

#### **Utilities**
- ✅ JWT Token Management (generate, verify)
- ✅ API Response Helpers (success, error responses)
- ✅ Pagination Utilities
- ✅ Email Service (verification, password reset)
- ✅ Category Seeding

#### **Real-time Features**
- ✅ Socket.IO Setup (with JWT authentication)
- ✅ Real-time Messaging
- ✅ Typing Indicators
- ✅ Read Receipts
- ✅ Conversation Management

---

## Environment Variables Required

Create a `.env` file in `packages/backend/` with these values:

```env
# Server
NODE_ENV=development
PORT=5000

# Database - YOU NEED TO PROVIDE THIS
MONGODB_URI=mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@YOUR_CLUSTER.mongodb.net/neighbourhood_connect?retryWrites=true&w=majority

# JWT Secrets - CHANGE THESE IN PRODUCTION
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_REFRESH_SECRET=your_super_secret_refresh_token_key_change_this
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=30d

# Cloudinary (Optional - for image uploads) - YOU NEED TO PROVIDE THIS
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Firebase (Optional - for push notifications) - YOU NEED TO PROVIDE THIS
FIREBASE_PROJECT_ID=your_firebase_project_id
FIREBASE_PRIVATE_KEY=your_firebase_private_key_here
FIREBASE_CLIENT_EMAIL=your_firebase_client_email

# Email (Optional - for email notifications) - YOU NEED TO PROVIDE THIS
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_specific_password
EMAIL_FROM=Sahavaas <noreply@sahavaas.app>

# Client URLs
CLIENT_URL=http://localhost:5173
ADMIN_URL=http://localhost:5174

# Google Sign-In (Optional) - same Web Client ID as the web app
GOOGLE_CLIENT_ID=your_google_oauth_web_client_id
```

---

## Where to Get External Service Credentials

### 1. **MongoDB Atlas** (REQUIRED)
**What it's for:** Database storage

**How to get it:**
1. Go to https://www.mongodb.com/cloud/atlas
2. Create a free account (M0 Sandbox cluster - FREE)
3. Create a new cluster
4. Go to Database Access → Add Database User (create username and password)
5. Go to Network Access → Add IP Address → Allow Access from Anywhere (0.0.0.0/0)
6. Go to Database → Connect → Connect your application
7. Copy the connection string and replace:
   - `<username>` with your database username
   - `<password>` with your database password
   - `<dbname>` with `neighbourhood_connect`

**Paste in:** `MONGODB_URI` in `.env`

### 2. **Cloudinary** (Optional - for images)
**What it's for:** Profile photos and activity images

**How to get it:**
1. Go to https://cloudinary.com/users/register/free
2. Create a free account (25 GB storage FREE)
3. Go to Dashboard
4. Copy: Cloud Name, API Key, API Secret

**Paste in:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` in `.env`

**Note:** If you don't configure this, image uploads will log a warning but the app will still work. Profile photos will not be stored.

### 3. **Firebase** (Optional - for push notifications)
**What it's for:** Mobile push notifications

**How to get it:**
1. Go to https://console.firebase.google.com/
2. Create a new project
3. Go to Project Settings → Service Accounts
4. Click "Generate New Private Key"
5. Download the JSON file
6. Extract: `project_id`, `private_key`, `client_email`

**Paste in:** `FIREBASE_PROJECT_ID`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_CLIENT_EMAIL` in `.env`

**Note:** If you don't configure this, push notifications won't work but the app will still function.

### 4. **Email Service** (Optional - for emails)
**What it's for:** Email verification, password reset emails

**How to get it (Gmail):**
1. Use your Gmail account
2. Enable 2-Factor Authentication
3. Go to https://myaccount.google.com/apppasswords
4. Generate an App Password
5. Use your Gmail address and the generated password

**Paste in:** `EMAIL_USER` and `EMAIL_PASS` in `.env`

**Note:** If you don't configure this, email functionality won't work but registration and login will still function.

### 5. **Google Sign-In** (Optional)
**What it's for:** The "Continue with Google" button on the login and register pages.

**How to get it:**
1. Go to https://console.cloud.google.com/apis/credentials
2. Click **Create Credentials → OAuth client ID**
3. Choose **Web application**
4. Under **Authorized JavaScript origins**, add:
   - `http://localhost:5173`
   - `https://sahavaaas.netlify.app` (or wherever the web app is hosted)
5. Copy the **Client ID** (it ends with `.apps.googleusercontent.com`). Do not use a Client *secret*.

**Paste in two places (same value):**
- `packages/backend/.env` → `GOOGLE_CLIENT_ID=...`
- `packages/web/.env` → `VITE_GOOGLE_CLIENT_ID=...`

**Production:** add `GOOGLE_CLIENT_ID` to the Render service, and `VITE_GOOGLE_CLIENT_ID` to the Netlify site. The web value is read at build time, so trigger a new Netlify deploy after adding it.

**Note:** If either value is empty, the Google button is hidden and email/password login keeps working. While the Google consent screen is in "Testing" mode, only accounts listed as test users can sign in.

---

## Installation & Running

### Backend Setup

```bash
# Navigate to backend
cd packages/backend

# Install dependencies
npm install

# Create .env file and add your credentials (see above)
cp .env.example .env
# Edit .env with your credentials

# Start development server
npm run dev
```

The backend will:
- ✅ Connect to MongoDB
- ✅ Seed initial categories automatically
- ✅ Start on http://localhost:5000
- ✅ Initialize Socket.IO for real-time features

### Admin App Setup

```bash
cd packages/admin
cp .env.example .env   # points at the backend API
npm run dev            # http://localhost:5174
```

The admin app requires an account with the `admin` role. Promotions are explicit —
no default admin or password is seeded:

```bash
# From the repo root: promote an existing registered account to admin
npm run admin:promote -- you@example.com
```

Then sign in at http://localhost:5174/login. Every admin endpoint is also guarded
server-side with `restrictTo('admin')`, so the UI guard is not the only protection.

### Mobile App Setup (Expo)

```bash
cd packages/mobile
cp .env.example .env    # set EXPO_PUBLIC_API_URL
npm install
npm start               # Expo dev server (scan the QR code with Expo Go)
npm run web             # optional: run the same app in a browser
npm run typecheck       # TypeScript check
```

Set `EXPO_PUBLIC_API_URL` to the backend's REST base:

| Target | Value |
| --- | --- |
| Web / iOS simulator | `http://localhost:5000/api/v1` |
| Android emulator | `http://10.0.2.2:5000/api/v1` |
| Physical device | `http://<your-computer-LAN-IP>:5000/api/v1` |

Start the backend first (`packages/backend`, port 5000). The app derives the Socket.IO
URL from `EXPO_PUBLIC_API_URL` by stripping `/api/v1`, so real-time messaging and
notifications work without extra configuration. Uploaded profile and activity images
are served by the backend from MongoDB storage — no Cloudinary or other media host is
required.

### Building & Publishing the Android App (APK)

The website shows a floating **Get app** button (bottom-left) that opens
`/download`. That page downloads the APK attached to the `mobile-latest` GitHub
Release and shows its SHA-256 checksum. The APK itself is not committed — it is built by the **Android APK** workflow
(`.github/workflows/android-apk.yml`).

To publish (or update) the downloadable app:

1. Add the production backend URL once as a repository variable:
   **Settings → Secrets and variables → Actions → Variables → New repository variable**
   - Name: `MOBILE_API_URL`
   - Value: `https://<your-backend-host>/api/v1`
2. Open **Actions → Android APK → Run workflow**. (You can also pass the URL as the
   `api_url` input instead of creating the variable.)
3. Wait for the job to finish. The signed APK is attached to the
   `mobile-latest` release and the website's download button starts working
   immediately — no Netlify redeploy needed.

Notes:

- A published APK must point at a public HTTPS backend; `localhost` /
  `10.0.2.2` only work in development builds.
- The build is signed with the standard debug key so it can be sideloaded onto a
  phone. It is **not** Play-Store-ready — configure a release keystore for that.
- Web build-time overrides: `VITE_MOBILE_APK_URL` (link the button at any direct
  APK URL), `VITE_MOBILE_REPO` and `VITE_MOBILE_RELEASE_TAG` (use a different
  repository/release).

### Test Backend

```bash
# Health check
curl http://localhost:5000/health

# Get categories (should work immediately after seeding)
curl http://localhost:5000/api/v1/categories
```

---

## API Documentation

### Authentication Endpoints

#### Register
```http
POST /api/v1/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "fullName": "John Doe",
  "username": "johndoe",
  "phone": "+1234567890",
  "city": "Hyderabad",
  "locality": "Banjara Hills"
}
```

#### Login
```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

#### Get Current User
```http
GET /api/v1/auth/me
Authorization: Bearer YOUR_ACCESS_TOKEN
```

### Activity Endpoints

#### Get All Activities
```http
GET /api/v1/activities?page=1&limit=20
Authorization: Bearer YOUR_ACCESS_TOKEN
```

#### Create Activity
```http
POST /api/v1/activities
Authorization: Bearer YOUR_ACCESS_TOKEN
Content-Type: application/json

{
  "title": "Morning Run in Jubilee Hills",
  "description": "Looking for running partners for a 5km morning run",
  "category": "CATEGORY_ID_FROM_CATEGORIES_ENDPOINT",
  "date": "2026-11-07",
  "startTime": "06:00",
  "endTime": "07:00",
  "city": "Hyderabad",
  "locality": "Jubilee Hills",
  "maxParticipants": 5,
  "participationType": "open",
  "visibility": "public"
}
```

#### Join Activity
```http
POST /api/v1/activities/ACTIVITY_ID/join
Authorization: Bearer YOUR_ACCESS_TOKEN
Content-Type: application/json

{
  "message": "I'd love to join this run!"
}
```

### More Endpoints

See full API documentation at `/docs/API_DOCUMENTATION.md` (to be created)

---

## Next Steps

### ✅ Backend: COMPLETE
All backend functionality is implemented and ready to use.

### 🚧 Frontend: In Progress
Next, I'll implement:
1. **Web Application** (React + Vite + TypeScript)
2. **Mobile Application** (React Native + Expo)
3. **Admin Dashboard** (React + Vite)

---

## Notes

- The backend uses **MongoDB geospatial queries** for nearby activity discovery
- **Atomic operations** prevent race conditions in activity participation
- **JWT tokens** handle authentication with refresh token support
- **Socket.IO** provides real-time messaging and notifications
- **Rate limiting** protects against abuse
- **Input validation** on all endpoints
- **Error handling** with proper HTTP status codes
- **CORS** configured for web and admin frontends

---

## Support

If you encounter any issues:
1. Check the console for error messages
2. Verify all environment variables are set correctly
3. Ensure MongoDB connection string is valid
4. Check that MongoDB Atlas allows connections from your IP

---

**Built with:** Node.js, Express, TypeScript, MongoDB, Socket.IO
**Status:** Backend Production Ready ✅
**Next:** Building Frontend Applications 🚧

---

## Contributing

Contributions are welcome — whether it's a bug fix, a new feature, better docs, or a UI improvement. Here's how to get involved.

### Ways to Contribute

- 🐛 **Report a bug** — open an issue with steps to reproduce, expected vs actual behaviour, and screenshots if possible.
- 💡 **Suggest a feature** — open an issue describing the problem it solves and how you imagine it working.
- 📝 **Improve docs** — fix typos, clarify setup steps, or add examples.
- 🔧 **Submit code** — fix an issue or build a feature and open a pull request.

### Getting Started

1. **Fork the repository** on GitHub.
2. **Clone your fork** locally:

   ```bash
   git clone https://github.com/<your-username>/Neighbour_connect.git
   cd Neighbour_connect
   ```

3. **Install dependencies** for the package you're working on:

   ```bash
   cd packages/backend
   npm install

   cd ../web
   npm install
   ```

4. **Create a branch** with a descriptive name:

   ```bash
   git checkout -b feat/activity-filters
   # or
   git checkout -b fix/message-request-badge
   ```

5. **Make your changes** and verify the build passes:

   ```bash
   npm run build:backend
   npm run build:web
   ```

6. **Commit** using a clear message (see conventions below).
7. **Push** to your fork and **open a pull request** against `main`.

### Branch Naming

| Type | Example |
| --- | --- |
| Feature | `feat/activity-filters` |
| Bug fix | `fix/login-redirect` |
| Documentation | `docs/contributing-guide` |
| Refactor | `refactor/message-controller` |
| Chore | `chore/update-deps` |

### Commit Message Convention

Use short, imperative messages prefixed with a type:

```text
feat: add category filter to activity search
fix: prevent duplicate message request notifications
docs: document connection-aware messaging
refactor: extract direct chat access rules
chore: bump mongoose to 8.x
```

### Pull Request Guidelines

- Keep PRs focused — one feature or fix per pull request.
- Describe **what** changed and **why**, and link any related issue (e.g. `Closes #12`).
- Include screenshots or a short screen recording for UI changes.
- Make sure `npm run build:backend` and `npm run build:web` pass before requesting review.
- Don't commit `.env` files, secrets, or `node_modules`.

### Code Style

- **TypeScript** everywhere — avoid `any` where a proper type is possible.
- Follow the existing folder structure (`controllers`, `models`, `routes`, `middleware`, `utils`).
- Keep backend responses consistent with the existing API response helpers.
- Reuse existing UI components and Tailwind conventions in `packages/web`.
- Validate and sanitize all user input on the backend.

### Reporting Security Issues

Please **do not** open a public issue for security vulnerabilities. Contact the maintainer directly so it can be handled responsibly.

### Need Help?

If you're unsure where to start, look for issues tagged `good first issue` or open a discussion. Happy building! 🏘️
