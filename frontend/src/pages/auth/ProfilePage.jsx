import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { User, Mail, Shield, Save, ArrowLeft, FileText, Image, GraduationCap } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { toast } = useToast();

  const [name, setName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [expertise, setExpertise] = useState('');
  const [requestingRole, setRequestingRole] = useState(false);
  const [requestPending, setRequestPending] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setAvatarUrl(user.avatar_url || '');
      setBio(user.bio || '');
      setRequestPending(user.instructorRequest?.status === 'pending');
    }
  }, [user]);

  const handleRequestInstructor = async (e) => {
    e.preventDefault();
    setRequestingRole(true);
    try {
      const res = await api.post('/auth/request-instructor', { expertise });
      if (res.data.success) {
        setRequestPending(true);
        toast.success('Instructor request submitted for admin review!');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not submit instructor request');
    } finally {
      setRequestingRole(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Full name cannot be empty');
      return;
    }

    setSaving(true);
    try {
      const res = await api.put('/auth/profile', {
        name: name.trim(),
        avatar_url: avatarUrl.trim() || null,
        bio: bio.trim() || null
      });
      if (res.data.success) {
        updateUser(res.data.data.user);
        toast.success('Profile updated successfully!');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 w-full space-y-6">
      <div>
        <Link
          to={user?.role === 'admin' ? '/admin' : user?.role === 'instructor' ? '/instructor' : '/dashboard'}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-600 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
        </Link>
        <h1 className="text-3xl font-extrabold text-slate-900 mt-2">Account Profile</h1>
        <p className="text-slate-500 text-sm mt-1">Manage your personal details, avatar, and public instructor or student bio.</p>
      </div>

      {/* Profile Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row items-center gap-6">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={name}
            className="h-20 w-20 rounded-full object-cover border-2 border-slate-200 shrink-0"
          />
        ) : (
          <div className="h-20 w-20 rounded-full bg-brand-600 text-white font-extrabold text-2xl flex items-center justify-center shrink-0">
            {name ? name.charAt(0).toUpperCase() : 'U'}
          </div>
        )}

        <div className="text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <h2 className="text-xl font-bold text-slate-900">{user?.name}</h2>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 inline-flex items-center gap-1">
              <Shield className="h-3 w-3 text-slate-500" /> {user?.role}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 flex items-center justify-center sm:justify-start gap-1.5">
            <Mail className="h-3.5 w-3.5" /> {user?.email}
          </p>
        </div>
      </div>

      {/* Edit Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 text-slate-400" /> Full Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
            <Image className="h-3.5 w-3.5 text-slate-400" /> Avatar Image URL
          </label>
          <input
            type="url"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            placeholder="https://example.com/avatar.jpg"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 text-slate-400" /> Short Bio
          </label>
          <textarea
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell learners or instructors about your coding goals and background..."
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm transition-all"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving Profile...' : 'Save Profile Changes'}
          </button>
        </div>
      </form>

      {/* Request Instructor Access (For Students) */}
      {user?.role === 'student' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-brand-600" /> Become an Instructor
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Request educator permissions to publish interactive courses, exercises, and quizzes.
              </p>
            </div>
            {requestPending && (
              <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-[11px] font-semibold">
                Pending Admin Review
              </span>
            )}
          </div>

          {!requestPending && (
            <form onSubmit={handleRequestInstructor} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={expertise}
                onChange={(e) => setExpertise(e.target.value)}
                placeholder="Topics you want to teach (e.g. HTML5, CSS Grid, JS)"
                className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={requestingRole}
                className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold shrink-0"
              >
                {requestingRole ? 'Submitting...' : 'Request Instructor Account'}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
