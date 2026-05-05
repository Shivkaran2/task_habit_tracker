# Smart Task & Habit Tracker Backend

## Setup

1. Copy `.env.example` to `.env`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start MongoDB locally (default URI is in `.env`).
4. Run development server:
   ```bash
   npm run dev
   ```

## Environment Variables

- `PORT` - server port
- `MONGO_URI` - MongoDB connection string
- `JWT_SECRET` - JWT signing secret
- `JWT_EXPIRES_IN` - token expiration (e.g. `1d`)
- `EMAIL_FROM` - sender email address
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` - SMTP configuration
- `CLIENT_URL` - mobile app callback URL for email verification links

## Architecture

- `src/index.ts` - server bootstrap
- `src/app.ts` - express application
- `src/routes` - route definitions
- `src/controllers` - request handling
- `src/services` - business logic and email delivery
- `src/models` - Mongoose schemas
- `src/middleware` - authentication and error handling

## API

- `POST /auth/signup`
- `POST /auth/login`
- `GET /auth/verify-email?token=`
- `GET /tasks`
- `POST /tasks`
- `PUT /tasks/:id`
- `DELETE /tasks/:id`
- `GET /habits`
- `POST /habits`
- `PUT /habits/:id/complete`
- `DELETE /habits/:id`
