import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/DashboardLayout';
import api from '../../api/axios';

const STATUSES = ['', 'draft', 'pending_review', 'published', 'rejected'];
const STATUS_LABEL = { draft: 'Draft', pending_review: 'Pending Review', published: 'Published', rejected: 'Rejected' };
const STATUS_STYLE = {
  draft: 'bg-[#2E2E44] text-gray-300',
  pending_review: 'bg-[#3D2F0A] text-[#FBBF24]',
  published: 'bg-[#0A3D2C] text-[#34D399]',
  rejected: 'bg-[#3D0A0A] text-[#F87171]',
};

export default function AdminCourses() {
  const [courses, setCourses] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/courses', { params: { page, limit: 20, status: status || undefined } });
      setCourses(data.data.courses);
      setPagination(data.data.pagination);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load courses.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(1); }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  const approve = async (id) => {
    try {
      await api.patch(`/admin/courses/${id}/approve`);
      setCourses(list => list.map(c => c._id === id ? { ...c, status: 'published' } : c));
      toast.success('Course approved and published!');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to approve.');
    }
  };

  const reject = async (id) => {
    try {
      await api.patch(`/admin/courses/${id}/reject`, { reason: 'Does not meet quality standards.' });
      setCourses(list => list.map(c => c._id === id ? { ...c, status: 'rejected' } : c));
      toast.success('Course rejected.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to reject.');
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6 text-white max-w-5xl">
        <div className="flex items-center justify-between mb-1">
          <h1 className="text-2xl font-bold">Courses 📚</h1>
          <Link to="/admin" className="text-xs text-primary hover:underline">← Back to overview</Link>
        </div>
        <p className="text-gray-400 text-sm mb-6">{pagination.total} total courses</p>

        <div className="flex flex-wrap gap-2 mb-5">
          {STATUSES.map(s => (
            <button
              key={s || 'all'}
              onClick={() => setStatus(s)}
              className={`text-xs px-3 py-1.5 rounded-lg border transition ${
                status === s ? 'border-primary text-primary bg-[#1A0D3D]' : 'border-[#2E2E44] text-gray-400 hover:text-white'
              }`}
            >
              {s ? STATUS_LABEL[s] : 'All'}
            </button>
          ))}
        </div>

        <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-2">
          {loading && <p className="text-gray-400 text-sm p-4">Loading…</p>}
          {!loading && courses.length === 0 && <p className="text-gray-400 text-sm p-4">No courses found.</p>}
          <div className="flex flex-col">
            {courses.map(c => (
              <div key={c._id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-[#16161F] transition">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{c.title}</div>
                  <div className="text-xs text-gray-400 truncate">
                    by {c.instructor?.firstName} {c.instructor?.lastName} · {c.category} · ₹{c.price}
                  </div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${STATUS_STYLE[c.status]}`}>
                  {STATUS_LABEL[c.status]}
                </span>
                {c.status === 'pending_review' && (
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => approve(c._id)}
                      className="text-xs bg-accent hover:bg-accent-dark text-white px-3 py-1.5 rounded-lg">
                      ✓ Approve
                    </button>
                    <button onClick={() => reject(c._id)}
                      className="text-xs bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg">
                      ✕ Reject
                    </button>
                  </div>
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