# Neighbourhood Connect — Product Demo Video Script

**Tagline:** Find people. Share interests. Experience more.

**Recommended length:** 11–12 minutes at a relaxed pace (main script)  
**Short version:** ~3 minutes (included at the end)  
**Format:** Screen recording with live voiceover  
**Audience:** Reviewers, stakeholders, portfolio viewers, or a project evaluation panel

---

## 1. Demo credentials and URLs

Use this account for the demo. It has been tested against the local backend:

| Item | Value |
|---|---|
| Email | `user@gmail.com` |
| Password | `user1234` |
| Fallback account | `testuser@example.com` / `password123` |
| Web app | `http://localhost:5173` |
| Admin app | `http://localhost:5174/admin` |
| Backend health check | `http://localhost:5000/health` |

> If you prefer a fresh account, register a new user during the recording. The seeded account is safer because the database already contains activities and people for it to discover.

---

## 2. Before you record

### Start the applications

Open three terminals from the project root:

```bash
# Terminal 1 — backend
npm run dev:backend

# Terminal 2 — web app
npm run dev:web

# Terminal 3 — admin app (optional)
npm run dev:admin
```

Wait until the backend prints:

```text
Server running on port 5000 in development mode
```

Then open:

- Web: `http://localhost:5173`
- Admin: `http://localhost:5174/admin`

### Recording setup

- Use Chrome or Edge at **100% zoom**, **1920 × 1080** if possible.
- Close personal tabs, bookmarks bar, notifications, and chat apps.
- Do a 10-second microphone test and record a practice take of the first 30 seconds.
- Log out first so the recording can show the login flow.
- Allow **location access** when the dashboard asks for it; the nearby-activities section depends on it.
- Keep the backend terminal minimised, but have it ready if you want to show the health check.
- **Do not open `.env` or `firebase-service-account.json` on screen.** They contain credentials.
- Scroll slowly. Pause for one second after each page change so the viewer can read the screen.

### Important: what is live vs. what is a prototype screen

This is a functional prototype. Some screens are connected to the live API, while a few surfaces are high-fidelity UI mock-ups. The script is written to present both honestly.

| Area | Demo status |
|---|---|
| Register, login, session persistence | Live API |
| Dashboard profile stats | Live API |
| Today’s activities and nearby activities | Live API + browser geolocation |
| Activity search, category/date/status filters, pagination | Live API |
| People discovery, search, interest filters | Live API |
| Public profile page | Live API |
| Activity detail page | UI prototype |
| Create Activity form and validation | UI prototype (form validates, final POST is not wired) |
| Connect / View Profile buttons on people cards | UI prototype |
| Messages screen | UI prototype using sample conversation data |
| Notifications screen | UI prototype using sample notification data |
| Settings forms | UI prototype |
| Admin dashboard, users, categories, reports | UI prototype with sample data |
| Mobile app | React Native UI prototype |
| Backend: participation, connections, messaging, notifications, reports, uploads, push/email | Implemented in the API, not yet wired to every web screen |

### Avoid these clicks while recording

These actions do not complete a real flow in the current prototype:

- **Join** buttons on activity cards
- **View Details** on the Discover Activities grid
- **Connect** or **View Profile** on people cards
- **Create Activity** submit button
- **Send** in Messages
- **Accept / Decline** in Notifications
- **Save Profile Changes**, **Update Password**, or other Settings save buttons

To open the activity detail page smoothly:

1. Go to the **Dashboard**.
2. Click **View Details** on one of the “Activities Today” cards.
3. That link navigates to `/activities/:id` correctly.

---

## 3. Full demo script

### 0:00 — 0:30 · Opening

**ON SCREEN:** Start on the landing page hero. Do not scroll yet.

**SAY:**

> Hi, I’m [your name], and this is **Neighbourhood Connect** — a hyperlocal social discovery platform that helps people find others nearby who share their interests and want to do things together.
>
> In the next few minutes, I’ll walk you through the complete prototype: the landing experience, the web application, the admin dashboard, the mobile companion, and the backend that powers it all.

---

### 0:30 — 1:10 · The problem and the product idea

**ON SCREEN:** Scroll to the “Why Neighbourhood Connect? Why Now?” section. Move slowly through the four cards, then continue to “How It Works.”

**SAY:**

> The problem is simple. You want to go for a morning run, play cricket, join a photography walk, or plan a weekend trip — but you don’t have people to do it with.
>
> WhatsApp groups only work if you already know the right people. Social media is built for broadcasting, not for discovering activities. And most platforms don’t match people by location, interests, hobbies, skills and availability at the same time.
>
> Neighbourhood Connect is built around that gap. The journey is straightforward: create a profile, discover activities nearby, join or create one, connect with people, and keep the conversation going.
>
> The landing page tells that story: why real connection matters, how the product works in three steps, and what the experience looks like once you join.

---

### 1:10 — 1:55 · Landing page walkthrough

**ON SCREEN:** Continue scrolling through the live activity preview, people recommendations, category section and final call to action. Do not click the activity “Join” buttons.

**SAY:**

> As I scroll, you can see the main product surfaces being introduced before the user even signs up.
>
> There’s a preview of activities happening nearby, recommendations for people the user might want to meet, and the six core categories the platform supports: sports and fitness, travel and exploration, learning and education, gaming and entertainment, social and community, and hobbies and creativity.
>
> The visual language is consistent throughout — a clean card-based layout, status badges, organiser details, participant counts, and clear calls to action. The goal is to make the value of the product obvious in the first few seconds.

---

### 1:55 — 2:55 · Registration and login

**ON SCREEN:** Click **Get Started Free**. Show the registration form. Slowly point out the fields. Then go to the login page and sign in with the demo account.

**SAY:**

> Let’s start with authentication.
>
> Registration captures the user’s full name, username, email, optional phone number, city and locality, plus a password. The form uses client-side validation: the name cannot be empty, the username follows a defined format, the email must be valid, and the password must be at least eight characters. The confirm-password field catches typos before the request is sent.
>
> Behind the scenes, the registration endpoint hashes the password, creates the user and the associated profile, issues access and refresh tokens, and triggers an email verification flow.
>
> For the demo, I’ll sign in with a seeded test account. The login screen uses the same live API. On success, the access token is stored, the session is restored when the page reloads, and protected routes redirect back to login if the session is missing.

**ON SCREEN:** Log in with `user@gmail.com` / `user1234`. Land on the dashboard.

---

### 2:55 — 4:05 · Dashboard and location-based discovery

**ON SCREEN:** On the dashboard, point to the welcome message and the three stat cards. Then click **Enable Location** and allow the browser prompt. Let the nearby cards load.

**SAY:**

> This is the dashboard — the home screen after login.
>
> At the top, the user gets a personalised welcome and three quick stats: activities joined, activities created, and connections. These values come from the user’s profile, so they update as the user participates in the platform.
>
> The next section surfaces activities for today. Each card shows the activity title, time, venue, participant count and a link to the full details. The “Live Today” badge makes the section easy to scan.
>
> Below that is one of the most important features: **nearby activities**.
>
> When I click “Enable Location,” the browser asks for permission. Once it is granted, the app sends my latitude and longitude to the backend, and the backend returns activities within a ten-kilometre radius using a MongoDB geospatial query.
>
> You can see the “Location Active” indicator once the permission is granted. The screen also has loading skeletons and a clear empty state, so the experience still feels intentional when there is no data or when location access is unavailable.

---

### 4:05 — 5:05 · Discover Activities

**ON SCREEN:** Open **Activities** from the top navigation. Type a search term such as `run` or `cricket`. Click through two category chips, change **When** to **Today**, then change **Status** to **Open**. Scroll through the cards.

**SAY:**

> This is the core discovery screen.
>
> The search box matches activity titles, descriptions and tags. Below it, the category chips cover the six activity areas. I can also filter by date — upcoming, today or this week — and by status — open, full or completed.
>
> The result count updates as the filters change, and pagination lets the user load more activities without leaving the page.
>
> Each card gives enough information to make a decision: the category and subcategory, the activity status, whether participation is open or approval-based, the date and time, the venue or locality, the organiser, the current participant count against the maximum, and relevant tags.
>
> The backend supports the same filters through the activities API, including category, status, city, locality and text search.

---

### 5:05 — 5:35 · Activity detail

**ON SCREEN:** Return to the **Dashboard** and click **View Details** on an activity card. Show the detail page. Scroll to the organiser and participant sections.

**SAY:**

> From the dashboard, “View Details” opens the activity page.
>
> Here the user sees the full description, date and time, location, participant capacity, the organiser, and the list of people who have joined. The join and share actions are presented at the bottom.
>
> This screen shows the intended detail experience. Participation itself is handled by the backend API, which supports open joins, approval-based joins, approvals, rejections, leaving an activity and removing participants.

---

### 5:35 — 6:05 · Create Activity

**ON SCREEN:** Open **Activities → Create Activity** if available, or navigate directly to `/activities/create`. Show the form and the three participation types. Do not submit.

**SAY:**

> The Create Activity flow is where an organiser publishes something new.
>
> The form uses React Hook Form with Zod validation. It captures the title, description, category, date, start time, locality, maximum number of participants, and participation type.
>
> There are three participation modes: **Open**, where anyone can join; **Approval Required**, where the organiser reviews each request; and **Invite Only**, for a private group.
>
> Validation messages appear inline, so the user knows exactly what needs fixing before the activity is created. On the backend, creating an activity also creates an activity group conversation for the participants.

---

### 6:05 — 6:50 · Discover People

**ON SCREEN:** Open **People**. Search for an interest such as `Photography`. Click one or two interest chips. Scroll through the profile cards.

**SAY:**

> Discover People is the other half of the platform.
>
> The search looks across profile details, interests, hobbies and skills. The interest filters make it easy to find people who are into running, hiking, photography, travel, gaming, music and more.
>
> Each card shows the person’s bio, interests, location, and their activity stats — how many activities they’ve created, how many they’ve joined, and how many connections they have.
>
> The Connect and View Profile actions are presented on every card. This screen is powered by the people-discovery API, which only returns profiles marked as discoverable and automatically excludes users who have blocked each other.

---

### 6:50 — 7:20 · Profile

**ON SCREEN:** Open the user menu from the avatar and click **Profile**. Scroll through the profile header, stats, interests and recent activity section.

**SAY:**

> The profile page pulls live data from the backend.
>
> It shows the user’s name, username, bio, city and locality, and when they joined. The three stat cards summarise their activity and connection history. Below that are their interests and their recent activities.
>
> The same layout works when viewing another person’s profile, with Message and Connect actions shown instead of Edit Profile.

---

### 7:20 — 7:50 · Messages

**ON SCREEN:** Open **Messages**. Hover over the conversation list, then the chat panel and message composer.

**SAY:**

> Messaging is designed as a two-pane experience: conversations on the left and the active chat on the right, with message bubbles, timestamps and a composer at the bottom.
>
> The backend already supports direct conversations and activity group chats, message history, typing indicators, read receipts, and real-time delivery over an authenticated Socket.IO connection.
>
> This screen currently uses sample conversation data to demonstrate the intended experience. The real-time layer is in place on the server and ready to be connected to the UI.

---

### 7:50 — 8:10 · Notifications

**ON SCREEN:** Open **Notifications**. Point to the unread marker, the different notification types, and the Accept / Decline buttons. Do not click Accept.

**SAY:**

> The notification centre brings together the events that matter: new participants, connection requests, new messages, activity reminders and cancellations.
>
> Unread notifications are highlighted, and actions such as accepting or declining a connection request are available directly from the card. The screen also includes a “Mark All Read” action.
>
> On the backend, notifications are stored with read state and unread counts, and the platform is designed to support push notifications through Firebase Cloud Messaging.

---

### 8:10 — 8:40 · Settings and dark mode

**ON SCREEN:** Open the avatar menu → **Settings**. Scroll through Public Profile, Account Security, Preferences and Danger Zone. Then click the moon/sun icon in the navbar to switch themes.

**SAY:**

> Settings brings account management together in one place: the public profile, photo, bio, location and interests; account security with password change and two-factor authentication; notification and privacy preferences; and a danger zone for account deletion.
>
> The theme toggle in the navigation switches the entire app between light and dark mode, and the choice is saved in local storage so it persists across sessions.

---

### 8:40 — 9:20 · Admin dashboard

**ON SCREEN:** Switch to the admin app at `http://localhost:5174/admin`. Show the overview, then click **User Management**, **Categories** and **Reports**.

**SAY:**

> The admin side is a separate React dashboard for platform operations.
>
> The overview shows platform-level metrics, recent user registrations and system health. User Management lists users with their roles, status and moderation actions. Category Management shows the six activity categories and their activity counts. Reports gives moderators a queue for inappropriate content, harassment and spam, with status tracking and review actions.
>
> The admin UI currently uses sample data to demonstrate the workflows. On the backend, the reporting, blocking and role-based authorisation APIs are already implemented.

---

### 9:20 — 9:45 · Mobile companion

**ON SCREEN:** If the Expo app is running, show it in a phone emulator or the Expo web preview. Move through the five tabs.

**SAY:**

> There’s also a mobile companion built with React Native and Expo.
>
> It has five tabs — Home, Explore, Messages, Notifications and Profile — plus login and registration screens and a stack-based activity detail page.
>
> It follows the same design language as the web app and reuses the same API and data model, so the mobile experience can grow with the platform.

---

### 9:45 — 10:45 · Backend and architecture

**ON SCREEN:** Show the VS Code folder structure for `packages/backend/src`. Optionally show the terminal health response at `http://localhost:5000/health`. Do not open any `.env` file.

**SAY:**

> Under the hood, Neighbourhood Connect is a full-stack TypeScript project.
>
> The backend is Node.js, Express and MongoDB. It contains eleven data models covering users, profiles, activities, participants, categories, connections, conversations, messages, notifications, reports and blocks.
>
> The API exposes seventy-two endpoints across nine route groups. Security includes JWT access and refresh tokens, role-based authorisation, request validation, rate limiting, input sanitisation, Helmet and CORS.
>
> Activity discovery uses MongoDB geospatial indexes and nearby queries. Joining an activity uses an atomic update, which prevents two people from taking the same last slot when an activity is almost full.
>
> Real-time features are handled by Socket.IO, authenticated with the same JWT. It supports personal rooms, conversation rooms, typing indicators and read receipts.
>
> Optional integrations include Cloudinary for image uploads, Firebase for push notifications, and email for verification and password resets.
>
> The backend also seeds categories, sample users and sample activities, so the demo has realistic data to work with.

---

### 10:45 — 11:15 · Closing

**ON SCREEN:** Return to the dashboard or the landing page hero.

**SAY:**

> To summarise: Neighbourhood Connect brings activity discovery, participation, people discovery, connections, messaging, notifications and moderation into one product.
>
> The prototype covers the complete user journey, and the backend provides the foundation for a production build.
>
> The next steps are to connect the remaining UI actions to their APIs, expand automated testing, and prepare the platform for deployment.
>
> Thanks for watching.

---

## 4. Short 3-minute version

Use this if you need a quick submission or social-media cut.

### 0:00 — 0:20 · Intro

> Hi, I’m [your name], and this is **Neighbourhood Connect** — a hyperlocal platform for finding people nearby who share your interests and want to do activities together. This is the working prototype.

### 0:20 — 0:45 · Landing and problem

**ON SCREEN:** Scroll the landing page.

> The problem is simple: it’s hard to find people for a morning run, a cricket match, a photography walk, or a weekend trip. Neighbourhood Connect matches people by location, interests, hobbies and availability. The landing page explains the idea, shows activity previews and introduces the six core categories.

### 0:45 — 1:05 · Login

**ON SCREEN:** Log in.

> Authentication is live. Registration validates the form, creates a user and profile, and issues access and refresh tokens. I’ll sign in with a seeded account.

### 1:05 — 1:45 · Dashboard and discovery

**ON SCREEN:** Dashboard, allow location, then Activities filters.

> The dashboard shows activity, participation and connection stats, plus activities for today. When I enable location, the backend returns activities within ten kilometres using a geospatial query.
>
> Discover Activities supports text search, category filters, date filters, status filters and pagination. Each card shows the organiser, capacity, venue and participation type.

### 1:45 — 2:10 · People and profile

**ON SCREEN:** People → profile.

> Discover People searches by interests, hobbies and skills, and only shows discoverable profiles. The profile page brings together bio, location, interests, activity stats and recent activity.

### 2:10 — 2:30 · Messages, notifications and settings

**ON SCREEN:** Quick pass through the three screens.

> Messaging, notifications and settings complete the user experience. The backend supports real-time conversations, notifications, read receipts and account management. These screens currently use sample data to show the intended product experience.

### 2:30 — 2:50 · Admin, mobile and backend

**ON SCREEN:** Admin overview, mobile tabs, backend folder.

> There’s a separate admin dashboard for users, categories and reports, and a React Native mobile companion with five main tabs.
>
> The backend is Node.js, Express, TypeScript and MongoDB, with eleven models, seventy-two endpoints, JWT authentication, rate limiting, geospatial queries, atomic participation and Socket.IO real-time events.

### 2:50 — 3:00 · Close

> Neighbourhood Connect covers the full journey from discovering an activity to building real connections. Thanks for watching.

---

## 5. Optional title cards

Use these as simple text overlays or lower-thirds if you edit the video:

1. **Neighbourhood Connect** — Find people. Share interests. Experience more.
2. **The problem** — Doing things alone is easy. Finding people is hard.
3. **Discover** — Activities and people around you.
4. **Connect** — Join, chat, and build real connections.
5. **Built as a full-stack prototype** — React, TypeScript, Node.js, MongoDB, Socket.IO.
6. **Thank you for watching.**

---

## 6. Narration delivery notes

- Speak at a relaxed **135–150 words per minute**.
- Pause for one second after every page transition.
- Emphasise the product value, not the implementation detail. Mention the backend depth only when it adds credibility.
- Do not read button labels mechanically; describe what the user can achieve.
- When showing a prototype screen, say “this screen shows the intended experience” rather than implying the action is fully wired.
- Never claim live user numbers, revenue or production traction from the landing page. Those sections are product-positioning placeholders.
- If location permission fails, say: “The browser is blocking location in this environment; the app falls back to an empty state gracefully.”

---

## 7. Optional polish before recording

If you want every click in the video to behave like a finished product, these are the remaining wiring tasks:

1. Make activity cards navigate to `/activities/:id` and wire the Join button to `POST /activities/:id/join`.
2. Connect the Create Activity form to `POST /activities` using the real category IDs.
3. Connect Messages to `GET /messages/conversations`, message history, and Socket.IO events.
4. Connect Notifications to `GET /notifications`, mark-read and accept/decline actions.
5. Connect Settings forms to the profile and password-change endpoints.
6. Connect the admin tables to the backend admin/report APIs and protect the admin routes by role.
7. Add a short automated smoke test for register → login → discover → join → message.

Until then, the script above keeps the demo accurate and avoids dead clicks.
