import React from 'react';
import { Code2, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';

export default function Footer() {
  const { isAuthenticated } = useAuth();
  const { settings } = useSettings();

  return (
    <footer className="bg-white border-t border-slate-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="bg-slate-900 text-white p-1.5 rounded-lg">
              <Code2 className="h-4 w-4" />
            </div>
            <span className="font-bold text-slate-900">{settings.site_name || 'CodeLearn'}</span>
            {settings.site_tagline && (
              <span className="text-xs text-slate-400 hidden sm:inline">
                | {settings.site_tagline}
              </span>
            )}
          </Link>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-semibold text-slate-500">
            <Link to="/courses" className="hover:text-brand-600 transition-colors">
              Course Catalog
            </Link>

            {settings.enable_public_verify && (
              <Link to="/verify" className="hover:text-brand-600 transition-colors">
                Verify Certificate
              </Link>
            )}

            {isAuthenticated ? (
              <Link to="/dashboard" className="hover:text-brand-600 transition-colors">
                My Dashboard
              </Link>
            ) : (
              <Link to="/login" className="hover:text-brand-600 transition-colors">
                Sign In
              </Link>
            )}

            {settings.github_url && (
              <a
                href={settings.github_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 hover:text-brand-600 transition-colors"
              >
                Documentation <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          <p className="text-xs text-slate-400">
            {settings.footer_copyright || `© ${new Date().getFullYear()} ${settings.site_name || 'CodeLearn'}.`}
          </p>
        </div>
      </div>
    </footer>
  );
}
