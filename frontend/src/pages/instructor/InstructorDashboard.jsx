import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  Layers,
  Code2,
  HelpCircle,
  Paperclip,
  BarChart3,
  User,
  Plus,
  Trash2,
  Save,
  Eye,
  FileText,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import DashboardShell from '../../components/layout/DashboardShell';
import MarkdownRenderer from '../../components/common/MarkdownRenderer';
import ExerciseRuleBuilder from './ExerciseRuleBuilder';
import QuizManager from './QuizManager';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

export default function InstructorDashboard() {
  const { toast } = useToast();

  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [overview, setOverview] = useState({ averageQuizScore: 0, recentSubmissions: [] });
  const [resultsData, setResultsData] = useState({ submissions: [], quizAttempts: [] });
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const [courseDetail, setCourseDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);

  // Sidebar view: 'dashboard' | 'courses' | 'curriculum' | 'exercise' | 'quiz' | 'materials' | 'results'
  const [activeSection, setActiveSection] = useState('dashboard');

  // New Course Form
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

  // Materials form
  const [materialForm, setMaterialForm] = useState({ title: '', file_url: '' });
  const [savingMaterial, setSavingMaterial] = useState(false);

  const loadCourses = async (selectId = null) => {
    setLoading(true);
    try {
      const res = await api.get('/instructor/courses');
      if (res.data.success) {
        const list = res.data.data.courses || [];
        setCourses(list);
        setCategories(res.data.data.categories || []);
        setOverview(res.data.data.overview || { averageQuizScore: 0, recentSubmissions: [] });
        if (res.data.data.categories?.length > 0 && !newCourse.category_id) {
          setNewCourse((prev) => ({ ...prev, category_id: res.data.data.categories[0].id }));
        }
        const idToSelect = selectId || selectedCourseId || (list.length > 0 ? list[0].id : null);
        if (idToSelect) {
          setSelectedCourseId(idToSelect);
          await loadCourseDetail(idToSelect);
        }
      }
    } catch {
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
    } catch {
      toast.error('Failed to load course details');
    } finally {
      setDetailLoading(false);
    }
  };

  const loadResults = async () => {
    try {
      const res = await api.get('/instructor/results');
      if (res.data.success) {
        setResultsData(res.data.data);
      }
    } catch {
      toast.error('Failed to load student results');
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  useEffect(() => {
    if (activeSection === 'results') {
      loadResults();
    }
  }, [activeSection]);

  const populateLessonEditor = (lesson) => {
    if (!lesson) return;
    setSelectedLessonId(String(lesson.id));
    let parsedStarter = { html: '', css: '', js: '' };
    if (lesson.starter_code) {
      try {
        parsedStarter =
          typeof lesson.starter_code === 'string'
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
    } catch {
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
    } catch {
      toast.error('Failed to delete lesson');
    }
  };

  const handleAddMaterial = async (e) => {
    e.preventDefault();
    if (!selectedLessonId) {
      toast.error('Select a lesson first.');
      return;
    }
    setSavingMaterial(true);
    try {
      const res = await api.post(`/instructor/lessons/${selectedLessonId}/materials`, materialForm);
      if (res.data.success) {
        toast.success('Material attached to lesson!');
        setMaterialForm({ title: '', file_url: '' });
        await loadCourseDetail(selectedCourseId);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to attach material');
    } finally {
      setSavingMaterial(false);
    }
  };

  const handleDeleteMaterial = async (materialId) => {
    try {
      const res = await api.delete(`/instructor/materials/${materialId}`);
      if (res.data.success) {
        toast.info('Material removed');
        await loadCourseDetail(selectedCourseId);
      }
    } catch {
      toast.error('Failed to remove material');
    }
  };

  const openCourseSection = async (courseId, section) => {
    setSelectedCourseId(courseId);
    setActiveSection(section);
    await loadCourseDetail(courseId);
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'courses', label: 'My courses', icon: BookOpen },
    { id: 'curriculum', label: 'Modules and lessons', icon: Layers },
    { id: 'exercise', label: 'Exercises', icon: Code2 },
    { id: 'quiz', label: 'Quizzes', icon: HelpCircle },
    { id: 'materials', label: 'Materials', icon: Paperclip },
    { id: 'results', label: 'Student results', icon: BarChart3 },
    { id: 'profile', label: 'Profile', icon: User, to: '/profile' }
  ];

  const allCourseLessons = (courseDetail?.modules || []).flatMap((m) => m.lessons || []);
  const activeLessonObj = allCourseLessons.find((l) => String(l.id) === String(selectedLessonId)) || null;
  const totalPublished = courses.filter((c) => c.status === 'published').length;
  const totalStudents = courses.reduce((sum, c) => sum + Number(c.student_count || 0), 0);

  const courseSelectorBar = (
    <div className="bg-white rounded-2xl border border-slate-200/90 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className="text-xs font-semibold text-slate-500">Active Course:</span>
        <select
          value={selectedCourseId || ''}
          onChange={(e) => {
            const nextId = Number(e.target.value);
            setSelectedCourseId(nextId);
            loadCourseDetail(nextId);
          }}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title} ({c.status})
            </option>
          ))}
        </select>
      </div>
      {courseDetail?.course && (
        <Link
          to={`/courses/${courseDetail.course.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
        >
          Preview Course Page <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );

  return (
    <DashboardShell
      navItems={navItems}
      activeId={activeSection}
      onSelect={setActiveSection}
      title="Instructor dashboard"
      subtitle="Create, publish and review your courses."
      headerActions={
        <button
          type="button"
          onClick={() => setShowNewCourse((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-xs transition-colors"
        >
          <Plus className="h-4 w-4" /> New course
        </button>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-brand-600" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Collapsible Create Course Form */}
          {showNewCourse && (
            <form onSubmit={handleCreateCourse} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-slate-900">Create New Course Track</h2>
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
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold"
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

          {/* SECTION 1: DASHBOARD OVERVIEW */}
          {activeSection === 'dashboard' && (
            <div className="space-y-6">
              {/* 4 Stat Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                  <p className="text-sm text-slate-600 font-semibold">My courses</p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-1">{courses.length}</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                  <p className="text-sm text-slate-600 font-semibold">Published</p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-1">{totalPublished}</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                  <p className="text-sm text-slate-600 font-semibold">Enrolled students</p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-1">{totalStudents}</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                  <p className="text-sm text-slate-600 font-semibold">Average quiz score</p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-1">{overview.averageQuizScore || 0}%</p>
                </div>
              </div>

              {/* My Courses Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100">
                  <h2 className="text-base font-extrabold text-slate-900">My courses</h2>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-700">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-5 font-bold">Course</th>
                        <th className="py-3 px-5 font-bold">Status</th>
                        <th className="py-3 px-5 font-bold">Students</th>
                        <th className="py-3 px-5 font-bold">Avg. progress</th>
                        <th className="py-3 px-5 font-bold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {courses.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3.5 px-5 font-bold text-slate-900">{c.title}</td>
                          <td className="py-3.5 px-5">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                                c.status === 'published'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {c.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 font-medium text-slate-700">{c.student_count || 0}</td>
                          <td className="py-3.5 px-5">
                            {c.status === 'published' ? (
                              <div className="flex items-center gap-2.5">
                                <div className="w-20 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                  <div
                                    className="bg-brand-600 h-1.5 rounded-full"
                                    style={{ width: `${c.avg_progress || 0}%` }}
                                  />
                                </div>
                                <span className="text-[11px] font-semibold text-slate-700">
                                  {c.avg_progress || 0}%
                                </span>
                              </div>
                            ) : (
                              <span className="text-slate-400 text-[11px]">Not published</span>
                            )}
                          </td>
                          <td className="py-3.5 px-5">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => openCourseSection(c.id, 'curriculum')}
                                className="px-3 py-1 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-[11px]"
                              >
                                Edit
                              </button>
                              {c.status === 'published' ? (
                                <button
                                  type="button"
                                  onClick={() => setActiveSection('results')}
                                  className="px-3 py-1 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-[11px]"
                                >
                                  Results
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleToggleStatus(c)}
                                  className="px-3 py-1 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-[11px]"
                                >
                                  Publish
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Bottom 2 Columns: Build content + Recent submissions */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
                  <h3 className="text-base font-extrabold text-slate-900 mb-3">Build content</h3>
                  <div className="divide-y divide-slate-100">
                    {[
                      {
                        id: 'curriculum',
                        title: 'Add a module or lesson',
                        desc: 'Text, images, code examples and starter code'
                      },
                      {
                        id: 'exercise',
                        title: 'Create an exercise',
                        desc: 'Instructions, starter code and check rules'
                      },
                      {
                        id: 'quiz',
                        title: 'Create a quiz',
                        desc: 'Multiple-choice, true/false, short answer'
                      },
                      {
                        id: 'materials',
                        title: 'Upload materials',
                        desc: 'Files attached to a lesson'
                      }
                    ].map((action) => (
                      <button
                        key={action.id}
                        type="button"
                        onClick={() => setActiveSection(action.id)}
                        className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 px-2 rounded-xl transition-colors"
                      >
                        <div>
                          <p className="text-sm font-bold text-slate-900">{action.title}</p>
                          <p className="text-xs text-slate-600 mt-0.5">{action.desc}</p>
                        </div>
                        <ChevronRight className="h-4 w-4 text-slate-500 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
                  <h3 className="text-base font-extrabold text-slate-900 mb-3">Recent submissions</h3>
                  {overview.recentSubmissions?.length === 0 ? (
                    <p className="text-sm text-slate-500 py-8 text-center">No student submissions yet.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {overview.recentSubmissions.slice(0, 5).map((sub) => (
                        <div key={sub.id} className="py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">{sub.student_name}</p>
                            <p className="text-xs text-slate-600 truncate">
                              Exercise: {sub.lesson_title}
                            </p>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold shrink-0 ${
                              sub.passed
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {sub.passed ? 'Passed' : 'Failed'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: MY COURSES */}
          {activeSection === 'courses' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {courses.map((c) => (
                <div
                  key={c.id}
                  className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 text-[10px] font-semibold">
                        {c.category_name}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold capitalize ${
                          c.status === 'published'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{c.title}</h3>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {c.module_count} modules · {c.lesson_count} lessons · {c.exercise_count} challenges
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {c.student_count || 0} enrolled · {c.avg_progress || 0}% avg progress
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openCourseSection(c.id, 'curriculum')}
                      className="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                    >
                      Open Studio
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(c)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                    >
                      {c.status === 'published' ? 'Unpublish' : 'Publish'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* SECTION 3: MODULES & LESSONS */}
          {activeSection === 'curriculum' && (
            <div className="space-y-4">
              {courseSelectorBar}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-6">
                {!courseDetail || detailLoading ? (
                  <p className="text-xs text-slate-500 py-10 text-center">Loading curriculum...</p>
                ) : (
                  <>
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
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-xs"
                        >
                          <Save className="h-4 w-4" />
                          {selectedLessonId ? 'Save Lesson Changes' : 'Create Lesson'}
                        </button>
                      </div>
                    </form>
                  </>
                )}
              </div>
            </div>
          )}

          {/* SECTION 4: EXERCISES */}
          {activeSection === 'exercise' && (
            <div className="space-y-4">
              {courseSelectorBar}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-5">
                {!courseDetail || detailLoading ? (
                  <p className="text-xs text-slate-500 py-10 text-center">Loading exercises...</p>
                ) : (
                  <>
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
                  </>
                )}
              </div>
            </div>
          )}

          {/* SECTION 5: QUIZZES */}
          {activeSection === 'quiz' && (
            <div className="space-y-4">
              {courseSelectorBar}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs">
                {!courseDetail || detailLoading ? (
                  <p className="text-xs text-slate-500 py-10 text-center">Loading quiz...</p>
                ) : (
                  <QuizManager
                    courseId={courseDetail.course.id}
                    quiz={courseDetail.quiz}
                    onUpdated={() => loadCourseDetail(selectedCourseId)}
                  />
                )}
              </div>
            </div>
          )}

          {/* SECTION 6: LESSON MATERIALS */}
          {activeSection === 'materials' && (
            <div className="space-y-4">
              {courseSelectorBar}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-5">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Lesson Reference Materials</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Attach cheat sheets, PDFs, or reference URLs to any lesson in this course.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Target Lesson</label>
                  <select
                    value={selectedLessonId}
                    onChange={(e) => setSelectedLessonId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    {allCourseLessons.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title} ({l.materials?.length || 0} materials)
                      </option>
                    ))}
                  </select>
                </div>

                <form onSubmit={handleAddMaterial} className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Resource Title</label>
                    <input
                      type="text"
                      required
                      value={materialForm.title}
                      onChange={(e) => setMaterialForm((p) => ({ ...p, title: e.target.value }))}
                      placeholder="e.g. CSS Flexbox Cheatsheet"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">File / Resource URL</label>
                    <input
                      type="url"
                      required
                      value={materialForm.file_url}
                      onChange={(e) => setMaterialForm((p) => ({ ...p, file_url: e.target.value }))}
                      placeholder="https://..."
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingMaterial || !selectedLessonId}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                  >
                    <Plus className="h-3.5 w-3.5" /> {savingMaterial ? 'Attaching...' : 'Attach Material'}
                  </button>
                </form>

                <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
                  {!activeLessonObj?.materials?.length ? (
                    <p className="text-xs text-slate-400 py-4 text-center">No materials attached to this lesson yet.</p>
                  ) : (
                    activeLessonObj.materials.map((mat) => (
                      <div key={mat.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900">{mat.title}</p>
                          <a
                            href={mat.file_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] text-brand-600 hover:underline truncate block"
                          >
                            {mat.file_url}
                          </a>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteMaterial(mat.id)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                          title="Delete material"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 7: STUDENT RESULTS */}
          {activeSection === 'results' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs">
                <h2 className="text-sm font-extrabold text-slate-900 mb-4">Exercise Submissions</h2>
                {resultsData.submissions.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">No student exercise submissions yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-600">
                      <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-100">
                        <tr>
                          <th className="py-2.5 px-4">Student</th>
                          <th className="py-2.5 px-4">Course</th>
                          <th className="py-2.5 px-4">Lesson</th>
                          <th className="py-2.5 px-4">Result</th>
                          <th className="py-2.5 px-4">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {resultsData.submissions.map((s) => (
                          <tr key={s.id}>
                            <td className="py-3 px-4 font-bold text-slate-900">{s.student_name}</td>
                            <td className="py-3 px-4">{s.course_title}</td>
                            <td className="py-3 px-4">{s.lesson_title}</td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                  s.passed ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {s.passed ? 'Passed' : 'Failed'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-slate-400">
                              {new Date(s.submitted_at).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs">
                <h2 className="text-sm font-extrabold text-slate-900 mb-4">Quiz Attempts</h2>
                {resultsData.quizAttempts.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">No student quiz attempts yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-600">
                      <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-100">
                        <tr>
                          <th className="py-2.5 px-4">Student</th>
                          <th className="py-2.5 px-4">Assessment</th>
                          <th className="py-2.5 px-4">Score</th>
                          <th className="py-2.5 px-4">Status</th>
                          <th className="py-2.5 px-4">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {resultsData.quizAttempts.map((q) => (
                          <tr key={q.id}>
                            <td className="py-3 px-4 font-bold text-slate-900">{q.student_name}</td>
                            <td className="py-3 px-4">{q.course_title} · {q.quiz_title}</td>
                            <td className="py-3 px-4 font-mono font-bold text-slate-900">{q.score}%</td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                  q.passed ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {q.passed ? 'Passed' : 'Not passed'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-slate-400">
                              {new Date(q.started_at).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}
