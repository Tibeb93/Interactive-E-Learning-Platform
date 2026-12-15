import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Award, CheckCircle2, Download, Printer, ShieldCheck, Calendar, Search } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import api from '../../services/api';

export default function CertificateVerifyPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { settings } = useSettings();

  const [lookupCode, setLookupCode] = useState(code || '');
  const [cert, setCert] = useState(null);
  const [loading, setLoading] = useState(Boolean(code));
  const [error, setError] = useState('');

  useEffect(() => {
    setLookupCode(code || '');
    if (!code) {
      setCert(null);
      setError('');
      setLoading(false);
      return;
    }

    async function verify() {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/certificates/verify/${code}`);
        if (res.data.success) {
          setCert(res.data.data.certificate);
        }
      } catch (err) {
        setCert(null);
        setError(err.response?.data?.error || 'Certificate not found or invalid.');
      } finally {
        setLoading(false);
      }
    }
    verify();
  }, [code]);

  const handleLookupSubmit = (e) => {
    e.preventDefault();
    const cleaned = lookupCode.trim();
    if (cleaned) {
      navigate(`/verify/${encodeURIComponent(cleaned)}`);
    }
  };

  const handleDownloadPDF = () => {
    const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
    window.open(`${apiBase}/certificates/${code}/pdf`, '_blank');
  };

  const handlePrintCertificate = () => {
    window.print();
  };

  useEffect(() => {
    if (!loading && cert && searchParams.get('print') === '1') {
      const timer = setTimeout(() => window.print(), 250);
      return () => clearTimeout(timer);
    }
  }, [loading, cert, searchParams]);

  if (!settings.enable_public_verify) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center flex-1">
        <h2 className="text-2xl font-bold text-slate-900">Verification Disabled</h2>
        <p className="text-slate-500 text-sm mt-2">
          Public certificate verification has been temporarily disabled by the platform administrator.
        </p>
        <Link to="/" className="text-brand-600 font-semibold mt-6 inline-block text-sm">
          Return to Homepage
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 w-full space-y-8 print:max-w-none print:p-0 print:space-y-0">
      {/* Functional Verification Lookup Bar */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm text-center print:hidden">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold mb-3">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Official Credential Registry
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Verify a Certificate</h1>
        <p className="text-xs text-slate-500 mt-1">
          Enter a certificate ID (e.g. CERT-2026-XXXXXXXX) to verify authenticity in the {settings.site_name || 'CodeLearn'} database.
        </p>

        <form onSubmit={handleLookupSubmit} className="mt-5 flex flex-col sm:flex-row gap-2 max-w-lg mx-auto">
          <div className="relative flex-1">
            <Search className="h-4 w-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value)}
              placeholder="Enter certificate code..."
              required
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
          >
            Verify Credential
          </button>
        </form>
      </div>

      {loading && (
        <div className="flex items-center justify-center p-12">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
        </div>
      )}

      {!loading && code && (error || !cert) && (
        <div className="bg-white rounded-3xl border border-rose-200 p-8 text-center shadow-sm">
          <div className="h-14 w-14 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-3">
            <Award className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-800">Invalid Credential</h2>
          <p className="text-slate-500 text-xs mt-1">
            {error || 'This certificate code could not be verified in the public registry.'}
          </p>
        </div>
      )}

      {!loading && cert && (
        <div className="space-y-6 print:space-y-0">
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between print:hidden">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0" />
              <div>
                <h3 className="font-bold text-emerald-900 text-sm">Verified Authentic Credential</h3>
                <p className="text-xs text-emerald-700">
                  Official certificate issued by {settings.site_name || 'CodeLearn'} verified against database record.
                </p>
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-1 text-xs font-semibold text-emerald-800 bg-emerald-100/60 px-3 py-1 rounded-full">
              <ShieldCheck className="h-3.5 w-3.5" /> Registry Authenticated
            </div>
          </div>

          <div className="bg-white rounded-3xl border-2 border-brand-500 p-8 sm:p-12 shadow-md relative overflow-hidden text-center print:shadow-none print:rounded-2xl print:border-4 print:border-brand-600 print:p-12">
            <div className="text-xs uppercase font-bold tracking-widest text-brand-600 mb-2">
              {settings.site_name || 'CodeLearn'} Certification
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
              Certificate of Completion
            </h2>

            <p className="text-xs text-slate-400 mt-6 uppercase tracking-wider font-semibold">Proudly Awarded To</p>
            <p className="text-2xl sm:text-3xl font-bold text-brand-600 mt-1">{cert.student_name}</p>

            <p className="text-sm text-slate-600 mt-6 max-w-lg mx-auto">
              for successfully passing all modules, exercises, and the final certification assessment for:
            </p>

            <p className="text-xl sm:text-2xl font-bold text-slate-900 mt-2">{cert.course_title}</p>

            <div className="mt-10 pt-6 border-t border-slate-100 flex flex-wrap justify-center gap-8 text-xs text-slate-500">
              <div className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-slate-400" />
                <span>
                  Issued:{' '}
                  {new Date(cert.issued_at).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-mono">
                <span>ID: {cert.certificate_code}</span>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 print:hidden">
              <button
                type="button"
                onClick={handlePrintCertificate}
                className="inline-flex items-center gap-2 px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl text-sm shadow transition-all"
              >
                <Printer className="h-4 w-4" /> Print Certificate
              </button>
              <button
                type="button"
                onClick={handleDownloadPDF}
                className="inline-flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-sm shadow transition-all"
              >
                <Download className="h-4 w-4" /> Download Official PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
