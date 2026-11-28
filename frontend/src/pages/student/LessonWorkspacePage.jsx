import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Play,
  RotateCcw,
  Send,
  CheckCircle2,
  BookOpen,
  ChevronRight,
  Terminal,
  Check,
  ArrowRight,
  ArrowLeft,
  Sun,
  Moon
} from 'lucide-react';
import MonacoCodeEditor from '../../components/editor/MonacoCodeEditor';
import SandboxedIframe from '../../components/editor/SandboxedIframe';
import ConsoleDrawer from '../../components/editor/ConsoleDrawer';
import TestResultsDrawer from '../../components/editor/TestResultsDrawer';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

export default function LessonWorkspacePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);

  // Active Code Tab (html, css, js)
  const [activeTab, setActiveTab] = useState('html');
  const [editorTheme, setEditorTheme] = useState('vs-dark'); // 'vs-dark' | 'light'

  // Working Code State
  const [code, setCode] = useState({ html: '', css: '', js: '' });
  // Rendered Code State (updated on Run)
  const [renderedCode, setRenderedCode] = useState({ html: '', css: '', js: '' });

  // Console Logs
  const [logs, setLogs] = useState([]);
  const [showConsole, setShowConsole] = useState(true);

  // Test Results
  const [testResults, setTestResults] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [completing, setCompleting] = useState(false);

  useEffect(() => {
    async function loadLesson() {
      setLoading(true);
      setTestResults(null);
      setLogs([]);

      try {
        const res = await api.get(`/lessons/${id}`);
        if (res.data.success) {
          const l = res.data.data.lesson;
          setLesson(l);

          let initialCode = { html: '', css: '', js: '' };
          if (l.exercise && l.exercise.starter_code) {
            initialCode = typeof l.exercise.starter_code === 'string'
              ? JSON.parse(l.exercise.starter_code)
              : l.exercise.starter_code;
          } else if (l.starter_code) {
            initialCode = typeof l.starter_code === 'string'
              ? JSON.parse(l.starter_code)
              : l.starter_code;
          }

          setCode(initialCode);
          setRenderedCode(initialCode);
        }
      } catch (err) {
        console.error('Failed to load lesson', err);
      } finally {
        setLoading(false);
      }
    }
    loadLesson();
  }, [id]);

  const handleRun = () => {
    setRenderedCode({ ...code });
  };

  const handleReset = () => {
    if (!lesson) return;
    let initialCode = { html: '', css: '', js: '' };
    if (lesson.exercise && lesson.exercise.starter_code) {
      initialCode = typeof lesson.exercise.starter_code === 'string'
        ? JSON.parse(lesson.exercise.starter_code)
        : lesson.exercise.starter_code;
    } else if (lesson.starter_code) {
      initialCode = typeof lesson.starter_code === 'string'
        ? JSON.parse(lesson.starter_code)
        : lesson.starter_code;
    }
    setCode(initialCode);
    setRenderedCode(initialCode);
    setTestResults(null);
  };

  const handleSubmitExercise = async () => {
    if (!lesson?.exercise) return;
    setSubmitting(true);
    setTestResults(null);

    try {
      const res = await api.post(`/exercises/${lesson.exercise.id}/submit`, { code });
      if (res.data.success) {
        setTestResults(res.data.data);
        if (res.data.data.passed) {
          setLesson((prev) => ({ ...prev, is_completed: true }));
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
    setCompleting(true);
    try {
      const res = await api.post(`/lessons/${id}/complete`);
      if (res.data.success) {
        setLesson((prev) => ({ ...prev, is_completed: true }));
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
    setCode((prev) => ({ ...prev, [activeTab]: newVal }));
  };

  const handleLog = (logObj) => {
    setLogs((prev) => [...prev, logObj]);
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

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-4rem)] overflow-hidden bg-slate-100">
      {/* Top Workspace Header */}
      <div className="h-12 bg-white border-b border-slate-200 px-4 flex items-center justify-between shrink-0 shadow-sm z-10">
        <div className="flex items-center gap-2 overflow-hidden">
          <Link to={`/courses/${lesson.course_id}`} className="text-xs font-semibold text-slate-500 hover:text-brand-600 truncate">
            {lesson.course_title}
          </Link>
          <ChevronRight className="h-3 w-3 text-slate-300 shrink-0" />
          <span className="text-xs font-semibold text-slate-800 truncate">{lesson.title}</span>
        </div>

        <div className="flex items-center gap-2">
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

      {/* Main Split Grid */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left Panel: Syllabus & Lesson Reader */}
        <div className="w-full lg:w-5/12 bg-white border-r border-slate-200 flex flex-col h-full overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <div>
              <span className="text-[11px] uppercase tracking-wider font-bold text-brand-600">{lesson.module_title}</span>
              <h1 className="text-2xl font-extrabold text-slate-900 mt-1">{lesson.title}</h1>
            </div>

            {/* Markdown / Lesson Text Content */}
            <div className="prose prose-slate max-w-none text-sm leading-relaxed whitespace-pre-wrap font-sans">
              {lesson.content}
            </div>

            {/* Exercise Instructions Card if applicable */}
            {lesson.exercise && (
              <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 mt-6">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-100 px-2 py-0.5 rounded">
                  Coding Challenge
                </span>
                <div className="mt-2 text-xs text-amber-900 leading-relaxed whitespace-pre-wrap">
                  {lesson.exercise.instructions}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Editor + Live Preview + Terminal */}
        <div className="flex-1 flex flex-col h-full overflow-hidden bg-slate-900">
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

          {/* Editor and Iframe Preview Split */}
          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 overflow-hidden">
            {/* Monaco Code Editor */}
            <div className="h-full border-r border-slate-800 overflow-hidden">
              <MonacoCodeEditor
                language={activeTab}
                value={code[activeTab] || ''}
                onChange={handleCodeChange}
                theme={editorTheme}
              />
            </div>

            {/* Sandboxed Iframe Preview */}
            <div className="h-full flex flex-col bg-white overflow-hidden">
              <div className="h-6 bg-slate-100 border-b border-slate-200 px-3 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                <span>Sandboxed Output Preview</span>
                <span className="text-[10px] text-emerald-600 font-semibold">sandbox="allow-scripts"</span>
              </div>
              <div className="flex-1 overflow-hidden">
                <SandboxedIframe code={renderedCode} onLog={handleLog} />
              </div>
            </div>
          </div>

          {/* Test Results Banner (If Evaluated) */}
          {testResults && (
            <TestResultsDrawer results={testResults} onClose={() => setTestResults(null)} />
          )}

          {/* Terminal Console Output Drawer */}
          {showConsole && (
            <ConsoleDrawer logs={logs} onClear={() => setLogs([])} />
          )}
        </div>
      </div>
    </div>
  );
}
