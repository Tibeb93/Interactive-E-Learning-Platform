import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Play,
  RotateCcw,
  Send,
  CheckCircle2,
  BookOpen,
  ChevronRight,
  Check,
  ArrowRight,
  ArrowLeft,
  Sun,
  Moon,
  PanelLeft,
  X,
  Code2,
  HelpCircle,
  Columns2,
  Maximize2,
  Paperclip,
  Flag,
  ExternalLink
} from 'lucide-react';
import MonacoCodeEditor from '../../components/editor/MonacoCodeEditor';
import SandboxedIframe from '../../components/editor/SandboxedIframe';
import ConsoleDrawer from '../../components/editor/ConsoleDrawer';
import TestResultsDrawer from '../../components/editor/TestResultsDrawer';
import MarkdownRenderer from '../../components/common/MarkdownRenderer';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

const EMPTY_CODE = { html: '', css: '', js: '' };

function parseStarterCode(targetLesson) {
  const rawStarter = targetLesson?.exercise?.starter_code || targetLesson?.starter_code;
  if (!rawStarter) return { ...EMPTY_CODE };

  try {
    const parsed = typeof rawStarter === 'string' ? JSON.parse(rawStarter) : rawStarter;
    if (parsed && typeof parsed === 'object') {
      return {
        html: typeof parsed.html === 'string' ? parsed.html : '',
        css: typeof parsed.css === 'string' ? parsed.css : '',
        js: typeof parsed.js === 'string' ? parsed.js : ''
      };
    }
  } catch {
    // Fall back safely if starter_code is malformed JSON
  }
  return { ...EMPTY_CODE };
}

export default function LessonWorkspacePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showSidebar, setShowSidebar] = useState(false);

  // Active Code Tab (html, css, js)
  const [activeTab, setActiveTab] = useState('html');
  const [editorTheme, setEditorTheme] = useState('vs-dark'); // 'vs-dark' | 'light'

  // Working Code State
  const [code, setCode] = useState({ html: '', css: '', js: '' });
  // Rendered Code State (updated on Run)
  const [renderedCode, setRenderedCode] = useState({ html: '', css: '', js: '' });

  // Console Logs & Editor Layout
  const [logs, setLogs] = useState([]);
  const [showConsole, setShowConsole] = useState(false);
  const [viewMode, setViewMode] = useState('split');

  // Test Results
  const [testResults, setTestResults] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [completing, setCompleting] = useState(false);

  // Report Content Modal/Inline State
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reporting, setReporting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadLesson() {
      setLoading(true);
      setLesson(null);
      setTestResults(null);
      setLogs([]);
      setShowConsole(false);

      try {
        const res = await api.get(`/lessons/${id}`);
        if (cancelled) return;

        if (res.data.success) {
          const l = res.data.data.lesson;
          setLesson(l);

          const initialCode = parseStarterCode(l);
          setCode(initialCode);
          setRenderedCode(initialCode);

          // Automatically focus relevant code tab for CSS/JS challenges
          if (l.exercise?.check_type === 'css_rule') {
            setActiveTab('css');
          } else if (l.exercise?.check_type === 'js_test') {
            setActiveTab('js');
          } else {
            setActiveTab('html');
          }
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to load lesson', err);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadLesson();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleRun = () => {
    setLogs([]);
    setShowConsole(false);
    setRenderedCode({ ...code });
  };

  const handleReset = () => {
    if (!lesson) return;
    const initialCode = parseStarterCode(lesson);
    setCode(initialCode);
    setRenderedCode(initialCode);
    setLogs([]);
    setShowConsole(false);
    setTestResults(null);
  };

  const handleSubmitExercise = async () => {
    if (!lesson?.exercise) return;
    if (!isAuthenticated) {
      toast.info('Please log in to submit exercises and save your progress.');
      navigate('/login');
      return;
    }
    setSubmitting(true);
    setTestResults(null);

    try {
      const res = await api.post(`/exercises/${lesson.exercise.id}/submit`, {
        code,
        logs: logs.map((entry) => entry.text)
      });
      if (res.data.success) {
        setTestResults(res.data.data);
        if (res.data.data.passed) {
          setLesson((prev) => ({
            ...prev,
            is_completed: true,
            exercise: prev.exercise ? { ...prev.exercise, user_passed: 1 } : prev.exercise,
            curriculum: prev.curriculum?.map((mod) => ({
              ...mod,
              lessons: mod.lessons?.map((item) =>
                item.id === Number(id) ? { ...item, is_completed: 1 } : item
              )
            }))
          }));
          toast.success('Awesome work! All automated exercise checks passed!');
        } else {
          toast.error('Some tests did not pass. Check the feedback panel below.');
        }
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.error || 'Exercise submission failed.');
      setTestResults({
        passed: false,
        feedback: [err.response?.data?.error || 'Exercise submission failed.']
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleComplete = async () => {
    if (!isAuthenticated) {
      toast.info('Please log in to mark lessons as completed.');
      navigate('/login');
      return;
    }
    setCompleting(true);
    try {
      const res = await api.post(`/lessons/${id}/complete`);
      if (res.data.success) {
        setLesson((prev) => ({
          ...prev,
          is_completed: true,
          curriculum: prev.curriculum?.map((mod) => ({
            ...mod,
            lessons: mod.lessons?.map((item) =>
              item.id === Number(id) ? { ...item, is_completed: 1 } : item
            )
          }))
        }));
        toast.success('Lesson marked complete! Your progress has been updated.');
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to mark lesson complete.');
    } finally {
      setCompleting(false);
    }
  };

  const handleCodeChange = (newVal) => {
    const safeVal = typeof newVal === 'string' ? newVal : '';
    setCode((prev) => ({ ...prev, [activeTab]: safeVal }));
  };

  const handleLog = useCallback((logObj) => {
    setLogs((prev) => [...prev, logObj]);
    setShowConsole(true);
  }, []);

  const handleNavigateWithAutoComplete = async (targetPath) => {
    if (isAuthenticated && lesson && !lesson.is_completed && !lesson.exercise) {
      try {
        await api.post(`/lessons/${id}/complete`);
      } catch (err) {
        console.error('Auto-complete on navigation failed', err);
      }
    }
    navigate(targetPath);
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!reportReason.trim()) return;
    setReporting(true);
    try {
      const res = await api.post(`/lessons/${id}/report`, { reason: reportReason.trim() });
      if (res.data.success) {
        toast.success('Thank you! Issue reported for admin review.');
        setReportReason('');
        setShowReportForm(false);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not submit report.');
    } finally {
      setReporting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-16">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800">Lesson not found</h2>
        <Link to="/courses" className="text-brand-600 font-semibold mt-4 inline-block">Return to courses</Link>
      </div>
    );
  }

  const flatLessons = lesson.curriculum?.flatMap((mod) => mod.lessons || []) || [];
  const completedLessonsCount = flatLessons.filter((item) => Number(item.is_completed) > 0).length;

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] lg:h-[calc(100vh-4rem)] flex flex-col lg:overflow-hidden bg-slate-100 relative">
      {/* Top Workspace Header */}
      <div className="h-12 bg-white border-b border-slate-200 px-4 flex items-center justify-between shrink-0 shadow-sm z-10">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <button
            onClick={() => setShowSidebar((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors shrink-0 ${
              showSidebar
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
            title="Toggle Course Syllabus Sidebar"
          >
            <PanelLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Syllabus</span>
            {flatLessons.length > 0 && (
              <span className="text-[10px] opacity-75">
                ({completedLessonsCount}/{flatLessons.length})
              </span>
            )}
          </button>

          <Link to={`/courses/${lesson.course_id}`} className="text-xs font-semibold text-slate-500 hover:text-brand-600 truncate">
            {lesson.course_title}
          </Link>
          <ChevronRight className="h-3 w-3 text-slate-300 shrink-0" />
          <span className="text-xs font-semibold text-slate-800 truncate">{lesson.title}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {lesson.is_completed ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Completed
            </span>
          ) : (
            <button
              onClick={handleComplete}
              disabled={completing}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
            >
              <Check className="h-3.5 w-3.5" /> Mark Completed
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Syllabus Drawer */}
      {showSidebar && (
        <div className="absolute top-12 left-0 bottom-0 w-72 bg-white border-r border-slate-200 shadow-2xl z-30 flex flex-col">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-brand-600" /> Course Modules
            </span>
            <button
              onClick={() => setShowSidebar(false)}
              className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            {lesson.curriculum?.map((mod, mIdx) => (
              <div key={mod.id}>
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider px-2 mb-1.5">
                  {mIdx + 1}. {mod.title.replace(/^Module \d+:\s*/i, '')}
                </div>
                <div className="space-y-1">
                  {mod.lessons?.map((item) => {
                    const isCurrent = item.id === Number(id);
                    const done = Number(item.is_completed) > 0;
                    return (
                      <Link
                        key={item.id}
                        to={`/lessons/${item.id}`}
                        onClick={() => setShowSidebar(false)}
                        className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs transition-colors ${
                          isCurrent
                            ? 'bg-brand-50 text-brand-700 font-bold border border-brand-200'
                            : 'text-slate-700 hover:bg-slate-100 font-medium'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {done ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                          ) : item.has_exercise > 0 ? (
                            <Code2 className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                          ) : (
                            <BookOpen className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          )}
                          <span className="truncate">{item.title}</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}

            {lesson.hasQuiz && (
              <div className="pt-3 border-t border-slate-100">
                <Link
                  to={`/courses/${lesson.course_id}/quiz`}
                  className="flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
                >
                  <HelpCircle className="h-3.5 w-3.5 text-amber-400" /> Take Certification Quiz
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Split Grid */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
        {/* Left Panel: Lesson Reader & Navigation */}
        <div className="lg:col-span-5 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col h-full min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <div>
              <span className="text-[11px] uppercase tracking-wider font-bold text-brand-600">{lesson.module_title}</span>
              <h1 className="text-2xl font-extrabold text-slate-900 mt-1">{lesson.title}</h1>
            </div>

            {/* Formatted Markdown Lesson Content */}
            <MarkdownRenderer content={lesson.content} />

            {/* Exercise Instructions Card if applicable */}
            {lesson.exercise && (
              <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 mt-6">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-100 px-2 py-0.5 rounded">
                    Coding Challenge
                  </span>
                  {Number(lesson.exercise.user_passed) > 0 && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                      <CheckCircle2 className="h-3 w-3" /> Passed
                    </span>
                  )}
                </div>
                <MarkdownRenderer content={lesson.exercise.instructions} compact />
              </div>
            )}

            {/* Attached Lesson Reference Materials */}
            {lesson.materials?.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <Paperclip className="h-3.5 w-3.5 text-brand-600" /> Lesson Materials
                </div>
                <div className="space-y-1.5">
                  {lesson.materials.map((mat) => (
                    <a
                      key={mat.id}
                      href={mat.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-brand-300 text-xs font-semibold text-slate-700 hover:text-brand-700 transition-colors"
                    >
                      <span className="truncate">{mat.title}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Report Content Issue */}
            <div className="pt-2 border-t border-slate-100">
              {!showReportForm ? (
                <button
                  type="button"
                  onClick={() => setShowReportForm(true)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <Flag className="h-3 w-3" /> Report broken code or typo
                </button>
              ) : (
                <form onSubmit={handleReportSubmit} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <label className="block text-[11px] font-bold text-slate-700">Describe the lesson issue</label>
                  <input
                    type="text"
                    required
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="e.g. broken code example or outdated explanation"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowReportForm(false)}
                      className="px-2.5 py-1 text-[11px] font-semibold text-slate-500"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={reporting}
                      className="px-3 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-semibold"
                    >
                      {reporting ? 'Sending...' : 'Submit Report'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Bottom Prev / Next / Quiz Navigation */}
          <div className="h-14 border-t border-slate-200 bg-slate-50 px-5 flex items-center justify-between shrink-0">
            {lesson.prevLessonId ? (
              <Link
                to={`/lessons/${lesson.prevLessonId}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Previous
              </Link>
            ) : (
              <Link
                to={`/courses/${lesson.course_id}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Syllabus
              </Link>
            )}

            {lesson.nextLessonId ? (
              <button
                type="button"
                onClick={() => handleNavigateWithAutoComplete(`/lessons/${lesson.nextLessonId}`)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
              >
                Next Lesson <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : lesson.hasQuiz ? (
              <button
                type="button"
                onClick={() => handleNavigateWithAutoComplete(`/courses/${lesson.course_id}/quiz`)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition-colors"
              >
                <HelpCircle className="h-3.5 w-3.5" /> Start Final Quiz
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNavigateWithAutoComplete('/dashboard')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
              >
                Dashboard <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Right Panel: Editor + Live Preview + Terminal */}
        <div className="lg:col-span-7 flex flex-col min-h-[540px] lg:min-h-0 h-full overflow-hidden bg-slate-900">
          {/* Action Toolbar */}
          <div className="h-11 bg-slate-900 border-b border-slate-800 px-3 flex items-center justify-between shrink-0">
            {/* Language Tabs */}
            <div className="flex items-center gap-1">
              {[
                { id: 'html', label: 'HTML', ext: 'index.html' },
                { id: 'css', label: 'CSS', ext: 'styles.css' },
                { id: 'js', label: 'JS', ext: 'script.js' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                    activeTab === tab.id
                      ? 'bg-slate-800 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Control Buttons */}
            <div className="flex items-center gap-2">
              {/* Layout View Toggle: 50/50 Split vs Full Code Editor */}
              <div className="hidden md:flex items-center bg-slate-800/80 rounded-lg p-0.5 border border-slate-700/70">
                <button
                  onClick={() => setViewMode('split')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                    viewMode === 'split'
                      ? 'bg-slate-700 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title="Half Split (Code + Preview)"
                >
                  <Columns2 className="h-3 w-3" />
                  <span>Half</span>
                </button>
                <button
                  onClick={() => setViewMode('editor')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                    viewMode === 'editor'
                      ? 'bg-slate-700 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title="Full Code Editor"
                >
                  <Maximize2 className="h-3 w-3" />
                  <span>Full</span>
                </button>
              </div>

              {/* Editor Theme Switcher */}
              <button
                onClick={() => setEditorTheme((prev) => (prev === 'vs-dark' ? 'light' : 'vs-dark'))}
                className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
                title={`Switch to ${editorTheme === 'vs-dark' ? 'Light' : 'Dark'} Editor Theme`}
              >
                {editorTheme === 'vs-dark' ? (
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-slate-300" />
                )}
              </button>

              <button
                onClick={handleRun}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg text-xs shadow transition-all active:scale-95"
                title="Run Code in Isolated Sandbox"
              >
                <Play className="h-3 w-3 fill-current" /> Run Code
              </button>

              <button
                onClick={handleReset}
                className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
                title="Reset to Starter Code"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              {lesson.exercise && (
                <button
                  onClick={handleSubmitExercise}
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-lg text-xs shadow transition-all"
                >
                  <Send className="h-3 w-3" /> {submitting ? 'Checking...' : 'Submit Exercise'}
                </button>
              )}
            </div>
          </div>

          {/* Editor and Iframe Preview Split / Full */}
          <div
            className={`flex-1 min-h-0 grid overflow-hidden ${
              viewMode === 'split'
                ? 'grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)]'
                : 'grid-cols-1 grid-rows-[minmax(0,1fr)]'
            }`}
          >
            {/* Monaco Code Editor */}
            <div
              className={`h-full min-h-0 min-w-0 overflow-hidden ${
                viewMode === 'split' ? 'border-b md:border-b-0 md:border-r border-slate-800' : ''
              }`}
            >
              <MonacoCodeEditor
                language={activeTab}
                value={code[activeTab] || ''}
                onChange={handleCodeChange}
                theme={editorTheme}
              />
            </div>

            {/* Sandboxed Iframe Preview */}
            <div
              className={
                viewMode === 'editor'
                  ? 'hidden'
                  : 'h-full min-h-0 min-w-0 flex flex-col bg-white overflow-hidden'
              }
            >
              <div className="h-6 shrink-0 bg-slate-100 border-b border-slate-200 px-3 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                <span>Sandboxed Output Preview</span>
                <span className="text-[10px] text-emerald-600 font-semibold">sandbox="allow-scripts"</span>
              </div>
              <div className="flex-1 min-h-0 overflow-hidden">
                <SandboxedIframe code={renderedCode} onLog={handleLog} />
              </div>
            </div>
          </div>

          {/* Test Results Banner (If Evaluated) */}
          {testResults && (
            <div className="shrink-0 max-h-44 overflow-y-auto">
              <TestResultsDrawer results={testResults} onClose={() => setTestResults(null)} />
            </div>
          )}

          {/* Terminal Console Output Drawer (Collapsible bottom bar so editor stretches to bottom) */}
          <ConsoleDrawer
            logs={logs}
            onClear={() => setLogs([])}
            isOpen={showConsole}
            onToggle={() => setShowConsole((prev) => !prev)}
          />
        </div>
      </div>
    </div>
  );
}
