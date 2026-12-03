import React from 'react';
import { Code2, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';

export default function Footer() {
  const { isAuthenticated } = useAuth();
  const { settings, categories } = useSettings();

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          {/* Column 1: Dynamic Brand */}
          <div className="space-y-2">
            <Link to="/" className="inline-flex items-center gap-2 text-white">
              <div className="bg-brand-600 text-white p-1.5 rounded-lg">
                <Code2 className="h-4 w-4" />
              </div>
              <span className="font-bold text-base">{settings.site_name || 'CodeLearn'}</span>
            </Link>
            {settings.site_tagline && (
              <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
                {settings.site_tagline}
              </p>
            )}
          </div>

          {/* Column 2: Dynamic Tutorials / Tracks */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
              Top Tutorials
            </h3>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/courses?category=${cat.slug}`}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Column 3: Functional Platform Links */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
              Platform
            </h3>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
              <Link to="/courses" className="text-slate-400 hover:text-white transition-colors">
                Course Catalog
              </Link>
              {settings.enable_public_verify && (
                <Link to="/verify" className="text-slate-400 hover:text-white transition-colors">
                  Verify Certificate
                </Link>
              )}
              {isAuthenticated ? (
                <Link to="/dashboard" className="text-slate-400 hover:text-white transition-colors">
                  My Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" className="text-slate-400 hover:text-white transition-colors">
                    Log In
                  </Link>
                  {settings.enable_registration && (
                    <Link to="/register" className="text-brand-400 hover:text-brand-300 transition-colors font-semibold">
                      Sign Up Free
                    </Link>
                  )}
                </>
              )}
              {settings.github_url && (
                <a
                  href={settings.github_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-slate-400 hover:text-white transition-colors"
                >
                  Repository <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-slate-500">
          <span>{settings.footer_copyright || `© ${new Date().getFullYear()} ${settings.site_name || 'CodeLearn'}.`}</span>
          <span>Browser-Sandboxed Practice &amp; Certification</span>
        </div>
      </div>
    </footer>
  );
}
