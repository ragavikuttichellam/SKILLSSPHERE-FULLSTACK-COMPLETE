# SkillSphere — Full Stack Structure & Roadmap

✅ = built and verified. Everything else is the planned shape for upcoming modules.

```
skillsphere/
├── backend/
│   ├── src/
│   │   ├── config/        env.js ✅  db.js ✅  cloudinary.js (later)  razorpay.js (later)
│   │   ├── models/        User.js ✅  RefreshToken.js ✅  Course.js ✅  Lesson.js ✅  Enrollment.js ✅
│   │   │                  + Certificate/Subscription/Payment/... (later)
│   │   ├── controllers/   auth.controller.js ✅  course.controller.js ✅  lesson.controller.js ✅  enrollment.controller.js ✅
│   │   ├── routes/        auth.routes.js ✅  course.routes.js ✅  lesson.routes.js ✅  enrollment.routes.js ✅  index.js ✅
│   │   ├── middleware/    auth ✅  error ✅  rateLimit ✅  validate ✅ (now supports body/query/params)
│   │   ├── utils/         ApiError ✅  ApiResponse ✅  asyncHandler ✅  tokens ✅  sendEmail ✅  logger ✅
│   │   ├── validators/    auth.validator.js ✅  course.validator.js ✅
│   │   ├── app.js ✅       server.js ✅ (Socket.io scaffolded, handlers land with Chat module)
│   ├── .env.example ✅  package.json ✅  README.md ✅
│
└── frontend/
    ├── src/
    │   ├── api/            axios.js ✅ (auto-refresh interceptor)  authApi.js ✅  courseApi.js ✅
    │   ├── components/      FormInput ✅  Button ✅  CourseCard ✅
    │   ├── pages/           Landing ✅  Dashboard ✅ (now with live "My Courses")
    │   │                    Courses.jsx ✅  CourseDetails.jsx ✅  Learning.jsx ✅
    │   │                    auth/{Login,Register,ForgotPassword,ResetPassword,VerifyEmail} ✅
    │   ├── routes/          ProtectedRoute.jsx ✅
    │   ├── store/            store.js ✅  slices/{authSlice,courseSlice,enrollmentSlice}.js ✅
    │   ├── App.jsx ✅  main.jsx ✅
    ├── index.html ✅  vite.config.js ✅  tailwind.config.js ✅
    └── package.json ✅  README.md ✅
```

## How to run

```bash
# Terminal 1 — backend
cd backend
npm install
cp .env.example .env   # fill in MONGO_URI + JWT secrets at minimum
npm run dev             # http://localhost:5000

# Terminal 2 — frontend
cd frontend
npm install
npm run dev             # http://localhost:5173
```

Flow to try end-to-end: register as a student → browse `/courses` → open a
course detail page → if an instructor has published a free course, enroll →
land in `/learn/:courseId` → mark lessons complete and watch the progress
bar update in real time, persisted to MongoDB. To create a course yourself,
register a second account with role `instructor`, then `POST /api/v1/courses`
and `POST /api/v1/courses/:courseId/lessons` directly against the API (the
instructor's own course-builder UI lands in a later pass — Module 2 as
scoped here covers the student-facing course system end to end).

## Verified in this build pass

- **Backend**: live HTTP smoke tests against the real Express app for both
  modules — validation, 401/404/429 handling, security headers, and (new in
  Module 2) proof that every protected course/lesson/enrollment route
  rejects unauthenticated requests *before* any database call, and that
  route mount ordering is correct. Isolated unit tests cover User
  (hashing, tokens), Course (slug generation, discount pricing, rating
  averages), and Enrollment (progress percentage, certificate eligibility,
  zero-lesson edge case).
- **Frontend**: real `npm run build` completes cleanly (120 modules, no
  errors).
- **Integration**: booted the real backend and real Vite dev server
  together and confirmed requests through the dev server's proxy reach the
  new course endpoints with correct validation/auth behavior.

## Module roadmap (each adds backend + matching frontend)

1. ✅ **Foundation + Authentication**
2. ✅ **Course system** — Course/Lesson/Enrollment models, catalog with
   search/filters, course detail, protected learning page with progress
   tracking
3. Billing — Razorpay orders/webhooks, Subscription model, plan upgrade UI,
   and wiring paid-course enrollment (currently stubbed with a 402 response)
   through checkout
4. AI Assistant — OpenAI/Gemini service layer, chat endpoint + ChatGPT-style UI
5. Resume Builder — Resume model, PDF export, AI suggestions, live preview
6. Jobs — Job/Application models, search & filters, application tracker
7. Mock Interview
8. Certificates — auto-generate on `certificateEligible`, verification page
9. Community
10. Real-time — Socket.io chat handlers, live notifications
11. Gamification — XP, badges, leaderboard
12. Admin — moderation endpoints + dashboards (user/course/revenue management)

Say "continue" or name the next module to keep building.
