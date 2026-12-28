import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { getHeroStyle, isLightHero } from '../../utils/heroTheme';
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
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);

  const userMenuRef = useRef(null);
  const catMenuRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    function handleClickOutside(event) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
      if (catMenuRef.current && !catMenuRef.current.contains(event.target)) {
        setCatMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setUserMenuOpen(false);
    setCatMenuOpen(false);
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
  const isHome = location.pathname === '/';
  const isHomeDark = isHome && !isLightHero(settings);
  const isHomeLight = isHome && isLightHero(settings);
  const homeHeaderStyle =
    isHomeDark && scrolled
      ? {
          backgroundColor:
            !settings.hero_bg_image && !settings.hero_bg_color?.includes('gradient(')
              ? settings.hero_bg_color?.trim() || '#080c1c'
              : '#080c1c'
        }
      : undefined;

  return (
    <header
      style={homeHeaderStyle}
      className={`sticky top-0 z-50 border-b transition-colors print:hidden ${
        isHomeDark
          ? scrolled
            ? 'border-white/10 text-white backdrop-blur-md'
            : 'bg-transparent border-white/10 text-white backdrop-blur-[2px]'
          : isHomeLight && !scrolled
          ? 'bg-transparent border-slate-900/10 text-slate-900 backdrop-blur-[2px]'
          : 'bg-white/95 backdrop-blur-md border-slate-200/80'
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* 1. Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="h-8 w-8 bg-brand-600 group-hover:bg-brand-500 text-white rounded-xl flex items-center justify-center transition-colors shadow-xs">
              <Code2 className="h-4 w-4" />
            </div>
            <span className={`font-extrabold text-lg tracking-tight ${isHomeDark ? 'text-white' : 'text-slate-900'}`}>
              {settings.site_name || 'CodeLearn'}
            </span>
          </Link>

          {/* 2. Right Navigation & Auth Actions */}
          <div className="hidden md:flex items-center gap-5">
            <nav className="flex items-center gap-1">
              <Link
                to="/courses"
                className={`px-3.5 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  isHomeDark
                    ? 'text-slate-300 hover:text-white hover:bg-white/10'
                    : isActive('/courses')
                    ? 'text-brand-600 bg-brand-50 font-semibold'
                    : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100/80 font-semibold'
                }`}
              >
                Courses
              </Link>

              {/* Categories Dropdown */}
              <div className="relative" ref={catMenuRef}>
                <button
                  type="button"
                  onClick={() => setCatMenuOpen((p) => !p)}
                  className={`inline-flex items-center gap-1 px-3.5 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                    isHomeDark
                      ? 'text-slate-300 hover:text-white hover:bg-white/10'
                      : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100/80 font-semibold'
                  }`}
                >
                  <span>Categories</span>
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${catMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {catMenuOpen && (
                  <div className="absolute left-0 mt-2 w-60 bg-white rounded-2xl border border-slate-200 shadow-lg py-2 z-50">
                    {categories.length === 0 ? (
                      <span className="block px-4 py-2 text-sm text-slate-500">No categories</span>
                    ) : (
                      categories.map((cat) => (
                        <Link
                          key={cat.id}
                          to={`/courses?category=${cat.slug}`}
                          className="block px-4 py-2 text-sm font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-700 transition-colors"
                        >
                          {cat.name}
                        </Link>
                      ))
                    )}
                  </div>
                )}
              </div>

              {settings.enable_public_verify && (
                <Link
                  to="/verify"
                  className={`px-3.5 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                    isHomeDark
                      ? 'text-slate-300 hover:text-white hover:bg-white/10'
                      : location.pathname.startsWith('/verify')
                      ? 'text-brand-600 bg-brand-50 font-semibold'
                      : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100/80 font-semibold'
                  }`}
                >
                  Verify certificate
                </Link>
              )}

              {isAuthenticated && (
                <Link
                  to="/dashboard"
                  className={`px-3.5 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                    isHomeDark
                      ? 'text-slate-300 hover:text-white hover:bg-white/10'
                      : isActive('/dashboard')
                      ? 'text-brand-600 bg-brand-50 font-semibold'
                      : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100/80 font-semibold'
                  }`}
                >
                  Dashboard
                </Link>
              )}
            </nav>

            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                {(user.role === 'instructor' || user.role === 'admin') && (
                  <Link
                    to="/instructor"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-brand-50 text-brand-700 border border-brand-200/80 hover:bg-brand-100 transition-colors"
                  >
                    <GraduationCap className="h-3.5 w-3.5" /> Studio
                  </Link>
                )}

                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition-colors"
                  >
                    <Shield className="h-3.5 w-3.5" /> Admin
                  </Link>
                )}

                <div className="relative" ref={userMenuRef}>
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className={`flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-xl border transition-colors ${
                      isHomeDark
                        ? 'border-white/15 bg-white/5 hover:bg-white/10'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="h-7 w-7 rounded-lg bg-brand-600 text-white font-bold text-xs flex items-center justify-center">
                      {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <span className={`text-xs font-semibold max-w-[100px] truncate ${isHomeDark ? 'text-white' : 'text-slate-800'}`}>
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
                        <span className="inline-block text-[10px] font-bold px-2 py-0.5 mt-1 rounded-full bg-brand-50 text-brand-700 uppercase">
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
                      </div>

                      <div className="pt-1 mt-1 border-t border-slate-100 p-1">
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-xl text-left"
                        >
                          <LogOut className="h-4 w-4 text-rose-500" /> Log out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <Link
                  to="/login"
                  className={`font-semibold text-sm px-4 py-2 rounded-xl transition-colors border ${
                    isHomeDark
                      ? 'border-white/20 text-white hover:bg-white/10'
                      : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-800'
                  }`}
                >
                  Log in
                </Link>
                {settings.enable_registration && (
                  <Link
                    to="/register"
                    className={`font-semibold text-sm px-4 py-2 rounded-xl transition-colors shadow-xs ${
                      isHomeDark
                        ? 'bg-white text-slate-900 hover:bg-slate-100'
                        : 'bg-brand-600 hover:bg-brand-700 text-white'
                    }`}
                  >
                    Register
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* 3. Mobile Menu Button */}
          <div className="flex md:hidden items-center">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className={`p-2 rounded-xl ${
                isHomeDark
                  ? 'text-slate-200 hover:text-white hover:bg-white/10'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
              aria-label="Toggle Navigation Menu"
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* 4. Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-4">
          <form onSubmit={handleSearch} className="relative">
            <Search className="h-4 w-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search courses and lessons..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs"
            />
          </form>

          <div className="space-y-1">
            <Link to="/courses" className="block px-3 py-2 rounded-xl text-xs font-semibold text-slate-800 hover:bg-slate-100">
              All Courses
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/courses?category=${cat.slug}`}
                className="block px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                {cat.name}
              </Link>
            ))}
            {settings.enable_public_verify && (
              <Link to="/verify" className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100">
                <Award className="h-4 w-4" /> Verify certificate
              </Link>
            )}
            {isAuthenticated && (
              <>
                <Link to="/dashboard" className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-brand-700 hover:bg-brand-50">
                  <LayoutDashboard className="h-4 w-4" /> Dashboard
                </Link>
                <Link to="/profile" className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  <User className="h-4 w-4" /> Profile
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
                <Shield className="h-4 w-4" /> Admin Console
              </Link>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100">
            {isAuthenticated ? (
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl"
              >
                <LogOut className="h-4 w-4" /> Log out
              </button>
            ) : (
              <div className={`grid ${settings.enable_registration ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                <Link to="/login" className="py-2.5 text-center text-xs font-semibold text-slate-800 border border-slate-200 bg-white rounded-xl">
                  Log in
                </Link>
                {settings.enable_registration && (
                  <Link to="/register" className="py-2.5 text-center text-xs font-semibold text-white bg-brand-600 rounded-xl">
                    Register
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
