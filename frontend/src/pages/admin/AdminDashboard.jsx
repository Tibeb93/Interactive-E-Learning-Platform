import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users, BookOpen, Award, CheckCircle, Shield, ExternalLink, RefreshCw, UserCheck } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

export default function AdminDashboard() {
  const { toast } = useToast();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('users'); // 'users' | 'courses' | 'certificates'
  const [updatingUser, setUpdatingUser] = useState(null);
  const [updatingCourse, setUpdatingCourse] = useState(null);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, certsRes, coursesRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users'),
        api.get('/admin/certificates'),
        api.get('/admin/courses')
      ]);

      if (statsRes.data.success) setStats(statsRes.data.data);
      if (usersRes.data.success) setUsers(usersRes.data.data.users);
      if (certsRes.data.success) setCertificates(certsRes.data.data.certificates);
      if (coursesRes.data.success) setCourses(coursesRes.data.data.courses);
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

  const handleRoleChange = async (userId, newRole) => {
    setUpdatingUser(userId);
    try {
      const res = await api.patch(`/admin/users/${userId}/role`, { role: newRole });
      if (res.data.success) {
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
        );
        toast.success(`User role successfully changed to ${newRole}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update user role');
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
        toast.success(`Course status updated to ${nextStatus}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update course status');
    } finally {
      setUpdatingCourse(null);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-16">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 w-full space-y-8">
      {/* Admin Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-xs font-semibold text-purple-600 uppercase tracking-wider flex items-center gap-1.5">
            <Shield className="h-4 w-4" /> System Administrator Console
          </span>
          <h1 className="text-3xl font-extrabold text-slate-900 mt-1">Platform Governance</h1>
          <p className="text-slate-500 text-sm mt-1">
            Monitor real-time system metrics, manage user role permissions, and audit verifiable credentials.
          </p>
        </div>

        <button
          onClick={fetchAdminData}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Data
        </button>
      </div>

      {/* Metrics Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500">Total Users</span>
            <div className="h-9 w-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{users.length}</div>
          <p className="text-[11px] text-slate-400 mt-1">Students, Instructors & Admins</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500">Total Courses</span>
            <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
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
        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 ${
            activeTab === 'users'
              ? 'bg-purple-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <UserCheck className="h-4 w-4" /> User Directory & Roles ({users.length})
        </button>

        <button
          onClick={() => setActiveTab('courses')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 ${
            activeTab === 'courses'
              ? 'bg-purple-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <BookOpen className="h-4 w-4" /> Course Moderation ({courses.length})
        </button>

        <button
          onClick={() => setActiveTab('certificates')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 ${
            activeTab === 'certificates'
              ? 'bg-purple-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Award className="h-4 w-4" /> Certificate Audit Registry ({certificates.length})
        </button>
      </div>

      {/* Tab 1: User Directory & Role Changer */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-900">Platform Users Directory</h2>
            <p className="text-xs text-slate-500 mt-0.5">Change user roles instantly. Roles update database permissions immediately.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200 font-semibold">
                <tr>
                  <th className="py-3 px-6">User</th>
                  <th className="py-3 px-6">Email</th>
                  <th className="py-3 px-6">Current Role</th>
                  <th className="py-3 px-6">Enrollments</th>
                  <th className="py-3 px-6">Joined Date</th>
                  <th className="py-3 px-6">Change Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <img
                          src={u.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=128&q=80'}
                          alt={u.name}
                          className="h-8 w-8 rounded-full object-cover border border-slate-200"
                        />
                        <span className="font-semibold text-slate-900">{u.name}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 font-mono">{u.email}</td>
                    <td className="py-4 px-6">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          u.role === 'admin'
                            ? 'bg-purple-50 text-purple-700 border border-purple-200'
                            : u.role === 'instructor'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-4 px-6 font-semibold">{u.enrollments_count}</td>
                    <td className="py-4 px-6">{new Date(u.created_at).toLocaleDateString()}</td>
                    <td className="py-4 px-6">
                      <select
                        value={u.role}
                        disabled={updatingUser === u.id}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
                      >
                        <option value="student">student</option>
                        <option value="instructor">instructor</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Course Moderation */}
      {activeTab === 'courses' && (
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-900">Course Catalog Moderation</h2>
            <p className="text-xs text-slate-500 mt-0.5">Publish reviewed courses to the public catalog or revert them to draft.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200 font-semibold">
                <tr>
                  <th className="py-3 px-6">Course Title</th>
                  <th className="py-3 px-6">Category</th>
                  <th className="py-3 px-6">Instructor</th>
                  <th className="py-3 px-6">Lessons / Enrolled</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {courses.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-6 font-semibold text-slate-900">
                      <Link to={`/courses/${c.id}`} className="hover:text-purple-700">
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
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Certificate Audit Registry */}
      {activeTab === 'certificates' && (
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-900">Certificate Audit Registry</h2>
            <p className="text-xs text-slate-500 mt-0.5">Publicly verifiable credentials issued by CodeLearn.</p>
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
                          className="inline-flex items-center gap-1 text-purple-600 font-semibold hover:text-purple-700"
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
    </div>
  );
}
