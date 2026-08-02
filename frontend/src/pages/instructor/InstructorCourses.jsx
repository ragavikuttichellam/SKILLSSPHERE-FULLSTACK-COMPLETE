import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/DashboardLayout';
import { courseApi } from '../../api/courseApi';

const STATUS_STYLE = {
  published: 'bg-[#0A3D2C] text-[#34D399]',
  pending_review: 'bg-[#3D2A00] text-[#FCD34D]',
  rejected: 'bg-red-900 text-red-300',
  draft: 'bg-[#2E2E44] text-gray-400',
};

export default function InstructorCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    courseApi.getMine()
      .then(({ data }) => setCourses(data.data.courses))
      .catch(() => toast.error('Failed to load your courses.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout>
      <div className="p-6 text-white max-w-5xl">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-xl font-bold">My Courses 📚</h1>
            <p className="text-gray-400 text-sm mt-1">{courses.length} course{courses.length !== 1 ? 's' : ''} you&apos;ve created</p>
          </div>
          <Link to="/instructor/create" className="bg-primary hover:bg-primary-dark text-white px-5 py-2 rounded-xl text-sm">
            + Create Course
          </Link>
        </div>

        {loading && <p className="text-gray-400 text-sm">Loading…</p>}

        {!loading && courses.length === 0 && (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">📚</div>
            <p className="text-gray-400 mb-6">You haven&apos;t created any courses yet.</p>
            <Link to="/instructor/create" className="bg-primary text-white px-6 py-2.5 rounded-xl text-sm">
              Create your first course →
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {courses.map(c => (
            <div key={c._id} className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl overflow-hidden">
              <div className="h-28 bg-gradient-to-br from-[#1A0D3D] to-[#0A1A2A] flex items-center justify-center text-4xl">
                {c.thumbnail?.url ? (
                  <img src={c.thumbnail.url} alt={c.title} className="w-full h-full object-cover" />
                ) : '📚'}
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${STATUS_STYLE[c.status] || STATUS_STYLE.draft}`}>
                    {c.status.replace('_', ' ')}
                  </span>
                  <span className="text-accent font-medium text-sm">₹{c.price}</span>
                </div>
                <h3 className="font-semibold text-sm mb-1 line-clamp-2">{c.title}</h3>
                <p className="text-xs text-gray-500 mb-3">{c.category}</p>
                <div className="flex items-center gap-3 text-xs text-gray-400 mb-3">
                  <span>👥 {c.enrolledCount || 0}</span>
                  <span>{c.averageRating ? `⭐ ${c.averageRating.toFixed(1)}` : '⭐ —'}</span>
                </div>
                <div className="flex gap-2">
                  <Link to={`/instructor/courses/${c._id}/lessons`} state={{ courseTitle: c.title }}
                    className="flex-1 text-center bg-primary hover:bg-primary-dark text-white text-xs py-2 rounded-lg transition">
                    🎬 Lessons
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
