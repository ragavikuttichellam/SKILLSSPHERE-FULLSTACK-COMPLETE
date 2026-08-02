import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/DashboardLayout';
import api from '../../api/axios';

export default function InstructorDashboard() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/courses/instructor/mine')
      .then(({ data }) => setCourses(data.data.courses))
      .catch(() => toast.error('Failed to load courses'))
      .finally(() => setLoading(false));
  }, []);

  const published = courses.filter(c => c.status === 'published').length;
  const pending = courses.filter(c => c.status === 'pending_review').length;
  const totalEnrollments = courses.reduce((s, c) => s + (c.enrolledCount || 0), 0);

  return (
    <DashboardLayout>
      <div className="p-6 text-white max-w-5xl">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Instructor Dashboard 👨‍🏫</h1>
            <p className="text-gray-400 text-sm mt-1">Manage your courses and track performance</p>
          </div>
          <Link to="/instructor/create" className="bg-primary hover:bg-primary-dark text-white px-5 py-2 rounded-xl text-sm">
            + Create Course
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { icon: '📚', label: 'Total Courses', value: courses.length, color: 'text-primary' },
            { icon: '✅', label: 'Published', value: published, color: 'text-accent' },
            { icon: '⏳', label: 'Pending Review', value: pending, color: 'text-amber-400' },
            { icon: '👥', label: 'Total Students', value: totalEnrollments, color: 'text-purple-400' },
          ].map(s => (
            <div key={s.label} className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-5">
              <div className="text-xl mb-2">{s.icon}</div>
              <div className={`text-2xl font-bold ${s.color}`}>{loading ? '…' : s.value}</div>
              <div className="text-xs text-gray-400 mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">My Courses</h2>
            <Link to="/instructor/courses" className="text-xs text-primary hover:underline">View all →</Link>
          </div>
          {loading && <p className="text-gray-400 text-sm">Loading…</p>}
          {!loading && courses.length === 0 && (
            <div className="text-center py-10">
              <p className="text-gray-400 mb-4">You haven&apos;t created any courses yet.</p>
              <Link to="/instructor/create" className="bg-primary text-white px-5 py-2 rounded-xl text-sm">
                Create your first course →
              </Link>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#2E2E44]">
                  <th className="text-left py-2 px-3 text-gray-400 font-medium">Course</th>
                  <th className="text-left py-2 px-3 text-gray-400 font-medium">Status</th>
                  <th className="text-left py-2 px-3 text-gray-400 font-medium">Students</th>
                  <th className="text-left py-2 px-3 text-gray-400 font-medium">Rating</th>
                  <th className="text-left py-2 px-3 text-gray-400 font-medium">Price</th>
                  <th className="text-left py-2 px-3 text-gray-400 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {courses.slice(0, 5).map(c => (
                  <tr key={c._id} className="border-b border-[#16161F] hover:bg-[#16161F] transition">
                    <td className="py-3 px-3">
                      <div className="font-medium truncate max-w-xs">{c.title}</div>
                      <div className="text-xs text-gray-500">{c.category}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                        c.status === 'published' ? 'bg-[#0A3D2C] text-[#34D399]' :
                        c.status === 'pending_review' ? 'bg-[#3D2A00] text-[#FCD34D]' :
                        c.status === 'rejected' ? 'bg-red-900 text-red-300' :
                        'bg-[#2E2E44] text-gray-400'
                      }`}>{c.status.replace('_', ' ')}</span>
                    </td>
                    <td className="py-3 px-3 text-gray-300">{c.enrolledCount || 0}</td>
                    <td className="py-3 px-3 text-gray-300">
                      {c.averageRating ? `⭐ ${c.averageRating.toFixed(1)}` : '—'}
                    </td>
                    <td className="py-3 px-3 text-accent font-medium">₹{c.price}</td>
                    <td className="py-3 px-3">
                      <Link to={`/instructor/courses/${c._id}/lessons`} state={{ courseTitle: c.title }}
                        className="text-xs text-primary hover:underline whitespace-nowrap">
                        🎬 Lessons
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#1A0D3D] to-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-5">
          <h2 className="font-semibold mb-3">💡 Tips to grow your course</h2>
          <ul className="text-sm text-gray-300 space-y-2">
            <li>• Add a free preview lesson to attract more enrollments</li>
            <li>• Courses with 10+ lessons have 3× higher completion rates</li>
            <li>• Respond to student questions within 24 hours for better ratings</li>
            <li>• Add downloadable resources to increase perceived value</li>
          </ul>
        </div>
      </div>
    </DashboardLayout>
  );
}
