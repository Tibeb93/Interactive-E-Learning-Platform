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
  CheckCircle2,
  Star,
  MessageSquare
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

export default function CourseDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { settings } = useSettings();
  const { toast } = useToast();
  const [course, setCourse] = useState(null);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [progressPercentage, setProgressPercentage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [expandedModules, setExpandedModules] = useState({});
  const [thumbFailed, setThumbFailed] = useState(false);

  // Course reviews state
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadReviews = async () => {
    try {
      const res = await api.get(`/courses/${id}/reviews`);
      if (res.data.success) {
        setReviews(res.data.data.reviews);
        setAverageRating(res.data.data.averageRating);
      }
    } catch (err) {
      console.error('Failed to load reviews', err);
    }
  };

  useEffect(() => {
    async function fetchCourseDetails() {
      try {
        const [courseRes] = await Promise.all([api.get(`/courses/${id}`), loadReviews()]);
        if (courseRes.data.success) {
          const courseData = courseRes.data.data.course;
          setCourse(courseData);
          setThumbFailed(false);
          setIsEnrolled(courseRes.data.data.isEnrolled);
          setProgressPercentage(courseRes.data.data.progressPercentage);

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

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await api.post(`/courses/${id}/reviews`, { rating, comment });
      if (res.data.success) {
        toast.success('Review saved! Thank you for sharing feedback.');
        setComment('');
        await loadReviews();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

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
            {course.thumbnail_url && !thumbFailed ? (
              <img
                src={course.thumbnail_url}
                alt={course.title}
                onError={() => setThumbFailed(true)}
                className="rounded-xl h-44 w-full object-cover mb-4"
              />
            ) : (
              <div className="rounded-xl h-44 w-full bg-[#0a0f24] flex items-center justify-center mb-4">
                <span className="font-mono text-sm font-bold text-slate-200">
                  &lt;/&gt; {course.category_name?.split(' ')[0] || 'CodeLearn'}
                </span>
              </div>
            )}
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
              to={
                course.enrollment?.next_incomplete_lesson_id || course.enrollment?.last_lesson_id
                  ? `/lessons/${course.enrollment?.next_incomplete_lesson_id || course.enrollment?.last_lesson_id}`
                  : `/courses/${id}`
              }
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-center shadow-sm flex items-center justify-center gap-2"
            >
              <Play className="h-4 w-4" /> {course.enrollment?.next_incomplete_lesson_id ? 'Continue Incomplete Lesson' : 'Review Course'}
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
                    {mod.lessons?.map((lesson, lIdx) => {
                      const lessonDone = Number(lesson.is_completed) > 0;
                      return (
                      <div
                        key={lesson.id}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl border transition-colors gap-3 ${
                          isEnrolled && lessonDone
                            ? 'border-emerald-200/80 bg-emerald-50/30 hover:bg-emerald-50/50'
                            : 'border-slate-200/80 hover:border-brand-200 hover:bg-slate-50/50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-semibold text-slate-400 w-5">
                            {modIdx + 1}.{lIdx + 1}
                          </span>
                          <div className={`p-1.5 rounded-lg ${isEnrolled && lessonDone ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                            {isEnrolled && lessonDone ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            ) : lesson.has_exercise > 0 ? (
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
                              {isEnrolled && lessonDone && (
                                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-md">
                                  Completed
                                </span>
                              )}
                              {isEnrolled && !lessonDone && (
                                <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold rounded-md">
                                  Remaining
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-end">
                          {isEnrolled ? (
                            <Link
                              to={`/lessons/${lesson.id}`}
                              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${
                                lessonDone
                                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                  : 'bg-brand-50 text-brand-700 hover:bg-brand-100'
                              }`}
                            >
                              <Play className="h-3 w-3 fill-current" /> {lessonDone ? 'Review Lesson' : 'Complete Lesson'}
                            </Link>
                          ) : (
                            <span className="text-xs text-slate-400 font-medium">
                              Enroll to access
                            </span>
                          )}
                        </div>
                      </div>
                      );
                    })}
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
            Pass the timed {settings.default_quiz_time_minutes || 15}-minute exam with a {settings.default_quiz_pass_mark || 80}% score or higher to unlock your verifiable PDF certificate with an embedded verification QR code.
          </p>
        </div>

        <Link
          to={`/courses/${id}/quiz`}
          className="inline-flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-sm shadow-sm transition-all shrink-0"
        >
          <HelpCircle className="h-4 w-4" /> Start Assessment
        </Link>
      </div>

      {/* Course Reviews & Ratings (Controlled dynamically by Admin setting) */}
      {settings.enable_course_reviews && (
      <div className="bg-white rounded-3xl border border-slate-200 p-6 lg:p-8 shadow-sm mt-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <MessageSquare className="h-6 w-6 text-brand-600" /> Student Reviews
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Verified feedback from learners enrolled in this track.
            </p>
          </div>

          <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-amber-50 border border-amber-200">
            <Star className="h-4 w-4 text-amber-500 fill-current" />
            <span className="text-sm font-extrabold text-slate-900">
              {reviews.length > 0 ? averageRating : 'New'}
            </span>
            <span className="text-xs text-slate-500">({reviews.length} reviews)</span>
          </div>
        </div>

        {isAuthenticated && isEnrolled && (
          <form onSubmit={handleReviewSubmit} className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800">Rate & Review This Course</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className={`p-1 transition-transform hover:scale-110 ${
                      star <= rating ? 'text-amber-500' : 'text-slate-300'
                    }`}
                  >
                    <Star className="h-5 w-5 fill-current" />
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share what you learned or how the sandbox exercises helped..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
            />

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submittingReview}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
              >
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </div>
          </form>
        )}

        {reviews.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-6">
            No student reviews yet. Enroll and be the first to leave feedback!
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews.map((rev) => (
              <div key={rev.id} className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="h-7 w-7 rounded-full bg-brand-100 text-brand-700 font-bold text-xs flex items-center justify-center">
                      {rev.user_name?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">{rev.user_name}</p>
                      <p className="text-[10px] text-slate-400">
                        {new Date(rev.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {[...Array(Number(rev.rating))].map((_, idx) => (
                      <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                </div>
                {rev.comment && (
                  <p className="text-xs text-slate-600 leading-relaxed">{rev.comment}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      )}
    </div>
  );
}
