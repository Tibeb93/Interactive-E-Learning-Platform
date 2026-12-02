import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  BookOpen,
  Users,
  Code2,
  Plus,
  Trash2,
  Save,
  Eye,
  CheckCircle2,
  Layers,
  FileText,
  HelpCircle,
  ExternalLink
} from 'lucide-react';
import MarkdownRenderer from '../../components/common/MarkdownRenderer';
import ExerciseRuleBuilder from './ExerciseRuleBuilder';
import QuizManager from './QuizManager';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

export default function InstructorDashboard() {
  const { toast } = useToast();

  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const [courseDetail, setCourseDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);

  // Workbench tabs: 'curriculum' | 'exercise' | 'quiz'
  const [activeTab, setActiveTab] = useState('curriculum');

  // New Course Modal Form
  const [showNewCourse, setShowNewCourse] = useState(false);
  const [newCourse, setNewCourse] = useState({
    title: '',
    category_id: 1,
    level: 'beginner',
    duration_minutes: 90,
    description: '',
    status: 'draft'
  });

  // Module & Lesson authoring state
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [targetModuleId, setTargetModuleId] = useState('');
  const [selectedLessonId, setSelectedLessonId] = useState('');
  const [lessonForm, setLessonForm] = useState({
    title: '',
    content: '# Lesson Title\n\nExplain the concept clearly here.',
    starter_code: { html: '<h1>Hello!</h1>', css: '', js: '' }
  });
  const [starterTab, setStarterTab] = useState('html');
  const [showPreview, setShowPreview] = useState(true);

  const loadCourses = async (selectId = null) => {
    setLoading(true);
    try {
      const res = await api.get('/instructor/courses');
      if (res.data.success) {
        const list = res.data.data.courses;
        setCourses(list);
        setCategories(res.data.data.categories);
        if (res.data.data.categories.length > 0 && !newCourse.category_id) {
          setNewCourse((prev) => ({ ...prev, category_id: res.data.data.categories[0].id }));
        }
        const idToSelect = selectId || selectedCourseId || (list.length > 0 ? list[0].id : null);
        if (idToSelect) {
          setSelectedCourseId(idToSelect);
          await loadCourseDetail(idToSelect);
        }
      }
    } catch (err) {
      toast.error('Failed to load instructor courses');
    } finally {
      setLoading(false);
    }
  };

  const loadCourseDetail = async (courseId) => {
    if (!courseId) return;
    setDetailLoading(true);
    try {
      const res = await api.get(`/instructor/courses/${courseId}`);
      if (res.data.success) {
        const detail = res.data.data;
        setCourseDetail(detail);

        const mods = detail.modules || [];
        if (mods.length > 0) {
          setTargetModuleId((prev) =>
            mods.some((m) => String(m.id) === String(prev)) ? prev : String(mods[0].id)
          );
          const allLessons = mods.flatMap((m) => m.lessons || []);
          if (allLessons.length > 0) {
            const currentL = allLessons.find((l) => String(l.id) === String(selectedLessonId)) || allLessons[0];
            populateLessonEditor(currentL);
          } else {
            setSelectedLessonId('');
          }
        } else {
          setTargetModuleId('');
          setSelectedLessonId('');
        }
      }
    } catch (err) {
      toast.error('Failed to load course details');
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const populateLessonEditor = (lesson) => {
    if (!lesson) return;
    setSelectedLessonId(String(lesson.id));
    let parsedStarter = { html: '', css: '', js: '' };
    if (lesson.starter_code) {
      try {
        parsedStarter = typeof lesson.starter_code === 'string'
          ? JSON.parse(lesson.starter_code)
          : lesson.starter_code;
      } catch {
        parsedStarter = { html: '', css: '', js: '' };
      }
    }
    setLessonForm({
      title: lesson.title || '',
      content: lesson.content || '',
      starter_code: {
        html: parsedStarter.html || '',
        css: parsedStarter.css || '',
        js: parsedStarter.js || ''
      }
    });
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/instructor/courses', newCourse);
      if (res.data.success) {
        toast.success('Course created!');
        setShowNewCourse(false);
        setNewCourse({
          title: '',
          category_id: categories[0]?.id || 1,
          level: 'beginner',
          duration_minutes: 90,
          description: '',
          status: 'draft'
        });
        await loadCourses(res.data.data.course.id);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create course');
    }
  };

  const handleToggleStatus = async (course) => {
    const nextStatus = course.status === 'published' ? 'draft' : 'published';
    try {
      const res = await api.put(`/instructor/courses/${course.id}`, { status: nextStatus });
      if (res.data.success) {
        toast.success(`Course ${nextStatus === 'published' ? 'published' : 'moved to draft'}`);
        await loadCourses(course.id);
      }
    } catch (err) {
      toast.error('Failed to update course status');
    }
  };

  const handleAddModule = async (e) => {
    e.preventDefault();
    if (!newModuleTitle.trim() || !selectedCourseId) return;
    try {
      const res = await api.post(`/instructor/courses/${selectedCourseId}/modules`, {
        title: newModuleTitle
      });
      if (res.data.success) {
        toast.success('Module added');
        setNewModuleTitle('');
        await loadCourseDetail(selectedCourseId);
        await loadCourses(selectedCourseId);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add module');
    }
  };

  const handleSaveLesson = async (e) => {
    e.preventDefault();
    if (!selectedLessonId && !targetModuleId) {
      toast.error('Create a module first before creating a lesson.');
      return;
    }

    try {
      if (selectedLessonId) {
        const res = await api.put(`/instructor/lessons/${selectedLessonId}`, lessonForm);
        if (res.data.success) {
          toast.success('Lesson updated!');
          await loadCourseDetail(selectedCourseId);
        }
      } else {
        const res = await api.post(`/instructor/modules/${targetModuleId}/lessons`, lessonForm);
        if (res.data.success) {
          toast.success('New lesson created!');
          setSelectedLessonId(String(res.data.data.lesson.id));
          await loadCourseDetail(selectedCourseId);
          await loadCourses(selectedCourseId);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save lesson');
    }
  };

  const handleStartNewLesson = () => {
    setSelectedLessonId('');
    setLessonForm({
      title: '',
      content: '# New Interactive Lesson\n\nWrite concise explanations and code examples here.',
      starter_code: { html: '<h1>Practice Here</h1>', css: '', js: '' }
    });
  };

  const handleDeleteLesson = async (lessonId) => {
    try {
      const res = await api.delete(`/instructor/lessons/${lessonId}`);
      if (res.data.success) {
        toast.info('Lesson removed');
        setSelectedLessonId('');
        await loadCourseDetail(selectedCourseId);
      }
    } catch (err) {
      toast.error('Failed to delete lesson');
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-16">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  const allCourseLessons = (courseDetail?.modules || []).flatMap((m) => m.lessons || []);
  const activeLessonObj = allCourseLessons.find((l) => String(l.id) === String(selectedLessonId)) || null;

  const totalPublished = courses.filter((c) => c.status === 'published').length;
  const totalStudents = courses.reduce((sum, c) => sum + Number(c.student_count || 0), 0);
  const totalExercises = courses.reduce((sum, c) => sum + Number(c.exercise_count || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 w-full space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200">
            <GraduationCap className="h-3.5 w-3.5" /> Educator Workbench
          </span>
          <h1 className="text-3xl font-extrabold text-slate-900 mt-2">Instructor Studio</h1>
          <p className="text-slate-500 text-sm mt-1">
            Author structured courses, Markdown tutorials, visual JSON exercise rules, and certification quizzes.
          </p>
        </div>

        <button
          onClick={() => setShowNewCourse((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-sm transition-all"
        >
          <Plus className="h-4 w-4" /> New Course Track
        </button>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Authored Courses</span>
            <BookOpen className="h-4 w-4 text-brand-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">{courses.length}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Published Live</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">{totalPublished}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Enrolled Students</span>
            <Users className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">{totalStudents}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Automated Challenges</span>
            <Code2 className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">{totalExercises}</p>
        </div>
      </div>

      {/* Create New Course Form */}
      {showNewCourse && (
        <form onSubmit={handleCreateCourse} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-md space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Create New Course Track</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Course Title</label>
              <input
                type="text"
                value={newCourse.title}
                onChange={(e) => setNewCourse((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g. Responsive Web Design Workshop"
                required
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={newCourse.category_id}
                onChange={(e) => setNewCourse((p) => ({ ...p, category_id: Number(e.target.value) }))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Difficulty</label>
              <select
                value={newCourse.level}
                onChange={(e) => setNewCourse((p) => ({ ...p, level: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Course Description</label>
            <textarea
              rows={2}
              value={newCourse.description}
              onChange={(e) => setNewCourse((p) => ({ ...p, description: e.target.value }))}
              placeholder="Summarize what students will build and master..."
              required
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewCourse(false)}
              className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
            >
              Create Course
            </button>
          </div>
        </form>
      )}

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Sidebar: Course Selector List */}
        <div className="lg:col-span-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
            Your Courses ({courses.length})
          </h2>

          {courses.map((c) => {
            const isSelected = c.id === selectedCourseId;
            return (
              <div
                key={c.id}
                onClick={() => {
                  setSelectedCourseId(c.id);
                  loadCourseDetail(c.id);
                }}
                className={`cursor-pointer p-4 rounded-2xl border transition-all ${
                  isSelected
                    ? 'bg-white border-brand-500 ring-2 ring-brand-500/15 shadow-sm'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {c.category_name}
                  </span>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                      c.status === 'published'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {c.status}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-900 line-clamp-1">{c.title}</h3>
                <p className="text-[11px] text-slate-500 mt-1">
                  {c.module_count} modules · {c.lesson_count} lessons · {c.exercise_count} challenges
                </p>

                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleStatus(c);
                    }}
                    className="text-[11px] font-semibold text-brand-600 hover:text-brand-700"
                  >
                    {c.status === 'published' ? 'Unpublish to Draft' : 'Publish Course'}
                  </button>
                  <Link
                    to={`/courses/${c.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800"
                  >
                    Preview <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Workbench */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          {!courseDetail || detailLoading ? (
            <div className="p-16 text-center text-sm text-slate-500">
              {detailLoading ? 'Loading course studio...' : 'Select or create a course to start authoring.'}
            </div>
          ) : (
            <div>
              {/* Workbench Tabs */}
              <div className="px-6 pt-5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-4">
                <div className="pb-3">
                  <h2 className="text-lg font-extrabold text-slate-900">{courseDetail.course.title}</h2>
                  <p className="text-xs text-slate-500">Course Authoring Studio</p>
                </div>

                <div className="flex items-center gap-1">
                  {[
                    { id: 'curriculum', label: 'Modules & Lessons', icon: Layers },
                    { id: 'exercise', label: 'Exercise Rule Builder', icon: Code2 },
                    { id: 'quiz', label: 'Quiz Manager', icon: HelpCircle }
                  ].map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
                          activeTab === tab.id
                            ? 'border-brand-600 text-brand-700 bg-white rounded-t-xl'
                            : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" /> {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Workbench Body */}
              <div className="p-6">
                {/* TAB 1: MODULES & LESSONS */}
                {activeTab === 'curriculum' && (
                  <div className="space-y-6">
                    {/* Add Module Bar */}
                    <form onSubmit={handleAddModule} className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={newModuleTitle}
                        onChange={(e) => setNewModuleTitle(e.target.value)}
                        placeholder="New module title (e.g. Module 3: Semantic Tables)"
                        className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Module
                      </button>
                    </form>

                    {/* Existing Modules & Lessons Pills */}
                    <div className="space-y-3">
                      {courseDetail.modules.map((mod) => (
                        <div key={mod.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-800">{mod.title}</span>
                            <button
                              type="button"
                              onClick={() => {
                                setTargetModuleId(String(mod.id));
                                handleStartNewLesson();
                              }}
                              className="text-[11px] font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
                            >
                              <Plus className="h-3 w-3" /> New Lesson Here
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {mod.lessons?.map((l) => (
                              <div
                                key={l.id}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                                  String(selectedLessonId) === String(l.id)
                                    ? 'bg-brand-600 text-white border-brand-600'
                                    : 'bg-white text-slate-700 border-slate-200 hover:border-brand-300'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTargetModuleId(String(mod.id));
                                    populateLessonEditor(l);
                                  }}
                                  className="flex items-center gap-1.5"
                                >
                                  <FileText className="h-3 w-3" />
                                  <span>{l.title}</span>
                                  {l.exercise && (
                                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 font-bold">
                                      EX
                                    </span>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteLesson(l.id)}
                                  className="ml-1 opacity-60 hover:opacity-100"
                                  title="Delete lesson"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Lesson Editor + Split Markdown Preview */}
                    <form onSubmit={handleSaveLesson} className="pt-4 border-t border-slate-200 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900">
                          {selectedLessonId ? 'Edit Selected Lesson' : 'Create New Lesson'}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setShowPreview((p) => !p)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
                        >
                          <Eye className="h-3.5 w-3.5" /> {showPreview ? 'Hide Markdown Preview' : 'Show Preview'}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Lesson Title</label>
                          <input
                            type="text"
                            value={lessonForm.title}
                            onChange={(e) => setLessonForm((p) => ({ ...p, title: e.target.value }))}
                            placeholder="e.g. HTML5 Semantic Lists"
                            required
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                          />
                        </div>
                        {!selectedLessonId && (
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Target Module</label>
                            <select
                              value={targetModuleId}
                              onChange={(e) => setTargetModuleId(e.target.value)}
                              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                            >
                              {courseDetail.modules.map((m) => (
                                <option key={m.id} value={m.id}>{m.title}</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>

                      <div className={`grid grid-cols-1 ${showPreview ? 'md:grid-cols-2' : ''} gap-4`}>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Tutorial Content (Markdown)
                          </label>
                          <textarea
                            rows={10}
                            value={lessonForm.content}
                            onChange={(e) => setLessonForm((p) => ({ ...p, content: e.target.value }))}
                            required
                            className="w-full rounded-xl border border-slate-200 p-3 font-mono text-xs leading-relaxed"
                          />
                        </div>

                        {showPreview && (
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Live Tutorial Preview</label>
                            <div className="h-[226px] overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                              <MarkdownRenderer content={lessonForm.content} />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Starter Code Editor */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-semibold text-slate-700">Lesson Sandbox Starter Code</label>
                          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
                            {['html', 'css', 'js'].map((t) => (
                              <button
                                key={t}
                                type="button"
                                onClick={() => setStarterTab(t)}
                                className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded ${
                                  starterTab === t ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                                }`}
                              >
                                {t}
                              </button>
                            ))}
                          </div>
                        </div>
                        <textarea
                          rows={4}
                          value={lessonForm.starter_code[starterTab] || ''}
                          onChange={(e) =>
                            setLessonForm((p) => ({
                              ...p,
                              starter_code: { ...p.starter_code, [starterTab]: e.target.value }
                            }))
                          }
                          className="w-full rounded-xl bg-slate-900 text-slate-100 border border-slate-800 p-3 font-mono text-xs"
                          spellCheck="false"
                        />
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm"
                        >
                          <Save className="h-4 w-4" />
                          {selectedLessonId ? 'Save Lesson Changes' : 'Create Lesson'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* TAB 2: EXERCISE RULE BUILDER */}
                {activeTab === 'exercise' && (
                  <div className="space-y-5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Select Lesson to Attach / Edit Challenge
                      </label>
                      <select
                        value={selectedLessonId}
                        onChange={(e) => setSelectedLessonId(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800"
                      >
                        {allCourseLessons.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.title} {l.exercise ? '(Has Challenge)' : '(No Challenge Yet)'}
                          </option>
                        ))}
                      </select>
                    </div>

                    <ExerciseRuleBuilder
                      lesson={activeLessonObj}
                      onUpdated={() => {
                        loadCourseDetail(selectedCourseId);
                        loadCourses(selectedCourseId);
                      }}
                    />
                  </div>
                )}

                {/* TAB 3: QUIZ MANAGER */}
                {activeTab === 'quiz' && (
                  <QuizManager
                    courseId={courseDetail.course.id}
                    quiz={courseDetail.quiz}
                    onUpdated={() => loadCourseDetail(selectedCourseId)}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
