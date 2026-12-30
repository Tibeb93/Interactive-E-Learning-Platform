import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  BookOpen,
  Layers,
  Award,
  Flag,
  Sliders,
  User,
  Plus,
  Trash2,
  Save,
  Pencil,
  UserPlus,
  Search,
  ExternalLink,
  RefreshCw,
  Upload,
  X,
  Mail,
  Send
} from 'lucide-react';
import DashboardShell from '../../components/layout/DashboardShell';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import {
  HERO_BG_PRESETS,
  DEFAULT_HERO_BG,
  getHeroBaseStyle,
  getHeroImageOpacity,
  getHeroImageOpacityPercent
} from '../../utils/heroTheme';
import { compressImageFile } from '../../utils/imageUpload';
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
  const [instructorRequests, setInstructorRequests] = useState([]);
  const [reports, setReports] = useState([]);
  const [contactMessages, setContactMessages] = useState([]);
  const [replyingMsgId, setReplyingMsgId] = useState(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [replyError, setReplyError] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [platformSettings, setPlatformSettings] = useState([]);
  const [settingDraft, setSettingDraft] = useState({});

  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('dashboard');
  const [updatingUser, setUpdatingUser] = useState(null);
  const [updatingCourse, setUpdatingCourse] = useState(null);
  const [reviewingRequestId, setReviewingRequestId] = useState(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [uploadingHeroBg, setUploadingHeroBg] = useState(false);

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
        api.get('/admin/settings'),
        api.get('/admin/instructor-requests'),
        api.get('/admin/reports'),
        api.get('/admin/contact-messages')
      ]);

      const [
        statsRes,
        usersRes,
        certsRes,
        coursesRes,
        catsRes,
        settingsRes,
        reqRes,
        reportsRes,
        messagesRes
      ] = results;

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
      if (reqRes.status === 'fulfilled' && reqRes.value.data.success) {
        setInstructorRequests(reqRes.value.data.data.requests || []);
      }
      if (reportsRes.status === 'fulfilled' && reportsRes.value.data.success) {
        setReports(reportsRes.value.data.data.reports || []);
      }
      if (messagesRes.status === 'fulfilled' && messagesRes.value.data.success) {
        setContactMessages(messagesRes.value.data.data.messages || []);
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
        await refreshStatsOnly();
        toast.success(`User role updated to ${newRole}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update user role');
    } finally {
      setUpdatingUser(null);
    }
  };

  const handleUserStatusToggle = async (userObj) => {
    const nextStatus = userObj.status === 'inactive' ? 'active' : 'inactive';
    setUpdatingUser(userObj.id);
    try {
      const res = await api.patch(`/admin/users/${userObj.id}/status`, { status: nextStatus });
      if (res.data.success) {
        setUsers((prev) =>
          prev.map((u) => (u.id === userObj.id ? { ...u, status: nextStatus } : u))
        );
        toast.success(`Account ${nextStatus === 'active' ? 'activated' : 'deactivated'}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update user status');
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

  const handleReviewInstructorRequest = async (reqItem, action) => {
    setReviewingRequestId(reqItem.id);
    try {
      const res = await api.patch(`/admin/instructor-requests/${reqItem.id}`, { action });
      if (res.data.success) {
        toast.success(res.data.message);
        await fetchAdminData();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to process request');
    } finally {
      setReviewingRequestId(null);
    }
  };

  const handleUpdateReportStatus = async (reportId, status) => {
    try {
      const res = await api.patch(`/admin/reports/${reportId}`, { status });
      if (res.data.success) {
        setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, status } : r)));
        await refreshStatsOnly();
        toast.success(`Report marked as ${status}`);
      }
    } catch {
      toast.error('Failed to update report');
    }
  };

  const handleSendContactReply = async (messageId) => {
    const cleanReply = replyDraft.trim();
    if (!cleanReply) {
      setReplyError('Please enter your reply before sending.');
      return;
    }
    setReplyError('');
    setSendingReply(true);
    try {
      const res = await api.post(`/admin/contact-messages/${messageId}/reply`, { reply: cleanReply });
      if (res.data.success) {
        const updatedMsg = res.data.data.message;
        setContactMessages((prev) =>
          prev.map((m) => (m.id === messageId ? updatedMsg : m))
        );
        setReplyingMsgId(null);
        setReplyDraft('');
        setReplyError('');
        toast.success(res.data.message || 'Reply emailed to sender!');
      }
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Failed to send reply email.';
      setReplyError(errMsg);
      toast.error(errMsg);
    } finally {
      setSendingReply(false);
    }
  };

  const handleDeleteContactMessage = async (messageId) => {
    try {
      const res = await api.delete(`/admin/contact-messages/${messageId}`);
      if (res.data.success) {
        setContactMessages((prev) => prev.filter((m) => m.id !== messageId));
        if (replyingMsgId === messageId) {
          setReplyingMsgId(null);
          setReplyDraft('');
        }
        toast.info('Contact message deleted');
      }
    } catch {
      toast.error('Failed to delete contact message');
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

  const handleUploadHeroBgImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      toast.error('Background image must be 8MB or smaller.');
      return;
    }

    setUploadingHeroBg(true);
    try {
      const optimizedDataUrl = await compressImageFile(file, { maxWidth: 1600, quality: 0.82 });
      setSettingDraft((prev) => ({ ...prev, hero_bg_image: optimizedDataUrl }));
      toast.success('Hero background image ready! Adjust transparency if needed, then click "Save & Apply Live".');
    } catch (err) {
      toast.error(err.message || 'Could not process background image');
    } finally {
      setUploadingHeroBg(false);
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

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      !userSearch.trim() ||
      u.name?.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email?.toLowerCase().includes(userSearch.toLowerCase());
    const matchesRole = !roleFilter || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const pendingRequests = instructorRequests.filter((r) => r.status === 'pending');
  const openReports = reports.filter((r) => r.status === 'open');
  const openMessages = contactMessages.filter((m) => m.status === 'open');

  const studentCount =
    stats?.users?.find((u) => u.role_name === 'student')?.count ??
    users.filter((u) => u.role === 'student').length;
  const instructorCount =
    stats?.users?.find((u) => u.role_name === 'instructor')?.count ??
    users.filter((u) => u.role === 'instructor').length;

  const monthlyActivity = stats?.monthlyActivity || [];
  const maxChartVal = Math.max(
    1,
    ...monthlyActivity.flatMap((m) => [m.newUsers || 0, m.enrollments || 0])
  );

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'users', label: 'Users and roles', icon: Users },
    {
      id: 'requests',
      label: 'Instructor requests',
      icon: UserCheck,
      badge: pendingRequests.length
    },
    { id: 'courses', label: 'Courses', icon: BookOpen },
    { id: 'categories', label: 'Categories', icon: Layers },
    { id: 'certificates', label: 'Certificate records', icon: Award },
    {
      id: 'reports',
      label: 'Reported content',
      icon: Flag,
      badge: openReports.length
    },
    {
      id: 'messages',
      label: 'Contact messages',
      icon: Mail,
      badge: openMessages.length
    },
    { id: 'settings', label: 'Site settings', icon: Sliders },
    { id: 'profile', label: 'Profile', icon: User, to: '/profile' }
  ];

  const renderUserStatusBadge = (u) => {
    if (u.status === 'inactive') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500">
          Inactive
        </span>
      );
    }
    if (u.instructor_request_status === 'pending') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700">
          Pending
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
        Active
      </span>
    );
  };

  const renderUsersTable = (limitRows = null) => {
    const rows = limitRows ? filteredUsers.slice(0, limitRows) : filteredUsers;
    return (
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-sm font-extrabold text-slate-900">Users</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search users"
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            {!limitRows && (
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
            )}

            <button
              type="button"
              onClick={() => setUserModalState({ open: true, user: null })}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
            >
              <UserPlus className="h-3.5 w-3.5" /> Add user
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-3 px-5 font-bold">Name</th>
                <th className="py-3 px-5 font-bold">Email</th>
                <th className="py-3 px-5 font-bold">Role</th>
                <th className="py-3 px-5 font-bold">Status</th>
                <th className="py-3 px-5 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((u) => {
                const isSelf = Number(u.id) === Number(currentAdmin?.id);
                return (
                  <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-5 font-bold text-slate-900">
                      {u.name}
                      {isSelf && <span className="ml-1.5 text-[10px] text-brand-600 font-semibold">(You)</span>}
                    </td>
                    <td className="py-3.5 px-5 text-slate-500">{u.email}</td>
                    <td className="py-3.5 px-5">
                      <select
                        value={u.role}
                        disabled={updatingUser === u.id || isSelf}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-medium text-slate-700 capitalize disabled:opacity-60"
                      >
                        <option value="student">Student</option>
                        <option value="instructor">Instructor</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-5">{renderUserStatusBadge(u)}</td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setUserModalState({ open: true, user: u })}
                          className="px-2.5 py-1 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-[11px]"
                        >
                          Edit
                        </button>

                        {!isSelf && (
                          <button
                            type="button"
                            disabled={updatingUser === u.id}
                            onClick={() => handleUserStatusToggle(u)}
                            className="px-2.5 py-1 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-[11px]"
                          >
                            {u.status === 'inactive' ? 'Activate' : 'Deactivate'}
                          </button>
                        )}

                        {!isSelf &&
                          (confirmDeleteUserId === u.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={updatingUser === u.id}
                                onClick={() => handleDeleteUser(u.id)}
                                className="px-2.5 py-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-[11px]"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteUserId(null)}
                                className="px-2 py-1 rounded-xl bg-slate-100 text-slate-600 text-[11px]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteUserId(u.id)}
                              className="p-1.5 rounded-xl text-rose-600 hover:bg-rose-50"
                              title="Delete account"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <DashboardShell
      navItems={navItems}
      activeId={activeSection}
      onSelect={setActiveSection}
      title="Administrator dashboard"
      subtitle="Platform overview, users and moderation."
      headerActions={
        <button
          type="button"
          onClick={fetchAdminData}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-brand-600" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* SECTION 1: DASHBOARD OVERVIEW */}
          {activeSection === 'dashboard' && (
            <div className="space-y-6">
              {/* 4 Stat Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                  <p className="text-sm text-slate-600 font-semibold">Students</p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-1">{studentCount}</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                  <p className="text-sm text-slate-600 font-semibold">Instructors</p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-1">{instructorCount}</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                  <p className="text-sm text-slate-600 font-semibold">Courses</p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-1">
                    {stats?.courses?.total_courses || courses.length}
                  </p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                  <p className="text-sm text-slate-600 font-semibold">Lessons</p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-1">{stats?.lessonsCount || 0}</p>
                </div>
              </div>

              {/* Middle 2 Columns: Activity by month + Instructor requests */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Activity Bar Chart */}
                <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2 mb-6">
                    <h2 className="text-sm font-extrabold text-slate-900">Activity by month</h2>
                    <div className="flex items-center gap-4 text-[11px] text-slate-500 font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-brand-600" /> New users
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-brand-300" /> Enrollments
                      </span>
                    </div>
                  </div>

                  <div className="h-36 flex items-end justify-between gap-3 px-2 pt-2">
                    {monthlyActivity.map((m) => {
                      const userPct = Math.max(8, Math.round(((m.newUsers || 0) / maxChartVal) * 100));
                      const enrollPct = Math.max(8, Math.round(((m.enrollments || 0) / maxChartVal) * 100));
                      return (
                        <div key={m.ym} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                          <div className="flex items-end gap-1.5 w-full justify-center h-28">
                            <div
                              title={`${m.label}: ${m.newUsers} new users`}
                              className="w-3 sm:w-4 bg-brand-600 rounded-t-md transition-all"
                              style={{ height: `${m.newUsers > 0 ? userPct : 6}%` }}
                            />
                            <div
                              title={`${m.label}: ${m.enrollments} enrollments`}
                              className="w-3 sm:w-4 bg-brand-300 rounded-t-md transition-all"
                              style={{ height: `${m.enrollments > 0 ? enrollPct : 6}%` }}
                            />
                          </div>
                          <span className="text-[11px] text-slate-400 font-medium">{m.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Instructor Requests */}
                <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-extrabold text-slate-900">Instructor requests</h2>
                    {pendingRequests.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveSection('requests')}
                        className="text-[11px] font-semibold text-brand-600 hover:underline"
                      >
                        View all
                      </button>
                    )}
                  </div>

                  {pendingRequests.length === 0 ? (
                    <p className="text-xs text-slate-400 py-8 text-center">
                      No pending instructor elevation requests.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {pendingRequests.slice(0, 3).map((reqItem) => (
                        <div key={reqItem.id} className="py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">{reqItem.name}</p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {reqItem.expertise || 'Requested instructor role'}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={reviewingRequestId === reqItem.id}
                              onClick={() => handleReviewInstructorRequest(reqItem, 'approve')}
                              className="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-[11px] font-semibold"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={reviewingRequestId === reqItem.id}
                              onClick={() => handleReviewInstructorRequest(reqItem, 'reject')}
                              className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11px] font-semibold"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Users Directory Preview Table */}
              {renderUsersTable(6)}

              {/* Bottom 2 Columns: Reported content + Certificate records */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-extrabold text-slate-900">Reported content</h3>
                    {reports.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveSection('reports')}
                        className="text-[11px] font-semibold text-brand-600 hover:underline"
                      >
                        Manage queue
                      </button>
                    )}
                  </div>
                  {openReports.length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center">No open content reports.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {openReports.slice(0, 3).map((rep) => (
                        <div key={rep.id} className="py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {rep.course_title} {rep.lesson_title ? `· ${rep.lesson_title}` : ''}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">Reason: {rep.reason}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveSection('reports')}
                            className="px-3 py-1 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11px] font-semibold shrink-0"
                          >
                            Review
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-extrabold text-slate-900">Certificate records</h3>
                    {certificates.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveSection('certificates')}
                        className="text-[11px] font-semibold text-brand-600 hover:underline"
                      >
                        View all
                      </button>
                    )}
                  </div>
                  {certificates.length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center">No certificates issued yet.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {certificates.slice(0, 3).map((cert) => (
                        <div key={cert.id} className="py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <Link
                              to={`/verify/${cert.certificate_code}`}
                              className="text-xs font-bold text-slate-900 hover:text-brand-600 truncate block"
                            >
                              {cert.student_name} · {cert.course_title}
                            </Link>
                            <p className="text-[11px] font-mono text-slate-400">{cert.certificate_code}</p>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold shrink-0">
                            Valid
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: FULL USERS & ROLES */}
          {activeSection === 'users' && renderUsersTable(null)}

          {/* SECTION 3: INSTRUCTOR REQUESTS */}
          {activeSection === 'requests' && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-4">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">Instructor Account Requests</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Review learners requesting educator access to author courses, exercises, and quizzes.
                </p>
              </div>
              {instructorRequests.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">No instructor requests submitted yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {instructorRequests.map((reqItem) => (
                    <div key={reqItem.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900">{reqItem.name}</span>
                          <span className="text-[11px] text-slate-400">{reqItem.email}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${
                              reqItem.status === 'pending'
                                ? 'bg-amber-50 text-amber-700'
                                : reqItem.status === 'approved'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {reqItem.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          Topic: {reqItem.expertise || 'General Web Development'}
                        </p>
                      </div>

                      {reqItem.status === 'pending' && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={reviewingRequestId === reqItem.id}
                            onClick={() => handleReviewInstructorRequest(reqItem, 'approve')}
                            className="px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                          >
                            Approve & Promote
                          </button>
                          <button
                            type="button"
                            disabled={reviewingRequestId === reqItem.id}
                            onClick={() => handleReviewInstructorRequest(reqItem, 'reject')}
                            className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SECTION 4: COURSES & THUMBNAILS */}
          {activeSection === 'courses' && (
            <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs">
              <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Courses &amp; Thumbnail Management</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Update course thumbnails (URL or file upload), edit course details, and toggle draft/published.
                  </p>
                </div>
                <Link
                  to="/instructor"
                  className="px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                >
                  Open Instructor Studio
                </Link>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50/70 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-5">Thumbnail</th>
                      <th className="py-3 px-5">Course</th>
                      <th className="py-3 px-5">Instructor</th>
                      <th className="py-3 px-5">Stats</th>
                      <th className="py-3 px-5">Status</th>
                      <th className="py-3 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {courses.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-3 px-5">
                          {c.thumbnail_url ? (
                            <img
                              src={c.thumbnail_url}
                              alt={c.title}
                              className="h-10 w-18 rounded-lg object-cover border border-slate-200"
                            />
                          ) : (
                            <div className="h-10 w-18 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-[10px] text-slate-400">
                              None
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-5 font-bold text-slate-900">
                          <Link to={`/courses/${c.id}`} className="hover:text-brand-600">
                            {c.title}
                          </Link>
                          <p className="text-[11px] font-normal text-slate-400">{c.category_name}</p>
                        </td>
                        <td className="py-3.5 px-5">{c.instructor_name}</td>
                        <td className="py-3.5 px-5">
                          {c.lesson_count} lessons · {c.student_count} students
                        </td>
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
                        <td className="py-3.5 px-5">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingCourse(c)}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11px] font-semibold"
                            >
                              <Pencil className="h-3 w-3" /> Edit / Thumbnail
                            </button>
                            <button
                              type="button"
                              disabled={updatingCourse === c.id}
                              onClick={() =>
                                handleCourseStatusChange(c.id, c.status === 'published' ? 'draft' : 'published')
                              }
                              className={`px-3 py-1 rounded-xl text-[11px] font-semibold ${
                                c.status === 'published'
                                  ? 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                                  : 'bg-brand-600 hover:bg-brand-700 text-white'
                              }`}
                            >
                              {c.status === 'published' ? 'Set Draft' : 'Publish'}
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

          {/* SECTION 5: CATEGORIES */}
          {activeSection === 'categories' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs">
                <div className="p-5 border-b border-slate-100">
                  <h2 className="text-sm font-extrabold text-slate-900">Curriculum Categories</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Dynamically populates Navbar, Homepage chips, and Catalog filters.
                  </p>
                </div>
                <div className="divide-y divide-slate-100">
                  {categories.map((cat) => (
                    <div key={cat.id} className="p-4 px-5 flex items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-xs font-bold text-slate-900">{cat.name}</h3>
                          <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                            /{cat.slug}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">{cat.description || 'No description'}</p>
                        <span className="inline-block text-[10px] font-semibold text-brand-600 mt-1">
                          {cat.course_count} assigned course{Number(cat.course_count) === 1 ? '' : 's'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <form onSubmit={handleCreateCategory} className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4 h-fit">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Plus className="h-4 w-4 text-brand-600" /> Add Category
                </h3>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category Name</label>
                  <input
                    type="text"
                    value={newCategory.name}
                    onChange={(e) => setNewCategory((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. TypeScript"
                    required
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                  <textarea
                    rows={3}
                    value={newCategory.description}
                    onChange={(e) => setNewCategory((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Displayed in Catalog..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={creatingCategory}
                  className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-xl transition-colors"
                >
                  {creatingCategory ? 'Adding...' : 'Create Category'}
                </button>
              </form>
            </div>
          )}

          {/* SECTION 6: CERTIFICATES */}
          {activeSection === 'certificates' && (
            <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs">
              <div className="p-5 border-b border-slate-100">
                <h2 className="text-sm font-extrabold text-slate-900">Certificate Records ({certificates.length})</h2>
              </div>
              {certificates.length === 0 ? (
                <p className="text-xs text-slate-400 p-10 text-center">No certificates minted yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-600">
                    <thead className="bg-slate-50/70 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-100">
                      <tr>
                        <th className="py-3 px-5">Code</th>
                        <th className="py-3 px-5">Student</th>
                        <th className="py-3 px-5">Course</th>
                        <th className="py-3 px-5">Issued</th>
                        <th className="py-3 px-5 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {certificates.map((cert) => (
                        <tr key={cert.id} className="hover:bg-slate-50/50">
                          <td className="py-3.5 px-5 font-mono font-bold text-slate-900">{cert.certificate_code}</td>
                          <td className="py-3.5 px-5">
                            <p className="font-semibold text-slate-900">{cert.student_name}</p>
                            <p className="text-[10px] text-slate-400">{cert.student_email}</p>
                          </td>
                          <td className="py-3.5 px-5">{cert.course_title}</td>
                          <td className="py-3.5 px-5">{new Date(cert.issued_at).toLocaleDateString()}</td>
                          <td className="py-3.5 px-5 text-right">
                            <Link
                              to={`/verify/${cert.certificate_code}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold"
                            >
                              Valid <ExternalLink className="h-3 w-3" />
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

          {/* SECTION 7: REPORTED CONTENT */}
          {activeSection === 'reports' && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-4">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">Reported Content Queue</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Issues flagged by learners inside interactive lessons.
                </p>
              </div>
              {reports.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">No reported content issues.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {reports.map((rep) => (
                    <div key={rep.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900">
                            {rep.course_title} {rep.lesson_title ? `· ${rep.lesson_title}` : ''}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${
                              rep.status === 'open'
                                ? 'bg-amber-50 text-amber-700'
                                : rep.status === 'resolved'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {rep.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">Reason: {rep.reason}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Reported by {rep.reporter_name || 'Learner'} on {new Date(rep.created_at).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {rep.lesson_id && (
                          <Link
                            to={`/lessons/${rep.lesson_id}`}
                            className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                          >
                            Inspect Lesson
                          </Link>
                        )}
                        {rep.status === 'open' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleUpdateReportStatus(rep.id, 'resolved')}
                              className="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                            >
                              Mark Resolved
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateReportStatus(rep.id, 'dismissed')}
                              className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold"
                            >
                              Dismiss
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SECTION 7B: CONTACT MESSAGES & EMAIL REPLIES */}
          {activeSection === 'messages' && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Contact Messages ({contactMessages.length})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Questions and comments sent from the public Contact page. Reply to email the sender directly.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={fetchAdminData}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Refresh
                </button>
              </div>

              {contactMessages.length === 0 ? (
                <p className="text-xs text-slate-400 py-10 text-center">No contact messages received yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {contactMessages.map((msg) => {
                    const isReplying = replyingMsgId === msg.id;
                    return (
                      <div key={msg.id} className="py-5 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-slate-900">{msg.subject}</span>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                                  msg.status === 'open'
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                {msg.status === 'open' ? 'Needs Reply' : 'Replied'}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500">
                              From <strong className="text-slate-800">{msg.name}</strong> ({msg.email}) ·{' '}
                              {new Date(msg.created_at).toLocaleString()}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setReplyError('');
                                if (isReplying) {
                                  setReplyingMsgId(null);
                                  setReplyDraft('');
                                } else {
                                  setReplyingMsgId(msg.id);
                                  setReplyDraft(msg.admin_reply || '');
                                }
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition-colors"
                            >
                              <Mail className="h-3.5 w-3.5" />
                              {isReplying ? 'Close' : msg.status === 'replied' ? 'Send Another Reply' : 'Reply by Email'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteContactMessage(msg.id)}
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                              title="Delete message"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                          {msg.message}
                        </div>

                        {msg.admin_reply && !isReplying && (
                          <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                            <p className="font-bold text-emerald-800">
                              Admin Reply{msg.replied_by_name ? ` (${msg.replied_by_name})` : ''}{' '}
                              {msg.replied_at ? `· ${new Date(msg.replied_at).toLocaleString()}` : ''}
                            </p>
                            <p className="whitespace-pre-wrap leading-relaxed">{msg.admin_reply}</p>
                          </div>
                        )}

                        {isReplying && (
                          <div className="p-4 rounded-2xl bg-brand-50/40 border border-brand-200 space-y-3">
                            <label className="block text-xs font-bold text-slate-800">
                              Email reply to {msg.name} ({msg.email})
                            </label>
                            {replyError && (
                              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                                {replyError}
                              </div>
                            )}
                            <textarea
                              rows={4}
                              value={replyDraft}
                              onChange={(e) => setReplyDraft(e.target.value)}
                              placeholder={`Write your answer for "${msg.subject}"...`}
                              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 resize-y"
                            />
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setReplyingMsgId(null);
                                  setReplyDraft('');
                                  setReplyError('');
                                }}
                                className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={sendingReply}
                                onClick={() => handleSendContactReply(msg.id)}
                                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-xs font-semibold"
                              >
                                <Send className="h-3.5 w-3.5" />
                                {sendingReply ? 'Sending Email...' : 'Send Email Reply'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SECTION 8: DYNAMIC SITE SETTINGS */}
          {activeSection === 'settings' && (
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Dynamic Site &amp; Feature Settings</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Every setting updates MySQL and applies live across Header, Footer, Homepage, Catalog, and Quizzes.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shrink-0"
                >
                  <Save className="h-4 w-4" />
                  {savingSettings ? 'Applying...' : 'Save & Apply Live'}
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {['branding', 'homepage', 'features', 'assessment'].map((group) => {
                  const items = platformSettings.filter((s) => s.setting_group === group);
                  if (items.length === 0) return null;
                  return (
                    <div key={group} className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
                      <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-3">
                        {GROUP_LABELS[group] || group}
                      </h3>
                      <div className="space-y-3.5">
                        {items.map((item) => (
                          <div key={item.setting_key}>
                            {item.setting_type === 'boolean' ? (
                              <label className="flex items-center justify-between gap-4 p-3 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer">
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
                                  placeholder={group === 'homepage' ? 'Leave blank to hide on homepage' : ''}
                                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                                />
                              </div>
                            ) : item.setting_key === 'hero_bg_color' ? (
                              <div className="space-y-2">
                                <label className="block text-xs font-semibold text-slate-700">
                                  {item.label}
                                </label>
                                <div className="flex items-center gap-2">
                                  <input
                                    type="color"
                                    value={
                                      /^#[0-9a-f]{6}$/i.test(settingDraft[item.setting_key] || '')
                                        ? settingDraft[item.setting_key]
                                        : DEFAULT_HERO_BG
                                    }
                                    onChange={(e) =>
                                      setSettingDraft((prev) => ({
                                        ...prev,
                                        [item.setting_key]: e.target.value
                                      }))
                                    }
                                    className="h-9 w-12 rounded-lg border border-slate-200 cursor-pointer p-0.5 bg-white shrink-0"
                                    title="Pick solid hero background color"
                                  />
                                  <input
                                    type="text"
                                    value={settingDraft[item.setting_key] ?? ''}
                                    onChange={(e) =>
                                      setSettingDraft((prev) => ({
                                        ...prev,
                                        [item.setting_key]: e.target.value
                                      }))
                                    }
                                    placeholder="#080c1c or linear-gradient(...)"
                                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono"
                                  />
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {HERO_BG_PRESETS.map((preset) => (
                                    <button
                                      key={preset.value}
                                      type="button"
                                      onClick={() =>
                                        setSettingDraft((prev) => ({
                                          ...prev,
                                          [item.setting_key]: preset.value
                                        }))
                                      }
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                                        settingDraft[item.setting_key] === preset.value
                                          ? 'border-brand-600 bg-brand-50 text-brand-700'
                                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                      }`}
                                    >
                                      <span
                                        className="h-3 w-3 rounded-full border border-slate-300"
                                        style={{ backgroundColor: preset.value }}
                                      />
                                      {preset.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            ) : item.setting_key === 'hero_bg_image' ? (
                              <div className="space-y-2.5">
                                <label className="block text-xs font-semibold text-slate-700">
                                  {item.label}
                                </label>
                                <div className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={settingDraft[item.setting_key] ?? ''}
                                    onChange={(e) =>
                                      setSettingDraft((prev) => ({
                                        ...prev,
                                        [item.setting_key]: e.target.value
                                      }))
                                    }
                                    placeholder="https://... or upload image (leave blank to use background color)"
                                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                                  />
                                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer shrink-0">
                                    <Upload className="h-3.5 w-3.5" />
                                    {uploadingHeroBg ? 'Loading...' : 'Upload'}
                                    <input
                                      type="file"
                                      accept="image/png,image/jpeg,image/webp,image/gif"
                                      onChange={handleUploadHeroBgImage}
                                      disabled={uploadingHeroBg}
                                      className="hidden"
                                    />
                                  </label>
                                  {settingDraft[item.setting_key] && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSettingDraft((prev) => ({ ...prev, [item.setting_key]: '' }))
                                      }
                                      className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                                      title="Clear background image"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>

                                {settingDraft[item.setting_key]?.trim() && (
                                  <div
                                    style={getHeroBaseStyle(settingDraft)}
                                    className="relative h-24 w-full rounded-xl overflow-hidden border border-slate-200 flex items-center justify-center"
                                  >
                                    <img
                                      src={settingDraft[item.setting_key]}
                                      alt="Hero background preview"
                                      style={{ opacity: getHeroImageOpacity(settingDraft) }}
                                      className="absolute inset-0 w-full h-full object-cover object-center"
                                    />
                                    <div className="absolute inset-0 bg-black/25" />
                                    <span className="relative z-10 text-xs font-bold text-white drop-shadow">
                                      Live Hero Background Preview ({getHeroImageOpacityPercent(settingDraft)}% visibility)
                                    </span>
                                  </div>
                                )}
                              </div>
                            ) : item.setting_key === 'hero_bg_opacity' ? (
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <label className="block text-xs font-semibold text-slate-700">
                                    {item.label}
                                  </label>
                                  <span className="text-xs font-bold text-brand-600">
                                    {getHeroImageOpacityPercent(settingDraft)}%
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min="0"
                                  max="100"
                                  step="5"
                                  value={getHeroImageOpacityPercent(settingDraft)}
                                  onChange={(e) =>
                                    setSettingDraft((prev) => ({
                                      ...prev,
                                      [item.setting_key]: e.target.value
                                    }))
                                  }
                                  className="w-full accent-brand-600 cursor-pointer"
                                />
                                <div className="flex justify-between text-[10px] text-slate-400">
                                  <span>0% (More transparent)</span>
                                  <span>55% (Balanced)</span>
                                  <span>100% (Full image)</span>
                                </div>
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
                                  placeholder={group === 'homepage' ? 'Leave blank to hide on homepage' : ''}
                                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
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
    </DashboardShell>
  );
}
