import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { Lock, Mail, User, AlertCircle, ArrowRight, Eye, EyeOff, CheckCircle2, GraduationCap, RefreshCw } from 'lucide-react';
import PasswordRequirements from '../../components/common/PasswordRequirements';
import { validatePasswordStrength } from '../../utils/passwordValidator';
import api from '../../services/api';

export default function RegisterPage() {
  const { register } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [requestInstructor, setRequestInstructor] = useState(searchParams.get('role') === 'instructor');
  const [expertise, setExpertise] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [verificationState, setVerificationState] = useState(null);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const pwdCheck = validatePasswordStrength(password);
    if (!pwdCheck.valid) {
      setError(pwdCheck.error);
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await register(name, email, password, {
        requestInstructor,
        expertise
      });
      if (res.success) {
        if (res.requiresVerification) {
          setVerificationState({
            email: res.email,
            emailSent: res.emailSent,
            devVerifyUrl: res.devVerifyUrl || ''
          });
        } else {
          navigate('/dashboard');
        }
      } else {
        setError(res.error || 'Failed to create account.');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Connection error. Ensure backend is running.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!settings.enable_registration) {
    return (
      <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full bg-white p-8 rounded-2xl border border-slate-200 shadow-sm text-center">
          <h2 className="text-2xl font-bold text-slate-900">Registration Closed</h2>
          <p className="text-sm text-slate-500 mt-2">
            Public registration is currently disabled by the {settings.site_name || 'platform'} administrator.
          </p>
          <Link
            to="/login"
            className="mt-6 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-full"
          >
            Sign In Instead <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50">
      <div className="max-w-3xl w-full bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left Clean Value Panel */}
        <div className="md:col-span-5 bg-slate-900 text-white p-8 flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand-400">
              {settings.site_name || 'CodeLearn'}
            </span>
            <h1 className="text-2xl font-extrabold mt-2 leading-snug">
              Create your free learning account
            </h1>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              Save your lesson progress, run interactive code, and earn verified certificates.
            </p>

            <ul className="mt-6 space-y-3 text-xs text-slate-200">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-brand-400 shrink-0 mt-0.5" />
                <span>Step-by-step interactive tutorials</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-brand-400 shrink-0 mt-0.5" />
                <span>In-browser HTML, CSS &amp; JS sandbox</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-brand-400 shrink-0 mt-0.5" />
                <span>Instant exercise checks &amp; PDF certificates</span>
              </li>
            </ul>
          </div>

          <p className="text-[11px] text-slate-400 mt-8">
            Already registered?{' '}
            <Link to="/login" className="text-white font-semibold underline underline-offset-2">
              Log in here
            </Link>
          </p>
        </div>

        {/* Right Sign Up Form */}
        <div className="md:col-span-7 p-8">
          {verificationState ? (
            <div className="space-y-5 py-4">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs">
                  <h2 className="text-base font-extrabold text-slate-900">Verify your email address</h2>
                  <p className="text-emerald-800 leading-relaxed">
                    {verificationState.emailSent
                      ? `We sent a verification link to ${verificationState.email}. Open your inbox and click the link to activate your account.`
                      : `Account created for ${verificationState.email}. Verify your email before signing in.`}
                  </p>
                </div>
              </div>

              {verificationState.devVerifyUrl && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-2.5">
                  <p className="font-bold">Local Dev Verification Link (SMTP not configured)</p>
                  <p className="text-amber-800">
                    Click below to confirm this email address immediately, or configure SMTP in <code className="font-mono">backend/.env</code> for real inbox delivery:
                  </p>
                  <Link
                    to={verificationState.devVerifyUrl}
                    className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl text-xs transition-colors"
                  >
                    Verify Email Now <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  disabled={resending}
                  onClick={async () => {
                    setResending(true);
                    setResendMessage('');
                    try {
                      const r = await api.post('/auth/resend-verification', { email: verificationState.email });
                      if (r.data.success) {
                        setResendMessage(r.data.message);
                        if (r.data.data?.devVerifyUrl) {
                          setVerificationState((prev) => ({ ...prev, devVerifyUrl: r.data.data.devVerifyUrl }));
                        }
                      }
                    } catch (err) {
                      setResendMessage(err.response?.data?.error || 'Could not resend link.');
                    } finally {
                      setResending(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
                  {resending ? 'Sending...' : 'Resend verification email'}
                </button>

                <Link to="/login" className="text-xs font-semibold text-slate-600 hover:text-slate-900">
                  Go to Log in &rarr;
                </Link>
              </div>

              {resendMessage && (
                <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                  {resendMessage}
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h2 className="text-xl font-bold text-slate-900">Sign Up</h2>
                <p className="text-xs text-slate-500 mt-1">Fill in your details below to get started.</p>
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <div className="relative">
                <User className="h-4 w-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jane Doe"
                  className="w-full pl-10 pr-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
              </div>
            </div>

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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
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
              <PasswordRequirements password={password} />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm Password</label>
              <div className="relative">
                <Lock className="h-4 w-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full pl-10 pr-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requestInstructor}
                  onChange={(e) => setRequestInstructor(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-brand-600 focus:ring-brand-600"
                />
                <span className="text-xs text-slate-700">
                  <span className="font-semibold inline-flex items-center gap-1">
                    <GraduationCap className="h-3.5 w-3.5 text-brand-600" /> Request an instructor account
                  </span>
                  <span className="block text-[11px] text-slate-500">
                    Your account starts immediately as a learner while an administrator reviews your teaching request.
                  </span>
                </span>
              </label>

              {requestInstructor && (
                <input
                  type="text"
                  value={expertise}
                  onChange={(e) => setExpertise(e.target.value)}
                  placeholder="Primary topic you want to teach (e.g. React, CSS Grid, Python)"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
            >
              {submitting ? 'Creating Account...' : requestInstructor ? 'Register & Submit Request' : 'Create Free Account'} <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="text-center text-xs text-slate-500 mt-5 md:hidden">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-brand-600 hover:underline">
              Log in
            </Link>
          </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
