import { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  fetchLearningData,
  updateLessonProgress,
  setActiveLesson,
  clearLearningSession,
  selectLearningCourse,
  selectLessons,
  selectActiveLessonId,
  selectActiveLesson,
  selectLearningProgress,
  selectCertificateEligible,
  selectLearningStatus,
  selectLearningError,
  selectProgressUpdating,
} from '../store/slices/enrollmentSlice';
import { toEmbedUrl } from '../utils/video';

export default function Learning() {
  const { courseId } = useParams();
  const dispatch = useDispatch();

  const course = useSelector(selectLearningCourse);
  const lessons = useSelector(selectLessons);
  const activeLessonId = useSelector(selectActiveLessonId);
  const activeLesson = useSelector(selectActiveLesson);
  const progress = useSelector(selectLearningProgress);
  const certificateEligible = useSelector(selectCertificateEligible);
  const status = useSelector(selectLearningStatus);
  const error = useSelector(selectLearningError);
  const updating = useSelector(selectProgressUpdating);

  useEffect(() => {
    dispatch(fetchLearningData(courseId));
    return () => dispatch(clearLearningSession());
  }, [dispatch, courseId]);

  const onSelectLesson = (lessonId) => dispatch(setActiveLesson(lessonId));

  const onToggleComplete = async () => {
    if (!activeLesson) return;
    const result = await dispatch(
      updateLessonProgress({
        courseId,
        lessonId: activeLesson._id,
        completed: !activeLesson.isCompleted,
      })
    );
    if (result.meta.requestStatus === 'fulfilled') {
      toast.success(activeLesson.isCompleted ? 'Marked incomplete' : 'Lesson completed! 🎉');
    } else {
      toast.error(result.payload || 'Could not update progress.');
    }
  };

  const onNextLesson = () => {
    const idx = lessons.findIndex((l) => l._id === activeLessonId);
    if (idx >= 0 && idx < lessons.length - 1) {
      dispatch(setActiveLesson(lessons[idx + 1]._id));
    }
  };

  if (status === 'loading') {
    return <div className="min-h-screen bg-[#0A0A0F] text-gray-400 flex items-center justify-center">Loading classroom…</div>;
  }

  if (status === 'failed') {
    return (
      <div className="min-h-screen bg-[#0A0A0F] text-white flex flex-col items-center justify-center gap-3 px-4 text-center">
        <div className="text-3xl">🔒</div>
        <p className="text-gray-400 max-w-sm">{error || 'You need to be enrolled to access this course.'}</p>
        <Link to="/courses" className="text-primary hover:underline text-sm">← Back to courses</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white flex flex-col">
      <div className="border-b border-[#2E2E44] px-5 py-3 flex items-center justify-between">
        <div>
          <Link to="/dashboard" className="text-xs text-gray-400 hover:text-white">← Back to dashboard</Link>
          <h1 className="font-semibold">{course?.title}</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-40 hidden sm:block">
            <div className="h-1.5 bg-[#2E2E44] rounded-full overflow-hidden">
              <div className="h-full bg-primary" style={{ width: `${progress}%` }} />
            </div>
          </div>
          <span className="text-xs text-gray-400">{progress}%</span>
          {certificateEligible && (
            <span className="text-xs bg-[#0A3D2C] text-[#34D399] px-2 py-1 rounded-full">
              🏆 Certificate ready
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* SIDEBAR */}
        <aside className="w-72 border-r border-[#2E2E44] overflow-y-auto hidden md:block">
          {lessons.map((lesson, i) => (
            <div
              key={lesson._id}
              onClick={() => onSelectLesson(lesson._id)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelectLesson(lesson._id); } }}
              role="button"
              tabIndex={0}
              aria-current={lesson._id === activeLessonId ? 'true' : undefined}
              aria-label={`${lesson.isCompleted ? 'Completed: ' : ''}Lesson ${i + 1}: ${lesson.title}, ${lesson.durationMinutes} minutes`}
              className={`flex items-start gap-3 px-4 py-3 cursor-pointer border-b border-[#2E2E44] transition ${
                lesson._id === activeLessonId ? 'bg-[#16161F]' : 'hover:bg-[#16161F]'
              }`}
            >
              <span className="text-sm mt-0.5">{lesson.isCompleted ? '✅' : '▶'}</span>
              <div className="flex-1">
                <div className={`text-sm ${lesson._id === activeLessonId ? 'text-primary font-medium' : 'text-gray-200'}`}>
                  {i + 1}. {lesson.title}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">{lesson.durationMinutes} min</div>
              </div>
            </div>
          ))}
        </aside>

        {/* MAIN CONTENT */}
        <main className="flex-1 overflow-y-auto p-6">
          {activeLesson ? (
            <div className="max-w-3xl">
              <div className="aspect-video bg-black rounded-xl mb-4 overflow-hidden">
  {(() => {
    const embedUrl = toEmbedUrl(activeLesson.videoUrl);
    return embedUrl ? (
      <iframe
        key={activeLesson._id}
        src={embedUrl}
        title={activeLesson.title}
        className="w-full h-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    ) : (
      <video
        key={activeLesson._id}
        src={activeLesson.videoUrl}
        controls
        className="w-full h-full"
      />
    );
  })()}
</div>

              <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
                <h2 className="text-lg font-semibold">{activeLesson.title}</h2>
                <div className="flex gap-2">
                  <button
                    onClick={onToggleComplete}
                    disabled={updating}
                    className={`text-sm px-4 py-2 rounded-lg border transition disabled:opacity-60 ${
                      activeLesson.isCompleted
                        ? 'border-accent text-accent bg-[#0A3D2C]'
                        : 'border-[#2E2E44] text-white hover:border-primary'
                    }`}
                  >
                    {activeLesson.isCompleted ? '✅ Completed' : 'Mark as complete'}
                  </button>
                  <button
                    onClick={onNextLesson}
                    className="text-sm px-4 py-2 rounded-lg bg-primary hover:bg-primary-dark"
                  >
                    Next lesson →
                  </button>
                </div>
              </div>

              {activeLesson.description && (
                <p className="text-sm text-gray-400 leading-relaxed mb-4">{activeLesson.description}</p>
              )}

              {activeLesson.resources?.length > 0 && (
                <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-xl p-4">
                  <div className="text-sm font-semibold mb-2">Resources</div>
                  {activeLesson.resources.map((r, i) => (
                    <a
                      key={i}
                      href={r.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 text-sm text-primary hover:underline py-1"
                    >
                      📎 {r.title}
                    </a>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="text-gray-400">No lessons available yet.</p>
          )}
        </main>
      </div>
    </div>
  );
}
