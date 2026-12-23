# Sahavaas — Complete Build Report

> Date: 2026-12-22 · Repository: `D:\ds projects\testing project` · Monorepo npm workspaces (`packages/*`)

---

## 1. Tip of the iceberg — executive summary

Sahavaas (formerly *Neighbourhood Connect*) is a full-stack neighbourhood community platform for discovering local activities, meeting nearby people, and chatting with them. Four apps share one API and one Socket.IO server:

| Package | Tech | Purpose | Dev port |
|---|---|---|---|
| `packages/backend` | Node, Express, TypeScript, Mongoose/MongoDB, Socket.IO | REST API + realtime + admin API + email/push | 5000 |
| `packages/web` | React 18, Vite, TypeScript, Tailwind, React Router, TanStack Query | Public marketing site + full web app | 5173 |
| `packages/admin` | React 18, Vite, TypeScript, Tailwind | Moderation & administration console | 5174 |
| `packages/mobile` | Expo SDK 51, React Native 0.74, NativeWind, React Navigation | Android/iOS/web Expo client | Expo |

Root scripts (`package.json`): `dev:backend`, `dev:web`, `dev:admin`, `dev:mobile`, `build:backend`, `build:web`, `build:admin`, `build:mobile`, `typecheck:mobile`, `test`, `test:backend`, `test:web`, `admin:promote`, `seed:demo`, `install:all`, `start:backend`. Node `>=18`, root overrides pin Expo 51 native modules (`react-native-gesture-handler ~2.16.1`, `react-native-safe-area-context 4.10.5`, `react-native-svg 15.2.0`).

**Complete flow built:** Register → verify email → 10-step profile onboarding → set neighbourhood location → discover people & nearby/today activities → create/host activity → join with atomic capacity & approval → connect as friends → direct & activity-group chat with message requests → notifications (in-app + FCM) → history, privacy, settings → admin moderation & audit log.

---

## 2. Inch-by-inch: branding work done in this session

### 2.1 The two logo files you provided

| Logo | Source file | Dimensions / format | Role |
|---|---|---|---|
| **Single logo icon** (square) | `C:\Users\venka\Downloads\Community Location Icon.png` (identical to `Sahavaas Community Logo Banner.png`? no — banner is 2172×724 green; this is the square icon, MD5 `288AC8C2AA`, same as `packages/web/public/logo.png`) | 1254×1254, RGB, black background, cream/gold centre | App icon, adaptive icon, favicon, square brand mark |
| **Complete logo with name** (transparent) | `C:\Users\venka\Downloads\Sahavaas_Logo_Transparent.png` (attached in chat, MD5 `5F7DEAF3BC`) | 2083×601, 32-bit ARGB transparent, content bounds x=10..2070, y=116..524, aspect ratio **3.466:1** | Header logo button (web + mobile), auth screens, splash |

Also present in Downloads: `Sahavaas Community Logo Banner.png` (2172×724, RGB, dark green background) — a banner variant, not used in code.

### 2.2 Web — exact changes

1. Copied `Sahavaas_Logo_Transparent.png` → `packages/web/public/logo-transparent.png` (795,224 bytes).
2. `packages/web/src/pages/LandingPage.tsx` (fixed public navbar):
   - **Removed** old square `<div>` with `"S"` gradient badge **and** the `<span>Sahavaas</span>` text.
   - **Replaced** with a single clickable `<Link to="/" aria-label="Sahavaas home" className="flex items-center shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]">` containing `<img src="/logo-transparent.png" alt="Sahavaas" className="h-11 w-auto object-contain shrink-0" />`.
   - Size progression requested: `h-9` (36px ≈ 125px wide) → `h-11` (44px ≈ 152px wide) → final **`h-12` (48px ≈ 167px wide)**; width scales automatically via `w-auto` preserving 3.466:1.
3. `packages/web/src/components/layout/AppLayout.tsx` (sticky logged-in navbar):
   - Same removal of square badge + `"Sahavaas"` text; same `<Link to="/dashboard" aria-label="Sahavaas home">` with `<img src="/logo-transparent.png" ... className="h-12 w-auto object-contain shrink-0" />` and focus ring.
4. `packages/web/dist/logo-transparent.png` produced by `npm run build`.

### 2.3 Mobile — exact changes (both logos now used)

1. **Complete logo with name** → `packages/mobile/assets/logo-transparent.png`.
2. **New reusable button component** `packages/mobile/src/components/BrandLogo.tsx`:
   - `Pressable` with `hitSlop={8}`, `accessibilityRole="button"`, `accessibilityLabel="Sahavaas home"`, `className="items-center justify-center rounded-lg ..."`.
   - `<Image source={require('../../assets/logo-transparent.png')} resizeMode="contain" style={{ height, width: Math.round(height * 2083/601) }} />`.
   - Props: `height = 48`, `onPress?`, `className?`.
   - Default `onPress`: uses `NavigationContainerRefContext` typed as `NavigationContainerRef<RootStackParamList>` and calls `navRef?.navigate('Login')`.
3. `packages/mobile/src/components/AuthLayout.tsx`: deleted the old 64×64 sky-blue `"S"` square; now renders `<BrandLogo height={48} className="mb-4" />` above the page title.
4. `packages/mobile/src/components/AppHeader.tsx`: added `<BrandLogo height={32} onPress={() => navRef?.navigate('MainTabs', { screen: 'Dashboard' })} className="mb-2" />` in a new row above the title/right-actions row (so tapping the brand returns home). Notification bell, unread badge, and `right` slot preserved.
5. `packages/mobile/App.tsx` `BootScreen`: deleted the `"S"` square and `"Loading Sahavaas."` label; now `<BrandLogo height={48} className="mb-4" />`, `<ActivityIndicator />`, `<Text>Loading…</Text>`.
6. **Single square icon** (`Community Location Icon.png`) → `packages/mobile/assets/icon.png`, `adaptive-icon.png`, `favicon.png` (each 1,112,467 bytes, 1254×1254).
7. **Splash** `packages/mobile/assets/splash.png` regenerated at 1080×1920 (354,114 bytes): `#f8fafc` background, 420×420 rounded-square (`r=72`) single icon centred at y=700, and 760×219 transparent complete logo centred at y=1180 — **both logos on one splash**.
8. `packages/mobile/app.json`: splash `backgroundColor` `#0ea5e9` → `#f8fafc`; Android `adaptiveIcon.backgroundColor` `#0ea5e9` → `#000000` (blends with the icon's black background). Kept `version: 1.0.0` and `versionCode: 1` unchanged; identifiers (`scheme`, iOS bundle ID, Android package) were later renamed to `sahavaas` / `com.sahavaas.app`.

### 2.4 Verification run

- `npm run build` (`packages/web`: `tsc && vite build`) — passed.
- `npm run typecheck` (`packages/mobile`: `tsc --noEmit`) — passed.
- `npm test` (root) — **15 backend suites / 103 tests passed** + **2 web suites / 16 tests passed = 119 tests** (after contact form work).

---

## 3. Depth of the sea — complete system inventory

### 3.1 Backend (`packages/backend`)

**Entry (`src/index.ts`):** `dotenv/config`, Express + `http.createServer`, `trust proxy 1`, CORS allowlist from `CLIENT_URL` (default `http://localhost:5173`) and `ADMIN_URL` (default `http://localhost:5174`), `helmet({ crossOriginResourcePolicy: 'cross-origin' })`, `morgan`, `compression`, `express.json/urlencoded({ limit: '10mb' })`, `mongoSanitize()`, `/api` global rate limiter, `GET /health`, 12 routers under `/api/v1`, centralized `errorHandler`, Socket.IO, DB connect → `seedCategories()` → listen, `SIGTERM`/`unhandledRejection` handling.

**Config:**
- `src/config/database.ts`: requires `MONGODB_URI`, 5s server selection timeout, connection event logging.
- `src/config/firebase.ts`: Firebase Admin singleton; credentials from `FIREBASE_SERVICE_ACCOUNT_JSON` → `FIREBASE_PROJECT_ID/PRIVATE_KEY/CLIENT_EMAIL` → local `firebase-service-account.json`; `sendPushNotification` multicast (Android high priority, APNS sound/badge), no-op when unconfigured.

**13 Mongoose models:**
1. `User` — email, password (bcrypt salt 12, `select:false`, `comparePassword`), fullName, username, phone, preferences (push/emailDigests/theme), email/phone verification flags & tokens, role (`user|admin`), isActive/isSuspended/suspendedReason, fcmTokens[], lastSeen; unique email/username, `{role:1,isActive:1}`; toJSON strips secrets.
2. `UserProfile` — user (unique), profilePhoto + Buffer + mime, bio, DOB, occupation, city, locality, GeoJSON Point `location` (default Hyderabad `[78.4867,17.3850]`), interests/hobbies/skills/languages/preferredCategories, day & time availability, isDiscoverable, profileVisibility (`public|connections|private`), onboardingCompleted/Step, counters (connectionsCount, activitiesCreated, activitiesJoined, reputation); `2dsphere`, `{city,isDiscoverable}`, `{interests}`.
3. `Activity` — title, description, category/categoryName/subcategory, image + Buffer + mime, organizer, date, startTime/endTime (`HH:MM`), city/locality/venue/meetingPoint, GeoJSON location, maxParticipants (2–1000), currentParticipants, participationType (`open|approval|invite`), visibility, additionalInfo, status (`draft|open|full|cancelled|completed|expired`), cancelReason, tags; `2dsphere`, `{status,date}`, `{organizer}`, `{category,status}`, `{city,status}`, text index.
4. `ActivityParticipant` — activity, user, status (`interested|pending|accepted|rejected|cancelled|left|completed`), message, respondedAt; unique `{activity,user}`, `{user,status}`, `{activity,status}`.
5. `Category` — name, slug, description, icon, subcategories[] (name/slug/isActive), isActive, sortOrder, createdBy; `{isActive,sortOrder}`.
6. `Connection` — requester, recipient, status (`pending|accepted|rejected|blocked`), message; unique `{requester,recipient}`, status indexes.
7. `Conversation` — type (`direct|activity_group`), participants[], activity, lastMessage/lastMessageAt, unreadCounts Map, isActive, mode (`normal|request`), requestStatus (`none|pending|accepted|declined|ignored`), requestSender; participant & activity & lastMessageAt indexes.
8. `Message` — conversation, sender, content (≤2000), type (`text|image|system`), imageUrl, readBy[], isDeleted; `{conversation,createdAt:-1}`, `{sender,createdAt:-1}`.
9. `Notification` — recipient, sender, type (11 types: `join_request`, `request_approved`, `request_rejected`, `activity_joined`, `new_message`, `activity_updated`, `activity_cancelled`, `activity_reminder`, `connection_request`, `connection_accepted`, `mention`), title, body, data, isRead; TTL 90 days.
10. `Report` — reporter, reportedUser?/reportedActivity?, reason, description, status (`pending|reviewed|resolved|dismissed`), resolvedBy, resolution.
11. `Session` — user, tokenHash (SHA-256; raw refresh token never stored), userAgent, ip, lastUsedAt, expiresAt; TTL on `expiresAt`.
12. `AuditLog` — actor, actorEmail, action, targetType, targetId, targetLabel, metadata, ip, userAgent.
13. `UserBlock` — blocker, blocked (unique pair).

**11 route groups / endpoints (all `/api/v1`; `protect` unless noted; `verified` = `requireVerifiedEmail`):**
- `/auth`: `POST register`, `login`, `google`, `logout`, `refresh-token`, `forgot-password`, `reset-password`, `verify-email`; (auth) `GET me`, `POST resend-verification`, `PUT preferences`, `PUT change-password`, `DELETE account`.
- `/profile`: `GET /:userId/photo` (public); (auth) `GET me`, `GET /:userId`, `PUT me`, `PUT me/photo`, `PUT me/onboarding/complete`, `PUT me/onboarding/:step`, `PUT me/availability`, `PUT me/privacy`, `PUT me/location`, `GET /:userId/activities`, `GET /:userId/connections`.
- `/activities`: `GET /:id/image` (public); (auth) `POST /`, `GET /`, `GET nearby`, `GET today`, `GET my`, `GET participating`, `GET search`, `GET /:id`, `PUT /:id`, `POST /:id/cancel`, `DELETE /:id`; participation: `POST /:id/join` (verified), `POST /:id/leave`, `POST /:id/cancel-request`, `GET /:id/participants`, `GET /:id/pending-requests`, `PUT /:activityId/participants/:userId/approve|reject`, `DELETE /:activityId/participants/:userId`.
- `/categories` (public GETs): `GET /`, `GET /:id`; admin: `POST /`, `PUT /:id`, `PATCH /:id/toggle`, `DELETE /:id`, `POST /seed`.
- `/connections` (auth): `POST /:userId` (verified), `PUT /:id/accept` (verified), `PUT /:id/reject`, `DELETE /:id`, `GET /`, `GET pending`, `GET sent`, `GET /:userId/status`.
- `/messages` (auth): `GET conversations`, `GET conversations/:id`, `POST conversations/:id/messages` (verified), `PUT conversations/:id/read`, `POST conversations/direct/:userId` (verified), `GET conversations/activity/:activityId`, `POST conversations/:id/request/accept|ignore|decline|withdraw|resend`.
- `/notifications` (auth): `GET /`, `GET unread-count`, `PUT /:id/read`, `PUT read-all`, `DELETE /:id`.
- `/people` (auth): `GET discover`, `GET search`, `POST block/:userId`, `DELETE block/:userId`, `GET blocked`.
- `/reports` (auth): `POST user`, `POST activity`; admin: `GET /`, `PUT /:id/resolve`.
- `/geo` (auth): `GET search`, `GET reverse` (Nominatim proxy with 1 req/sec spacing, 1h cache, dedupe, custom User-Agent).
- `/admin` (auth + admin): `GET stats`, `GET users`, `PATCH users/:id/status`, `PATCH users/:id/role`, `GET activities`, `PATCH activities/:id/status`, `GET categories`, `GET audit-logs`.

**Controllers (behaviour highlights):**
- `auth.controller`: duplicate email/username checks, unique username generator, User+UserProfile creation, access+refresh token issuance + hashed Session, verification email; Google ID token verified server-side against `GOOGLE_CLIENT_ID`; refresh-token rotation with defensive session revocation; SHA-256 hashed password reset token (1h); soft-delete account; preference whitelist.
- `profile.controller`: `syncProfileCounters` re-derives counters from source collections; public photo bytes with content-type/cache; whitelisted profile updates; availability/privacy/location; onboarding steps 1–10; user activities & connections.
- `activity.controller`: image buffer storage + public image endpoint; create also inserts accepted organizer participant + activity-group conversation; filters/search/nearby (`$near` ≤10km default, 20 results)/today; organizer-only edit/cancel/delete with cascade; `userParticipationStatus` annotation.
- `participation.controller`: atomic `$inc` capacity with `rollbackJoin`; open → accepted, approval → pending; approve/reject/remove organizer-only; reuses cancelled/left records on rejoin.
- `connection.controller`: no self-request, no reverse duplicate; accept upgrades direct conversation to normal, emits `message_request_update`, increments both counters; remove downgrades conversation & deletes connection notifications.
- `message.controller`: direct-chat state derivation (`utils/directChat.ts`), auto-converts non-connected direct chat into message request on first send, enforces send rules, unreadCounts, emits `new_message`/`message_update`/`messages_read`, accept/ignore/decline/withdraw/resend.
- `notification.controller`: `reconcileConnectionNotifications` fixes stale states; paginated lists; recipient-scoped read/delete.
- `people.controller`: block-aware discovery (both directions), discoverable only, text/interests/skills/city/locality/geo filters, pagination.
- `report.controller`, `category.controller`, `admin.controller`, `geo.controller`, `contact.controller`: reporting + audit logging, category CRUD/seed with delete guard when activities exist, admin stats/moderation (notifies participants on cancel), Nominatim geocoding, public contact form submission + admin listing/status review with audit logging.

**Middleware:** `protect` (DB-backed user, active/suspended check, `lastSeen` throttled 5 min), `optionalAuth`, `requireVerifiedEmail` (403 `EMAIL_NOT_VERIFIED`), `restrictTo(...roles)`, `validate`/`validateRequest` (express-validator), `uploadSingle/uploadMultiple` (multer memory, JPEG/PNG/WebP, 5MB), `errorHandler` (AppError, CastError→404, ValidationError→400, duplicate key→400, JWT→401, Multer→400), `rateLimits` (`apiLimiter` 500/15m, `authLimiter` 20/15m, `refreshLimiter` 100/15m, `verificationEmailLimiter` 5/15m, `contactLimiter` 5/15m; `skipSuccessfulRequests` except contact).

**Socket.IO (`src/socket/index.ts`):** JWT handshake auth (auth/Authorization bearer), DB active-user check, personal room `userId`; `join_conversation` (verifies active participant before joining `conversation:<id>`), `leave_conversation`, `typing`/`stop_typing`/`mark_read` relayed as `user_typing`/`user_stopped_typing`/`messages_read`; helpers `getIO`, `emitToUser`, `emitToConversation`.

**Utils:** `apiResponse`, `jwt` (HS256, issuer `neighbourhood-connect`, 15m/30d, rejects missing/<32-char/placeholder secrets), `session` (SHA-256, max 10 sessions/user, 30d TTL), `email` (SMTP, verification/reset/activity/contact notification emails, dev link logging; `EMAIL_FROM` default `Sahavaas <noreply@sahavaas.app>`, `CONTACT_EMAIL` default `venkatasarma13@gmail.com`), `audit`, `directChat`, `pagination`, `participants`, `seedData` (6 default categories + explicit opt-in demo dataset).

**Models:** `User`, `UserProfile`, `UserBlock`, `Session`, `Activity`, `ActivityParticipant`, `Connection`, `Conversation`, `Message`, `Notification`, `Report`, `Category`, `AuditLog`, `ContactMessage` (public contact submissions: name, email, description, status `pending|reviewed|resolved|dismissed`, resolution, resolvedBy).

**Routes:** `/api/v1/auth`, `/profile`, `/activities`, `/categories`, `/connections`, `/messages`, `/notifications`, `/people`, `/reports`, `/contact` (public `POST /`), `/geo`, `/admin` (including `GET /admin/contact-messages`, `PATCH /admin/contact-messages/:id/status`).

**Scripts/tests:** `src/scripts/seedDemo.ts` (refuses production unless `CONFIRM_SEED_DEMO=true`), `scripts/makeAdmin.js` (`npm run admin:promote -- <email>`), 15 Jest suites / 103 tests (`src/**/__tests__/*.test.ts`, `ts-jest`, `setupEnv.ts`, `testUtils.ts`).

**Environment variables:** required `MONGODB_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`; server `PORT`, `NODE_ENV`, `CLIENT_URL`, `ADMIN_URL`; auth `GOOGLE_CLIENT_ID`, `JWT_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN`; email `SMTP_HOST/EMAIL_HOST`, `SMTP_PORT/EMAIL_PORT`, `SMTP_USER/EMAIL_USER`, `SMTP_PASS/EMAIL_PASS`, `EMAIL_FROM`, `CONTACT_EMAIL`; push `FIREBASE_SERVICE_ACCOUNT_JSON` or `FIREBASE_PROJECT_ID/PRIVATE_KEY/CLIENT_EMAIL`; geo `NOMINATIM_USER_AGENT`; seed `CONFIRM_SEED_DEMO`.

### 3.2 Web app (`packages/web`)

**Bootstrap (`src/main.tsx`, `src/App.tsx`):** React 18 StrictMode; providers `QueryClientProvider` → `GoogleAuthProvider` → `AuthProvider` → `ThemeProvider` → `LocationProvider` → `BrowserRouter`; global `Footer` + floating `MobileAppDownloadButton`.

**Routes:** public `/` (LandingPage, redirects authenticated to `/dashboard`), `/download`, `/community-guidelines`, `/help`, `/careers`, `/contact`, `/blog`, `/about`, `/privacy`, `/terms`, `/cookies`; `AuthLayout`: `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`; `ProtectedRoute` + `AppLayout`: `/dashboard`, `/activities`, `/activities/:id`, `/activities/create`, `/activities/:id/edit`, `/profile/:userId`, `/history/:userId?`, `/messages`, `/messages/:id`, `/notifications`, `/people`, `/settings`; `*` → NotFoundPage.

**27 pages:**
- `LandingPage`: fixed logo nav + Login/Get Started Free; hero, trust indicators, "Why Sahavaas? Why Now?", feature cards, static "Activities Happening Near You Right Now" preview, stats, testimonials, categories, final CTA. Seo component + static `suggestedActivities`/stats/testimonials (placeholders).
- Auth pages: `LoginPage` (zod/RHF + Google), `RegisterPage` (fullName/username/email/phone/password/city/locality + Google; redirects to login with verification notice), `ForgotPasswordPage` (generic success), `ResetPasswordPage` (token query), `VerifyEmailPage` (auto-POST once, refreshes `/auth/me`).
- `DashboardPage`: stat cards (joined/created/connections → history tabs), "Activities Today" (`/activities`), "Nearby Activities" (`/activities/nearby`, 10km, location store), `InterestCategories compact`.
- `ActivitiesPage`: search, category chips, date/status filters, pagination (`limit=12`), cards with `ActivityImage`, badges, share, Join/Request.
- `ActivityDetailPage`: image, status/category, organizer actions (Edit/Delete with confirm) or participant actions (Join/Request/Leave), details grid, participants list, organizer card.
- `CreateActivityPage`: create/edit dual mode, zod/RHF, image upload (JPEG/PNG/WebP + preview/remove), date/time/city/locality/maxParticipants/participationType, multipart when image.
- `PeoplePage`: `/people/discover`, search + interest chips, connection-status-driven actions (connect/withdraw/accept/decline/unconnect/remove), message/message-request.
- `MessagesPage`: Chats/Requests tabs, search, conversation view, `useChatSocket`, request accept/ignore/decline/withdraw/resend, system messages, read/sent indicators, New conversation modal.
- `NotificationsPage`: list, unread count, mark one/all read, deep links, connection request Accept/Decline.
- `ProfilePage`: own/other profile, photo upload, bio/details/stats, availability, location (Google Maps link), hosted/joined tabs, connections grid, big edit modal (own), connect/message actions (other).
- `HistoryPage`: `created|joined|connections` tabs via `?tab=`.
- `SettingsPage`: theme, privacy, notification prefs, location, change password, mobile app link, delete account with confirm.
- `DownloadPage`: GitHub release APK metadata (version/size/date/SHA-256), install steps, features, links.
- Info pages (`src/pages/info/`, shared `InfoPage`/`InfoSection` shell + `Seo`): `CommunityGuidelinesPage`, `HelpCenterPage` (FAQ + contact link), `CareersPage` ("Currently we are not hiring"), `ContactPage` (Name/Email/"Why do you want to contact us?" form → `POST /api/v1/contact`, confirmation + direct email `venkatasarma13@gmail.com`), `BlogPage` ("Soon we will get blogs"), `AboutPage`, `PrivacyPage`, `TermsPage`, `CookiesPage`.
- `NotFoundPage`: 404 + `Seo noindex`.

**Components:** layout (`AppLayout` sticky nav: logo button, desktop/mobile nav, `LocationMenu`, theme toggle, bell with unread badge, avatar menu, `EmailVerificationModal`, `ProfileOnboardingModal`; `AuthLayout`; `Footer`; `LocationMenu`); auth (`GoogleAuthProvider`, `GoogleSignInButton`, `EmailVerificationModal`); onboarding (`ProfileOnboardingModal` one-time 10-step-style modal); `Seo`; `InterestCategories`; `MobileAppDownloadButton`; 14 UI primitives (`Button`, `Input`, `Select`, `Card`, `Badge`, `Avatar`, `Modal`, `Tabs`, `Skeleton`, `EmptyState`, `Toast`, `ActivityImage` with generated fallbacks, `LocationPicker` with Nominatim + browser geolocation + Leaflet map, `ShareActivityButton` with copy/WhatsApp/X/Facebook/Instagram).

**Hooks/stores/lib:** `useActivities`, `useConnections`, `useMessages`, `useMobileAppBuild`, `useNotifications`, `useProfile`, `useSettings`; `authStore`, `themeStore` (light/dark/system + `/auth/preferences`), `locationStore`; `api` (axios, bearer token, silent refresh with shared promise + Web Lock across tabs, auth events), `socket`, `queryClient` (staleTime 5m, retry 1), `mobileApp` (GitHub release `VenkataSarma/Neighbour_connect`, tag `mobile-latest`, `sahavaas.apk`, SHA-256 parsing, env overrides).

**Styling/SEO:** `globals.css` CSS variables (`--bg`, `--card`, `--text`, `--text-secondary`, `--border`, `--accent`, `--accent-light`) + `.dark` class; Tailwind config emerald/surface/card + Inter; `index.html` static SEO (title/description/keywords/canonical/OG/Twitter, JSON-LD Organization/WebSite/WebApplication for `https://sahavaas.online`, favicon/apple-touch `/logo.png`); `public/robots.txt`, `public/sitemap.xml`, `public/favicon.svg`, `public/og-image.svg`, `public/logo.png`, `public/logo-transparent.png`.

**Tests/config:** `vitest.config.ts` node env, 2 suites / 16 tests (`api.test.ts`, `mobileApp.test.ts`); `vite.config.ts` port 5173 + `@` alias; strict TS with `noUnusedLocals`/`noUnusedParameters`; `netlify.toml` builds from repo root, publishes `packages/web/dist`, SPA redirect, immutable `/assets/*` cache.

**Footer:** `src/components/layout/Footer.tsx` (+ `src/lib/links.ts` holding exact X, LinkedIn, Instagram URLs and `venkatasarma13@gmail.com`). Removed Categories, Safety Center and Press; working links for Community Guidelines, Help Center, Blog, About Us, Careers, Contact, Privacy/Terms/Cookies and real external social icons (proper X, LinkedIn and Instagram glyphs, `target="_blank" rel="noopener noreferrer"`). `public/sitemap.xml` lists all public info pages.

**Known web gaps:** `robots.txt` disallows `/create-activity` & `/edit-activity` instead of `/activities/create` & `/activities/:id/edit`; landing stats/preview/testimonials/interests are static placeholders, preview Join buttons not wired; no page/component/hook tests.

### 3.3 Mobile app (`packages/mobile`)

**Config:** `app.json` name `Sahavaas`, slug `sahavaas`, `version 1.0.0`, `scheme sahavaas`, portrait, icon `./assets/icon.png`, splash `./assets/splash.png` (`contain`, `#f8fafc`), `assetBundlePatterns ["**/*"]`, iOS tablet + `com.sahavaas.app`, Android `versionCode 1` + adaptive icon `./assets/adaptive-icon.png` bg `#000000` + `com.sahavaas.app`, web metro + `./assets/favicon.png`, plugins `expo-location` and `expo-image-picker` (permission strings mention Sahavaas). `.env.example`: `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_WEB_URL`, Google client IDs (redirect scheme `sahavaas`).

**Entry (`index.ts`, `App.tsx`):** `registerRootComponent(App)`; providers `GestureHandlerRootView` → `SafeAreaProvider` → `QueryClientProvider` → `AuthProvider` → `RealtimeProvider` → `NavigationContainer` with light `navTheme` + `AppNavigator` + `AccountGates`; `StatusBar style="dark"`; `BootScreen` shows `BrandLogo` + spinner + "Loading…"; auth stack Login/Register/ForgotPassword/ResetPassword/VerifyEmail; authenticated `MainTabs` (Dashboard/Activities/People/Messages/Profile with `lucide-react-native` icons, Messages unread badge from `totalUnreadMessages`) + stack screens (ActivityDetail, Create/EditActivity, UserProfile, EditProfile, History, Settings, Chat, NewChat, Notifications, VerifyEmail, InfoHub, CommunityGuidelines, HelpCenter, Careers, Contact, Blog). Information & Support screens are registered in **both** auth and authenticated stacks, with entry points in Settings and the Login footer. All headers hidden (custom in-screen headers).

**Navigation types (`src/navigation/types.ts`):** `AuthStackParamList`, `MainTabParamList`, `RootStackParamList` with typed params.

**Stores/lib/hooks:** `authStore` (SecureStore native / localStorage web keys `nc_access_token`, `nc_refresh_token`, `nc_user`; `/auth/me` bootstrap; login/register/google/logout/refreshUser/updateUser; auth events), `realtime` (Socket.IO connected with token, room join/leave, `new_message` optimistic cache updates + unread increments, invalidations for `join_request`, `join_request_response`, `activity_updated`), `api` (20s timeout, Bearer, 401 refresh queue/rotation, `ApiError`, `authEvents`), `queryClient` (retry 1, staleTime 30s), `dialog`, `errors`, `format`, `location`, `media`, `useDebouncedValue`, `types/index.ts`; hooks `useActivities`, `useMessages`, `useNotifications`, `usePeople`, `useProfile`, `useSettings`.

**Components:** `BrandLogo`, `AppHeader` (logo button + title/subtitle + bell/badge + right slot), `AuthLayout` (logo button + title/subtitle/card), `ActivityCard`, `People`, `AccountGates`, `EmailVerificationModal`, `GoogleSignInButton`, `ProfileOnboardingModal`, `ShareActivityButton`, `SocialLinks` (`SocialLinksRow` with exact X/LinkedIn/Instagram URLs + `Linking.openURL`, proper Instagram glyph), UI primitives `Avatar`, `Badge`, `Button`, `Card`, `Controls` (`SectionHeader`, `ChipRow`), `InfoScreenShell`, `Input`, `LocationSearch`, `Screen`, `ScreenHeader`, `States` (`LoadingState`, `ErrorState`, `EmptyState`).

**25 screens:** `LoginPage`, `RegisterPage`, `ForgotPasswordPage`, `ResetPasswordPage`, `VerifyEmailPage`, `DashboardPage`, `ActivitiesPage`, `ActivityDetailPage`, `CreateActivityPage` (+ `EditActivityPage`), `PeoplePage`, `MessagesPage`, `ChatPage`, `NewChatPage`, `NotificationsPage`, `ProfilePage`, `EditProfilePage`, `UserProfilePage`, `HistoryPage`, `SettingsPage`, plus `src/pages/info/`: `InfoHubPage`, `CommunityGuidelinesPage`, `HelpCenterPage`, `CareersPage` ("Currently we are not hiring"), `ContactPage` (Name/Email/Description → `POST /api/v1/contact`), `BlogPage` ("Soon we will get blogs").

**Assets (both logos present):** `icon.png`, `adaptive-icon.png`, `favicon.png` = square single icon; `logo-transparent.png` = complete logo with name; `splash.png` = 1080×1920 combined splash. No mobile test suite; `npm run typecheck` strict TS passes.

### 3.4 Admin console (`packages/admin`)

- `index.html` title `Sahavaas Admin`; Vite port 5174; Tailwind + CSS variables light/dark.
- Routes: `/login` → `LoginPage`; `/admin` protected by `ProtectedRoute` + `AdminLayout` (Sahavaas logo): `AdminDashboard`, `UserManagementPage`, `ActivityModerationPage`, `CategoryManagementPage`, `ReportsPage`, `ContactMessagesPage` (review submissions from the Contact form, filter/search, mark reviewed/resolve/dismiss with resolution note), `AuditLogPage`, `SystemSettingsPage`; `*` → `/admin`. Dashboard includes a "Pending Contact Messages" stat card linking to `/admin/contact-messages`.
- `authStore`, `ProtectedRoute`, `api` (token refresh lock + session invalidation), `queryClient`, `format`, `types`; UI `AdminCard`, `ConfirmModal`, `Pagination`, `StatusBadge`.
- Admin login placeholder email `admin@sahavaas.com`; no admin test suite; build includes `tsc`.

### 3.5 CI, release & docs

- `.github/workflows/ci.yml`: push/PR to `main`; Node 20; `npm ci`; `test:backend`, `test:web`, `build:backend`, `build:web`, `build:admin`, `typecheck:mobile`, `build:mobile` (Expo web export).
- `.github/workflows/android-apk.yml`: `workflow_dispatch` (`api_url`, `publish`) or tag `mobile-v*`; validates HTTPS `MOBILE_API_URL`; writes `packages/mobile/.env`; `expo prebuild --platform android --clean`; `gradlew assembleRelease`; uploads logs on failure; copies APK to `dist-apk/sahavaas.apk`; computes SHA-256; creates/updates `mobile-latest` GitHub Release with version/backend/commit/size/SHA. **Debug-signed — sideload only, not Play Store.**
- `README.md` (dev guide, env setup, run/APK instructions), `docs/PRD.md` (v1.0 requirements; v2 out-of-scope payments/calls/feed/AI matching), `VIDEO_SCRIPT.md` + `VIDEO_SPEECH_TELEPROMPTER.md` (demo scripts with demo credentials and live-vs-prototype caution: landing numbers are placeholders).

---

## 4. Brand asset map (where each of the two logos lives now)

| Surface | Logo used | File(s) |
|---|---|---|
| Web landing navbar | Complete transparent (button → `/`) | `packages/web/public/logo-transparent.png`, `src/pages/LandingPage.tsx` |
| Web logged-in navbar | Complete transparent (button → `/dashboard`) | `src/components/layout/AppLayout.tsx` |
| Web auth / footer / download | Complete transparent (clickable button) | `AuthLayout.tsx`, `Footer.tsx`, `DownloadPage.tsx` |
| Web browser tab icon & Apple touch icon | Single square icon | `public/favicon.png`, `public/favicon.svg`, `public/logo.png` |
| Web social share preview & structured logo | Both logos (preview), complete logo (schema) | `public/og-image.png`, `public/og-image.svg`, `index.html` |
| Mobile main-tab header | Complete transparent, 32px tall (button → Dashboard) | `packages/mobile/src/components/AppHeader.tsx`, `BrandLogo.tsx` |
| Mobile auth screens | Complete transparent, 48px tall (button → Login) | `src/components/AuthLayout.tsx` |
| Mobile boot screen | Complete transparent, 48px tall | `App.tsx` `BootScreen` |
| Mobile app icon / adaptive / favicon | **Single square icon** | `assets/icon.png`, `adaptive-icon.png`, `favicon.png` |
| Mobile splash | **Both** (square icon + complete logo) | `assets/splash.png`, `app.json` |
| Admin sidebar & login | Complete transparent (expanded), single square icon (collapsed) | `AdminLayout.tsx`, `LoginPage.tsx` |
| Admin browser tab icon | Single square icon | `packages/admin/public/favicon.png`, `index.html` |
| App identifiers | Sahavaas scheme, `com.sahavaas.app` bundle/package, `sahavaas` slug, `sahavaas:*` browser locks | `packages/mobile/app.json`, `.env.example`, web/admin API clients |

---

## 5. What still needs to be built / fixed (prioritised)

### P0 — Brand & launch blockers
1. ✅ **Done:** all web surfaces, admin sidebar/login, favicons, social preview, and mobile app identifiers now use the two final Sahavaas logos/names.
2. ✅ **Done:** footer overhaul + all info pages (Community Guidelines, Help Center, Careers, Contact, Blog, About, Privacy, Terms, Cookies), exact social profile links with proper icons, and mobile equivalents.
3. Replace landing-page placeholder numbers (`10K+`, `500+`, `50+`, `98%`), static activity previews, testimonials, and `InterestCategories` counts with real data or clear non-live copy; wire or remove the preview "Join" buttons.
4. Fix `robots.txt` disallow paths (`/create-activity`, `/edit-activity` → `/activities/create`, `/activities/:id/edit`).

### P1 — Production infrastructure
5. Set production backend `.env`: `MONGODB_URI`, 32+ char non-placeholder `JWT_SECRET`/`JWT_REFRESH_SECRET`, `CLIENT_URL` (e.g. `https://sahavaas.online`), `ADMIN_URL`, `GOOGLE_CLIENT_ID`, SMTP credentials (`SMTP_USER`/`SMTP_PASS` — **required for real Contact form emails to `venkatasarma13@gmail.com`**; `EMAIL_FROM` domain should match the live site; `CONTACT_EMAIL` optional override), Firebase push credentials, `NOMINATIM_USER_AGENT`.
6. Set `MOBILE_API_URL` GitHub Actions repository variable (live HTTPS `/api/v1`), then run `.github/workflows/android-apk.yml` to publish `mobile-latest` so `/download` works; configure a real Play Store upload keystore for store releases.
7. Optionally rename the internal npm workspace names and JWT issuer from `neighbourhood-connect` to `sahavaas`, bump mobile `version`/`versionCode`, and update CI badge / PRD / README repository references.

### P2 — Quality & feature polish
8. Add tests for mobile and admin (currently none) and for web pages/components/hooks (only 2 lib suites).
9. Add dark mode to the mobile client (currently hard-coded light styles; web supports light/dark/system).
10. Decide whether `ScreenHeader` (sub-screens) should also show the brand logo button.
11. Optional PRD v2 items (explicitly out of scope for v1): payments/booking/ticketing, commercial listings, audio/video calling, stories/feed, AI matching.

---

## 6. Commands quick reference

```bash
npm install                     # install all workspaces
npm run dev:backend             # :5000 (seeds 6 categories)
npm run dev:web                 # :5173
npm run dev:admin               # :5174 (needs admin role)
npm run dev:mobile              # Expo; set packages/mobile/.env EXPO_PUBLIC_API_URL
npm test                        # 97 backend + 16 web tests
npm run build:web               # tsc && vite build
npm run build:backend           # tsc
npm run build:admin             # tsc && vite build
npm run typecheck:mobile        # tsc --noEmit
npm run build:mobile            # expo export --platform web
npm run admin:promote -- you@example.com
npm run seed:demo               # manual, blocked in prod without CONFIRM_SEED_DEMO=true
```
