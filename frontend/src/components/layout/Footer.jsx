import React from 'react';
import { Code, Heart, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="bg-brand-600 text-white p-1.5 rounded-lg">
              <Code className="h-4 w-4" />
            </div>
            <span className="font-semibold text-slate-900">CodeLearn</span>
            <span className="text-xs text-slate-400">| Client-Ready E-Learning Platform</span>
          </div>

          <div className="flex items-center gap-6 text-sm text-slate-500">
            <Link to="/courses" className="hover:text-brand-600 transition-colors">Catalog</Link>
            <a href="https://github.com/Tibeb93/Interactive-E-Learning-Platform" target="_blank" rel="noreferrer" className="hover:text-brand-600 transition-colors">
              GitHub Repository
            </a>
            <div className="flex items-center gap-1 text-xs text-emerald-600 font-medium">
              <ShieldCheck className="h-4 w-4" /> Sandboxed Runtime
            </div>
          </div>

          <p className="text-xs text-slate-400">
            &copy; 2026 CodeLearn. Designed with precision.
          </p>
        </div>
      </div>
    </footer>
  );
}
