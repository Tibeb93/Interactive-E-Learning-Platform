import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { Lock, Mail, AlertCircle, ArrowRight, Eye, EyeOff, ChevronDown } from 'lucide-react';

export default function LoginPage() {
  const { login } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showDemo, setShowDemo] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await login(email, password);
      if (res.success) {
        navigate(from, { replace: true });
      } else {
        setError(res.error || 'Failed to sign in. Please verify your credentials.');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Connection error. Ensure backend is running.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('password');
  };

  return (
    <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50">
      <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
        <div className="mb-6">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
            {settings.site_name || 'CodeLearn'}
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">Log In</h1>
          <p className="text-xs text-slate-500 mt-1">Sign in to resume your lessons, exercises, and certificates.</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
            <div className="relative">
              <Mail className="h-4 w-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700">Password</label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-brand-600 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="h-4 w-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full mt-2 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-full text-sm transition-colors flex items-center justify-center gap-2"
          >
            {submitting ? 'Signing In...' : 'Log In'} <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {settings.enable_registration && (
          <p className="text-center text-xs text-slate-500 mt-6">
            New to {settings.site_name || 'CodeLearn'}?{' '}
            <Link to="/register" className="font-semibold text-brand-600 hover:underline">
              Create a free account
            </Link>
          </p>
        )}

        {/* Collapsible Demo Helper (Clean & Non-Intrusive) */}
        <div className="mt-6 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setShowDemo((p) => !p)}
            className="w-full flex items-center justify-center gap-1 text-[11px] font-medium text-slate-400 hover:text-slate-600"
          >
            <span>Quick Demo Accounts</span>
            <ChevronDown className={`h-3 w-3 transition-transform ${showDemo ? 'rotate-180' : ''}`} />
          </button>

          {showDemo && (
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[
                { label: 'Student', email: 'student@elearning.test' },
                { label: 'Instructor', email: 'instructor@elearning.test' },
                { label: 'Admin', email: 'admin@elearning.test' }
              ].map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email)}
                  className="py-1.5 px-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700 transition-colors"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
