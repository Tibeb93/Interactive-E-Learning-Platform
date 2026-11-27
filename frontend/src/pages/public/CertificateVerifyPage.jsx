import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Award, CheckCircle2, Download, ShieldCheck, Calendar, User, BookOpen } from 'lucide-react';
import api from '../../services/api';

export default function CertificateVerifyPage() {
  const { code } = useParams();
  const [cert, setCert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function verify() {
      try {
        const res = await api.get(`/certificates/verify/${code}`);
        if (res.data.success) {
          setCert(res.data.data.certificate);
        }
      } catch (err) {
        setError(err.response?.data?.error || 'Certificate not found or invalid.');
      } finally {
        setLoading(false);
      }
    }
    verify();
  }, [code]);

  const handleDownloadPDF = () => {
    const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
    window.open(`${apiBase}/certificates/${code}/pdf`, '_blank');
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-16">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  if (error || !cert) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center">
        <div className="h-16 w-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <Award className="h-8 w-8" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800">Invalid Credential</h2>
        <p className="text-slate-500 text-sm mt-2">{error || 'This certificate code could not be verified in the public registry.'}</p>
        <Link to="/" className="text-brand-600 font-semibold mt-6 inline-block">Return to Homepage</Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 w-full">
      {/* Verification Badge Header */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 mb-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0" />
          <div>
            <h3 className="font-bold text-emerald-900 text-sm">Verified Authentic Credential</h3>
            <p className="text-xs text-emerald-700">Official certificate issued by CodeLearn verified against database record.</p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-1 text-xs font-semibold text-emerald-800 bg-emerald-100/60 px-3 py-1 rounded-full">
          <ShieldCheck className="h-3.5 w-3.5" /> Registry Authenticated
        </div>
      </div>

      {/* Visual Certificate Card */}
      <div className="bg-white rounded-3xl border-2 border-brand-500 p-8 sm:p-12 shadow-md relative overflow-hidden text-center">
        <div className="text-xs uppercase font-bold tracking-widest text-brand-600 mb-2">
          CodeLearn Certification
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
          Certificate of Completion
        </h1>

        <p className="text-xs text-slate-400 mt-6 uppercase tracking-wider font-semibold">Proudly Awarded To</p>
        <p className="text-2xl sm:text-3xl font-bold text-brand-600 mt-1">{cert.student_name}</p>

        <p className="text-sm text-slate-600 mt-6 max-w-lg mx-auto">
          for successfully passing all modules, exercises, and the final certification assessment for:
        </p>

        <p className="text-xl sm:text-2xl font-bold text-slate-900 mt-2">{cert.course_title}</p>

        {/* Metadata Details */}
        <div className="mt-10 pt-6 border-t border-slate-100 flex flex-wrap justify-center gap-8 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-slate-400" />
            <span>Issued: {new Date(cert.issued_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
          </div>
          <div className="flex items-center gap-1.5 font-mono">
            <span>ID: {cert.certificate_code}</span>
          </div>
        </div>

        {/* Action Button */}
        <div className="mt-8 flex justify-center">
          <button
            onClick={handleDownloadPDF}
            className="inline-flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-sm shadow transition-all"
          >
            <Download className="h-4 w-4" /> Download Official PDF Certificate
          </button>
        </div>
      </div>
    </div>
  );
}
