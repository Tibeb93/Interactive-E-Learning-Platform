import React from 'react';
import { Code2, ExternalLink } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { DEFAULT_HERO_BG, isLightHero } from '../../utils/heroTheme';

export default function Footer() {
  const { isAuthenticated, user } = useAuth();
  const { settings } = useSettings();
  const location = useLocation();

  const dashboardPath =
    user?.role === 'admin' ? '/admin' : user?.role === 'instructor' ? '/instructor' : '/dashboard';

  // Match homepage dark header color when a solid dark hero color is configured
  const isHomeDark = location.pathname === '/' && !isLightHero(settings);
  const footerBgColor =
    isHomeDark && !settings.hero_bg_image && !settings.hero_bg_color?.includes('gradient(')
      ? settings.hero_bg_color?.trim() || DEFAULT_HERO_BG
      : DEFAULT_HERO_BG;

  return (
    <footer
      style={{ backgroundColor: footerBgColor }}
      className="text-slate-300 border-t border-white/10 mt-auto print:hidden transition-colors"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row justify-between items-center gap-4">
        {/* Left: Brand Logo (matching Navbar) + Copyright & Tagline */}
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 text-center md:text-left">
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="h-8 w-8 bg-brand-600 group-hover:bg-brand-500 text-white rounded-xl flex items-center justify-center transition-colors shadow-xs">
              <Code2 className="h-4 w-4" />
            </div>
            <span className="font-extrabold text-lg tracking-tight text-white">
              {settings.site_name || 'CodeLearn'}
            </span>
          </Link>

          {settings.footer_copyright && (
            <span className="text-slate-300 text-xs sm:text-sm">
              {settings.footer_copyright}
            </span>
          )}

          {settings.site_tagline && (
            <span className="hidden lg:inline text-slate-500 text-xs">
              · {settings.site_tagline}
            </span>
          )}
        </div>

        {/* Right: Navigation & Auth Links matching Navbar */}
        <nav className="flex flex-wrap items-center justify-center gap-5 text-sm font-medium text-slate-200">
          <Link to="/courses" className="hover:text-white transition-colors whitespace-nowrap">
            Courses
          </Link>

          {settings.enable_public_verify && (
            <Link to="/verify" className="hover:text-white transition-colors whitespace-nowrap">
              Verify certificate
            </Link>
          )}

          {isAuthenticated ? (
            <Link to={dashboardPath} className="hover:text-white transition-colors whitespace-nowrap">
              Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="hover:text-white transition-colors whitespace-nowrap">
                Log in
              </Link>
              {settings.enable_registration && (
                <Link to="/register" className="hover:text-white transition-colors whitespace-nowrap">
                  Register
                </Link>
              )}
            </>
          )}

          {settings.github_url && (
            <a
              href={settings.github_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-white transition-colors whitespace-nowrap"
            >
              GitHub <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </nav>
      </div>
    </footer>
  );
}
