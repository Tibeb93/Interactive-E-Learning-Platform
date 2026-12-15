import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  BookOpen,
  Code2,
  ClipboardCheck,
  Award,
  User,
  Play,
  HelpCircle,
  ExternalLink,
  Search,
  Download,
  Printer
} from 'lucide-react';
import DashboardShell from '../../components/layout/DashboardShell';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { settings } = useSettings();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [claimingCourseId, setClaimingCourseId] = useState(null);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const res = await api.get('/users/dashboard');
        if (res.data.success) {
          setDashboard(res.data.data);
        }
      } catch (err) {
        console.error('Failed to load dashboard', err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  const handleClaimCertificate = async (courseId) => {
    setClaimingCourseId(courseId);
    try {
      const res = await api.post(`/certificates/courses/${courseId}`);
      if (res.data.success) {
        toast.success('Certificate unlocked and verified!');
        const code = res.data.data.certificateCode || res.data.data.certificate?.certificate_code;
        if (code) {
          navigate(`/verify/${code}`);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not claim certificate yet.');
    } finally {
      setClaimingCourseId(null);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      navigate(`/courses?search=${encodeURIComponent(q)}`);
    }
  };

  const enrolled = dashboard?.enrolledCourses || [];
  const certificates = dashboard?.certificates || [];
  const quizHistory = dashboard?.quizHistory || [];
  const recentLessons = dashboard?.recentLessons || [];
  const stats = dashboard?.stats || {
    enrolledCourses: enrolled.length,
    lessonsCompleted: 0,
    exercisesPassed: 0,
    quizzesPassed: 0
  };

  const primaryCourse =
    enrolled.find((c) => c.progressPercent < 100) || enrolled[0] || null;
  const practiceLessonId =
    primaryCourse?.nextIncompleteLessonId ||
    primaryCourse?.last_lesson_id ||
    recentLessons[0]?.id ||
    null;

  const navItems = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'browse', label: 'Browse courses', icon: Compass, to: '/courses' },
    { id: 'courses', label: 'My courses', icon: BookOpen },
    {
      id: 'practice',
      label: 'Practice editor',
      icon: Code2,
      to: practiceLessonId ? `/lessons/${practiceLessonId}` : '/courses'
    },
    { id: 'quizzes', label: 'Quiz history', icon: ClipboardCheck },
    { id: 'certificates', label: 'Certificates', icon: Award },
    { id: 'profile', label: 'Profile', icon: User, to: '/profile' }
  ];

  const firstName = user?.name ? user.name.split(' ')[0] : 'Student';
  const filteredEnrolled = enrolled.filter(
    (item) =>
      !searchQuery.trim() ||
      item.course_title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderCourseCard = (item) => {
    const allLessonsDone = item.totalLessons > 0 && item.completedLessons >= item.totalLessons;
    const allExercisesDone = item.completedExercises >= item.totalExercises;
    const allCurriculumDone = allLessonsDone && allExercisesDone;
    const quizPassed = Boolean(item.quizAttempt?.passed);
    const resumeLessonId = item.nextIncompleteLessonId || item.last_lesson_id;

    return (
      <div
        key={item.enrollment_id}
        className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs flex flex-col justify-between"
      >
        <div>
          {item.thumbnail_url && (
            <img
              src={item.thumbnail_url}
              alt={item.course_title}
              className="h-32 w-full object-cover border-b border-slate-100"
            />
          )}
          <div className="p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="px-2.5 py-1 rounded-full bg-brand-50 text-brand-700 border border-brand-200/70 text-xs font-bold">
                {item.category_name?.split(' ')[0] || 'Course'}
              </span>
              <span className="text-sm font-extrabold text-slate-900">{item.progressPercent}%</span>
            </div>

            <h3 className="text-base font-bold text-slate-900 line-clamp-1">{item.course_title}</h3>

            <div className="w-full bg-slate-100 rounded-full h-2.5 mt-3 overflow-hidden">
              <div
                className="bg-brand-600 h-2.5 rounded-full transition-all duration-500"
                style={{ width: `${item.progressPercent}%` }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
              <span>
                Lessons: <strong className="text-slate-900">{item.completedLessons}/{item.totalLessons}</strong>
              </span>
              <span>
                Exercises: <strong className="text-slate-900">{item.completedExercises}/{item.totalExercises}</strong>
              </span>
            </div>

            {quizPassed && !allCurriculumDone && !item.certificate && (
              <p className="mt-3 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 font-medium">
                Quiz passed! Finish remaining{' '}
                {!allLessonsDone
                  ? `lessons (${item.completedLessons}/${item.totalLessons})`
                  : `exercises (${item.completedExercises}/${item.totalExercises})`}{' '}
                to unlock certificate.
              </p>
            )}
          </div>
        </div>

        <div className="p-5 pt-0">
          {item.certificate ? (
            <div className="flex items-center gap-2">
              <a
                href={`${API_BASE_URL}/certificates/${item.certificate.certificate_code}/pdf`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold text-xs text-center transition-colors"
              >
                Download certificate
              </a>
              <Link
                to={`/verify/${item.certificate.certificate_code}?print=1`}
                className="p-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700"
                title="Print Certificate"
              >
                <Printer className="h-4 w-4" />
              </Link>
              <Link
                to={`/verify/${item.certificate.certificate_code}`}
                className="p-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-600"
                title="Verify Certificate"
              >
                <ExternalLink className="h-4 w-4" />
              </Link>
            </div>
          ) : allCurriculumDone && quizPassed ? (
            <button
              type="button"
              onClick={() => handleClaimCertificate(item.course_id)}
              disabled={claimingCourseId === item.course_id}
              className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm text-center transition-colors"
            >
              {claimingCourseId === item.course_id ? 'Issuing Certificate...' : 'Claim certificate'}
            </button>
          ) : allCurriculumDone && !quizPassed ? (
            <Link
              to={`/courses/${item.course_id}/quiz`}
              className="block w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm text-center transition-colors"
            >
              Take Final Quiz
            </Link>
          ) : (
            <Link
              to={resumeLessonId ? `/lessons/${resumeLessonId}` : `/courses/${item.course_id}`}
              className="block w-full py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold text-sm text-center transition-colors"
            >
              Continue
            </Link>
          )}
        </div>
      </div>
    );
  };

  const searchHeaderControl = (
    <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-64">
      <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-slate-400" />
      <input
        type="text"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Search courses and lessons"
        className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
      />
    </form>
  );

  return (
    <DashboardShell
      navItems={navItems}
      activeId={activeSection}
      onSelect={setActiveSection}
      title={`Welcome back, ${firstName}`}
      subtitle="Pick up where you left off."
      headerActions={searchHeaderControl}
    >
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-brand-600" />
        </div>
      ) : (
        <>
          {activeSection === 'overview' && (
            <div className="space-y-6">
              {/* 1. Hero Continue Learning Card */}
              {primaryCourse ? (
                <div className="bg-brand-50/45 border border-brand-200/70 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  <div className="flex-1 min-w-0 space-y-2.5">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-brand-100/80 text-brand-700 text-[10px] font-semibold">
                      Continue learning
                    </span>
                    <h2 className="text-lg font-extrabold text-slate-900 truncate">
                      {primaryCourse.course_title}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {primaryCourse.last_lesson_title
                        ? `Current lesson · ${primaryCourse.last_lesson_title}`
                        : `Lessons completed: ${primaryCourse.completedLessons}/${primaryCourse.totalLessons}`}
                    </p>
                    <div className="flex items-center gap-3 pt-1 max-w-md">
                      <div className="flex-1 bg-white/90 rounded-full h-2 overflow-hidden border border-brand-100">
                        <div
                          className="bg-brand-600 h-2 rounded-full transition-all duration-500"
                          style={{ width: `${primaryCourse.progressPercent}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-slate-800 whitespace-nowrap">
                        {primaryCourse.progressPercent}% complete
                      </span>
                    </div>
                  </div>

                  <Link
                    to={
                      primaryCourse.nextIncompleteLessonId || primaryCourse.last_lesson_id
                        ? `/lessons/${primaryCourse.nextIncompleteLessonId || primaryCourse.last_lesson_id}`
                        : `/courses/${primaryCourse.course_id}`
                    }
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition-colors shadow-xs shrink-0"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" /> Continue learning
                  </Link>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Start your first interactive track</h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Enroll free in HTML, CSS, or JavaScript to practice in the live sandbox and earn certificates.
                    </p>
                  </div>
                  <Link
                    to="/courses"
                    className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shrink-0"
                  >
                    Browse courses
                  </Link>
                </div>
              )}

              {/* 2. 4 Stat Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
                  <p className="text-sm text-slate-600 font-semibold">Enrolled courses</p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-1">{stats.enrolledCourses}</p>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
                  <p className="text-sm text-slate-600 font-semibold">Lessons completed</p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-1">{stats.lessonsCompleted}</p>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
                  <p className="text-sm text-slate-600 font-semibold">Exercises passed</p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-1">{stats.exercisesPassed}</p>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
                  <p className="text-sm text-slate-600 font-semibold">Quizzes passed</p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-1">{stats.quizzesPassed}</p>
                </div>
              </div>

              {/* 3. My Courses Grid */}
              <div>
                <div className="flex items-center justify-between mb-3.5">
                  <h2 className="text-lg font-extrabold text-slate-900">My courses</h2>
                  <Link to="/courses" className="text-sm font-bold text-brand-600 hover:underline">
                    Browse more &rarr;
                  </Link>
                </div>

                {filteredEnrolled.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
                    No matching enrolled courses.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {filteredEnrolled.slice(0, 6).map(renderCourseCard)}
                  </div>
                )}
              </div>

              {/* 4. Bottom 3-Column Row: Recent lessons / Quiz history / Certificates */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Recent Lessons */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
                  <h3 className="text-base font-extrabold text-slate-900 mb-3">Recent lessons</h3>
                  {recentLessons.length === 0 ? (
                    <p className="text-sm text-slate-500 py-4">Complete lessons to see your recent activity here.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {recentLessons.slice(0, 4).map((l) => (
                        <Link
                          key={l.id}
                          to={`/lessons/${l.id}`}
                          className="py-2.5 flex items-center justify-between gap-2 text-sm hover:text-brand-600 transition-colors"
                        >
                          <span className="font-semibold text-slate-800 truncate">{l.lesson_title}</span>
                          <span className="text-xs text-slate-600 shrink-0 truncate max-w-[110px]">
                            {l.course_title}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quiz History */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
                  <h3 className="text-base font-extrabold text-slate-900 mb-3">Quiz history</h3>
                  {quizHistory.length === 0 ? (
                    <p className="text-sm text-slate-500 py-4">No assessment attempts recorded yet.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {quizHistory.slice(0, 4).map((q) => (
                        <div key={q.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                          <span className="font-semibold text-slate-800 truncate">{q.quiz_title}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-bold text-slate-900">{Math.round(Number(q.score))}%</span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                q.passed
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-800'
                              }`}
                            >
                              {q.passed ? 'Passed' : 'Not passed'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Certificates */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
                  <h3 className="text-base font-extrabold text-slate-900 mb-3">Certificates</h3>
                  {certificates.length === 0 ? (
                    <p className="text-sm text-slate-600 leading-relaxed py-2">
                      Complete 100% of lessons, pass all exercises, and score &ge;{settings.default_quiz_pass_mark || 80}% on the final quiz to unlock certificates.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {certificates.slice(0, 3).map((cert) => (
                        <div
                          key={cert.certificate_code}
                          className="flex items-center justify-between gap-3 py-1.5"
                        >
                          <div className="min-w-0">
                            <Link
                              to={`/verify/${cert.certificate_code}`}
                              className="text-sm font-bold text-slate-900 hover:text-brand-600 truncate block"
                            >
                              {cert.course_title}
                            </Link>
                            <p className="text-xs text-slate-600 font-mono">
                              ID {cert.certificate_code}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Link
                              to={`/verify/${cert.certificate_code}?print=1`}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-bold text-slate-700"
                              title="Print Certificate"
                            >
                              <Printer className="h-3.5 w-3.5" /> Print
                            </Link>
                            <a
                              href={`${API_BASE_URL}/certificates/${cert.certificate_code}/pdf`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3.5 py-1.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-bold text-slate-800"
                            >
                              Download
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeSection === 'courses' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-900">
                  Enrolled courses ({filteredEnrolled.length})
                </h2>
                <Link to="/courses" className="text-xs font-semibold text-brand-600 hover:underline">
                  Explore catalog &rarr;
                </Link>
              </div>
              {filteredEnrolled.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">
                  You have not enrolled in any courses yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {filteredEnrolled.map(renderCourseCard)}
                </div>
              )}
            </div>
          )}

          {activeSection === 'quizzes' && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs">
              <h2 className="text-base font-extrabold text-slate-900 mb-4">Assessment History</h2>
              {quizHistory.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">No quiz attempts recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-600">
                    <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-4 font-semibold">Course &amp; Assessment</th>
                        <th className="py-2.5 px-4 font-semibold">Date</th>
                        <th className="py-2.5 px-4 font-semibold">Score</th>
                        <th className="py-2.5 px-4 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {quizHistory.map((q) => (
                        <tr key={q.id}>
                          <td className="py-3 px-4 font-semibold text-slate-900">
                            {q.course_title} · {q.quiz_title}
                          </td>
                          <td className="py-3 px-4">{new Date(q.started_at).toLocaleDateString()}</td>
                          <td className="py-3 px-4 font-mono font-bold text-slate-900">{q.score}%</td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                q.passed ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {q.passed ? 'Passed' : 'Not passed'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeSection === 'certificates' && (
            <div className="space-y-4">
              <h2 className="text-base font-extrabold text-slate-900">
                Earned Certificates ({certificates.length})
              </h2>
              {certificates.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
                  Complete 100% of lessons, pass all coding challenges, and score &ge;
                  {settings.default_quiz_pass_mark || 80}% on the final quiz to unlock verifiable certificates.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {certificates.map((cert) => (
                    <div
                      key={cert.certificate_code}
                      className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <Award className="h-7 w-7 text-brand-600" />
                          <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                            {cert.certificate_code}
                          </span>
                        </div>
                        <h3 className="font-bold text-slate-900 text-sm">{cert.course_title}</h3>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Issued {new Date(cert.issued_at).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-slate-100 gap-2">
                        <Link
                          to={`/verify/${cert.certificate_code}`}
                          className="text-xs font-semibold text-brand-600 hover:underline flex items-center gap-1"
                        >
                          Verify <ExternalLink className="h-3 w-3" />
                        </Link>
                        <div className="flex items-center gap-1.5">
                          <Link
                            to={`/verify/${cert.certificate_code}?print=1`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold"
                          >
                            <Printer className="h-3.5 w-3.5" /> Print
                          </Link>
                          <a
                            href={`${API_BASE_URL}/certificates/${cert.certificate_code}/pdf`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                          >
                            <Download className="h-3.5 w-3.5" /> PDF
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </DashboardShell>
  );
}
