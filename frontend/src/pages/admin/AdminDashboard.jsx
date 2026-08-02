import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/DashboardLayout';
import api from '../../api/axios';

export default function AdminDashboard() {
  const [stats, setStats] = useState({ users: 0, courses: 0, revenue: 0, enrollments: 0 });
  const [pendingCourses, setPendingCourses] = useState([]);
  const [recentUsers, setRecentUsers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refundTarget, setRefundTarget] = useState(null); // payment being refunded, or null
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refunding, setRefunding] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get('/admin/stats').catch(() => ({ data: { data: {} } })),
      api.get('/admin/pending-courses').catch(() => ({ data: { data: { courses: [] } } })),
      api.get('/admin/recent-users').catch(() => ({ data: { data: { users: [] } } })),
      api.get('/admin/payments?limit=10').catch(() => ({ data: { data: { payments: [] } } })),
    ]).then(([statsRes, coursesRes, usersRes, paymentsRes]) => {
      setStats(statsRes.data.data || {});
      setPendingCourses(coursesRes.data.data?.courses || []);
      setRecentUsers(usersRes.data.data?.users || []);
      setPayments(paymentsRes.data.data?.payments || []);
    }).finally(() => setLoading(false));
  }, []);

  const approveCourse = async (id) => {
    try {
      await api.patch(`/admin/courses/${id}/approve`);
      setPendingCourses(p => p.filter(c => c._id !== id));
      toast.success('Course approved and published!');
    } catch (err) { toast.error(err?.response?.data?.message || 'Failed to approve'); }
  };

  const rejectCourse = async (id) => {
    try {
      await api.patch(`/admin/courses/${id}/reject`, { reason: 'Does not meet quality standards.' });
      setPendingCourses(p => p.filter(c => c._id !== id));
      toast.success('Course rejected.');
    } catch (err) { toast.error(err?.response?.data?.message || 'Failed to reject'); }
  };

  const toggleUserActive = async (id, currentlyActive) => {
    try {
      await api.patch(`/admin/users/${id}/suspend`);
      setRecentUsers(u => u.map(x => x._id === id ? { ...x, isActive: !currentlyActive } : x));
      toast.success(currentlyActive ? 'User suspended.' : 'User reactivated.');
    } catch (err) { toast.error(err?.response?.data?.message || 'Failed'); }
  };

  const openRefund = (payment) => {
    setRefundTarget(payment);
    setRefundAmount(String((payment.amount - (payment.refundedAmount || 0)) / 100));
    setRefundReason('');
  };

  const submitRefund = async () => {
    if (!refundTarget || refunding) return;
    const remainingRupees = (refundTarget.amount - (refundTarget.refundedAmount || 0)) / 100;
    const amountRupees = Number(refundAmount);
    if (!amountRupees || amountRupees <= 0 || amountRupees > remainingRupees) {
      toast.error(`Enter an amount between ₹1 and ₹${remainingRupees}.`); return;
    }
    setRefunding(true);
    try {
      const { data } = await api.post(`/admin/payments/${refundTarget._id}/refund`, {
        amount: Math.round(amountRupees * 100), // rupees -> paise
        reason: refundReason,
      });
      setPayments(p => p.map(pay => pay._id === refundTarget._id ? data.data.payment : pay));
      toast.success(data.message || 'Refund processed.');
      setRefundTarget(null);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Refund failed.');
    } finally {
      setRefunding(false);
    }
  };

  const statCards = [
    { icon: '👥', label: 'Total Users', value: stats.users?.toLocaleString() || '—', color: 'text-primary' },
    { icon: '📚', label: 'Total Courses', value: stats.courses?.toLocaleString() || '—', color: 'text-accent' },
    { icon: '💰', label: 'Revenue', value: stats.revenue ? `₹${(stats.revenue / 100).toLocaleString()}` : '—', color: 'text-amber-400' },
    { icon: '🎓', label: 'Enrollments', value: stats.enrollments?.toLocaleString() || '—', color: 'text-purple-400' },
  ];

  return (
    <DashboardLayout>
      <div className="p-6 text-white max-w-5xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">Admin Dashboard 🛡️</h1>
          <p className="text-gray-400 text-sm mt-1">Platform overview · All systems operational</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {statCards.map(s => (
            <div key={s.label} className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-5">
              <div className="text-2xl mb-2">{s.icon}</div>
              <div className={`text-2xl font-bold ${s.color}`}>{loading ? '…' : s.value}</div>
              <div className="text-xs text-gray-400 mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pending Course Approvals */}
          <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-5">
            <h2 className="font-semibold mb-4 flex items-center gap-2">
              📋 Pending Approvals
              {pendingCourses.length > 0 && (
                <span className="text-xs bg-amber-500 text-black px-2 py-0.5 rounded-full font-bold">{pendingCourses.length}</span>
              )}
            </h2>
            {loading && <p className="text-gray-400 text-sm">Loading…</p>}
            {!loading && pendingCourses.length === 0 && (
              <p className="text-gray-400 text-sm">No courses pending review. ✅</p>
            )}
            <div className="flex flex-col gap-3">
              {pendingCourses.map(c => (
                <div key={c._id} className="bg-[#16161F] rounded-xl p-3">
                  <div className="font-medium text-sm mb-1">{c.title}</div>
                  <div className="text-xs text-gray-400 mb-3">
                    by {c.instructor?.firstName} {c.instructor?.lastName} · {c.category} · ₹{c.price}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => approveCourse(c._id)}
                      className="text-xs bg-accent hover:bg-accent-dark text-white px-3 py-1.5 rounded-lg">
                      ✓ Approve
                    </button>
                    <button onClick={() => rejectCourse(c._id)}
                      className="text-xs bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg">
                      ✕ Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Users */}
          <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-5">
            <h2 className="font-semibold mb-4">👥 Recent Registrations</h2>
            {loading && <p className="text-gray-400 text-sm">Loading…</p>}
            {!loading && recentUsers.length === 0 && (
              <p className="text-gray-400 text-sm">No users found.</p>
            )}
            <div className="flex flex-col gap-2">
              {recentUsers.map(u => (
                <div key={u._id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#16161F] transition">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-xs font-bold shrink-0">
                    {u.firstName?.[0]}{u.lastName?.[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium">{u.firstName} {u.lastName}</div>
                    <div className="text-xs text-gray-400">{u.email} · <span className="capitalize">{u.role}</span></div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${u.isActive ? 'bg-[#0A3D2C] text-[#34D399]' : 'bg-red-900 text-red-300'}`}>
                      {u.isActive ? 'Active' : 'Suspended'}
                    </span>
                    {u.isActive ? (
                      <button onClick={() => toggleUserActive(u._id, true)}
                        className="text-xs text-red-400 hover:text-red-300">Suspend</button>
                    ) : (
                      <button onClick={() => toggleUserActive(u._id, false)}
                        className="text-xs text-accent hover:text-emerald-300">Reactivate</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Payments */}
        <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-5 mt-6">
          <h2 className="font-semibold mb-4">💳 Recent Payments</h2>
          {loading && <p className="text-gray-400 text-sm">Loading…</p>}
          {!loading && payments.length === 0 && (
            <p className="text-gray-400 text-sm">No payments found.</p>
          )}
          <div className="flex flex-col gap-2">
            {payments.map(p => {
              const remaining = p.amount - (p.refundedAmount || 0);
              const refundable = ['paid', 'partially_refunded'].includes(p.status) && remaining > 0;
              return (
                <div key={p._id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#16161F] transition">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">
                      {p.user?.firstName} {p.user?.lastName} · {p.type === 'course' ? (p.course?.title || 'Course') : `${p.plan} plan`}
                    </div>
                    <div className="text-xs text-gray-400">{p.user?.email} · ₹{(p.amount / 100).toFixed(0)}
                      {p.refundedAmount > 0 && ` · ₹${(p.refundedAmount / 100).toFixed(0)} refunded`}
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${
                    p.status === 'refunded' ? 'bg-[#3D0A0A] text-[#F87171]'
                    : p.status === 'partially_refunded' ? 'bg-[#3D2F0A] text-[#FBBF24]'
                    : 'bg-[#0A3D2C] text-[#34D399]'
                  }`}>
                    {p.status === 'refunded' ? 'Refunded' : p.status === 'partially_refunded' ? 'Partial Refund' : 'Paid'}
                  </span>
                  {refundable && (
                    <button onClick={() => openRefund(p)}
                      className="text-xs bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg shrink-0">
                      Refund
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Admin Links */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'All Users', to: '/admin/users', icon: '👥' },
            { label: 'All Courses', to: '/admin/courses', icon: '📚' },
            { label: 'Revenue', to: '/billing', icon: '💰' },
            { label: 'Job Portal', to: '/jobs', icon: '💼' },
          ].map(l => (
            <Link key={l.to} to={l.to}
              className="bg-[#1E1E2E] border border-[#2E2E44] hover:border-primary rounded-2xl p-4 text-center transition group">
              <div className="text-2xl mb-1">{l.icon}</div>
              <div className="text-xs text-gray-400 group-hover:text-primary">{l.label}</div>
            </Link>
          ))}
        </div>
        {/* Refund confirmation modal */}
        {refundTarget && (
          <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => !refunding && setRefundTarget(null)}>
            <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl w-full max-w-sm p-6" onClick={e => e.stopPropagation()}>
              <h3 className="font-bold text-lg mb-1">Refund payment</h3>
              <p className="text-gray-400 text-xs mb-4">
                {refundTarget.user?.firstName} {refundTarget.user?.lastName} · {refundTarget.type === 'course' ? refundTarget.course?.title : `${refundTarget.plan} plan`}
              </p>
              <label className="block text-xs text-gray-400 mb-1.5">Refund amount (₹)</label>
              <input type="number" min="1" value={refundAmount} onChange={e => setRefundAmount(e.target.value)}
                className="w-full bg-[#16161F] border border-[#2E2E44] rounded-lg px-3 py-2 text-sm mb-3" />
              <label className="block text-xs text-gray-400 mb-1.5">Reason (optional)</label>
              <textarea value={refundReason} onChange={e => setRefundReason(e.target.value)} rows={2}
                className="w-full bg-[#16161F] border border-[#2E2E44] rounded-lg px-3 py-2 text-sm mb-4" />
              <div className="flex gap-2">
                <button onClick={() => setRefundTarget(null)} disabled={refunding}
                  className="flex-1 bg-[#2E2E44] hover:bg-[#3A3A54] text-white text-sm py-2 rounded-lg disabled:opacity-60">
                  Cancel
                </button>
                <button onClick={submitRefund} disabled={refunding}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white text-sm py-2 rounded-lg disabled:opacity-60">
                  {refunding ? 'Processing…' : 'Confirm Refund'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}