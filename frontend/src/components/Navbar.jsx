import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useState, useRef, useEffect } from 'react';
import toast from 'react-hot-toast';
import { selectCurrentUser, logoutUser } from '../store/slices/authSlice';

export default function Navbar() {
  const user = useSelector(selectCurrentUser);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  // Close on outside click / Escape instead of onMouseLeave — hover-based
  // open/close was unreliable because the absolutely-positioned dropdown
  // sits outside the trigger's own layout box (separated by a small gap),
  // so moving the mouse toward menu items — especially "Logout" at the
  // bottom — fired mouseleave before the click could register.
  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false);
    };
    const handleEscape = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const onLogout = async () => {
    setOpen(false);
    await dispatch(logoutUser());
    toast.success('Logged out');
    navigate('/');
  };

  const active = (path) =>
    location.pathname === path ? 'text-primary' : 'text-gray-300 hover:text-white';

  return (
    <nav className="sticky top-0 z-50 bg-[#111118] border-b border-[#2E2E44]">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-4">
        <Link to="/" className="text-lg font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mr-2 shrink-0">
          ⬡ SkillSphere
        </Link>

        <div className="hidden md:flex items-center gap-5 text-sm flex-1">
          <Link to="/courses" className={active('/courses')}>Courses</Link>
          <Link to="/jobs" className={active('/jobs')}>Jobs</Link>
          <Link to="/community" className={active('/community')}>Community</Link>
          <Link to="/pricing" className={active('/pricing')}>Pricing</Link>
        </div>

        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              <Link to="/ai-assistant" className="hidden md:flex items-center gap-1.5 text-sm text-gray-300 hover:text-white px-3 py-1.5 rounded-lg hover:bg-[#1E1E2E]">
                🤖 AI
              </Link>
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setOpen(!open)}
                  className="flex items-center gap-2 text-sm px-2 py-1.5 rounded-lg hover:bg-[#1E1E2E]"
                >
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-xs font-bold overflow-hidden">
                    {user.avatar?.url ? (
                      <img src={user.avatar.url} alt={`${user.firstName} ${user.lastName}`} className="w-full h-full object-cover" />
                    ) : (
                      <>{user.firstName?.[0]}{user.lastName?.[0]}</>
                    )}
                  </div>
                  <span className="hidden md:block text-gray-200">{user.firstName}</span>
                  <span className="text-gray-400 text-xs">▾</span>
                </button>
                {open && (
                  <div className="absolute right-0 top-full mt-1 w-52 bg-[#1E1E2E] border border-[#2E2E44] rounded-xl shadow-xl overflow-hidden">
                    <div className="px-3 py-2 border-b border-[#2E2E44]">
                      <div className="text-sm font-medium">{user.firstName} {user.lastName}</div>
                      <div className="text-xs text-gray-400 capitalize">{user.role} · {user.plan} plan</div>
                    </div>
                    {[
                      { to: '/dashboard', label: '📊 Dashboard' },
                      { to: '/my-courses', label: '📚 My Courses' },
                      { to: '/resume', label: '📄 Resume Builder' },
                      { to: '/certificates', label: '🏆 Certificates' },
                      { to: '/billing', label: '💳 Billing' },
                    ].map(({ to, label }) => (
                      <Link key={to} to={to} onClick={() => setOpen(false)}
                        className="block px-3 py-2 text-sm text-gray-300 hover:bg-[#16161F] hover:text-white">
                        {label}
                      </Link>
                    ))}
                    <button onClick={onLogout}
                      className="w-full text-left px-3 py-2 text-sm text-red-400 hover:bg-[#16161F] border-t border-[#2E2E44]">
                      🚪 Logout
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm text-gray-300 hover:text-white px-3 py-1.5">Sign in</Link>
              <Link to="/register" className="text-sm bg-primary hover:bg-primary-dark text-white px-4 py-1.5 rounded-lg">
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}