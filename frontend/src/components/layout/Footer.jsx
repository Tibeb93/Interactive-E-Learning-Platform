import React from 'react';
import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';

export default function Footer() {
  const { isAuthenticated } = useAuth();
  const { settings } = useSettings();

  return (
          <footer className="bg-white border-t border-slate-200/80 mt-auto print:hidden">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7 flex flex-col sm:flex-row justify-between items-center gap-3 text-sm text-slate-600">
              <div className="flex flex-wrap items-center gap-1.5 text-center sm:text-left">
                <span className="font-bold text-slate-900">{settings.site_name || 'CodeLearn'}</span>
                <span>·</span>
                <span className="text-slate-600">{settings.site_tagline || 'Interactive e-learning platform'}</span>
                {settings.footer_copyright && (
            <>
              <span className="hidden sm:inline">·</span>
              <span className="text-slate-500 text-xs">{settings.footer_copyright}</span>
            </>
                )}
              </div>

                  <div className="flex flex-wrap items-center gap-5 font-medium">
                    <Link to="/courses" className="text-brand-600 hover:text-brand-700 transition-colors">
                      Courses
                    </Link>
                    {settings.enable_public_verify && (
                        <Link to="/verify" className="text-brand-600 hover:text-brand-700 transition-colors">
                          Verify certificate
                        </Link>
          )}
                        {isAuthenticated ? (
                            <Link to="/dashboard" className="text-brand-600 hover:text-brand-700 transition-colors">
                              Dashboard
                            </Link>
                            ) : (
                            <Link to="/login" className="text-brand-600 hover:text-brand-700 transition-colors">
                              Log in
                            </Link>
          )}
                            <Link to="/contact" className="text-brand-600 hover:text-brand-700 transition-colors">
                              Contact
                            </Link>
                            {settings.github_url && (
                              <a
                                href={settings.github_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 transition-colors"
                              >
                                GitHub <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
        </div>
      </div>
                </footer>
                );
}
