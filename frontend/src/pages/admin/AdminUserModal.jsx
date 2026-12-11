import React, { useState, useEffect } from 'react';
import { X, Save, UserPlus } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import PasswordRequirements from '../../components/common/PasswordRequirements';
import { validatePasswordStrength } from '../../utils/passwordValidator';
import api from '../../services/api';

export default function AdminUserModal({ user, currentAdminId, onClose, onSaved }) {
  const { toast } = useToast();
  const isEditing = Boolean(user);

  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'student',
    password: '',
    avatar_url: '',
    bio: ''
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        email: user.email || '',
        role: user.role || 'student',
        password: '',
        avatar_url: user.avatar_url || '',
        bio: user.bio || ''
      });
    } else {
      setForm({
        name: '',
        email: '',
        role: 'student',
        password: '',
        avatar_url: '',
        bio: ''
      });
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isEditing || form.password.trim().length > 0) {
      const pwdCheck = validatePasswordStrength(form.password);
      if (!pwdCheck.valid) {
        toast.error(pwdCheck.error);
        return;
      }
    }
    setSaving(true);
    try {
      if (isEditing) {
        const res = await api.put(`/admin/users/${user.id}`, form);
        if (res.data.success) {
          toast.success('User account updated');
          onSaved(res.data.data.user, 'edit');
          onClose();
        }
      } else {
        const res = await api.post('/admin/users', form);
        if (res.data.success) {
          toast.success('New user account created');
          onSaved(res.data.data.user, 'create');
          onClose();
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save user account');
    } finally {
      setSaving(false);
    }
  };

  const isSelf = isEditing && Number(user.id) === Number(currentAdminId);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            {!isEditing && <UserPlus className="h-4 w-4 text-brand-600" />}
            {isEditing ? `Edit User: ${user.name}` : 'Create New User Account'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Role</label>
              <select
                value={form.role}
                disabled={isSelf}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold disabled:opacity-60"
              >
                <option value="student">Student</option>
                <option value="instructor">Instructor</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isEditing ? 'Reset Password (optional)' : 'Password (min 8 chars)'}
            </label>
            <input
              type="password"
              required={!isEditing}
              minLength={isEditing ? undefined : 8}
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              placeholder={isEditing ? 'Leave blank to keep existing password' : 'Enter strong password'}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-600"
            />
            {(!isEditing || form.password.length > 0) && (
              <PasswordRequirements password={form.password} />
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Avatar URL (optional)</label>
            <input
              type="text"
              value={form.avatar_url}
              onChange={(e) => setForm((p) => ({ ...p, avatar_url: e.target.value }))}
              placeholder="https://... or /uploads/..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Bio (optional)</label>
            <textarea
              rows={2}
              value={form.bio}
              onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-600"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
