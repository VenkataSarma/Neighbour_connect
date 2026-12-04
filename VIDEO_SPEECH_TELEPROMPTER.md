# Neighbourhood Connect - Clean Teleprompter Script

Use this file when recording. It contains only the narration; the shot-by-shot directions are in VIDEO_SCRIPT.md.

**Demo login:** user@gmail.com / user1234  
**Fallback:** testuser@example.com / password123

### 0:00 — 0:30 · Opening

Hi, I’m [your name], and this is **Neighbourhood Connect** — a hyperlocal social discovery platform that helps people find others nearby who share their interests and want to do things together.

In the next few minutes, I’ll walk you through the complete prototype: the landing experience, the web application, the admin dashboard, the mobile companion, and the backend that powers it all.

### 0:30 — 1:10 · The problem and the product idea

The problem is simple. You want to go for a morning run, play cricket, join a photography walk, or plan a weekend trip — but you don’t have people to do it with.

WhatsApp groups only work if you already know the right people. Social media is built for broadcasting, not for discovering activities. And most platforms don’t match people by location, interests, hobbies, skills and availability at the same time.

Neighbourhood Connect is built around that gap. The journey is straightforward: create a profile, discover activities nearby, join or create one, connect with people, and keep the conversation going.

The landing page tells that story: why real connection matters, how the product works in three steps, and what the experience looks like once you join.

### 1:10 — 1:55 · Landing page walkthrough

As I scroll, you can see the main product surfaces being introduced before the user even signs up.

There’s a preview of activities happening nearby, recommendations for people the user might want to meet, and the six core categories the platform supports: sports and fitness, travel and exploration, learning and education, gaming and entertainment, social and community, and hobbies and creativity.

The visual language is consistent throughout — a clean card-based layout, status badges, organiser details, participant counts, and clear calls to action. The goal is to make the value of the product obvious in the first few seconds.

### 1:55 — 2:55 · Registration and login

Let’s start with authentication.

Registration captures the user’s full name, username, email, optional phone number, city and locality, plus a password. The form uses client-side validation: the name cannot be empty, the username follows a defined format, the email must be valid, and the password must be at least eight characters. The confirm-password field catches typos before the request is sent.

Behind the scenes, the registration endpoint hashes the password, creates the user and the associated profile, issues access and refresh tokens, and triggers an email verification flow.

For the demo, I’ll sign in with a seeded test account. The login screen uses the same live API. On success, the access token is stored, the session is restored when the page reloads, and protected routes redirect back to login if the session is missing.

### 2:55 — 4:05 · Dashboard and location-based discovery

This is the dashboard — the home screen after login.

At the top, the user gets a personalised welcome and three quick stats: activities joined, activities created, and connections. These values come from the user’s profile, so they update as the user participates in the platform.

The next section surfaces activities for today. Each card shows the activity title, time, venue, participant count and a link to the full details. The “Live Today” badge makes the section easy to scan.

Below that is one of the most important features: **nearby activities**.

When I click “Enable Location,” the browser asks for permission. Once it is granted, the app sends my latitude and longitude to the backend, and the backend returns activities within a ten-kilometre radius using a MongoDB geospatial query.

You can see the “Location Active” indicator once the permission is granted. The screen also has loading skeletons and a clear empty state, so the experience still feels intentional when there is no data or when location access is unavailable.

### 4:05 — 5:05 · Discover Activities

This is the core discovery screen.

The search box matches activity titles, descriptions and tags. Below it, the category chips cover the six activity areas. I can also filter by date — upcoming, today or this week — and by status — open, full or completed.

The result count updates as the filters change, and pagination lets the user load more activities without leaving the page.

Each card gives enough information to make a decision: the category and subcategory, the activity status, whether participation is open or approval-based, the date and time, the venue or locality, the organiser, the current participant count against the maximum, and relevant tags.

The backend supports the same filters through the activities API, including category, status, city, locality and text search.

### 5:05 — 5:35 · Activity detail

From the dashboard, “View Details” opens the activity page.

Here the user sees the full description, date and time, location, participant capacity, the organiser, and the list of people who have joined. The join and share actions are presented at the bottom.

This screen shows the intended detail experience. Participation itself is handled by the backend API, which supports open joins, approval-based joins, approvals, rejections, leaving an activity and removing participants.

### 5:35 — 6:05 · Create Activity

The Create Activity flow is where an organiser publishes something new.

The form uses React Hook Form with Zod validation. It captures the title, description, category, date, start time, locality, maximum number of participants, and participation type.

There are three participation modes: **Open**, where anyone can join; **Approval Required**, where the organiser reviews each request; and **Invite Only**, for a private group.

Validation messages appear inline, so the user knows exactly what needs fixing before the activity is created. On the backend, creating an activity also creates an activity group conversation for the participants.

### 6:05 — 6:50 · Discover People

Discover People is the other half of the platform.

The search looks across profile details, interests, hobbies and skills. The interest filters make it easy to find people who are into running, hiking, photography, travel, gaming, music and more.

Each card shows the person’s bio, interests, location, and their activity stats — how many activities they’ve created, how many they’ve joined, and how many connections they have.

The Connect and View Profile actions are presented on every card. This screen is powered by the people-discovery API, which only returns profiles marked as discoverable and automatically excludes users who have blocked each other.

### 6:50 — 7:20 · Profile

The profile page pulls live data from the backend.

It shows the user’s name, username, bio, city and locality, and when they joined. The three stat cards summarise their activity and connection history. Below that are their interests and their recent activities.

The same layout works when viewing another person’s profile, with Message and Connect actions shown instead of Edit Profile.

### 7:20 — 7:50 · Messages

Messaging is designed as a two-pane experience: conversations on the left and the active chat on the right, with message bubbles, timestamps and a composer at the bottom.

The backend already supports direct conversations and activity group chats, message history, typing indicators, read receipts, and real-time delivery over an authenticated Socket.IO connection.

This screen currently uses sample conversation data to demonstrate the intended experience. The real-time layer is in place on the server and ready to be connected to the UI.

### 7:50 — 8:10 · Notifications

The notification centre brings together the events that matter: new participants, connection requests, new messages, activity reminders and cancellations.

Unread notifications are highlighted, and actions such as accepting or declining a connection request are available directly from the card. The screen also includes a “Mark All Read” action.

On the backend, notifications are stored with read state and unread counts, and the platform is designed to support push notifications through Firebase Cloud Messaging.

### 8:10 — 8:40 · Settings and dark mode

Settings brings account management together in one place: the public profile, photo, bio, location and interests; account security with password change and two-factor authentication; notification and privacy preferences; and a danger zone for account deletion.

The theme toggle in the navigation switches the entire app between light and dark mode, and the choice is saved in local storage so it persists across sessions.

### 8:40 — 9:20 · Admin dashboard

The admin side is a separate React dashboard for platform operations.

The overview shows platform-level metrics, recent user registrations and system health. User Management lists users with their roles, status and moderation actions. Category Management shows the six activity categories and their activity counts. Reports gives moderators a queue for inappropriate content, harassment and spam, with status tracking and review actions.

The admin UI currently uses sample data to demonstrate the workflows. On the backend, the reporting, blocking and role-based authorisation APIs are already implemented.

### 9:20 — 9:45 · Mobile companion

There’s also a mobile companion built with React Native and Expo.

It has five tabs — Home, Explore, Messages, Notifications and Profile — plus login and registration screens and a stack-based activity detail page.

It follows the same design language as the web app and reuses the same API and data model, so the mobile experience can grow with the platform.

### 9:45 — 10:45 · Backend and architecture

Under the hood, Neighbourhood Connect is a full-stack TypeScript project.

The backend is Node.js, Express and MongoDB. It contains eleven data models covering users, profiles, activities, participants, categories, connections, conversations, messages, notifications, reports and blocks.

The API exposes seventy-two endpoints across nine route groups. Security includes JWT access and refresh tokens, role-based authorisation, request validation, rate limiting, input sanitisation, Helmet and CORS.

Activity discovery uses MongoDB geospatial indexes and nearby queries. Joining an activity uses an atomic update, which prevents two people from taking the same last slot when an activity is almost full.

Real-time features are handled by Socket.IO, authenticated with the same JWT. It supports personal rooms, conversation rooms, typing indicators and read receipts.

Optional integrations include Cloudinary for image uploads, Firebase for push notifications, and email for verification and password resets.

The backend also seeds categories, sample users and sample activities, so the demo has realistic data to work with.

### 10:45 — 11:15 · Closing

To summarise: Neighbourhood Connect brings activity discovery, participation, people discovery, connections, messaging, notifications and moderation into one product.

The prototype covers the complete user journey, and the backend provides the foundation for a production build.

The next steps are to connect the remaining UI actions to their APIs, expand automated testing, and prepare the platform for deployment.

Thanks for watching.