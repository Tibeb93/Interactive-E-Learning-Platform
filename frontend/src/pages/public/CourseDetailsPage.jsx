import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle,
  Clock,
  Award,
  ChevronDown,
  ChevronUp,
  Play,
  HelpCircle,
  Code2,
  FileText,
  Layers,
  CheckCircle2
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

export default function CourseDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [course, setCourse] = useState(null);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [progressPercentage, setProgressPercentage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [expandedModules, setExpandedModules] = useState({});

  useEffect(() => {
    async function fetchCourseDetails() {
      try {
        const res = await api.get(`/courses/${id}`);
        if (res.data.success) {
          const courseData = res.data.data.course;
          setCourse(courseData);
          setIsEnrolled(res.data.data.isEnrolled);
          setProgressPercentage(res.data.data.progressPercentage);

          // By default, expand all modules
          if (courseData.modules) {
            const initialExpanded = {};
            courseData.modules.forEach((mod) => {
              initialExpanded[mod.id] = true;
            });
            setExpandedModules(initialExpanded);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchCourseDetails();
  }, [id]);

  const toggleModule = (moduleId) => {
    setExpandedModules((prev) => ({
      ...prev,
      [moduleId]: !prev[moduleId]
    }));
  };

  const expandAll = () => {
    if (!course?.modules) return;
    const allExp = {};
    course.modules.forEach((mod) => {
      allExp[mod.id] = true;
    });
    setExpandedModules(allExp);
  };

  const collapseAll = () => {
    if (!course?.modules) return;
    const allCol = {};
    course.modules.forEach((mod) => {
      allCol[mod.id] = false;
    });
    setExpandedModules(allCol);
  };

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
        toast.success(`Successfully enrolled in ${course.title}!`);
        if (res.data.data.firstLessonId) {
          navigate(`/lessons/${res.data.data.firstLessonId}`);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to enroll in course');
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

      {/* Curriculum Syllabus Tree (Interactive Accordion) */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 lg:p-8 shadow-sm mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-6 border-b border-slate-100">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="h-6 w-6 text-brand-600" /> Curriculum Syllabus
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {course.modules?.length || 0} Modules · {course.modules?.reduce((acc, m) => acc + (m.lessons?.length || 0), 0) || 0} Lessons
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={expandAll}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
            >
              Expand All
            </button>
            <button
              onClick={collapseAll}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
            >
              Collapse All
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {course.modules?.map((mod, modIdx) => {
            const isExpanded = !!expandedModules[mod.id];
            const exerciseCount = mod.lessons?.filter((l) => l.has_exercise > 0).length || 0;

            return (
              <div
                key={mod.id}
                className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs transition-all"
              >
                {/* Accordion Header */}
                <button
                  onClick={() => toggleModule(mod.id)}
                  className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 bg-slate-50/70 hover:bg-slate-50 text-left transition-colors"
                >
                  <div className="flex items-start sm:items-center gap-3">
                    <span className="shrink-0 text-xs font-bold px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700">
                      Module {modIdx + 1}
                    </span>
                    <div>
                      <h3 className="font-bold text-slate-900 text-base leading-snug">
                        {mod.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {mod.lessons?.length || 0} Lessons {exerciseCount > 0 && `· ${exerciseCount} Practice Challenge${exerciseCount > 1 ? 's' : ''}`}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-slate-400 p-1 rounded-lg hover:bg-slate-200/50 transition-colors">
                    {isExpanded ? (
                      <ChevronUp className="h-5 w-5" />
                    ) : (
                      <ChevronDown className="h-5 w-5" />
                    )}
                  </div>
                </button>

                {/* Accordion Content Body */}
                {isExpanded && (
                  <div className="p-4 sm:p-5 pt-3 space-y-2 border-t border-slate-100 bg-white">
                    {mod.lessons?.map((lesson, lIdx) => (
                      <div
                        key={lesson.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl border border-slate-200/80 hover:border-brand-200 hover:bg-slate-50/50 transition-colors gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-semibold text-slate-400 w-5">
                            {modIdx + 1}.{lIdx + 1}
                          </span>
                          <div className="p-1.5 rounded-lg bg-slate-100 text-slate-600">
                            {lesson.has_exercise > 0 ? (
                              <Code2 className="h-4 w-4 text-brand-600" />
                            ) : (
                              <FileText className="h-4 w-4 text-slate-500" />
                            )}
                          </div>
                          <div>
                            <span className="text-sm font-semibold text-slate-800">
                              {lesson.title}
                            </span>
                            <div className="flex items-center gap-2 mt-0.5">
                              {lesson.has_exercise > 0 ? (
                                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold rounded-md">
                                  Coding Challenge
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-medium rounded-md">
                                  Interactive Tutorial
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-end">
                          {isEnrolled ? (
                            <Link
                              to={`/lessons/${lesson.id}`}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-100 transition-colors"
                            >
                              <Play className="h-3 w-3 fill-current" /> Start Lesson
                            </Link>
                          ) : (
                            <span className="text-xs text-slate-400 font-medium">
                              Enroll to access
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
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
