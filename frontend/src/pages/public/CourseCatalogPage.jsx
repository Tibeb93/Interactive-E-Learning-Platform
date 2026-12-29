import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, BookOpen, Clock } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import api from '../../services/api';

export default function CourseCatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useSettings();
  const [courses, setCourses] = useState([]);
  const [totalCourses, setTotalCourses] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failedThumbs, setFailedThumbs] = useState({});

  const activeCategory = searchParams.get('category') || '';
  const activeLevel = searchParams.get('level') || '';
  const search = searchParams.get('search') || '';

  useEffect(() => {
    async function fetchCourses() {
      setLoading(true);
      try {
        const query = new URLSearchParams();
        if (activeCategory) query.append('category', activeCategory);
        if (activeLevel) query.append('level', activeLevel);
        if (search) query.append('search', search);

        const res = await api.get(`/courses?${query.toString()}`);
        if (res.data.success) {
          const list = res.data.data.courses || [];
          setCourses(list);
          const catalogTotal = res.data.data.pagination?.catalogTotal ?? res.data.data.pagination?.total;
          setTotalCourses(typeof catalogTotal === 'number' ? catalogTotal : list.length);
        }
      } catch (err) {
        console.error('Failed to fetch courses', err);
      } finally {
        setLoading(false);
      }
    }
    fetchCourses();
  }, [activeCategory, activeLevel, search]);

  const handleCategoryChange = (cat) => {
    const next = new URLSearchParams(searchParams);
    if (cat) next.set('category', cat);
    else next.delete('category');
    setSearchParams(next);
  };

  const handleLevelChange = (lvl) => {
    const next = new URLSearchParams(searchParams);
    if (lvl) next.set('level', lvl);
    else next.delete('level');
    setSearchParams(next);
  };

  const hasActiveFilters = Boolean(activeCategory || activeLevel || search.trim());
  const handleClearFilters = () => {
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex-1 w-full overflow-x-hidden">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Curriculum Tracks</h1>
        <p className="text-slate-500 text-sm mt-1">Explore all interactive tracks, practice lessons, and certificate programs.</p>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center gap-3 sm:gap-4 mb-6">
        {/* Search Input */}
        <div className="relative flex-1 min-w-0">
          <Search className="h-4 w-4 absolute left-3.5 top-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by track title or keyword..."
            value={search}
            onChange={(e) => {
              const next = new URLSearchParams(searchParams);
              if (e.target.value) next.set('search', e.target.value);
              else next.delete('search');
              setSearchParams(next);
            }}
            className="w-full min-h-[42px] pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        {/* Dynamic Category Pills from Database */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleCategoryChange('')}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
              activeCategory === ''
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              type="button"
              key={cat.id}
              onClick={() => handleCategoryChange(cat.slug)}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                activeCategory === cat.slug
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Difficulty Filter */}
        <select
          value={activeLevel}
          onChange={(e) => handleLevelChange(e.target.value)}
          aria-label="Filter by difficulty level"
          className="w-full md:w-auto min-h-[42px] bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm md:text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="">All Levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>

      {/* Results Count & Clear Filters Bar */}
      {!loading && (
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <p className="text-sm text-slate-600">
            Showing <span className="font-semibold text-slate-900">{courses.length}</span> of{' '}
            <span className="font-semibold text-slate-900">{totalCourses}</span>{' '}
            {totalCourses === 1 ? 'course' : 'courses'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {/* Courses Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white rounded-2xl border border-slate-200 h-80 animate-pulse p-4" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <BookOpen className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-bold text-slate-800 text-lg">No courses found</h3>
          <p className="text-slate-500 text-sm mt-1">Try resetting your filters or search terms.</p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-4 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition-colors"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => (
            <div
              key={course.id}
              className="h-full bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col"
            >
              {course.thumbnail_url && !failedThumbs[course.id] ? (
                <img
                  src={course.thumbnail_url}
                  alt={course.title}
                  onError={() => setFailedThumbs((p) => ({ ...p, [course.id]: true }))}
                  className="h-44 w-full object-cover shrink-0"
                />
              ) : (
                <div className="h-44 w-full bg-[#0a0f24] flex items-center justify-center shrink-0">
                  <span className="font-mono text-sm font-bold text-slate-200">
                    &lt;/&gt; {course.category_name?.split(' ')[0] || 'CodeLearn'}
                  </span>
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 uppercase tracking-wider truncate max-w-[65%]">
                    {course.category_name}
                  </span>
                  <span className="text-xs text-slate-500 capitalize shrink-0">{course.level}</span>
                </div>

                <h3 className="font-bold text-slate-900 text-lg line-clamp-1">{course.title}</h3>
                <p className="text-slate-600 text-sm mt-2 line-clamp-2 min-h-[2.5rem] flex-1">{course.description}</p>

                <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    {Number(course.lessons_count) || 0} lessons
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    {Number(course.duration_minutes) >= 60
                      ? `${Math.round(Number(course.duration_minutes) / 60)} h`
                      : `${Number(course.duration_minutes) || 60} mins`}
                  </span>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    {course.instructor_avatar ? (
                      <img src={course.instructor_avatar} alt={course.instructor_name} className="h-6 w-6 rounded-full object-cover shrink-0" />
                    ) : (
                      <span className="h-6 w-6 rounded-full bg-brand-50 text-brand-700 text-[10px] font-bold flex items-center justify-center shrink-0">
                        {course.instructor_name?.charAt(0)?.toUpperCase() || 'I'}
                      </span>
                    )}
                    <span className="text-xs text-slate-600 truncate">{course.instructor_name}</span>
                  </div>
                  <Link
                    to={`/courses/${course.id}`}
                    className="shrink-0 inline-flex items-center justify-center min-h-[40px] text-xs font-semibold px-4 py-2 rounded-xl bg-brand-600 text-white hover:bg-brand-700 transition-colors"
                  >
                    View Course
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
