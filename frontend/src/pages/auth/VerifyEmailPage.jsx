import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Mail, ArrowRight, RefreshCw } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import api from '../../services/api';

export default function VerifyEmailPage() {
  const { settings } = useSettings();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [status, setStatus] = useState(token ? 'verifying' : 'idle'); // 'verifying' | 'success' | 'error' | 'idle'
  const [message, setMessage] = useState('');
  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendNotice, setResendNotice] = useState('');
  const [devVerifyUrl, setDevVerifyUrl] = useState('');

  useEffect(() => {
    let cancelled = false;
    if (!token) return;

    async function verify() {
      setStatus('verifying');
      try {
        const res = await api.post('/auth/verify-email', { token });
        if (cancelled) return;
        if (res.data.success) {
          setStatus('success');
          setMessage(res.data.message || 'Email verified successfully! You can now log in.');
        } else {
          setStatus('error');
          setMessage(res.data.error || 'Verification failed.');
        }
      } catch (err) {
        if (cancelled) return;
        setStatus('error');
        setMessage(err.response?.data?.error || 'Invalid or expired verification link.');
      }
    }

    verify();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleResend = async (e) => {
    e.preventDefault();
    if (!resendEmail.trim()) return;
    setResending(true);
    setResendNotice('');
    setDevVerifyUrl('');
    try {
      const res = await api.post('/auth/resend-verification', { email: resendEmail.trim() });
      if (res.data.success) {
        setResendNotice(res.data.message);
        if (res.data.data?.devVerifyUrl) {
          setDevVerifyUrl(res.data.data.devVerifyUrl);
        }
      }
    } catch (err) {
      setResendNotice(err.response?.data?.error || 'Could not resend verification email.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-[#f8f9fc]">
      <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
            {settings.site_name || 'CodeLearn'}
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">Email Verification</h1>
        </div>

        {status === 'verifying' && (
          <div className="py-8 flex flex-col items-center justify-center gap-3 text-center">
            <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-brand-600" />
            <p className="text-sm font-medium text-slate-600">Verifying your email address...</p>
          </div>
        )}

        {status === 'success' && (
          <div className="space-y-5">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Email Verified!</p>
                <p className="text-xs text-emerald-800 mt-1 leading-relaxed">{message}</p>
              </div>
            </div>

            <Link
              to="/login"
              className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 transition-colors"
            >
              Go to Log In <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {(status === 'error' || status === 'idle') && (
          <div className="space-y-5">
            {status === 'error' && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Verification could not be completed</p>
                  <p className="mt-0.5">{message}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleResend} className="space-y-3.5">
              <p className="text-xs text-slate-600 leading-relaxed">
                Enter your registered email address below to receive a fresh verification link.
              </p>
              <div className="relative">
                <Mail className="h-4 w-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type="email"
                  required
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
              </div>

              <button
                type="submit"
                disabled={resending}
                className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <RefreshCw className={`h-4 w-4 ${resending ? 'animate-spin' : ''}`} />
                {resending ? 'Sending Link...' : 'Resend Verification Email'}
              </button>
            </form>

            {resendNotice && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2">
                <p>{resendNotice}</p>
                {devVerifyUrl && (
                  <Link
                    to={devVerifyUrl}
                    className="inline-flex items-center gap-1.5 font-bold text-brand-600 hover:underline"
                  >
                    Open Local Dev Verification Link <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 text-center">
              <Link to="/login" className="text-xs font-semibold text-slate-600 hover:text-brand-600">
                Back to Log in
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
