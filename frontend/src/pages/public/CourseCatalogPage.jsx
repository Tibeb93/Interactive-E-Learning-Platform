import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, Filter, BookOpen } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import api from '../../services/api';

export default function CourseCatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useSettings();
  const [courses, setCourses] = useState([]);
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
          setCourses(res.data.data.courses);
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 w-full">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900">Curriculum Tracks</h1>
        <p className="text-slate-500 text-sm mt-1">Explore all interactive tracks, practice lessons, and certificate programs.</p>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row gap-4 mb-8">
        {/* Search Input */}
        <div className="relative flex-1">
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
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        {/* Dynamic Category Pills from Database */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 md:pb-0">
          <button
            onClick={() => handleCategoryChange('')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
              activeCategory === ''
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => handleCategoryChange(cat.slug)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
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
          className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="">All Levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>

      {/* Courses Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white rounded-2xl border border-slate-200 h-80 animate-pulse p-4" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <BookOpen className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-bold text-slate-800 text-lg">No courses found</h3>
          <p className="text-slate-500 text-sm mt-1">Try resetting your filters or search terms.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {courses.map((course) => (
            <div
              key={course.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col"
            >
              {course.thumbnail_url && !failedThumbs[course.id] ? (
                <img
                  src={course.thumbnail_url}
                  alt={course.title}
                  onError={() => setFailedThumbs((p) => ({ ...p, [course.id]: true }))}
                  className="h-44 w-full object-cover"
                />
              ) : (
                <div className="h-44 w-full bg-[#0a0f24] flex items-center justify-center">
                  <span className="font-mono text-sm font-bold text-slate-200">
                    &lt;/&gt; {course.category_name?.split(' ')[0] || 'CodeLearn'}
                  </span>
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 uppercase tracking-wider">
                    {course.category_name}
                  </span>
                  <span className="text-xs text-slate-400 capitalize">{course.level}</span>
                </div>

                <h3 className="font-bold text-slate-900 text-lg line-clamp-1">{course.title}</h3>
                <p className="text-slate-600 text-sm mt-2 line-clamp-2 flex-1">{course.description}</p>

                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <img src={course.instructor_avatar} alt={course.instructor_name} className="h-6 w-6 rounded-full" />
                    <span className="text-xs text-slate-600">{course.instructor_name}</span>
                  </div>
                  <Link
                    to={`/courses/${course.id}`}
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-100 transition-colors"
                  >
                    View Details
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
