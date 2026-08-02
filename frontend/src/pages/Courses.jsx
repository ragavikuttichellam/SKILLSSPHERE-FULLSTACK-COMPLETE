import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchCourses,
  setFilters,
  selectCourses,
  selectCoursesPagination,
  selectCourseFilters,
  selectCoursesListStatus,
  selectCoursesListError,
} from '../store/slices/courseSlice';
import CourseCard from '../components/CourseCard';

const CATEGORIES = [
  'Web Development',
  'Data Science',
  'Design',
  'Mobile Development',
  'DevOps',
  'Cybersecurity',
  'Cloud Computing',
  'AI & Machine Learning',
  'Business',
];
const LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'All Levels'];

export default function Courses() {
  const dispatch = useDispatch();
  const courses = useSelector(selectCourses);
  const pagination = useSelector(selectCoursesPagination);
  const filters = useSelector(selectCourseFilters);
  const status = useSelector(selectCoursesListStatus);
  const error = useSelector(selectCoursesListError);

  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState(filters.search);

  useEffect(() => {
    dispatch(fetchCourses({ ...filters, page }));
  }, [dispatch, filters, page]);

  // Debounce search input so we don't fire a request on every keystroke.
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchInput !== filters.search) {
        setPage(1);
        dispatch(setFilters({ search: searchInput }));
      }
    }, 400);
    return () => clearTimeout(timeout);
  }, [searchInput]); // eslint-disable-line react-hooks/exhaustive-deps

  const onFilterChange = (key, value) => {
    setPage(1);
    dispatch(setFilters({ [key]: value }));
  };

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white p-6 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-1">All Courses</h1>
          <p className="text-gray-400 text-sm">{pagination.total} courses available</p>
        </div>

        <div className="flex gap-6">
          {/* FILTERS */}
          <aside className="w-56 flex-shrink-0 hidden md:block">
            <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-xl p-4 mb-3">
              <label className="block text-xs text-gray-400 mb-2">Search</label>
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search courses..."
                className="w-full bg-[#16161F] border border-[#2E2E44] rounded-lg px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </div>

            <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-xl p-4 mb-3">
              <div className="text-sm font-semibold mb-2">Category</div>
              <label className="flex items-center gap-2 text-xs text-gray-300 py-1 cursor-pointer">
                <input
                  type="radio"
                  name="category"
                  checked={!filters.category}
                  onChange={() => onFilterChange('category', '')}
                  className="accent-primary"
                />
                All Categories
              </label>
              {CATEGORIES.map((c) => (
                <label key={c} className="flex items-center gap-2 text-xs text-gray-300 py-1 cursor-pointer">
                  <input
                    type="radio"
                    name="category"
                    checked={filters.category === c}
                    onChange={() => onFilterChange('category', c)}
                    className="accent-primary"
                  />
                  {c}
                </label>
              ))}
            </div>

            <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-xl p-4">
              <div className="text-sm font-semibold mb-2">Level</div>
              <label className="flex items-center gap-2 text-xs text-gray-300 py-1 cursor-pointer">
                <input
                  type="radio"
                  name="level"
                  checked={!filters.level}
                  onChange={() => onFilterChange('level', '')}
                  className="accent-primary"
                />
                All Levels
              </label>
              {LEVELS.map((l) => (
                <label key={l} className="flex items-center gap-2 text-xs text-gray-300 py-1 cursor-pointer">
                  <input
                    type="radio"
                    name="level"
                    checked={filters.level === l}
                    onChange={() => onFilterChange('level', l)}
                    className="accent-primary"
                  />
                  {l}
                </label>
              ))}
            </div>
          </aside>

          {/* RESULTS */}
          <div className="flex-1">
            <div className="flex justify-between items-center mb-4">
              <span className="text-xs text-gray-400">
                Showing {courses.length} of {pagination.total} results
              </span>
              <select
                value={filters.sort}
                onChange={(e) => onFilterChange('sort', e.target.value)}
                className="bg-[#16161F] border border-[#2E2E44] rounded-lg px-2 py-1.5 text-xs outline-none"
              >
                <option value="newest">Newest</option>
                <option value="popular">Most Popular</option>
                <option value="rating">Highest Rated</option>
                <option value="price_low">Price: Low to High</option>
                <option value="price_high">Price: High to Low</option>
              </select>
            </div>

            {status === 'loading' && <p className="text-gray-400 text-sm">Loading courses…</p>}
            {status === 'failed' && <p className="text-red-400 text-sm">{error}</p>}
            {status === 'succeeded' && courses.length === 0 && (
              <div className="text-center py-16 text-gray-400">
                <div className="text-3xl mb-2">🔍</div>
                <p>No courses match your filters.</p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {courses.map((course) => (
                <CourseCard key={course._id} course={course} />
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-8">
                {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`w-8 h-8 rounded-lg text-sm ${
                      p === page ? 'bg-primary text-white' : 'bg-[#16161F] border border-[#2E2E44] text-gray-300'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
