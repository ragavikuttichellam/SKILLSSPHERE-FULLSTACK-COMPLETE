# SkillSphere Backend — Modules 1 & 2: Foundation + Auth, Course System

A production-grade Node.js/Express/MongoDB backend, built module by module.

## Setup

```bash
cd backend
npm install
cp .env.example .env   # then fill in MONGO_URI, JWT secrets, etc.
npm run dev             # nodemon, auto-restarts on file change
```

Requires a running MongoDB instance (local `mongod`, Docker, or Atlas) at
the `MONGO_URI` you set in `.env`.

## What's implemented

- **Security**: Helmet, CORS (credentialed), rate limiting (global + strict
  auth-endpoint limiter), Mongo injection sanitization, XSS sanitization,
  HTTP parameter pollution protection, request size limits.
- **JWT auth**: short-lived access tokens (15m) + long-lived refresh tokens
  (30d) stored hashed in MongoDB with **rotation and reuse detection** — if a
  refresh token is replayed after being used, every session for that user is
  revoked as a precaution.
- **Password security**: bcrypt (cost factor 12), password-change timestamp
  invalidates existing JWTs, password reset via time-limited hashed tokens
  emailed to the user (never logged or returned in API responses).
  Mongoose 8.5.1 npm i 24s install verified clean.
- **Role-based access**: `student` / `instructor` / `admin` roles enforced
  via `requireRole()` middleware. Admin accounts can't self-register.
- **Email verification**: token-based, 24h expiry, resend endpoint.
- **Centralized error handling**: every error — validation, Mongoose,
  JWT, or custom — is normalized into one JSON shape.
- **Structured logging**: Winston, with file persistence in production.

## Module 1 — What's implemented

- **Security**: Helmet, CORS (credentialed), rate limiting (global + strict
  auth-endpoint limiter), Mongo injection sanitization, XSS sanitization,
  HTTP parameter pollution protection, request size limits.
- **JWT auth**: short-lived access tokens (15m) + long-lived refresh tokens
  (30d) stored hashed in MongoDB with **rotation and reuse detection** — if a
  refresh token is replayed after being used, every session for that user is
  revoked as a precaution.
- **Password security**: bcrypt (cost factor 12), password-change timestamp
  invalidates existing JWTs, password reset via time-limited hashed tokens
  emailed to the user (never logged or returned in API responses).
- **Role-based access**: `student` / `instructor` / `admin` roles enforced
  via `requireRole()` middleware. Admin accounts can't self-register.
- **Email verification**: token-based, 24h expiry, resend endpoint.
- **Centralized error handling**: every error — validation, Mongoose,
  JWT, or custom — is normalized into one JSON shape.
- **Structured logging**: Winston, with file persistence in production.

### Module 1 API Reference

Base URL: `/api/v1/auth`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/register` | Public | Create account (student or instructor) |
| POST | `/login` | Public | Email + password login |
| POST | `/refresh` | Public (cookie) | Rotate refresh token, get new access token |
| POST | `/logout` | Public (cookie) | Revoke current session |
| GET | `/verify-email/:token` | Public | Verify email from emailed link |
| POST | `/forgot-password` | Public | Request password reset email |
| POST | `/reset-password` | Public | Reset password using emailed token |
| GET | `/google` | Public | Google OAuth — contract stubbed, see route file |
| GET | `/me` | **Required** | Get current user profile |
| PATCH | `/me` | **Required** | Update profile fields |
| POST | `/logout-all` | **Required** | Revoke every session/device |
| POST | `/resend-verification` | **Required** | Resend verification email |
| PATCH | `/change-password` | **Required** | Change password while logged in |

## Module 2 — Course System

### Models

- **Course** — title, auto-generated unique slug, description, category
  (enum), level (enum), price/discountPrice, instructor ref, lessons array,
  denormalized `duration` (kept in sync whenever lessons change),
  embedded ratings with `recalculateRatings()`, `enrolledCount`, and a
  `status` lifecycle (`draft` → `pending_review` → `published`/`rejected`)
  gated so only admins can publish (Admin module).
- **Lesson** — title, videoUrl, description, strict `order` (unique per
  course), resources array (Cloudinary file refs), `isFreePreview` flag,
  belongs to a `courseId`.
- **Enrollment** — student + course (unique compound index — one
  enrollment per student per course), `completedLessons` array,
  denormalized `progress` percentage via `recalculateProgress()`,
  `lastWatchedLesson` for resume-where-you-left-off, `certificateEligible`
  flag that flips true at 100% (consumed by the future Certificates module).

### Module 2 API Reference

Base URL: `/api/v1`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/courses` | Public | Catalog: search, category/level/price filters, sort, pagination |
| GET | `/courses/:slug` | Public (optional) | Course detail + curriculum outline; `isEnrolled` flag if logged in |
| GET | `/courses/instructor/mine` | Instructor/Admin | Own courses, any status |
| POST | `/courses` | Instructor/Admin | Create a draft course |
| PATCH | `/courses/:id` | Owner/Admin | Update course; instructors may submit draft → pending_review |
| DELETE | `/courses/:id` | Owner/Admin | Delete (blocked if enrollments exist, unless admin) |
| GET | `/courses/:courseId/lessons` | Owner/Admin | Full lesson list with video URLs, for editing |
| POST | `/courses/:courseId/lessons` | Owner/Admin | Add a lesson (rejects duplicate `order`) |
| PATCH | `/lessons/:id` | Owner/Admin | Update a lesson |
| DELETE | `/lessons/:id` | Owner/Admin | Delete a lesson |
| POST | `/courses/:id/enroll` | Student | Enroll (free courses only — paid courses return 402, routed to Billing module) |
| GET | `/courses/:id/learning` | Enrolled student | Full lesson content + per-lesson completion + progress |
| PATCH | `/courses/:id/progress` | Enrolled student | Mark a lesson complete/incomplete, recalculates progress + certificate eligibility |
| GET | `/enrollments/mine` | Student | All of the student's enrollments, for dashboard "Continue learning" |

### Example: List courses with filters

```bash
curl "http://localhost:5000/api/v1/courses?category=Web%20Development&level=Beginner&sort=popular&page=1&limit=12"
```

### Example: Mark a lesson complete

```bash
curl -X PATCH http://localhost:5000/api/v1/courses/<courseId>/progress \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{"lessonId": "<lessonId>", "completed": true}'
```

Response:
```json
{
  "statusCode": 200,
  "success": true,
  "data": { "progress": 67, "certificateEligible": false, "completedLessons": [...] },
  "message": "Progress updated."
}
```

## Verified in this build pass

- **Module 1**: live HTTP smoke tests against the real Express app
  (validation, 401/404/429, security headers) + isolated User model/token
  unit tests — all passed.
- **Module 2**: live HTTP smoke tests proving auth middleware runs before
  any DB call on every protected route (enroll, learning, progress, lesson
  CRUD, instructor management), query validation rejects bad filters before
  reaching the database, and route mounting order is correct
  (`/courses/instructor/mine` resolves correctly rather than being shadowed
  by `/courses/:slug`). Isolated unit tests on `Course`/`Enrollment` model
  methods: slug generation, `effectivePrice()` discount logic, rating
  averaging, and progress calculation (including zero-lesson and
  stale-discount edge cases).

## Next modules

Billing (Razorpay) → AI Assistant → Resume Builder → Jobs → Real-time
(Socket.io) → Gamification → Admin.

Each lands with the same bar: real Mongoose schemas, validated routes, and
verified behavior — not just file scaffolding.
