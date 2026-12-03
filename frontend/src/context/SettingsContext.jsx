import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const DEFAULT_SETTINGS = {
  site_name: 'CodeLearn',
  site_badge: 'Pro',
  site_tagline: 'Interactive Browser Coding & Certification Platform',
  footer_copyright: '© 2026 CodeLearn. All rights reserved.',
  github_url: '',
  hero_badge: 'Sandboxed Browser Execution · Automated Rule Evaluation · QR Certificates',
  hero_title: 'Learn to Code with Live Browser Practice',
  hero_subtitle:
    'Master modern web development through interactive tutorials, an isolated browser code editor, instant rule-based evaluations, and verifiable PDF certificates.',
  hero_cta_primary: 'Browse Curriculum',
  hero_cta_secondary: 'Create Free Account',
  cta_banner_title: 'Ready to Master Modern Web Development?',
  cta_banner_subtitle:
    'Write code in the isolated browser editor, pass automated challenges, and earn verifiable credentials.',
  enable_hero_sandbox: true,
  enable_registration: true,
  enable_public_verify: true,
  enable_course_reviews: true,
  show_testimonials: true,
  default_quiz_pass_mark: 80,
  default_quiz_time_minutes: 15
};

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState({
    publishedCourses: 0,
    totalLessons: 0,
    totalExercises: 0,
    certificatesIssued: 0
  });
  const [recentReviews, setRecentReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await api.get('/settings/public');
      if (res.data.success) {
        const data = res.data.data;
        setSettings((prev) => ({ ...prev, ...(data.settings || {}) }));
        setCategories(data.categories || []);
        if (data.stats) setStats(data.stats);
        setRecentReviews(data.recentReviews || []);
      }
    } catch (err) {
      console.error('Failed to load dynamic platform configuration', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  return (
    <SettingsContext.Provider
      value={{
        settings,
        categories,
        stats,
        recentReviews,
        loading,
        refreshSettings
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return ctx;
}
