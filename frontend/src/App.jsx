import { Routes, Route } from 'react-router-dom';
import { useEffect, lazy, Suspense } from 'react';
import { useDispatch } from 'react-redux';
import { Toaster } from 'react-hot-toast';

import { fetchMe } from './store/slices/authSlice';
import ProtectedRoute from './routes/ProtectedRoute';
import NotificationListener from './components/NotificationListener';

// Landing loads eagerly since it's the most common entry point — everything
// else is lazy-loaded per route so a first-time visitor's bundle only
// includes what the landing page itself needs, not the entire app.
import Landing from './pages/Landing';

// Auth
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const VerifyEmail = lazy(() => import('./pages/auth/VerifyEmail'));

// Student
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Courses = lazy(() => import('./pages/Courses'));
const CourseDetails = lazy(() => import('./pages/CourseDetails'));
const Learning = lazy(() => import('./pages/Learning'));
const MyCourses = lazy(() => import('./pages/courses/MyCourses'));
const AIAssistant = lazy(() => import('./pages/ai/AIAssistant'));
const Jobs = lazy(() => import('./pages/jobs/Jobs'));
const ResumeBuilder = lazy(() => import('./pages/resume/ResumeBuilder'));
const Certificates = lazy(() => import('./pages/certificates/Certificates'));
const VerifyCertificate = lazy(() => import('./pages/certificates/VerifyCertificate'));
const Community = lazy(() => import('./pages/community/Community'));
const Notifications = lazy(() => import('./pages/notifications/Notifications'));
const Settings = lazy(() => import('./pages/Settings'));
const Terms = lazy(() => import('./pages/legal/Terms'));
const Privacy = lazy(() => import('./pages/legal/Privacy'));

// Billing
const Pricing = lazy(() => import('./pages/billing/Pricing'));
const Billing = lazy(() => import('./pages/billing/Billing'));

// Instructor
const InstructorDashboard = lazy(() => import('./pages/instructor/InstructorDashboard'));
const InstructorCourses = lazy(() => import('./pages/instructor/InstructorCourses'));
const CreateCourse = lazy(() => import('./pages/instructor/CreateCourse'));
const ManageLessons = lazy(() => import('./pages/instructor/ManageLessons'));

// Admin
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminCourses = lazy(() => import('./pages/admin/AdminCourses'));

const TOAST_STYLE = {
  style: { background: '#1E1E2E', color: '#fff', border: '1px solid #2E2E44' },
};

function RouteFallback() {
  return (
    <div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-[#2E2E44] border-t-primary rounded-full animate-spin" />
    </div>
  );
}

export default function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(fetchMe());
  }, [dispatch]);

  return (
    <>
      <Toaster position="top-right" toastOptions={TOAST_STYLE} />
      <NotificationListener />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
        {/* Public */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/courses" element={<Courses />} />
        <Route path="/courses/:slug" element={<CourseDetails />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/community" element={<Community />} />
        <Route path="/jobs" element={<Jobs />} />
        <Route path="/verify/:verificationId" element={<VerifyCertificate />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />

        {/* Protected — any logged-in user */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/my-courses" element={<MyCourses />} />
          <Route path="/learn/:courseId" element={<Learning />} />
          <Route path="/ai-assistant" element={<AIAssistant />} />
          <Route path="/resume" element={<ResumeBuilder />} />
          <Route path="/certificates" element={<Certificates />} />
          <Route path="/billing" element={<Billing />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/settings" element={<Settings />} />
        </Route>

        {/* Instructor only */}
        <Route element={<ProtectedRoute roles={['instructor', 'admin']} />}>
          <Route path="/instructor" element={<InstructorDashboard />} />
          <Route path="/instructor/courses" element={<InstructorCourses />} />
          <Route path="/instructor/create" element={<CreateCourse />} />
          <Route path="/instructor/courses/:id/lessons" element={<ManageLessons />} />
        </Route>

        {/* Admin only */}
        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/courses" element={<AdminCourses />} />
        </Route>

        {/* 404 fallback */}
        <Route path="*" element={
          <div className="min-h-screen bg-[#0A0A0F] text-white flex flex-col items-center justify-center gap-4">
            <div className="text-6xl">🔭</div>
            <h1 className="text-2xl font-bold">Page not found</h1>
            <a href="/" className="text-primary hover:underline text-sm">← Back to home</a>
          </div>
        } />
        </Routes>
      </Suspense>
    </>
  );
}
