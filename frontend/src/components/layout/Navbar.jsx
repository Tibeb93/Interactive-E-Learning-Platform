import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import {
  Code2,
  BookOpen,
  User,
  LogOut,
  Menu,
  X,
  Shield,
  Award,
  LayoutDashboard,
  ChevronDown,
  GraduationCap,
  Search
} from 'lucide-react';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { settings, categories } = useSettings();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const userMenuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname, location.search]);

  const handleLogout = () => {
    logout();
    toast.info('Signed out successfully');
    navigate('/');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/courses?search=${encodeURIComponent(q)}` : '/courses');
  };

  const isActive = (path) => location.pathname === path;
  const activeCategorySlug = new URLSearchParams(location.search).get('category') || '';

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* ================= 1. BRAND & TRACK LINKS ================= */}
          <div className="flex items-center gap-6 min-w-0">
            <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
              <div className="h-9 w-9 bg-slate-900 group-hover:bg-brand-600 text-white rounded-xl flex items-center justify-center transition-colors">
                <Code2 className="h-5 w-5" />
              </div>
              <span className="font-extrabold text-lg tracking-tight text-slate-900">
                {settings.site_name || 'CodeLearn'}
              </span>
            </Link>

            <nav className="hidden lg:flex items-center gap-1">
              <Link
                to="/courses"
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  isActive('/courses') && !activeCategorySlug
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                Courses
              </Link>

              {categories.slice(0, 4).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/courses?category=${cat.slug}`}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    activeCategorySlug === cat.slug
                      ? 'bg-brand-600 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {cat.name.replace(/\s+(Fundamentals|& Modern Styling|& DOM Logic)/gi, '')}
                </Link>
              ))}

              {isAuthenticated && (
                <Link
                  to="/dashboard"
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    isActive('/dashboard')
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  Dashboard
                </Link>
              )}

              {settings.enable_public_verify && (
                <Link
                  to="/verify"
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    location.pathname.startsWith('/verify')
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  Certificates
                </Link>
              )}
            </nav>
          </div>

          {/* ================= 2. SEARCH + AUTH / ROLE ACTIONS ================= */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            <form onSubmit={handleSearch} className="relative w-48 xl:w-60">
              <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tutorials..."
                className="w-full pl-8 pr-3 py-1.5 rounded-full border border-slate-200 bg-slate-50 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-brand-600 transition-colors"
              />
            </form>

            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                {(user.role === 'instructor' || user.role === 'admin') && (
                  <Link
                    to="/instructor"
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors ${
                      isActive('/instructor')
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-brand-50 text-brand-700 border-brand-200 hover:bg-brand-100'
                    }`}
                  >
                    <GraduationCap className="h-3.5 w-3.5" /> Studio
                  </Link>
                )}

                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors ${
                      isActive('/admin')
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    <Shield className="h-3.5 w-3.5" /> Admin
                  </Link>
                )}

                <div className="relative" ref={userMenuRef}>
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-full border border-slate-200 hover:bg-slate-50 transition-colors"
                  >
                    <div className="h-7 w-7 rounded-full bg-brand-600 text-white font-bold text-xs flex items-center justify-center">
                      {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <span className="text-xs font-semibold text-slate-800 max-w-[100px] truncate">
                      {user.name}
                    </span>
                    <ChevronDown
                      className={`h-3 w-3 text-slate-400 transition-transform ${
                        userMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {userMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl border border-slate-200 shadow-lg py-2 z-50">
                      <div className="px-4 py-2 border-b border-slate-100">
                        <p className="text-xs font-bold text-slate-900 truncate">{user.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                        <span className="inline-block text-[10px] font-bold px-2 py-0.5 mt-1 rounded-full bg-slate-100 text-slate-700 uppercase">
                          {user.role}
                        </span>
                      </div>

                      <div className="p-1 space-y-0.5">
                        <Link
                          to="/dashboard"
                          className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-xl"
                        >
                          <LayoutDashboard className="h-4 w-4 text-slate-400" /> My Dashboard
                        </Link>
                        <Link
                          to="/profile"
                          className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-xl"
                        >
                          <User className="h-4 w-4 text-slate-400" /> Account Profile
                        </Link>
                        {(user.role === 'instructor' || user.role === 'admin') && (
                          <Link
                            to="/instructor"
                            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-brand-700 hover:bg-brand-50 rounded-xl"
                          >
                            <GraduationCap className="h-4 w-4 text-brand-600" /> Instructor Studio
                          </Link>
                        )}
                        {user.role === 'admin' && (
                          <Link
                            to="/admin"
                            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-100 rounded-xl"
                          >
                            <Shield className="h-4 w-4 text-slate-600" /> Admin Panel
                          </Link>
                        )}
                        <Link
                          to="/courses"
                          className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-xl"
                        >
                          <BookOpen className="h-4 w-4 text-slate-400" /> Course Catalog
                        </Link>
                      </div>

                      <div className="pt-1 mt-1 border-t border-slate-100 p-1">
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-xl text-left"
                        >
                          <LogOut className="h-4 w-4 text-rose-500" /> Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs px-4 py-2 rounded-full transition-colors"
                >
                  Log In
                </Link>
                {settings.enable_registration && (
                  <Link
                    to="/register"
                    className="bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs px-4 py-2 rounded-full transition-colors shadow-xs"
                  >
                    Sign Up Free
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* ================= 3. MOBILE MENU BUTTON ================= */}
          <div className="flex md:hidden items-center">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              aria-label="Toggle Navigation Menu"
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* ================= 4. MOBILE DRAWER ================= */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-4">
          <form onSubmit={handleSearch} className="relative">
            <Search className="h-4 w-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search courses and tutorials..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs"
            />
          </form>

          {categories.length > 0 && (
            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 py-1">
                Tutorials
              </div>
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/courses?category=${cat.slug}`}
                  className="block px-3 py-2 rounded-xl text-xs font-semibold text-slate-800 hover:bg-slate-100"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 space-y-1">
            <Link to="/courses" className="block px-3 py-2 rounded-xl text-xs font-semibold text-slate-800 hover:bg-slate-100">
              All Courses
            </Link>
            {settings.enable_public_verify && (
              <Link to="/verify" className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100">
                <Award className="h-4 w-4" /> Verify Certificate
              </Link>
            )}
            {isAuthenticated && (
              <>
                <Link to="/dashboard" className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-brand-700 hover:bg-brand-50">
                  <LayoutDashboard className="h-4 w-4" /> My Dashboard
                </Link>
                <Link to="/profile" className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  <User className="h-4 w-4" /> Account Profile
                </Link>
              </>
            )}
            {isAuthenticated && (user.role === 'instructor' || user.role === 'admin') && (
              <Link to="/instructor" className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-brand-700 hover:bg-brand-50">
                <GraduationCap className="h-4 w-4" /> Instructor Studio
              </Link>
            )}
            {isAuthenticated && user.role === 'admin' && (
              <Link to="/admin" className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-800 hover:bg-slate-100">
                <Shield className="h-4 w-4" /> Admin Panel
              </Link>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100">
            {isAuthenticated ? (
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            ) : (
              <div className={`grid ${settings.enable_registration ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                <Link to="/login" className="py-2.5 text-center text-xs font-semibold text-slate-800 bg-slate-100 rounded-full">
                  Log In
                </Link>
                {settings.enable_registration && (
                  <Link to="/register" className="py-2.5 text-center text-xs font-semibold text-white bg-brand-600 rounded-full">
                    Sign Up Free
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
