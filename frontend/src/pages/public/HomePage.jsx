import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Code, BookOpen, CheckCircle, ArrowRight, Sparkles, Terminal, Award } from 'lucide-react';
import api from '../../services/api';

export default function HomePage() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadFeaturedCourses() {
      try {
        const res = await api.get('/courses?limit=3');
        if (res.data.success) {
          setCourses(res.data.data.courses);
        }
      } catch (err) {
        console.error('Failed to load courses', err);
      } finally {
        setLoading(false);
      }
    }
    loadFeaturedCourses();
  }, []);

  return (
    <div className="flex-1">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200 py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold mb-6">
            <Sparkles className="h-3.5 w-3.5 text-slate-500" />
            W3Schools-Inspired · Sandboxed Code Execution · Verifiable Certificates
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight max-w-4xl mx-auto leading-tight">
            Learn to Code with Live Browser Practice
          </h1>

          <p className="mt-5 text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto font-normal">
            Master HTML5, CSS3, and JavaScript through interactive lessons, an in-browser isolated code editor, automatic instant test evaluations, and tamper-proof certificates.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
            <Link
              to="/courses"
              className="inline-flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white font-medium px-6 py-3.5 rounded-xl shadow-sm hover:shadow transition-all text-base"
            >
              <BookOpen className="h-5 w-5" /> Browse Courses
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium px-6 py-3.5 rounded-xl shadow-sm transition-all text-base"
            >
              Start Free Today <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Feature Highlights Grid */}
          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6 text-left max-w-5xl mx-auto">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center mb-4">
                <Terminal className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-lg">In-Browser Monaco Editor</h3>
              <p className="text-slate-600 text-sm mt-1">
                Write HTML, CSS, and JS side-by-side with isolated iframe preview execution and live console capture.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center mb-4">
                <CheckCircle className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-lg">Automated Rule Checker</h3>
              <p className="text-slate-600 text-sm mt-1">
                Server-side DOM & CSS analysis verifies your code instantly and highlights exactly what to fix.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center mb-4">
                <Award className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-lg">Verifiable Certificates</h3>
              <p className="text-slate-600 text-sm mt-1">
                Complete modules and exams to earn PDF certificates equipped with scannable verification QR codes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Courses Section */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Featured Learning Tracks</h2>
            <p className="text-slate-500 text-sm mt-1">Hand-crafted curriculum designed for rapid, structured mastery.</p>
          </div>
          <Link to="/courses" className="text-sm font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1">
            View All Tracks <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white rounded-2xl border border-slate-200 h-80 animate-pulse p-4" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {courses.map((course) => (
              <div
                key={course.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col"
              >
                <img
                  src={course.thumbnail_url}
                  alt={course.title}
                  className="h-44 w-full object-cover"
                />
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
                      View Syllabus
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
