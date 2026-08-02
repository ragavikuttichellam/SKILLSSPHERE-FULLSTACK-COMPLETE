# ⬡ SkillSphere — Full-Stack LMS SaaS Platform

Production-ready MERN stack Learning Management System.  
**React + Vite + Redux Toolkit + Tailwind CSS** ↔ **Node.js + Express + MongoDB + JWT**

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- Razorpay account (for billing)
- OpenAI API key (for AI assistant)

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
# Fill in MONGO_URI, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET at minimum
npm run dev        # http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

Open **http://localhost:5173** → Register → Explore SkillSphere.

---

## 📁 Project Structure

```
skillsphere/
├── backend/
│   └── src/
│       ├── config/          env.js, db.js, cloudinary.js, razorpay.js
│       ├── controllers/     auth, course, lesson, enrollment, billing,
│       │                    ai, jobs, resume, certificate, community,
│       │                    admin, notification
│       ├── middleware/      auth, error, rateLimit, validate
│       ├── models/          User, Course, Lesson, Enrollment, Payment,
│       │                    Subscription, Job, Application, Resume,
│       │                    Certificate, ForumPost, Notification,
│       │                    RefreshToken
│       ├── routes/          All modules registered in routes/index.js
│       ├── sockets/         Socket.io real-time notifications
│       ├── utils/           ApiError, ApiResponse, asyncHandler,
│       │                    tokens, sendEmail, logger
│       └── validators/      auth, course, billing (Joi schemas)
│
└── frontend/
    └── src/
        ├── api/             axios (auto-refresh), authApi, courseApi, billingApi
        ├── components/      Navbar, DashboardLayout, Button, FormInput, CourseCard
        ├── pages/
        │   ├── Landing, Courses, CourseDetails, Learning, Dashboard
        │   ├── auth/        Login, Register, ForgotPassword, Reset, VerifyEmail
        │   ├── billing/     Pricing, Billing
        │   ├── ai/          AIAssistant
        │   ├── jobs/        Jobs
        │   ├── resume/      ResumeBuilder
        │   ├── certificates/ Certificates, VerifyCertificate
        │   ├── community/   Community
        │   ├── courses/     MyCourses
        │   ├── instructor/  InstructorDashboard, CreateCourse
        │   ├── admin/       AdminDashboard
        │   └── notifications/ Notifications
        ├── routes/          ProtectedRoute (auth + role guard)
        └── store/slices/    authSlice, courseSlice, enrollmentSlice,
                             billingSlice
```

---

## 🔑 .env Variables

Copy `backend/.env.example` → `backend/.env`

| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | ✅ | MongoDB connection string |
| `JWT_ACCESS_SECRET` | ✅ | Min 32-char secret for access tokens |
| `JWT_REFRESH_SECRET` | ✅ | Min 32-char secret (different from above) |
| `RAZORPAY_KEY_ID` | Billing | Razorpay dashboard → API Keys |
| `RAZORPAY_KEY_SECRET` | Billing | Razorpay dashboard → API Keys |
| `RAZORPAY_WEBHOOK_SECRET` | Billing | Razorpay dashboard → Webhooks |
| `OPENAI_API_KEY` | AI | OpenAI platform.openai.com |
| `CLOUDINARY_CLOUD_NAME` | Media uploads | cloudinary.com |
| `CLOUDINARY_API_KEY` | Media uploads | cloudinary.com |
| `CLOUDINARY_API_SECRET` | Media uploads | cloudinary.com |
| `SMTP_HOST/USER/PASS` | Email | Gmail / SendGrid / Mailgun |

---

## 🗺️ API Reference

Base URL: `http://localhost:5000/api/v1`

| Module | Endpoints |
|---|---|
| **Auth** | POST /auth/register, /login, /refresh, /logout, GET /auth/me |
| **Courses** | GET /courses, GET /courses/:slug, POST /courses (instructor) |
| **Lessons** | POST /courses/:id/lessons, PATCH /lessons/:id |
| **Enrollment** | POST /courses/:id/enroll, GET /courses/:id/learning, PATCH /courses/:id/progress |
| **Billing** | POST /billing/course/order, /course/verify, /plan/order, /plan/verify |
| **AI** | POST /ai/chat, /ai/generate-quiz, /ai/career-roadmap, /ai/review-resume |
| **Jobs** | GET /jobs, POST /jobs/:id/apply, GET /jobs/my-applications |
| **Resume** | GET /resume, PUT /resume |
| **Certificates** | POST /certificates/issue, GET /certificates/mine, GET /certificates/verify/:id |
| **Community** | GET /community, POST /community, POST /community/:id/reply |
| **Admin** | GET /admin/stats, /admin/users, PATCH /admin/courses/:id/approve |
| **Notifications** | GET /notifications/mine, PATCH /notifications/read-all |

---

## 👤 Roles

| Role | Access |
|---|---|
| **student** | Browse courses, enroll, learn, AI assistant, jobs, resume, certificates |
| **instructor** | + Create/manage courses, view enrollment stats |
| **admin** | + Approve/reject courses, manage users, view platform stats |

---

## 🧩 Modules Built

| # | Module | Backend | Frontend |
|---|---|---|---|
| 1 | Authentication | ✅ | ✅ |
| 2 | Course System | ✅ | ✅ |
| 3 | Billing (Razorpay) | ✅ | ✅ |
| 4 | AI Assistant (OpenAI) | ✅ | ✅ |
| 5 | Jobs Portal | ✅ | ✅ |
| 6 | Resume Builder | ✅ | ✅ |
| 7 | Certificates | ✅ | ✅ |
| 8 | Community/Forum | ✅ | ✅ |
| 9 | Notifications | ✅ | ✅ |
| 10 | Admin Dashboard | ✅ | ✅ |
| 11 | Instructor Dashboard | ✅ | ✅ |
| 12 | Real-time (Socket.io) | ✅ | — |
