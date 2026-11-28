import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Code, BookOpen, User, LogOut, Menu, X, Shield, Award, LayoutDashboard } from 'lucide-react';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo & Main Nav */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="bg-brand-600 text-white p-2 rounded-xl shadow-sm">
                <Code className="h-6 w-6" />
              </div>
              <span className="font-bold text-xl tracking-tight text-slate-900">
                CodeLearn
              </span>
            </Link>

            <div className="hidden md:ml-8 md:flex md:space-x-4">
              <Link to="/courses" className="text-slate-600 hover:text-brand-600 px-3 py-2 rounded-lg text-sm font-medium transition-colors">
                Courses
              </Link>
              {isAuthenticated && (
                <Link to="/dashboard" className="text-slate-600 hover:text-brand-600 px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5">
                  <LayoutDashboard className="h-4 w-4" /> My Dashboard
                </Link>
              )}
              <Link to="/courses?category=html" className="text-slate-600 hover:text-brand-600 px-3 py-2 rounded-lg text-sm font-medium transition-colors">
                HTML5
              </Link>
              <Link to="/courses?category=css" className="text-slate-600 hover:text-brand-600 px-3 py-2 rounded-lg text-sm font-medium transition-colors">
                CSS3
              </Link>
              <Link to="/courses?category=javascript" className="text-slate-600 hover:text-brand-600 px-3 py-2 rounded-lg text-sm font-medium transition-colors">
                JavaScript
              </Link>
            </div>
          </div>

          {/* Right Action buttons */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                {user.role === 'admin' && (
                  <Link to="/admin" className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 transition-colors">
                    <Shield className="h-3.5 w-3.5" /> Admin Panel
                  </Link>
                )}
                {user.role === 'instructor' && (
                  <Link to="/instructor" className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors">
                    Instructor Studio
                  </Link>
                )}

                <div className="flex items-center gap-2 pl-2">
                  <div className="h-9 w-9 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center text-sm border border-brand-200">
                    {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div className="flex flex-col text-left">
                    <span className="text-xs font-medium text-slate-900 leading-tight">{user.name}</span>
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">{user.role}</span>
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Logout"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="text-slate-700 hover:text-slate-900 px-4 py-2 text-sm font-medium rounded-lg hover:bg-slate-100 transition-colors"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 text-sm font-medium rounded-lg shadow-sm hover:shadow transition-all"
                >
                  Sign Up Free
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="flex md:hidden items-center">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            >
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-2 pb-4 space-y-1">
          {isAuthenticated && (
            <Link
              to="/dashboard"
              onClick={() => setIsMenuOpen(false)}
              className="block px-3 py-2 rounded-md text-base font-semibold text-brand-600 hover:bg-brand-50"
            >
              My Dashboard
            </Link>
          )}
          <Link
            to="/courses"
            onClick={() => setIsMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:bg-slate-100"
          >
            All Courses
          </Link>
          <Link
            to="/courses?category=html"
            onClick={() => setIsMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:bg-slate-100"
          >
            HTML5 Fundamentals
          </Link>
          <Link
            to="/courses?category=css"
            onClick={() => setIsMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:bg-slate-100"
          >
            CSS3 Mastery
          </Link>
          <Link
            to="/courses?category=javascript"
            onClick={() => setIsMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:bg-slate-100"
          >
            JavaScript DOM
          </Link>

          <div className="pt-4 border-t border-slate-200">
            {isAuthenticated ? (
              <div className="space-y-2">
                <div className="px-3 py-2 text-sm text-slate-600">
                  Signed in as <span className="font-semibold text-slate-900">{user.name}</span> ({user.role})
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-3 py-2 rounded-md text-base font-medium text-red-600 hover:bg-red-50"
                >
                  Log Out
                </button>
              </div>
            ) : (
              <div className="space-y-2 pt-2">
                <Link
                  to="/login"
                  onClick={() => setIsMenuOpen(false)}
                  className="block w-full text-center px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setIsMenuOpen(false)}
                  className="block w-full text-center px-4 py-2 text-sm font-medium text-white bg-brand-600 rounded-lg"
                >
                  Sign Up Free
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
