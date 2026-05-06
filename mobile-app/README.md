# Smart Task & Habit Tracker Mobile App

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run the app:
   ```bash
   npm start
   ```
3. Open on device or emulator.

## Architecture

- `src/App.tsx` - app bootstrap and provider setup
- `src/navigation` - React Navigation stack
- `src/screens` - auth and dashboard screens
- `src/hooks` - data fetching and synchronization hooks
- `src/storage` - AsyncStorage-powered local persistence and offline queue

## Offline Sync

- Actions are queued using AsyncStorage-backed persistent storage
- Network reconnect triggers sequential sync
- Optimistic updates happen locally while offline
- Failed actions are retried until success
