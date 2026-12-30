import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import HomePage from './pages/public/HomePage';
import CourseCatalogPage from './pages/public/CourseCatalogPage';
import CourseDetailsPage from './pages/public/CourseDetailsPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import VerifyEmailPage from './pages/auth/VerifyEmailPage';
import ProfilePage from './pages/auth/ProfilePage';
import LessonWorkspacePage from './pages/student/LessonWorkspacePage';
import QuizTakingPage from './pages/student/QuizTakingPage';
import CertificateVerifyPage from './pages/public/CertificateVerifyPage';
import ContactPage from './pages/public/ContactPage';
import StudentDashboard from './pages/student/StudentDashboard';
import InstructorDashboard from './pages/instructor/InstructorDashboard';
import AdminDashboard from './pages/admin/AdminDashboard';
import ProtectedRoute from './components/routing/ProtectedRoute';

export default function App() {
  const location = useLocation();
  const isSidebarDashboard =
    location.pathname.startsWith('/dashboard') ||
    location.pathname.startsWith('/instructor') ||
    location.pathname.startsWith('/admin');
  const isLessonWorkspace = location.pathname.startsWith('/lessons/');

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f9fc] text-slate-900">
      {!isSidebarDashboard && <Navbar />}
      <main className="flex-1 flex flex-col">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/courses" element={<CourseCatalogPage />} />
          <Route path="/courses/:id" element={<CourseDetailsPage />} />
          <Route path="/courses/:id/quiz" element={
            <ProtectedRoute>
              <QuizTakingPage />
            </ProtectedRoute>
          } />
          <Route path="/lessons/:id" element={<LessonWorkspacePage />} />
          <Route path="/verify" element={<CertificateVerifyPage />} />
          <Route path="/verify/:code" element={<CertificateVerifyPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <StudentDashboard />
            </ProtectedRoute>
          } />
          <Route path="/profile" element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          } />
          <Route path="/instructor" element={
            <ProtectedRoute allowedRoles={['instructor', 'admin']}>
              <InstructorDashboard />
            </ProtectedRoute>
          } />
          <Route path="/admin" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          } />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!isSidebarDashboard && !isLessonWorkspace && <Footer />}
    </div>
  );
}
