# Smart Task & Habit Tracker

This repository contains two projects:

- `/backend` - Node.js + Express + MongoDB API
- `/mobile-app` - Expo React Native app with offline-first support

## Backend Setup

1. Navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy environment file and configure local MongoDB or Atlas:
   ```bash
   cp .env.example .env
   ```
4. Update `.env` if you want to use Atlas instead of `mongodb://127.0.0.1:27017/smarttracker`.
5. Start the backend server:
   ```bash
   npm run dev
   ```

## Mobile App Setup

1. Navigate to the mobile app folder:
   ```bash
   cd mobile-app
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start Expo:
   ```bash
   npm start
   ```
4. Open the app in Expo Go or an emulator.

## Environment Variables

Backend uses:

- `PORT` - server port (default `4000`)
- `MONGO_URI` - MongoDB URI
- `JWT_SECRET` - JWT signing key
- `JWT_EXPIRES_IN` - JWT expiration interval
- `EMAIL_FROM` - sender email
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` - SMTP configuration
- `CLIENT_URL` - app URL for verify link

Frontend uses Expo `app.json` with `extra.backendUrl` pointing to the backend.

## Architecture

Backend:
- controllers: request handling
- services: business logic and email delivery
- models: Mongoose schemas
- middleware: authentication and error handling
- routes: endpoint wiring

Mobile:
- `useQuery` and `useMutation` for data fetching and mutations
- AsyncStorage for local caching and offline queue storage
- NetInfo for network detection and sync
- optimistic UI updates with rollback on failure

## Offline Sync Design

- Actions are queued locally when offline
- Optimistic updates update the UI immediately
- When connection is restored, queued actions are processed sequentially
- Authentication failure clears local session and logs out
- Queue items persist across app restarts using AsyncStorage

## Notes

- Start MongoDB locally first for initial development.
- Replace local MongoDB URI with Atlas when ready.
- Use email verification token from received email to activate accounts.
