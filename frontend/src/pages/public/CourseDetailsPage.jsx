import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { BookOpen, CheckCircle, Clock, Award, ChevronDown, ChevronUp, Play, HelpCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function CourseDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [course, setCourse] = useState(null);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [progressPercentage, setProgressPercentage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    async function fetchCourseDetails() {
      try {
        const res = await api.get(`/courses/${id}`);
        if (res.data.success) {
          setCourse(res.data.data.course);
          setIsEnrolled(res.data.data.isEnrolled);
          setProgressPercentage(res.data.data.progressPercentage);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchCourseDetails();
  }, [id]);

  const handleEnroll = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/courses/${id}` } } });
      return;
    }

    setEnrolling(true);
    try {
      const res = await api.post(`/courses/${id}/enroll`);
      if (res.data.success) {
        setIsEnrolled(true);
        if (res.data.data.firstLessonId) {
          navigate(`/lessons/${res.data.data.firstLessonId}`);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-16">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center">
        <h2 className="text-2xl font-bold text-slate-800">Course not found</h2>
        <Link to="/courses" className="text-brand-600 font-semibold mt-4 inline-block">Return to catalog</Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1">
      {/* Course Banner */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm grid grid-cols-1 lg:grid-cols-3 gap-8 p-6 lg:p-8 mb-8">
        <div className="lg:col-span-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="px-3 py-1 bg-slate-100 text-slate-700 text-xs font-semibold rounded-full uppercase tracking-wider">
                {course.category_name}
              </span>
              <span className="text-xs text-slate-400 capitalize">{course.level} Level</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-snug">
              {course.title}
            </h1>
            <p className="text-slate-600 mt-4 text-base leading-relaxed">{course.description}</p>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img src={course.instructor_avatar} alt={course.instructor_name} className="h-10 w-10 rounded-full object-cover" />
              <div>
                <p className="text-xs text-slate-400">Course Instructor</p>
                <p className="text-sm font-semibold text-slate-800">{course.instructor_name}</p>
              </div>
            </div>

            <div className="flex items-center gap-6 text-sm text-slate-500">
              <span className="flex items-center gap-1.5"><Clock className="h-4 w-4 text-slate-400" /> {course.duration_minutes} mins</span>
              <span className="flex items-center gap-1.5"><Award className="h-4 w-4 text-slate-400" /> Verifiable Certificate</span>
            </div>
          </div>
        </div>

        {/* Action Card */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <img src={course.thumbnail_url} alt={course.title} className="rounded-xl h-44 w-full object-cover mb-4" />
            {isEnrolled ? (
              <div className="mb-4">
                <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                  <span>Your Course Progress</span>
                  <span>{progressPercentage}%</span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2">
                  <div className="bg-emerald-600 h-2 rounded-full transition-all duration-500" style={{ width: `${progressPercentage}%` }}></div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 mb-4">Enroll free to access all interactive lessons, exercises, and exams.</p>
            )}
          </div>

          {isEnrolled ? (
            <Link
              to={course.enrollment?.last_lesson_id ? `/lessons/${course.enrollment.last_lesson_id}` : `/courses/${id}`}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-center shadow-sm flex items-center justify-center gap-2"
            >
              <Play className="h-4 w-4" /> Resume Learning
            </Link>
          ) : (
            <button
              onClick={handleEnroll}
              disabled={enrolling}
              className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-center shadow-sm transition-all"
            >
              {enrolling ? 'Enrolling...' : 'Enroll in Track Now'}
            </button>
          )}
        </div>
      </div>

      {/* Curriculum Syllabus Tree */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 lg:p-8 shadow-sm mb-8">
        <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-2">
          <BookOpen className="h-6 w-6 text-brand-600" /> Curriculum Syllabus
        </h2>

        <div className="space-y-4">
          {course.modules?.map((mod, modIdx) => (
            <div key={mod.id} className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50">
              <h3 className="font-bold text-slate-800 text-base mb-3">
                {mod.title}
              </h3>
              <div className="space-y-2">
                {mod.lessons?.map((lesson, lIdx) => (
                  <div
                    key={lesson.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-200/80 hover:border-brand-200 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-slate-400 w-5">{lIdx + 1}.</span>
                      <span className="text-sm font-medium text-slate-800">{lesson.title}</span>
                      {lesson.has_exercise > 0 && (
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-bold rounded-md">
                          Exercise
                        </span>
                      )}
                    </div>

                    {isEnrolled && (
                      <Link
                        to={`/lessons/${lesson.id}`}
                        className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                      >
                        Start Lesson &rarr;
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Certification Assessment Gateway */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 lg:p-8 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6">
        <div>
          <span className="text-xs uppercase tracking-wider font-bold text-amber-400">Final Step</span>
          <h2 className="text-2xl font-bold mt-1">Course Certification Assessment</h2>
          <p className="text-slate-400 text-sm mt-1 max-w-xl">
            Pass the timed 15-minute exam with an 80% score or higher to unlock your cryptographically verifiable PDF certificate with an embedded verification QR code.
          </p>
        </div>

        <Link
          to={`/courses/${id}/quiz`}
          className="inline-flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-sm shadow-sm transition-all shrink-0"
        >
          <HelpCircle className="h-4 w-4" /> Start Assessment
        </Link>
      </div>
    </div>
  );
}
