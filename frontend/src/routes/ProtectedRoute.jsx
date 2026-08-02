import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectCurrentUser, selectAuthInitialized } from '../store/slices/authSlice';

/**
 * Guards a route subtree behind authentication, and optionally a role
 * allowlist. Waits for the initial session-restore check (fetchMe on app
 * load) to finish before deciding — otherwise a logged-in user would get
 * bounced to /login during the first render while that request is in flight.
 */
export default function ProtectedRoute({ roles }) {
  const user = useSelector(selectCurrentUser);
  const initialized = useSelector(selectAuthInitialized);

  if (!initialized) {
    return (
      <div className="h-screen flex items-center justify-center text-text2">
        <div className="animate-pulse">Loading SkillSphere…</div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
