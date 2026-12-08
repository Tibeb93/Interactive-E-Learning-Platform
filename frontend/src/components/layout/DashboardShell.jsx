import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Code2, Menu, X, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';

/**
 * Clean fixed-left-sidebar layout shell shared across Student, Instructor, and Admin dashboards.
 */
export default function DashboardShell({
  navItems = [],
  activeId,
  onSelect,
  headerActions = null,
  title,
  subtitle,
  children
}) {
  const { user, logout } = useAuth();
  const { settings } = useSettings();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    toast.info('Signed out successfully');
    navigate('/');
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between py-5 px-3 bg-white">
      <div>
        <Link to="/" className="flex items-center gap-2.5 px-3 mb-7 group">
          <div className="h-8 w-8 bg-brand-600 group-hover:bg-brand-700 text-white rounded-xl flex items-center justify-center transition-colors shadow-xs">
            <Code2 className="h-4 w-4" />
          </div>
          <span className="font-extrabold text-lg tracking-tight text-slate-900">
            {settings.site_name || 'CodeLearn'}
          </span>
        </Link>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeId;

            if (item.to) {
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    {Icon && <Icon className="h-4 w-4 text-slate-500" />}
                    <span>{item.label}</span>
                  </span>
                </Link>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelect?.(item.id);
                  setMobileOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-colors text-left ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900 font-medium'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {Icon && (
                    <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-brand-600' : 'text-slate-500'}`} />
                  )}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom User Card & Sign Out */}
      <div className="pt-4 border-t border-slate-100 px-2">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-full bg-brand-50 text-brand-700 font-bold text-xs flex items-center justify-center shrink-0">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-slate-900 truncate">{user?.name || 'User'}</p>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600 hover:text-brand-700"
            >
              <span>Log out</span>
            </button>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Log out"
            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f8f9fc] text-slate-900">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 border-r border-slate-200/80 bg-white sticky top-0 h-screen overflow-y-auto">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full bg-white border-r border-slate-200 shadow-xl">
            {renderSidebarContent()}
          </div>
          <div
            className="flex-1 bg-slate-900/30 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Main Content Canvas */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Mobile Bar */}
        <div className="lg:hidden bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between sticky top-0 z-30">
          <Link to="/" className="flex items-center gap-2">
            <div className="h-7 w-7 bg-brand-600 text-white rounded-lg flex items-center justify-center">
              <Code2 className="h-4 w-4" />
            </div>
            <span className="font-extrabold text-sm text-slate-900">
              {settings.site_name || 'CodeLearn'}
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 space-y-6">
          {(title || headerActions) && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                {title && <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">{title}</h1>}
                {subtitle && <p className="text-sm text-slate-600 mt-1">{subtitle}</p>}
              </div>
              {headerActions && <div className="flex items-center gap-2.5">{headerActions}</div>}
            </div>
          )}

          {children}
        </div>
      </div>
    </div>
  );
}
