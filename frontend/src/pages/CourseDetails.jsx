import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  fetchCourseBySlug, enrollInCourse, submitCourseReview, clearCurrentCourse,
  selectCurrentCourse, selectIsEnrolledInCurrent, selectCanReviewCurrent,
  selectCourseDetailStatus, selectCourseDetailError,
} from '../store/slices/courseSlice';
import { purchaseCourse, selectCheckoutStatus } from '../store/slices/billingSlice';
import { selectCurrentUser } from '../store/slices/authSlice';
import Button from '../components/Button';

export default function CourseDetails() {
  const { slug } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const course = useSelector(selectCurrentCourse);
  const isEnrolled = useSelector(selectIsEnrolledInCurrent);
  const canReview = useSelector(selectCanReviewCurrent);
  const status = useSelector(selectCourseDetailStatus);
  const error = useSelector(selectCourseDetailError);
  const user = useSelector(selectCurrentUser);
  const checkoutStatus = useSelector(selectCheckoutStatus);

  const [reviewValue, setReviewValue] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    dispatch(fetchCourseBySlug(slug));
    return () => dispatch(clearCurrentCourse());
  }, [dispatch, slug]);

  const price = course
    ? (course.discountPrice != null && course.discountPrice < course.price ? course.discountPrice : course.price)
    : 0;
  const hasDiscount = course && price < course.price;
  const isCheckingOut = checkoutStatus === 'creating_order';

  const onEnroll = async () => {
    if (!user) { navigate('/login', { state: { from: `/courses/${slug}` } }); return; }
    if (price === 0) {
      const result = await dispatch(enrollInCourse(course._id));
      if (result.meta.requestStatus === 'fulfilled') toast.success('Enrolled! Happy learning 🎉');
      else toast.error(result.payload || 'Could not enroll.');
    } else {
      const result = await dispatch(purchaseCourse({
        courseId: course._id, courseName: course.title,
        userName: `${user.firstName} ${user.lastName}`, userEmail: user.email,
      }));
      if (result.meta.requestStatus === 'fulfilled') {
        toast.success('Payment successful! You are now enrolled 🎉 A receipt has been emailed to you.');
        dispatch(fetchCourseBySlug(slug));
      } else {
        const msg = result.payload;
        if (msg !== 'Payment cancelled.') toast.error(msg || 'Payment failed.');
      }
    }
  };

  const handleSubmitReview = async () => {
    setSubmittingReview(true);
    try {
      const result = await dispatch(submitCourseReview({ courseId: course._id, value: reviewValue, review: reviewText }));
      if (result.meta.requestStatus === 'fulfilled') {
        toast.success('Thanks for your review!');
        setReviewText('');
        setReviewValue(5);
      } else {
        toast.error(result.payload || 'Could not submit review.');
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  if (status === 'loading') return (
    <div className="min-h-screen bg-[#0A0A0F] text-gray-400 flex items-center justify-center">Loading course…</div>
  );
  if (status === 'failed' || !course) return (
    <div className="min-h-screen bg-[#0A0A0F] text-white flex flex-col items-center justify-center gap-3">
      <p className="text-gray-400">{error || 'Course not found.'}</p>
      <Link to="/courses" className="text-primary hover:underline text-sm">← Back to courses</Link>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white">
      <div className="bg-gradient-to-b from-[#1A0D3D] to-[#0A0A0F] px-6 py-10">
        <div className="max-w-4xl mx-auto flex gap-6 flex-wrap">
          <div className="flex-1 min-w-[280px]">
            <div className="flex gap-2 mb-3 flex-wrap">
              <span className="text-xs bg-[#2D1F6E] text-[#A78BFA] px-2 py-1 rounded-full">{course.category}</span>
              <span className="text-xs bg-[#16161F] border border-[#2E2E44] px-2 py-1 rounded-full">{course.level}</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold mb-2">{course.title}</h1>
            {course.subtitle && <p className="text-gray-300 mb-3">{course.subtitle}</p>}
            <p className="text-gray-400 text-sm leading-relaxed mb-4">{course.description}</p>
            <div className="flex gap-4 text-sm text-gray-400 flex-wrap">
              {course.instructor && <span>👨‍💻 {course.instructor.firstName} {course.instructor.lastName}</span>}
              <span>⏱️ {Math.round((course.duration || 0) / 60)}h</span>
              <span>📖 {course.lessons?.length || 0} lessons</span>
              <span>👥 {course.enrolledCount || 0} students</span>
              <span>⭐ {course.averageRating?.toFixed(1) || 'New'}</span>
            </div>
          </div>

          <div className="w-72 bg-[#1E1E2E] border border-[#2E2E44] rounded-xl p-5 self-start shrink-0">
            <div className="flex items-baseline gap-2 mb-4">
              <span className="text-2xl font-extrabold text-accent">{price === 0 ? 'Free' : `₹${price}`}</span>
              {hasDiscount && <span className="text-sm text-gray-500 line-through">₹{course.price}</span>}
              {hasDiscount && (
                <span className="text-xs bg-[#0A3D2C] text-[#34D399] px-2 py-0.5 rounded-full ml-auto">
                  {Math.round(((course.price - price) / course.price) * 100)}% off
                </span>
              )}
            </div>
            {isEnrolled ? (
              <Button onClick={() => navigate(`/learn/${course._id}`)} className="w-full mb-2">▶ Continue Learning</Button>
            ) : (
              <Button onClick={onEnroll} loading={isCheckingOut} className="w-full mb-2">
                {price === 0 ? 'Enroll for Free' : `Buy Now — ₹${price}`}
              </Button>
            )}
            <div className="text-xs text-gray-400 mt-4 space-y-1.5">
              <div>⏱️ {Math.round((course.duration || 0) / 60)} hours video</div>
              <div>📱 Mobile & desktop access</div>
              <div>🔄 Full lifetime access</div>
              <div>📜 Certificate of completion</div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8">
        {course.learningOutcomes?.length > 0 && (
          <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-xl p-5 mb-6">
            <h2 className="font-semibold mb-3">What you&apos;ll learn</h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-300">
              {course.learningOutcomes.map((o, i) => <li key={i} className="flex gap-2"><span className="text-accent">✓</span>{o}</li>)}
            </ul>
          </div>
        )}

        <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-xl p-5 mb-6">
          <h2 className="font-semibold mb-3">Curriculum ({course.lessons?.length || 0} lessons)</h2>
          {!course.lessons?.length ? (
            <p className="text-gray-400 text-sm">Curriculum being finalized.</p>
          ) : (
            <div className="flex flex-col gap-1">
              {course.lessons.map((lesson, i) => (
                <div key={lesson._id} className="flex items-center gap-3 py-2 px-2 rounded-lg hover:bg-[#16161F]">
                  <span className="text-xs text-gray-500 w-5">{i + 1}.</span>
                  <span className="text-sm flex-1">{lesson.title}</span>
                  {lesson.isFreePreview && <span className="text-xs text-accent border border-accent rounded-full px-2 py-0.5">Preview</span>}
                  <span className="text-xs text-gray-500">{lesson.durationMinutes}m</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {course.requirements?.length > 0 && (
          <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-xl p-5 mb-6">
            <h2 className="font-semibold mb-3">Requirements</h2>
            <ul className="text-sm text-gray-300 space-y-1.5">{course.requirements.map((r, i) => <li key={i}>• {r}</li>)}</ul>
          </div>
        )}

        <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-xl p-5 mb-6">
          <h2 className="font-semibold mb-3">
            Reviews {course.ratingsCount > 0 && <span className="text-gray-500 font-normal">· ⭐ {course.averageRating?.toFixed(1)} ({course.ratingsCount})</span>}
          </h2>

          {canReview && (
            <div className="bg-[#16161F] border border-[#2E2E44] rounded-xl p-4 mb-4">
              <p className="text-sm font-medium mb-2">Leave a review</p>
              <div className="flex gap-1 mb-3">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setReviewValue(n)}
                    className={`text-xl ${n <= reviewValue ? 'text-yellow-400' : 'text-gray-600'}`}
                    aria-label={`Rate ${n} star${n > 1 ? 's' : ''}`}
                  >
                    ★
                  </button>
                ))}
              </div>
              <textarea
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                maxLength={1000}
                rows={3}
                placeholder="What did you think of this course? (optional)"
                className="w-full bg-[#0A0A0F] border border-[#2E2E44] rounded-xl px-3 py-2 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-primary resize-none mb-3"
              />
              <Button onClick={handleSubmitReview} loading={submittingReview} className="text-sm">
                Submit Review
              </Button>
            </div>
          )}

          {!course.ratings?.length ? (
            <p className="text-gray-400 text-sm">No reviews yet{canReview ? ' — be the first!' : '.'}</p>
          ) : (
            <div className="flex flex-col gap-3">
              {course.ratings.map((r) => (
                <div key={r._id} className="border-b border-[#2E2E44] pb-3 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-xs font-bold shrink-0">
                      {r.user?.firstName?.[0]}{r.user?.lastName?.[0]}
                    </div>
                    <span className="text-sm font-medium">{r.user?.firstName} {r.user?.lastName}</span>
                    <span className="text-yellow-400 text-xs ml-1">{'★'.repeat(r.value)}{'☆'.repeat(5 - r.value)}</span>
                  </div>
                  {r.review && <p className="text-sm text-gray-400 ml-9">{r.review}</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        {course.instructor?.bio && (
          <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-xl p-5">
            <h2 className="font-semibold mb-3">About the Instructor</h2>
            <div className="font-medium mb-1">{course.instructor.firstName} {course.instructor.lastName}</div>
            <p className="text-sm text-gray-400">{course.instructor.bio}</p>
          </div>
        )}
      </div>
    </div>
  );
}
