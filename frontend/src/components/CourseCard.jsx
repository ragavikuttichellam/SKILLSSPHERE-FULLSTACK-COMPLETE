import { Link } from 'react-router-dom';

export default function CourseCard({ course }) {
  const price = course.discountPrice != null && course.discountPrice < course.price
    ? course.discountPrice
    : course.price;
  const hasDiscount = price < course.price;

  return (
    <Link
      to={`/courses/${course.slug}`}
      className="bg-[#1E1E2E] border border-[#2E2E44] rounded-xl overflow-hidden hover:border-primary transition block"
    >
      <div className="h-36 bg-[#1A0D3D] flex items-center justify-center text-4xl">
        {course.thumbnail?.url ? (
          <img src={course.thumbnail.url} alt={course.title} className="w-full h-full object-cover" />
        ) : (
          '📚'
        )}
      </div>
      <div className="p-3.5">
        <h3 className="text-sm font-semibold mb-1.5 line-clamp-2">{course.title}</h3>
        <div className="flex items-center gap-2 text-xs text-gray-400 mb-1 flex-wrap">
          <span>⭐ {course.averageRating?.toFixed(1) || 'New'}</span>
          <span>·</span>
          <span>{course.enrolledCount || 0} students</span>
        </div>
        {course.instructor && (
          <div className="text-xs text-gray-400 mb-2">
            {course.instructor.firstName} {course.instructor.lastName}
          </div>
        )}
        <div className="flex items-center gap-2">
          <span className="text-base font-bold text-accent">
            {price === 0 ? 'Free' : `₹${price}`}
          </span>
          {hasDiscount && (
            <span className="text-xs text-gray-500 line-through">₹{course.price}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
