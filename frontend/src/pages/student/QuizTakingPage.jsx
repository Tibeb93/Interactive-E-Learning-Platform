import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Clock, CheckCircle2, XCircle, Award, ArrowRight, ArrowLeft } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

export default function QuizTakingPage() {
  const { id } = useParams(); // courseId
  const navigate = useNavigate();
  const { toast } = useToast();

  const [quiz, setQuiz] = useState(null);
  const [courseProgress, setCourseProgress] = useState(null);
  const [passedAttempt, setPassedAttempt] = useState(null);
  const [claimError, setClaimError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(900); // 15 mins

  useEffect(() => {
    async function loadQuiz() {
      try {
        const res = await api.get(`/quizzes/course/${id}`);
        if (res.data.success) {
          setQuiz(res.data.data.quiz);
          setCourseProgress(res.data.data.progress || null);
          setPassedAttempt(res.data.data.passedAttempt || null);
          setTimeLeft(res.data.data.quiz.time_limit_minutes * 60);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadQuiz();
  }, [id]);

  // Countdown timer
  useEffect(() => {
    if (result || timeLeft <= 0) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [result, timeLeft]);

  const handleSelectOption = (questionId, optionId) => {
    if (result) return;
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const handleSubmit = async () => {
    if (!quiz || submitting) return;
    setSubmitting(true);

    try {
      const res = await api.post(`/quizzes/${quiz.id}/submit`, {
        answers: selectedAnswers
      });
      if (res.data.success) {
        setResult(res.data.data);
        if (res.data.data.passed) {
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 }
          });
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaimCertificate = async () => {
    setClaimError('');
    try {
      const res = await api.post(`/certificates/courses/${id}`);
      if (res.data.success) {
        toast.success('Certificate unlocked and verified!');
        const code = res.data.data.certificateCode || res.data.data.certificate.certificate_code;
        navigate(`/verify/${code}`);
      }
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to claim certificate';
      setClaimError(msg);
      toast.error(msg);
    }
  };

  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins}:${s < 10 ? '0' : ''}${s}`;
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-16">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800">Quiz not found</h2>
        <Link to="/courses" className="text-brand-600 font-semibold mt-4 inline-block">Return to courses</Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 w-full">
      {/* Quiz Top Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-brand-600">Certification Assessment</span>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">{quiz.title}</h1>
          <p className="text-xs text-slate-500 mt-1">Passing requirement: {quiz.pass_mark}% or higher</p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center px-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-slate-700 font-mono text-sm font-semibold">
          <Clock className="h-4 w-4 text-amber-500" />
          <span>{formatTime(timeLeft)}</span>
        </div>
      </div>

      {/* Already Passed Notice / Missing Requirements Banner */}
      {!result && passedAttempt && (
        <div className="p-5 rounded-3xl border border-emerald-200 bg-emerald-50 text-emerald-900 shadow-sm mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <h3 className="font-bold text-sm">You already passed this assessment ({passedAttempt.score}%)</h3>
            </div>
            {courseProgress && (courseProgress.completedLessons < courseProgress.totalLessons || courseProgress.completedExercises < courseProgress.totalExercises) ? (
              <p className="text-xs text-amber-800 mt-1">
                Remaining to unlock certificate: Lessons {courseProgress.completedLessons}/{courseProgress.totalLessons}, Exercises {courseProgress.completedExercises}/{courseProgress.totalExercises}.
              </p>
            ) : (
              <p className="text-xs text-emerald-700 mt-1">All course requirements are complete! Claim your certificate now.</p>
            )}
          </div>

          {courseProgress?.nextIncompleteLessonId ? (
            <Link
              to={`/lessons/${courseProgress.nextIncompleteLessonId}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs shadow-sm shrink-0"
            >
              Finish Missing Lesson <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <button
              onClick={handleClaimCertificate}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-xs shadow-sm shrink-0"
            >
              <Award className="h-4 w-4" /> Claim Certificate
            </button>
          )}
        </div>
      )}

      {/* Result Card if Submitted */}
      {result && (
        <div className={`p-6 rounded-3xl border shadow-sm mb-8 ${result.passed ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-red-50 border-red-200 text-red-900'}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {result.passed ? (
                <CheckCircle2 className="h-8 w-8 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="h-8 w-8 text-red-600 shrink-0" />
              )}
              <div>
                <h3 className="font-bold text-lg">
                  {result.passed ? 'Assessment Passed!' : 'Assessment Not Passed'}
                </h3>
                <p className="text-xs opacity-80">
                  Your Score: <span className="font-bold text-sm">{result.score}%</span> (Pass mark: {result.passMark}%)
                </p>
              </div>
            </div>

            {result.passed && (
              <button
                onClick={handleClaimCertificate}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-sm shadow transition-all shrink-0"
              >
                <Award className="h-4 w-4" /> Claim Certificate
              </button>
            )}
          </div>

          {claimError && (
            <div className="mt-4 pt-3 border-t border-emerald-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <span className="text-amber-900 font-semibold">{claimError}</span>
              {courseProgress?.nextIncompleteLessonId ? (
                <Link
                  to={`/lessons/${courseProgress.nextIncompleteLessonId}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg shrink-0"
                >
                  Go to Incomplete Lesson <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <Link
                  to={`/courses/${id}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white border border-slate-300 text-slate-800 font-semibold rounded-lg shrink-0"
                >
                  View Course Syllabus <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          )}
        </div>
      )}

      {/* Questions List */}
      <div className="space-y-6">
        {quiz.questions?.map((q, idx) => (
          <div key={q.id} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-start gap-3 mb-4">
              <span className="h-6 w-6 rounded-full bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <h3 className="text-base font-semibold text-slate-900 leading-snug">{q.prompt}</h3>
            </div>

            {/* Options */}
            <div className="space-y-2.5 pl-9">
              {q.options?.map((opt) => {
                const isSelected = selectedAnswers[q.id] === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => handleSelectOption(q.id, opt.id)}
                    className={`w-full text-left p-3.5 rounded-2xl border text-sm font-medium transition-all flex items-center justify-between ${
                      isSelected
                        ? 'border-brand-600 bg-brand-50/60 text-brand-900 shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span className={`h-4 w-4 rounded-full border flex items-center justify-center ${isSelected ? 'border-brand-600 bg-brand-600' : 'border-slate-300'}`}>
                      {isSelected && <span className="h-1.5 w-1.5 bg-white rounded-full"></span>}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Submit Button */}
      {!result && (
        <div className="mt-8 flex justify-end">
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="inline-flex items-center gap-2 px-8 py-3.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-2xl shadow-sm hover:shadow transition-all text-sm"
          >
            {submitting ? 'Submitting Answers...' : 'Submit Assessment'} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
