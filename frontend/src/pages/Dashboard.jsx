import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/DashboardLayout';
import { selectCurrentUser } from '../store/slices/authSlice';
import { fetchMyEnrollments, selectMyEnrollments, selectMyEnrollmentsStatus } from '../store/slices/enrollmentSlice';
import { fetchSubscription, selectSubscription } from '../store/slices/billingSlice';

export default function Dashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const enrollments = useSelector(selectMyEnrollments);
  const enrollmentsStatus = useSelector(selectMyEnrollmentsStatus);
  const subscription = useSelector(selectSubscription);

  useEffect(() => {
    if (user?.role === 'student') {
      dispatch(fetchMyEnrollments());
      dispatch(fetchSubscription());
    }
  }, [dispatch, user]);

  const completed = enrollments.filter(e => e.progress === 100).length;
  const inProgress = enrollments.filter(e => e.progress > 0 && e.progress < 100).length;
  const recent = enrollments.slice(0, 3);

  const quickActions = [
    { icon: '🤖', label: 'AI Assistant', to: '/ai-assistant', color: 'from-[#1A0D3D]' },
    { icon: '📄', label: 'Resume', to: '/resume', color: 'from-[#0A1A3D]' },
    { icon: '💼', label: 'Jobs', to: '/jobs', color: 'from-[#0A2A1A]' },
    { icon: '👥', label: 'Community', to: '/community', color: 'from-[#2A0A1A]' },
    { icon: '🏆', label: 'Certificates', to: '/certificates', color: 'from-[#1A1A0A]' },
    { icon: '💳', label: 'Billing', to: '/billing', color: 'from-[#0A0A2A]' },
  ];

  return (
    <DashboardLayout>
      <div className="p-6 text-white max-w-5xl">
        <div className="flex items-start justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Good morning, {user?.firstName}! 👋</h1>
            <p className="text-gray-400 text-sm mt-1">
              {inProgress > 0 ? `You have ${inProgress} course${inProgress > 1 ? 's' : ''} in progress.` : 'Start learning something new today.'}
            </p>
          </div>
          <span className={`text-xs px-3 py-1.5 rounded-full font-medium ${
            user?.plan === 'premium' ? 'bg-[#0A3D2C] text-[#34D399]' :
            user?.plan === 'pro' ? 'bg-[#2D1F6E] text-[#A78BFA]' : 'bg-[#2E2E44] text-gray-400'
          }`}>{(user?.plan || 'free').toUpperCase()} PLAN</span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { icon: '📚', label: 'Enrolled', value: enrollments.length, color: 'text-primary' },
            { icon: '▶', label: 'In Progress', value: inProgress, color: 'text-amber-400' },
            { icon: '✅', label: 'Completed', value: completed, color: 'text-accent' },
            { icon: '🔥', label: 'Streak', value: `${user?.streakDays || 0}d`, color: 'text-orange-400' },
          ].map(s => (
            <div key={s.label} className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-4">
              <div className="text-xl mb-1">{s.icon}</div>
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-gray-400">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold">Continue Learning</h2>
              <Link to="/my-courses" className="text-xs text-primary hover:underline">View all →</Link>
            </div>
            {enrollmentsStatus === 'loading' && <p className="text-gray-400 text-sm">Loading…</p>}
            {enrollmentsStatus === 'succeeded' && recent.length === 0 && (
              <div className="text-center py-6">
                <p className="text-gray-400 text-sm mb-3">No courses yet.</p>
                <Link to="/courses" className="text-xs text-primary hover:underline">Browse courses →</Link>
              </div>
            )}
            {recent.map(e => (
              <div key={e._id} onClick={() => navigate(`/learn/${e.course._id}`)}
                onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); navigate(`/learn/${e.course._id}`); } }}
                role="button"
                tabIndex={0}
                aria-label={`Continue learning ${e.course?.title}, ${e.progress}% complete`}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-[#16161F] cursor-pointer transition mb-1">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#1A0D3D] to-[#111118] flex items-center justify-center text-lg shrink-0">📚</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{e.course?.title}</p>
                  <div className="h-1.5 bg-[#2E2E44] rounded-full overflow-hidden mt-1.5">
                    <div className="h-full bg-primary" style={{ width: `${e.progress}%` }} />
                  </div>
                </div>
                <span className="text-xs text-gray-400 shrink-0">{e.progress}%</span>
              </div>
            ))}
          </div>

          <div className="bg-gradient-to-br from-[#1A0D3D] to-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-5">
            <h2 className="font-semibold mb-3">Your Plan</h2>
            <div className="text-3xl font-bold capitalize mb-1">{user?.plan || 'Free'}</div>
            {subscription?.currentPeriodEnd && (
              <p className="text-xs text-gray-400 mb-4">
                {subscription.cancelAtPeriodEnd ? 'Cancels' : 'Renews'} {new Date(subscription.currentPeriodEnd).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
            )}
            <div className="flex flex-col gap-1.5 mb-4 text-sm text-gray-300">
              {(user?.plan === 'pro'
                ? ['All 8,000+ courses', 'Unlimited AI', 'Mock interviews', 'Resume builder']
                : user?.plan === 'premium'
                ? ['Everything in Pro', '1-on-1 mentorship', 'Career counseling', 'Job placement']
                : ['200+ free courses', 'Community access', 'Basic AI (5/day)']
              ).map(f => (
                <div key={f} className="flex gap-2">
                  <span className={user?.plan !== 'free' ? 'text-accent' : 'text-gray-500'}>✓</span>{f}
                </div>
              ))}
            </div>
            {user?.plan !== 'premium' && (
              <Link to="/pricing" className="block text-center bg-primary hover:bg-primary-dark text-white text-sm py-2 rounded-xl transition">
                ⬆ Upgrade Plan
              </Link>
            )}
          </div>
        </div>

        <div>
          <h2 className="font-semibold mb-3">Quick Actions</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {quickActions.map(a => (
              <Link key={a.to} to={a.to}
                className={`bg-gradient-to-br ${a.color} to-[#1E1E2E] border border-[#2E2E44] hover:border-primary rounded-2xl p-4 text-center transition group`}>
                <div className="text-2xl mb-1.5">{a.icon}</div>
                <div className="text-xs font-medium text-gray-300 group-hover:text-white">{a.label}</div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
