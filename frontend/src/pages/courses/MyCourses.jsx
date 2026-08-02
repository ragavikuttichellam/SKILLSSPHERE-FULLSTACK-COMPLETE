import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/DashboardLayout';
import api from '../../api/axios';
import { fetchMyEnrollments, selectMyEnrollments, selectMyEnrollmentsStatus } from '../../store/slices/enrollmentSlice';

export default function MyCourses() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const enrollments = useSelector(selectMyEnrollments);
  const status = useSelector(selectMyEnrollmentsStatus);
  const [issuingId, setIssuingId] = useState(null);

  useEffect(() => { dispatch(fetchMyEnrollments()); }, [dispatch]);

  const statusColor = (p) => p === 100 ? 'bg-accent' : p > 0 ? 'bg-primary' : 'bg-[#2E2E44]';
  const statusLabel = (p) => p === 100 ? '✅ Completed' : p > 0 ? `${p}% In Progress` : 'Not Started';

  const handleGetCertificate = async (e, courseId) => {
    e.stopPropagation(); // don't also trigger the card's navigate-to-learn click
    setIssuingId(courseId);
    try {
      await api.post('/certificates/issue', { courseId });
      toast.success('Certificate issued! 🏆');
      navigate('/certificates');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not issue certificate.');
    } finally {
      setIssuingId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6 text-white">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-xl font-bold">My Courses 📚</h1>
            <p className="text-gray-400 text-sm">{enrollments.length} enrolled course{enrollments.length !== 1 ? 's' : ''}</p>
          </div>
          <Link to="/courses" className="bg-primary hover:bg-primary-dark text-white px-5 py-2 rounded-xl text-sm">
            + Explore More
          </Link>
        </div>

        {status === 'loading' && <p className="text-gray-400 text-sm">Loading…</p>}

        {status === 'succeeded' && enrollments.length === 0 && (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">📚</div>
            <p className="text-gray-400 mb-6">You haven&apos;t enrolled in any courses yet.</p>
            <Link to="/courses" className="bg-primary text-white px-6 py-2.5 rounded-xl text-sm">Browse Courses →</Link>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {enrollments.map(e => {
            const course = e.course;
            if (!course) return null;
            return (
              <div key={e._id}
                onClick={() => navigate(`/learn/${course._id}`)}
                className="bg-[#1E1E2E] border border-[#2E2E44] hover:border-primary rounded-2xl overflow-hidden cursor-pointer transition group">
                <div className="h-28 bg-gradient-to-br from-[#1A0D3D] to-[#0A1A2A] flex items-center justify-center text-4xl">
                  {course.thumbnail?.url ? (
                    <img src={course.thumbnail.url} alt={course.title} className="w-full h-full object-cover" />
                  ) : '📚'}
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-sm mb-1 line-clamp-2 group-hover:text-primary transition">{course.title}</h3>
                  <p className="text-xs text-gray-500 mb-1">{course.category}</p>
                  {course.instructor && (
                    <p className="text-xs text-gray-500 mb-3">
                      {course.instructor.firstName} {course.instructor.lastName}
                    </p>
                  )}
                  <div className="mb-2">
                    <div className="flex justify-between text-xs text-gray-400 mb-1">
                      <span>{statusLabel(e.progress)}</span>
                      <span>{e.progress}%</span>
                    </div>
                    <div className="h-1.5 bg-[#2E2E44] rounded-full overflow-hidden">
                      <div className={`h-full ${statusColor(e.progress)} transition-all`} style={{ width: `${e.progress}%` }} />
                    </div>
                  </div>
                  {e.lastWatchedLesson && (
                    <p className="text-xs text-gray-500 truncate">Last: {e.lastWatchedLesson.title}</p>
                  )}
                  <button
                    onClick={(ev) => e.progress === 100 ? handleGetCertificate(ev, course._id) : navigate(`/learn/${course._id}`)}
                    disabled={issuingId === course._id}
                    className="mt-3 w-full bg-primary hover:bg-primary-dark text-white text-xs py-2 rounded-lg transition disabled:opacity-60">
                    {issuingId === course._id ? 'Issuing…' : e.progress === 100 ? '📜 Get Certificate' : '▶ Continue Learning'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
}
