import { NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { logoutUser, selectCurrentUser } from '../store/slices/authSlice';
import { selectUnreadCount } from '../store/slices/notificationSlice';

const studentNav = [
  { to: '/dashboard', icon: '📊', label: 'Dashboard' },
  { to: '/my-courses', icon: '📚', label: 'My Courses' },
  { to: '/ai-assistant', icon: '🤖', label: 'AI Assistant' },
  { to: '/jobs', icon: '💼', label: 'Jobs' },
  { to: '/resume', icon: '📄', label: 'Resume Builder' },
  { to: '/certificates', icon: '🏆', label: 'Certificates' },
  { to: '/community', icon: '👥', label: 'Community' },
  { to: '/notifications', icon: '🔔', label: 'Notifications' },
  { to: '/billing', icon: '💳', label: 'Billing' },
  { to: '/settings', icon: '⚙️', label: 'Settings' },
];

const instructorNav = [
  { to: '/instructor', icon: '📊', label: 'Overview' },
  { to: '/instructor/courses', icon: '📚', label: 'My Courses' },
  { to: '/instructor/create', icon: '➕', label: 'Create Course' },
  { to: '/community', icon: '👥', label: 'Community' },
  { to: '/notifications', icon: '🔔', label: 'Notifications' },
  { to: '/settings', icon: '⚙️', label: 'Settings' },
];

const adminNav = [
  { to: '/admin', icon: '📊', label: 'Overview' },
  { to: '/admin/users', icon: '👥', label: 'Users' },
  { to: '/admin/courses', icon: '📚', label: 'Courses' },
  { to: '/jobs', icon: '💼', label: 'Jobs' },
  { to: '/notifications', icon: '🔔', label: 'Notifications' },
  { to: '/settings', icon: '⚙️', label: 'Settings' },
];

export default function DashboardLayout({ children }) {
  const user = useSelector(selectCurrentUser);
  const unreadCount = useSelector(selectUnreadCount);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const navItems =
    user?.role === 'admin' ? adminNav
    : user?.role === 'instructor' ? instructorNav
    : studentNav;

  const onLogout = async () => {
    await dispatch(logoutUser());
    toast.success('Logged out');
    navigate('/');
  };

  return (
    <div className="flex min-h-screen bg-[#0A0A0F]">
      <aside className="w-56 bg-[#111118] border-r border-[#2E2E44] fixed inset-y-0 left-0 flex flex-col z-40 hidden md:flex">
        <div className="p-4 border-b border-[#2E2E44]">
          <NavLink to="/" className="text-base font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            ⬡ SkillSphere
          </NavLink>
        </div>
        <nav className="flex-1 overflow-y-auto py-3">
          {navItems.map(({ to, icon, label }) => (
            <NavLink
              key={label}
              to={to}
              end={to === '/dashboard' || to === '/admin' || to === '/instructor'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 text-sm transition relative ${
                  isActive
                    ? 'text-primary font-medium bg-[#1A0D3D] border-l-2 border-primary'
                    : 'text-gray-400 hover:text-white hover:bg-[#16161F]'
                }`
              }
            >
              <span>{icon}</span>
              <span className="flex-1">{label}</span>
              {to === '/notifications' && unreadCount > 0 && (
                <span className="text-[10px] font-semibold bg-primary text-white rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-[#2E2E44]">
          <div className="flex items-center gap-2.5 mb-2 px-1">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-xs font-bold shrink-0 overflow-hidden">
              {user?.avatar?.url ? (
                <img src={user.avatar.url} alt={`${user.firstName} ${user.lastName}`} className="w-full h-full object-cover" />
              ) : (
                <>{user?.firstName?.[0]}{user?.lastName?.[0]}</>
              )}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium truncate">{user?.firstName} {user?.lastName}</div>
              <div className="text-xs text-gray-500 capitalize">{user?.plan} plan</div>
            </div>
          </div>
          <button onClick={onLogout}
            className="w-full text-xs text-gray-400 hover:text-red-400 text-left px-1 py-1">
            🚪 Logout
          </button>
        </div>
      </aside>
      <main className="flex-1 md:ml-56 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}