import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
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
  ArrowRight,
  FileCode,
  Palette,
  Cpu,
  GraduationCap,
  Sparkles
} from 'lucide-react';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [tracksOpen, setTracksOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const tracksRef = useRef(null);
  const userMenuRef = useRef(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (tracksRef.current && !tracksRef.current.contains(event.target)) {
        setTracksOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setTracksOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    toast.info('Signed out successfully');
    navigate('/');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-50 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* ================= 1. LEFT ZONE: Brand Logo ================= */}
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="h-9 w-9 bg-slate-900 text-white rounded-xl flex items-center justify-center shadow-xs group-hover:bg-brand-600 transition-colors">
                <Code2 className="h-5 w-5" />
              </div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight text-slate-900">
                  CodeLearn
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 uppercase tracking-wider">
                  Pro
                </span>
              </div>
            </Link>

            {/* ================= 2. CENTER ZONE: Structured Navigation ================= */}
            <div className="hidden md:flex items-center gap-1">
              {/* Learning Tracks Dropdown */}
              <div className="relative" ref={tracksRef}>
                <button
                  onClick={() => {
                    setTracksOpen(!tracksOpen);
                    setUserMenuOpen(false);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors ${
                    tracksOpen || location.pathname.startsWith('/courses')
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <BookOpen className="h-4 w-4 text-slate-500" />
                  <span>Tracks</span>
                  <ChevronDown
                    className={`h-3 w-3 text-slate-400 transition-transform duration-200 ${
                      tracksOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {/* Dropdown Card */}
                {tracksOpen && (
                  <div className="absolute left-0 mt-2 w-80 bg-white rounded-2xl border border-slate-200 shadow-xl p-3 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 py-1.5">
                      Curriculum Tracks
                    </div>

                    <div className="space-y-1">
                      <Link
                        to="/courses?category=html"
                        className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors group"
                      >
                        <div className="p-2 rounded-lg bg-amber-50 text-amber-600 group-hover:bg-amber-100 transition-colors">
                          <FileCode className="h-4 w-4" />
                        </div>
                        <div className="flex-1">
                          <div className="text-xs font-bold text-slate-900 flex items-center justify-between">
                            HTML5 Essentials
                            <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">Core</span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">Semantic document structure & forms</p>
                        </div>
                      </Link>

                      <Link
                        to="/courses?category=css"
                        className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors group"
                      >
                        <div className="p-2 rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-100 transition-colors">
                          <Palette className="h-4 w-4" />
                        </div>
                        <div className="flex-1">
                          <div className="text-xs font-bold text-slate-900 flex items-center justify-between">
                            CSS3 Mastery
                            <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">Design</span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">Flexbox, Grid layout & responsive UI</p>
                        </div>
                      </Link>

                      <Link
                        to="/courses?category=javascript"
                        className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors group"
                      >
                        <div className="p-2 rounded-lg bg-purple-50 text-purple-600 group-hover:bg-purple-100 transition-colors">
                          <Cpu className="h-4 w-4" />
                        </div>
                        <div className="flex-1">
                          <div className="text-xs font-bold text-slate-900 flex items-center justify-between">
                            JavaScript DOM
                            <span className="text-[10px] font-semibold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded">Logic</span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">Dynamic events & browser execution</p>
                        </div>
                      </Link>
                    </div>

                    <div className="mt-2 pt-2 border-t border-slate-100 px-3">
                      <Link
                        to="/courses"
                        className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center justify-between py-1"
                      >
                        Browse All Courses <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* Direct Navigation Links */}
              <Link
                to="/courses"
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  isActive('/courses')
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                Catalog
              </Link>

              {isAuthenticated && (
                <Link
                  to="/dashboard"
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors ${
                    isActive('/dashboard')
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <LayoutDashboard className="h-3.5 w-3.5 text-slate-500" />
                  <span>My Dashboard</span>
                </Link>
              )}

              <Link
                to="/verify/CERT-2026-BC4969DF"
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors ${
                  location.pathname.startsWith('/verify')
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Award className="h-3.5 w-3.5 text-slate-400" />
                <span>Verify Badge</span>
              </Link>
            </div>
          </div>

          {/* ================= 3. RIGHT ZONE: Auth & Profile ================= */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                {/* Role Quick Pills */}
                {(user.role === 'instructor' || user.role === 'admin') && (
                  <Link
                    to="/instructor"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors"
                  >
                    <GraduationCap className="h-3.5 w-3.5" /> Instructor Studio
                  </Link>
                )}
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 transition-colors"
                  >
                    <Shield className="h-3.5 w-3.5" /> Admin Panel
                  </Link>
                )}

                {/* User Dropdown Menu */}
                <div className="relative" ref={userMenuRef}>
                  <button
                    onClick={() => {
                      setUserMenuOpen(!userMenuOpen);
                      setTracksOpen(false);
                    }}
                    className="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-full border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all"
                  >
                    <div className="h-7 w-7 rounded-full bg-brand-600 text-white font-bold text-xs flex items-center justify-center shadow-xs">
                      {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <span className="text-xs font-semibold text-slate-800 max-w-[120px] truncate">
                      {user.name}
                    </span>
                    <ChevronDown
                      className={`h-3 w-3 text-slate-400 transition-transform duration-200 ${
                        userMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {/* Profile Dropdown */}
                  {userMenuOpen && (
                    <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl border border-slate-200 shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                      {/* User Info Header */}
                      <div className="px-4 py-2.5 border-b border-slate-100">
                        <p className="text-xs font-bold text-slate-900 truncate">{user.name}</p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">{user.email}</p>
                        <span className="inline-block text-[10px] font-bold px-2 py-0.5 mt-1.5 rounded-full bg-slate-100 text-slate-700 uppercase tracking-wider">
                          {user.role}
                        </span>
                      </div>

                      {/* Dropdown Actions */}
                      <div className="p-1 space-y-0.5">
                        <Link
                          to="/dashboard"
                          className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 rounded-xl transition-colors"
                        >
                          <LayoutDashboard className="h-4 w-4 text-slate-400" /> My Learning Dashboard
                        </Link>
                        <Link
                          to="/profile"
                          className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 rounded-xl transition-colors"
                        >
                          <User className="h-4 w-4 text-slate-400" /> Account Profile
                        </Link>

                        {(user.role === 'instructor' || user.role === 'admin') && (
                          <Link
                            to="/instructor"
                            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded-xl transition-colors"
                          >
                            <GraduationCap className="h-4 w-4 text-blue-500" /> Instructor Studio
                          </Link>
                        )}

                        {user.role === 'admin' && (
                          <Link
                            to="/admin"
                            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-purple-700 hover:bg-purple-50 rounded-xl transition-colors"
                          >
                            <Shield className="h-4 w-4 text-purple-500" /> Admin Console
                          </Link>
                        )}

                        <Link
                          to="/courses"
                          className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 rounded-xl transition-colors"
                        >
                          <BookOpen className="h-4 w-4 text-slate-400" /> Course Catalog
                        </Link>
                      </div>

                      {/* Sign Out */}
                      <div className="pt-1 mt-1 border-t border-slate-100 p-1">
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-xl transition-colors text-left"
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
                  className="text-xs font-semibold text-slate-700 hover:text-slate-900 px-3.5 py-2 rounded-xl hover:bg-slate-100 transition-colors"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow-xs transition-all active:scale-95"
                >
                  Start Free <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>

          {/* ================= 4. MOBILE HAMBURGER BUTTON ================= */}
          <div className="flex md:hidden items-center">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              aria-label="Toggle Navigation Menu"
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* ================= 5. MOBILE DRAWER ================= */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-4 animate-in slide-in-from-top-2">
          {isAuthenticated && (
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-900">{user.name}</p>
                <p className="text-[11px] text-slate-500">{user.email}</p>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 uppercase tracking-wider">
                {user.role}
              </span>
            </div>
          )}

          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 py-1">
              Curriculum Tracks
            </div>
            <Link
              to="/courses?category=html"
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-800 hover:bg-slate-100"
            >
              <FileCode className="h-4 w-4 text-amber-500" /> HTML5 Essentials
            </Link>
            <Link
              to="/courses?category=css"
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-800 hover:bg-slate-100"
            >
              <Palette className="h-4 w-4 text-blue-500" /> CSS3 Mastery
            </Link>
            <Link
              to="/courses?category=javascript"
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-800 hover:bg-slate-100"
            >
              <Cpu className="h-4 w-4 text-purple-500" /> JavaScript DOM
            </Link>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-1">
            <Link
              to="/courses"
              className="block px-3 py-2 rounded-xl text-xs font-semibold text-slate-800 hover:bg-slate-100"
            >
              All Courses Catalog
            </Link>
            {isAuthenticated && (
              <>
                <Link
                  to="/dashboard"
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-brand-600 hover:bg-brand-50"
                >
                  <LayoutDashboard className="h-4 w-4" /> My Dashboard
                </Link>
                <Link
                  to="/profile"
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <User className="h-4 w-4" /> Account Profile
                </Link>
              </>
            )}
            {isAuthenticated && (user.role === 'instructor' || user.role === 'admin') && (
              <Link
                to="/instructor"
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-blue-700 hover:bg-blue-50"
              >
                <GraduationCap className="h-4 w-4" /> Instructor Studio
              </Link>
            )}
            {isAuthenticated && user.role === 'admin' && (
              <Link
                to="/admin"
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-purple-700 hover:bg-purple-50"
              >
                <Shield className="h-4 w-4" /> Admin Console
              </Link>
            )}
            <Link
              to="/verify/CERT-2026-BC4969DF"
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              <Award className="h-4 w-4" /> Public Certificate Verification
            </Link>
          </div>

          <div className="pt-2 border-t border-slate-100">
            {isAuthenticated ? (
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition-colors"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  to="/login"
                  className="py-2.5 text-center text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="py-2.5 text-center text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl"
                >
                  Start Free
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
