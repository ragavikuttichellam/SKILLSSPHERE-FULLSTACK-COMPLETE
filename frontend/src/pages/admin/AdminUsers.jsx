import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/DashboardLayout';
import api from '../../api/axios';

const ROLES = ['', 'student', 'instructor', 'admin'];

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/users', { params: { page, limit: 20, search: search || undefined, role: role || undefined } });
      setUsers(data.data.users);
      setPagination(data.data.pagination);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(1); }, [role]); // eslint-disable-line react-hooks/exhaustive-deps

  const onSearchSubmit = (e) => {
    e.preventDefault();
    load(1);
  };

  const toggleActive = async (u) => {
    try {
      await api.patch(`/admin/users/${u._id}/suspend`);
      setUsers(list => list.map(x => x._id === u._id ? { ...x, isActive: !x.isActive } : x));
      toast.success(u.isActive ? 'User suspended.' : 'User reactivated.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update user.');
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6 text-white max-w-5xl">
        <div className="flex items-center justify-between mb-1">
          <h1 className="text-2xl font-bold">Users 👥</h1>
          <Link to="/admin" className="text-xs text-primary hover:underline">← Back to overview</Link>
        </div>
        <p className="text-gray-400 text-sm mb-6">{pagination.total} total users</p>

        <form onSubmit={onSearchSubmit} className="flex flex-wrap gap-3 mb-5">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email…"
            className="flex-1 min-w-[200px] bg-[#1E1E2E] border border-[#2E2E44] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="bg-[#1E1E2E] border border-[#2E2E44] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary"
          >
            {ROLES.map(r => <option key={r} value={r}>{r ? r[0].toUpperCase() + r.slice(1) : 'All roles'}</option>)}
          </select>
          <button type="submit" className="bg-[#2E2E44] hover:bg-[#3A3A54] text-sm px-5 py-2.5 rounded-xl transition">
            Search
          </button>
        </form>

        <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-2">
          {loading && <p className="text-gray-400 text-sm p-4">Loading…</p>}
          {!loading && users.length === 0 && <p className="text-gray-400 text-sm p-4">No users found.</p>}
          <div className="flex flex-col">
            {users.map(u => (
              <div key={u._id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-[#16161F] transition">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-xs font-bold shrink-0 overflow-hidden">
                  {u.avatar?.url ? (
                    <img src={u.avatar.url} alt={`${u.firstName} ${u.lastName}`} className="w-full h-full object-cover" />
                  ) : (
                    <>{u.firstName?.[0]}{u.lastName?.[0]}</>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{u.firstName} {u.lastName}</div>
                  <div className="text-xs text-gray-400 truncate">{u.email} · <span className="capitalize">{u.role}</span></div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${u.isActive ? 'bg-[#0A3D2C] text-[#34D399]' : 'bg-red-900 text-red-300'}`}>
                  {u.isActive ? 'Active' : 'Suspended'}
                </span>
                {u.role !== 'admin' && (
                  u.isActive ? (
                    <button onClick={() => toggleActive(u)} className="text-xs text-red-400 hover:text-red-300 shrink-0">Suspend</button>
                  ) : (
                    <button onClick={() => toggleActive(u)} className="text-xs text-accent hover:text-emerald-300 shrink-0">Reactivate</button>
                  )
                )}
              </div>
            ))}
          </div>
        </div>

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 mt-5">
            <button
              disabled={pagination.page <= 1}
              onClick={() => load(pagination.page - 1)}
              className="text-sm px-4 py-2 rounded-lg bg-[#1E1E2E] border border-[#2E2E44] disabled:opacity-40 disabled:cursor-not-allowed hover:border-primary"
            >
              ← Prev
            </button>
            <span className="text-xs text-gray-400">Page {pagination.page} of {pagination.totalPages}</span>
            <button
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => load(pagination.page + 1)}
              className="text-sm px-4 py-2 rounded-lg bg-[#1E1E2E] border border-[#2E2E44] disabled:opacity-40 disabled:cursor-not-allowed hover:border-primary"
            >
              Next →
            </button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}