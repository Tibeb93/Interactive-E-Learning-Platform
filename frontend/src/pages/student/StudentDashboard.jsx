import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Play, Award, CheckCircle2, Clock, BookOpen, ExternalLink, HelpCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { settings } = useSettings();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [claimingCourseId, setClaimingCourseId] = useState(null);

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

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-16">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  const enrolled = dashboard?.enrolledCourses || [];
  const certificates = dashboard?.certificates || [];
  const quizHistory = dashboard?.quizHistory || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 w-full space-y-10">
      {/* Welcome Banner */}
      <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-xs font-semibold text-brand-600 uppercase tracking-wider">Learner Dashboard</span>
          <h1 className="text-3xl font-extrabold text-slate-900 mt-1">
            Welcome back, {user?.name || 'Student'}
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Track your progress across interactive courses, assessments, and earned certificates.
          </p>
        </div>

        <Link
          to="/courses"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs shadow-sm transition-all"
        >
          <BookOpen className="h-4 w-4" /> Browse Catalog
        </Link>
      </div>

      {/* Enrolled Courses Section */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-brand-600" /> In-Progress Tracks ({enrolled.length})
        </h2>

        {enrolled.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <BookOpen className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <h3 className="font-bold text-slate-800 text-base">You haven't enrolled in any courses yet</h3>
            <p className="text-slate-500 text-xs mt-1">Browse our catalog to start hands-on browser practice.</p>
            <Link
              to="/courses"
              className="mt-4 inline-block px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold"
            >
              Explore Tracks
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {enrolled.map((item) => {
              const allLessonsDone = item.totalLessons > 0 && item.completedLessons >= item.totalLessons;
              const allExercisesDone = item.completedExercises >= item.totalExercises;
              const allCurriculumDone = allLessonsDone && allExercisesDone;
              const quizPassed = Boolean(item.quizAttempt?.passed);
              const resumeLessonId = item.nextIncompleteLessonId || item.last_lesson_id;

              return (
              <div
                key={item.enrollment_id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between"
              >
                <div>
                  <img src={item.thumbnail_url} alt={item.course_title} className="h-40 w-full object-cover" />
                  <div className="p-5">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {item.category_name}
                      </span>
                      <span className="text-xs font-semibold text-slate-900">{item.progressPercent}%</span>
                    </div>

                    <h3 className="font-bold text-slate-900 text-base line-clamp-1">{item.course_title}</h3>

                    {/* Progress Bar */}
                    <div className="w-full bg-slate-100 rounded-full h-2 mt-3 overflow-hidden">
                      <div
                        className="bg-brand-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${item.progressPercent}%` }}
                      ></div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span className={!allLessonsDone ? 'text-amber-700 font-semibold' : ''}>
                        Lessons: {item.completedLessons}/{item.totalLessons}
                      </span>
                      <span className={!allExercisesDone ? 'text-amber-700 font-semibold' : ''}>
                        Exercises: {item.completedExercises}/{item.totalExercises}
                      </span>
                      <span>Quiz: {item.quizAttempt ? (quizPassed ? '✅ Passed' : '❌ Failed') : 'Pending'}</span>
                    </div>

                    {quizPassed && !allCurriculumDone && !item.certificate && (
                      <p className="mt-2.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 font-medium">
                        Quiz passed! Finish remaining {!allLessonsDone ? `lessons (${item.completedLessons}/${item.totalLessons})` : `exercises (${item.completedExercises}/${item.totalExercises})`} to unlock certificate.
                      </p>
                    )}
                  </div>
                </div>

                <div className="p-5 pt-0 border-t border-slate-100 mt-2 flex flex-col gap-2">
                  {/* Action Button: View Certificate, Claim Certificate, Take Quiz, or Resume Incomplete Lesson */}
                  {item.certificate ? (
                    <Link
                      to={`/verify/${item.certificate.certificate_code}`}
                      className="w-full py-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold rounded-xl text-xs text-center flex items-center justify-center gap-1.5 transition-colors border border-emerald-200"
                    >
                      <Award className="h-4 w-4" /> View Certificate
                    </Link>
                  ) : allCurriculumDone && quizPassed ? (
                    <button
                      type="button"
                      onClick={() => handleClaimCertificate(item.course_id)}
                      disabled={claimingCourseId === item.course_id}
                      className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-xs text-center flex items-center justify-center gap-1.5 shadow-sm transition-all"
                    >
                      <Award className="h-4 w-4" />
                      {claimingCourseId === item.course_id ? 'Issuing Certificate...' : 'Claim Certificate'}
                    </button>
                  ) : allCurriculumDone && !quizPassed ? (
                    <Link
                      to={`/courses/${item.course_id}/quiz`}
                      className="w-full py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs text-center flex items-center justify-center gap-1.5 shadow-sm transition-all"
                    >
                      <HelpCircle className="h-4 w-4" /> Take Final Quiz
                    </Link>
                  ) : (
                    <Link
                      to={resumeLessonId ? `/lessons/${resumeLessonId}` : `/courses/${item.course_id}`}
                      className="w-full py-2 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-xs text-center flex items-center justify-center gap-1.5 shadow-sm transition-all"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />{' '}
                      {item.nextIncompleteLessonId ? 'Finish Remaining Lesson' : 'Continue Learning'}
                    </Link>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Earned Certificates Shelf */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Award className="h-5 w-5 text-amber-500" /> Earned Certificates ({certificates.length})
        </h2>

        {certificates.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
            Complete 100% of course lessons, pass all coding challenges, and score &ge;{settings.default_quiz_pass_mark || 80}% on the final assessment to earn verifiable certificates.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {certificates.map((cert) => (
              <div
                key={cert.certificate_code}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <Award className="h-8 w-8 text-amber-500" />
                    <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                      {cert.certificate_code}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-base">{cert.course_title}</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Issued on: {new Date(cert.issued_at).toLocaleDateString()}
                  </p>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <Link
                    to={`/verify/${cert.certificate_code}`}
                    className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
                  >
                    View & Verify <ExternalLink className="h-3 w-3" />
                  </Link>

                  <a
                    href={`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'}/certificates/${cert.certificate_code}/pdf`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors"
                  >
                    Download PDF
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quiz Attempts History */}
      {quizHistory.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Assessment History</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Course / Exam</th>
                  <th className="py-2.5 px-4 font-semibold">Date</th>
                  <th className="py-2.5 px-4 font-semibold">Score</th>
                  <th className="py-2.5 px-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {quizHistory.map((q) => (
                  <tr key={q.id}>
                    <td className="py-3 px-4 font-medium text-slate-900">{q.course_title} - {q.quiz_title}</td>
                    <td className="py-3 px-4">{new Date(q.started_at).toLocaleDateString()}</td>
                    <td className="py-3 px-4 font-mono font-bold">{q.score}%</td>
                    <td className="py-3 px-4">
                      {q.passed ? (
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded font-semibold">Passed</span>
                      ) : (
                        <span className="px-2 py-0.5 bg-red-50 text-red-700 rounded font-semibold">Not Passed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
