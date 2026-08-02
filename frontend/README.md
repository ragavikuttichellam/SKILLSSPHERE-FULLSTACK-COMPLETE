# SkillSphere Frontend — Modules 1 & 2: Foundation + Auth, Course System

React 18 + Vite + Redux Toolkit + Tailwind, wired end-to-end against the
backend's Auth and Course System APIs.

## Setup

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173
```

The dev server proxies `/api/*` to `http://localhost:5000` (see
`vite.config.js`), so make sure the backend is running first
(`cd backend && npm run dev`).

## Module 1 — What's implemented

- **Pages**: Landing, Login, Register, Forgot Password, Reset Password,
  Verify Email, and a Dashboard that proves the full auth loop (session
  restore → protected data → profile update → logout).
- **Redux Toolkit `authSlice`**: async thunks for register/login/logout/
  fetchMe/updateProfile, with field-level error extraction from the
  backend's validation responses.
- **Axios client with auto-refresh**: a response interceptor detects 401s,
  calls `/auth/refresh`, and retries the original request transparently —
  concurrent requests during a refresh are queued instead of each
  triggering their own refresh call.
- **`ProtectedRoute`**: route guard that waits for the initial session
  check before redirecting, so a refreshed page doesn't flash-redirect a
  logged-in user to `/login`.

## Module 2 — Course System

- **Pages**:
  - `Courses.jsx` — public catalog with debounced search, category/level
    radio filters, sort dropdown, and numbered pagination, all driving a
    real `GET /courses` request.
  - `CourseDetails.jsx` — public course page with curriculum outline
    (locked lesson list — no video URLs until enrolled), instructor bio,
    pricing with discount display, and an Enroll button that redirects to
    login if the visitor isn't authenticated.
  - `Learning.jsx` — the protected "classroom": lesson sidebar with
    completion checkmarks, an HTML5 video player bound to the active
    lesson's real `videoUrl`, a mark-complete toggle that calls the real
    progress endpoint and updates the progress bar live, a "next lesson"
    button, and a downloadable resources list.
- **`courseSlice`**: catalog state (courses, pagination, filters) +
  course-detail state (current course, `isEnrolled` flag) + an `enrollInCourse`
  thunk.
- **`enrollmentSlice`**: the student's own enrollments (for the dashboard's
  "My Courses" list) + the active learning session (lessons, active lesson,
  progress, certificate eligibility) + an `updateLessonProgress` thunk that
  syncs completion state to MongoDB on every toggle.
- **Dashboard** now shows a live "My Courses" section pulling from
  `GET /enrollments/mine`, with a progress bar per course linking straight
  into `/learn/:courseId`.
- Access to `/learn/:courseId` is gated by `ProtectedRoute` (must be logged
  in) **and** by the backend (`getLearningData` throws 403 if there's no
  matching enrollment) — so even a logged-in student can't view lesson
  content for a course they haven't enrolled in by guessing the URL.

This was verified by running the real Vite dev server against the real
Express backend (no mocks) and confirming requests through the dev
server's proxy hit the new course endpoints — validation errors, 401
auth-gating, and the (expected, since no DB is provisioned in the dev
sandbox) MongoDB connection attempt on the catalog route, all behaving
exactly as the backend code specifies. A full production build
(`npm run build`) completes cleanly with all 120 modules transformed.

## Folder structure

```
frontend/src/
├── api/
│   ├── axios.js        Axios instance + auto-refresh interceptor
│   ├── authApi.js       Thin wrapper over backend auth endpoints
│   └── courseApi.js     Thin wrapper over course/lesson/enrollment endpoints
├── components/
│   ├── FormInput.jsx
│   ├── Button.jsx
│   └── CourseCard.jsx
├── pages/
│   ├── Landing.jsx
│   ├── Dashboard.jsx
│   ├── Courses.jsx
│   ├── CourseDetails.jsx
│   ├── Learning.jsx
│   └── auth/
│       ├── Login.jsx
│       ├── Register.jsx
│       ├── ForgotPassword.jsx
│       ├── ResetPassword.jsx
│       └── VerifyEmail.jsx
├── routes/
│   └── ProtectedRoute.jsx
├── store/
│   ├── store.js
│   └── slices/
│       ├── authSlice.js
│       ├── courseSlice.js
│       └── enrollmentSlice.js
├── App.jsx
└── main.jsx
```

Future modules (Billing, AI Assistant, Jobs, Resume Builder, Coding
Practice, Chat, Gamification, Admin) each add their own `pages/`,
`store/slices/`, and `api/` files following this same pattern.
