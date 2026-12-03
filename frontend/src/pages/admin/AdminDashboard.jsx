import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  BookOpen,
  Award,
  CheckCircle,
  Shield,
  ExternalLink,
  RefreshCw,
  UserCheck,
  Sliders,
  Layers,
  Plus,
  Trash2,
  Save,
  Pencil,
  UserPlus,
  Search
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import AdminUserModal from './AdminUserModal';
import AdminCourseModal from './AdminCourseModal';
import api from '../../services/api';

const GROUP_LABELS = {
  branding: 'Header & Footer Branding',
  homepage: 'Homepage Hero & Copy',
  features: 'Dynamic Feature Toggles',
  assessment: 'Assessment Defaults'
};

export default function AdminDashboard() {
  const { user: currentAdmin } = useAuth();
  const { toast } = useToast();
  const { refreshSettings } = useSettings();

  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [platformSettings, setPlatformSettings] = useState([]);
  const [settingDraft, setSettingDraft] = useState({});

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('users'); // 'users' | 'courses' | 'categories' | 'settings' | 'certificates'
  const [updatingUser, setUpdatingUser] = useState(null);
  const [updatingCourse, setUpdatingCourse] = useState(null);
  const [savingSettings, setSavingSettings] = useState(false);

  // User search/filter & modal states
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [userModalState, setUserModalState] = useState({ open: false, user: null });
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState(null);

  // Course edit & thumbnail modal state
  const [editingCourse, setEditingCourse] = useState(null);

  // Category creation state
  const [newCategory, setNewCategory] = useState({ name: '', description: '' });
  const [creatingCategory, setCreatingCategory] = useState(false);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const results = await Promise.allSettled([
        api.get('/admin/stats'),
        api.get('/admin/users'),
        api.get('/admin/certificates'),
        api.get('/admin/courses'),
        api.get('/admin/categories'),
        api.get('/admin/settings')
      ]);

      const [statsRes, usersRes, certsRes, coursesRes, catsRes, settingsRes] = results;

      if (statsRes.status === 'fulfilled' && statsRes.value.data.success) {
        setStats(statsRes.value.data.data);
      }
      if (usersRes.status === 'fulfilled' && usersRes.value.data.success) {
        setUsers(usersRes.value.data.data.users);
      }
      if (certsRes.status === 'fulfilled' && certsRes.value.data.success) {
        setCertificates(certsRes.value.data.data.certificates);
      }
      if (coursesRes.status === 'fulfilled' && coursesRes.value.data.success) {
        setCourses(coursesRes.value.data.data.courses);
      }
      if (catsRes.status === 'fulfilled' && catsRes.value.data.success) {
        setCategories(catsRes.value.data.data.categories);
      }
      if (settingsRes.status === 'fulfilled' && settingsRes.value.data.success) {
        const list = settingsRes.value.data.data.settings || [];
        setPlatformSettings(list);
        const draftMap = {};
        list.forEach((item) => {
          draftMap[item.setting_key] = item.setting_value;
        });
        setSettingDraft(draftMap);
      }

      const rejected = results.filter((r) => r.status === 'rejected');
      if (rejected.length > 0) {
        const firstErr = rejected[0].reason?.response?.data?.error || 'Some admin sections failed to load.';
        toast.error(firstErr);
      }
    } catch (err) {
      console.error('Failed to load admin data', err);
      toast.error('Failed to load administrative analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const refreshStatsOnly = async () => {
    try {
      const statsRes = await api.get('/admin/stats');
      if (statsRes.data.success) setStats(statsRes.data.data);
    } catch {
      // non-fatal
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    setUpdatingUser(userId);
    try {
      const res = await api.patch(`/admin/users/${userId}/role`, { role: newRole });
      if (res.data.success) {
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
        );
        toast.success(`User role updated to ${newRole}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update user role');
    } finally {
      setUpdatingUser(null);
    }
  };

  const handleUserSaved = async (savedUser, mode) => {
    if (mode === 'create') {
      setUsers((prev) => [savedUser, ...prev]);
    } else {
      setUsers((prev) => prev.map((u) => (u.id === savedUser.id ? savedUser : u)));
    }
    await refreshStatsOnly();
  };

  const handleDeleteUser = async (userId) => {
    setUpdatingUser(userId);
    try {
      const res = await api.delete(`/admin/users/${userId}`);
      if (res.data.success) {
        setUsers((prev) => prev.filter((u) => u.id !== userId));
        setConfirmDeleteUserId(null);
        await refreshStatsOnly();
        toast.info('User account deleted');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete user account');
    } finally {
      setUpdatingUser(null);
    }
  };

  const handleCourseStatusChange = async (courseId, nextStatus) => {
    setUpdatingCourse(courseId);
    try {
      const res = await api.patch(`/admin/courses/${courseId}/status`, { status: nextStatus });
      if (res.data.success) {
        setCourses((prev) =>
          prev.map((c) => (c.id === courseId ? { ...c, status: nextStatus } : c))
        );
        await Promise.all([refreshSettings(), refreshStatsOnly()]);
        toast.success(`Course status updated to ${nextStatus}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update course status');
    } finally {
      setUpdatingCourse(null);
    }
  };

  const handleCourseSaved = async (updatedCourse) => {
    setCourses((prev) => prev.map((c) => (c.id === updatedCourse.id ? updatedCourse : c)));
    await Promise.all([refreshSettings(), refreshStatsOnly()]);
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await api.put('/admin/settings', { settings: settingDraft });
      if (res.data.success) {
        setPlatformSettings(res.data.data.settings);
        await refreshSettings();
        toast.success('Dynamic platform settings saved and applied live!');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.name.trim()) return;
    setCreatingCategory(true);
    try {
      const res = await api.post('/admin/categories', newCategory);
      if (res.data.success) {
        setNewCategory({ name: '', description: '' });
        await fetchAdminData();
        await refreshSettings();
        toast.success('Category added to navigation and catalog!');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create category');
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleDeleteCategory = async (catId) => {
    try {
      const res = await api.delete(`/admin/categories/${catId}`);
      if (res.data.success) {
        setCategories((prev) => prev.filter((c) => c.id !== catId));
        await refreshSettings();
        toast.info('Category deleted');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Cannot delete category');
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-16">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      !userSearch.trim() ||
      u.name?.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email?.toLowerCase().includes(userSearch.toLowerCase());
    const matchesRole = !roleFilter || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const settingGroups = ['branding', 'homepage', 'features', 'assessment'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 w-full space-y-8">
      {/* Admin Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-xs font-semibold text-brand-600 uppercase tracking-wider flex items-center gap-1.5">
            <Shield className="h-4 w-4" /> System Administrator Console
          </span>
          <h1 className="text-3xl font-extrabold text-slate-900 mt-1">Platform Governance &amp; Settings</h1>
          <p className="text-slate-500 text-sm mt-1">
            Manage user accounts, course thumbnails, categories, feature toggles, and live site configuration.
          </p>
        </div>

        <button
          onClick={fetchAdminData}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Data
        </button>
      </div>

      {/* Live Metrics Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500">Total Users</span>
            <div className="h-9 w-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{users.length}</div>
          <p className="text-[11px] text-slate-400 mt-1">Students, Instructors &amp; Admins</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500">Total Courses</span>
            <div className="h-9 w-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
              <BookOpen className="h-5 w-5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{stats?.courses?.total_courses || 0}</div>
          <p className="text-[11px] text-slate-400 mt-1">{stats?.courses?.published_courses || 0} Published tracks</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500">Active Enrollments</span>
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle className="h-5 w-5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{stats?.enrollments || 0}</div>
          <p className="text-[11px] text-slate-400 mt-1">Student subscriptions</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500">Certificates Issued</span>
            <div className="h-9 w-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Award className="h-5 w-5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{stats?.certificates || 0}</div>
          <p className="text-[11px] text-slate-400 mt-1">Cryptographically verified</p>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        {[
          { id: 'users', label: `Users & Roles (${users.length})`, icon: UserCheck },
          { id: 'courses', label: `Courses & Thumbnails (${courses.length})`, icon: BookOpen },
          { id: 'categories', label: `Categories (${categories.length})`, icon: Layers },
          { id: 'settings', label: 'Site & Feature Settings', icon: Sliders },
          { id: 'certificates', label: `Certificates (${certificates.length})`, icon: Award }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-4 w-4" /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: User Directory, Create, Edit & Remove */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">User Account Management</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Create accounts, edit user details/passwords, switch roles, or remove inactive accounts.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name or email..."
                  className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
              </div>

              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                <option value="">All Roles</option>
                <option value="student">Students</option>
                <option value="instructor">Instructors</option>
                <option value="admin">Admins</option>
              </select>

              <button
                type="button"
                onClick={() => setUserModalState({ open: true, user: null })}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition-colors"
              >
                <UserPlus className="h-3.5 w-3.5" /> Add User
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200 font-semibold">
                <tr>
                  <th className="py-3 px-6">User</th>
                  <th className="py-3 px-6">Email</th>
                  <th className="py-3 px-6">Role</th>
                  <th className="py-3 px-6">Enrollments</th>
                  <th className="py-3 px-6">Joined</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => {
                  const isSelf = Number(u.id) === Number(currentAdmin?.id);
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          {u.avatar_url ? (
                            <img
                              src={u.avatar_url}
                              alt={u.name}
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                              className="h-8 w-8 rounded-full object-cover border border-slate-200"
                            />
                          ) : (
                            <div className="h-8 w-8 rounded-full bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center border border-slate-200">
                              {u.name?.charAt(0).toUpperCase() || 'U'}
                            </div>
                          )}
                          <div>
                            <span className="font-semibold text-slate-900 block">{u.name}</span>
                            {isSelf && <span className="text-[10px] text-brand-600 font-bold">You</span>}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 font-mono">{u.email}</td>
                      <td className="py-4 px-6">
                        <select
                          value={u.role}
                          disabled={updatingUser === u.id || isSelf}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-600 disabled:opacity-60"
                        >
                          <option value="student">student</option>
                          <option value="instructor">instructor</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="py-4 px-6 font-semibold">{u.enrollments_count}</td>
                      <td className="py-4 px-6">{new Date(u.created_at).toLocaleDateString()}</td>
                      <td className="py-4 px-6">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setUserModalState({ open: true, user: u })}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition-colors"
                            title="Edit user account"
                          >
                            <Pencil className="h-3 w-3" /> Edit
                          </button>

                          {!isSelf && (
                            confirmDeleteUserId === u.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={updatingUser === u.id}
                                  onClick={() => handleDeleteUser(u.id)}
                                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteUserId(null)}
                                  className="px-2 py-1 rounded-lg bg-slate-100 text-slate-600 font-semibold"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteUserId(u.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold transition-colors"
                                title="Delete user account"
                              >
                                <Trash2 className="h-3 w-3" /> Remove
                              </button>
                            )
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Course Governance & Dynamic Thumbnail Editor */}
      {activeTab === 'courses' && (
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Courses &amp; Thumbnail Management</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Update course thumbnails (URL or file upload), edit course metadata, and control draft/published visibility.
              </p>
            </div>
            <Link
              to="/instructor"
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
            >
              Open Instructor Studio
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200 font-semibold">
                <tr>
                  <th className="py-3 px-6">Thumbnail</th>
                  <th className="py-3 px-6">Course Title</th>
                  <th className="py-3 px-6">Category</th>
                  <th className="py-3 px-6">Instructor</th>
                  <th className="py-3 px-6">Lessons / Enrolled</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {courses.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-6">
                      {c.thumbnail_url ? (
                        <img
                          src={c.thumbnail_url}
                          alt={c.title}
                          className="h-11 w-20 rounded-lg object-cover border border-slate-200 bg-slate-100"
                        />
                      ) : (
                        <div className="h-11 w-20 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-[10px] text-slate-400">
                          No image
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-6 font-semibold text-slate-900">
                      <Link to={`/courses/${c.id}`} className="hover:text-brand-600">
                        {c.title}
                      </Link>
                    </td>
                    <td className="py-4 px-6">{c.category_name}</td>
                    <td className="py-4 px-6">{c.instructor_name}</td>
                    <td className="py-4 px-6">{c.lesson_count} lessons · {c.student_count} students</td>
                    <td className="py-4 px-6">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          c.status === 'published'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingCourse(c)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors"
                        >
                          <Pencil className="h-3 w-3" /> Edit / Thumbnail
                        </button>

                        <button
                          type="button"
                          disabled={updatingCourse === c.id}
                          onClick={() =>
                            handleCourseStatusChange(c.id, c.status === 'published' ? 'draft' : 'published')
                          }
                          className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                            c.status === 'published'
                              ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                          }`}
                        >
                          {c.status === 'published' ? 'Set Draft' : 'Publish Live'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Dynamic Categories & Tracks Management */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="p-6 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">Active Curriculum Categories</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Categories listed here dynamically populate the Navbar Tracks menu and Catalog filters.
              </p>
            </div>
            <div className="divide-y divide-slate-100">
              {categories.map((cat) => (
                <div key={cat.id} className="p-5 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{cat.name}</h3>
                      <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                        /{cat.slug}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{cat.description || 'No description'}</p>
                    <span className="inline-block text-[10px] font-semibold text-brand-700 mt-1">
                      {cat.course_count} assigned course{Number(cat.course_count) === 1 ? '' : 's'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                    title="Delete unused category"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleCreateCategory} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4 h-fit">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-brand-600" /> Add Track Category
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category Name</label>
              <input
                type="text"
                value={newCategory.name}
                onChange={(e) => setNewCategory((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. TypeScript Essentials"
                required
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Short Description</label>
              <textarea
                rows={3}
                value={newCategory.description}
                onChange={(e) => setNewCategory((p) => ({ ...p, description: e.target.value }))}
                placeholder="Displayed in Catalog and Footer..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={creatingCategory}
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition-colors"
            >
              {creatingCategory ? 'Adding...' : 'Create Category'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: Dynamic Site & Feature Settings */}
      {activeTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Dynamic Site &amp; Feature Settings</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Every setting below updates MySQL directly and applies live across Header, Footer, Homepage, Catalog, Registration, and Quizzes.
              </p>
            </div>
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm transition-all shrink-0"
            >
              <Save className="h-4 w-4" />
              {savingSettings ? 'Applying Changes...' : 'Save & Apply Live'}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {settingGroups.map((group) => {
              const items = platformSettings.filter((s) => s.setting_group === group);
              if (items.length === 0) return null;
              return (
                <div key={group} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
                  <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-3">
                    {GROUP_LABELS[group] || group}
                  </h3>

                  <div className="space-y-4">
                    {items.map((item) => (
                      <div key={item.setting_key}>
                        {item.setting_type === 'boolean' ? (
                          <label className="flex items-center justify-between gap-4 p-3 rounded-2xl bg-slate-50 border border-slate-200/80 cursor-pointer">
                            <div>
                              <span className="text-xs font-bold text-slate-800 block">{item.label}</span>
                              <span className="text-[10px] font-mono text-slate-400">{item.setting_key}</span>
                            </div>
                            <input
                              type="checkbox"
                              checked={settingDraft[item.setting_key] === 'true'}
                              onChange={(e) =>
                                setSettingDraft((prev) => ({
                                  ...prev,
                                  [item.setting_key]: e.target.checked ? 'true' : 'false'
                                }))
                              }
                              className="h-4 w-4 text-brand-600 rounded"
                            />
                          </label>
                        ) : item.setting_type === 'textarea' ? (
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              {item.label}
                            </label>
                            <textarea
                              rows={2}
                              value={settingDraft[item.setting_key] ?? ''}
                              onChange={(e) =>
                                setSettingDraft((prev) => ({
                                  ...prev,
                                  [item.setting_key]: e.target.value
                                }))
                              }
                              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-600"
                            />
                          </div>
                        ) : (
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              {item.label}
                            </label>
                            <input
                              type={item.setting_type === 'number' ? 'number' : 'text'}
                              value={settingDraft[item.setting_key] ?? ''}
                              onChange={(e) =>
                                setSettingDraft((prev) => ({
                                  ...prev,
                                  [item.setting_key]: e.target.value
                                }))
                              }
                              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-600"
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </form>
      )}

      {/* TAB 5: Certificate Audit Registry */}
      {activeTab === 'certificates' && (
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-900">Certificate Audit Registry</h2>
            <p className="text-xs text-slate-500 mt-0.5">Publicly verifiable credentials issued across the platform.</p>
          </div>

          {certificates.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-sm">
              No certificates have been minted yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 border-b border-slate-200 font-semibold">
                  <tr>
                    <th className="py-3 px-6">Certificate Code</th>
                    <th className="py-3 px-6">Student</th>
                    <th className="py-3 px-6">Course Track</th>
                    <th className="py-3 px-6">Issue Date</th>
                    <th className="py-3 px-6">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {certificates.map((cert) => (
                    <tr key={cert.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-6 font-mono font-bold text-slate-900">
                        {cert.certificate_code}
                      </td>
                      <td className="py-4 px-6">
                        <div>
                          <p className="font-semibold text-slate-900">{cert.student_name}</p>
                          <p className="text-[10px] text-slate-400">{cert.student_email}</p>
                        </div>
                      </td>
                      <td className="py-4 px-6 font-medium">{cert.course_title}</td>
                      <td className="py-4 px-6">{new Date(cert.issued_at).toLocaleDateString()}</td>
                      <td className="py-4 px-6">
                        <Link
                          to={`/verify/${cert.certificate_code}`}
                          className="inline-flex items-center gap-1 text-brand-600 font-semibold hover:text-brand-700"
                        >
                          Verify <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* User Create / Edit Modal */}
      {userModalState.open && (
        <AdminUserModal
          user={userModalState.user}
          currentAdminId={currentAdmin?.id}
          onClose={() => setUserModalState({ open: false, user: null })}
          onSaved={handleUserSaved}
        />
      )}

      {/* Course Metadata & Thumbnail Edit Modal */}
      {editingCourse && (
        <AdminCourseModal
          course={editingCourse}
          categories={categories}
          onClose={() => setEditingCourse(null)}
          onSaved={handleCourseSaved}
        />
      )}
    </div>
  );
}
