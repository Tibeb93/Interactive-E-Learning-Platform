import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Play,
  ArrowRight,
  Star,
  BookOpen,
  Code2,
  Award,
  ShieldCheck,
  AlertCircle,
  Eye,
  EyeOff
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import api from '../../services/api';

const EXAMPLE_CODE_BY_CATEGORY = {
  html: {
    label: 'HTML Example',
    glyph: '<html>',
    html: `<!DOCTYPE html>\n<html>\n<head>\n  <title>HTML Tutorial</title>\n</head>\n<body>\n  <h1>This is a Heading</h1>\n  <p>This is a paragraph.</p>\n</body>\n</html>`,
    css: `body { font-family: sans-serif; padding: 20px; }\nh1 { color: #4f46e5; }`,
    js: ''
  },
  css: {
    label: 'CSS Example',
    glyph: '{ css }',
    html: `<div class="card">\n  <h2>Styled Card</h2>\n  <p>Built with clean CSS3 rules.</p>\n</div>`,
    css: `body { font-family: sans-serif; background: #f8fafc; padding: 20px; }\n.card {\n  background: white;\n  padding: 20px;\n  border-radius: 12px;\n  border: 1px solid #e2e8f0;\n}`,
    js: ''
  },
  javascript: {
    label: 'JavaScript Example',
    glyph: 'JS ( )',
    html: `<h2 id="demo">Click the button</h2>\n<button onclick="greet()">Click Me</button>`,
    css: `body { font-family: sans-serif; padding: 20px; }\nbutton { background: #4f46e5; color: white; border: none; padding: 10px 18px; border-radius: 8px; cursor: pointer; }`,
    js: `function greet() {\n  document.getElementById("demo").innerHTML = "Hello Developer!";\n}`
  }
};

function getCourseGlyph(slug) {
  if (!slug) return '<code />';
  const s = slug.toLowerCase();
  if (s.includes('html')) return '<html>';
  if (s.includes('css')) return '{ css }';
  if (s.includes('js') || s.includes('javascript')) return 'JS ( )';
  return `<${slug.slice(0, 6)} />`;
}

export default function HomePage() {
  const { user, isAuthenticated, login } = useAuth();
  const { settings, categories, stats, recentReviews } = useSettings();
  const navigate = useNavigate();

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [heroSearch, setHeroSearch] = useState('');
  const [failedThumbIds, setFailedThumbIds] = useState({});

  // Embedded Welcome Back login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [resendInfo, setResendInfo] = useState('');
  const [devVerifyUrl, setDevVerifyUrl] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Interactive Sandbox state (for Try it Yourself)
  const [sandboxTab, setSandboxTab] = useState('html');
  const [sandboxCode, setSandboxCode] = useState(EXAMPLE_CODE_BY_CATEGORY.html);
  const [renderedCode, setRenderedCode] = useState(EXAMPLE_CODE_BY_CATEGORY.html);

  useEffect(() => {
    async function loadCourses() {
      try {
        const res = await api.get('/courses?limit=6');
        if (res.data.success) {
          setCourses(res.data.data.courses);
        }
      } catch (err) {
        console.error('Failed to load courses', err);
      } finally {
        setLoading(false);
      }
    }
    loadCourses();
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = heroSearch.trim();
    navigate(q ? `/courses?search=${encodeURIComponent(q)}` : '/courses');
  };

  const handleInlineLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setUnverifiedEmail('');
    setResendInfo('');
    setDevVerifyUrl('');
    setLoggingIn(true);
    try {
      const res = await login(loginEmail, loginPassword);
      if (res.success) {
        if (res.user.role === 'admin') navigate('/admin');
        else if (res.user.role === 'instructor') navigate('/instructor');
        else navigate('/dashboard');
      } else {
        setLoginError(res.error || 'Invalid credentials.');
      }
    } catch (err) {
      const data = err.response?.data;
      setLoginError(data?.error || 'Sign in failed. Please check credentials.');
      if (data?.requiresVerification) {
        setUnverifiedEmail(data.email || loginEmail);
      }
    } finally {
      setLoggingIn(false);
    }
  };

  const handleResendVerification = async () => {
    if (!unverifiedEmail) return;
    try {
      const res = await api.post('/auth/resend-verification', { email: unverifiedEmail });
      if (res.data.success) {
        setResendInfo(res.data.message);
        if (res.data.data?.devVerifyUrl) {
          setDevVerifyUrl(res.data.data.devVerifyUrl);
        }
      }
    } catch (err) {
      setResendInfo(err.response?.data?.error || 'Failed to resend verification email.');
    }
  };

  const handleTrySnippet = (slug) => {
    const preset = EXAMPLE_CODE_BY_CATEGORY[slug] || EXAMPLE_CODE_BY_CATEGORY.html;
    setSandboxCode(preset);
    setRenderedCode(preset);
    setSandboxTab(slug === 'css' ? 'css' : slug === 'javascript' ? 'js' : 'html');
    const el = document.getElementById('try-it-sandbox');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const buildDoc = (html, css, js) => {
    return `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>${css}</style></head><body>${html}<script>${js}<\/script></body></html>`;
  };

  const featuredCourses = courses.slice(0, 3);

  return (
    <div className="flex-1 bg-[#f8f9fc]">
      {/* ================= 1. CLEAN HERO SPLIT + EMBEDDED LOGIN ================= */}
      <section className="py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Hero Copy + Search + Topic Chips */}
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-block px-3.5 py-1.5 rounded-full bg-brand-100/80 text-brand-700 text-xs font-bold tracking-wide">
              Learn · Practise · Get certified
            </span>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
              {settings.hero_title || 'Learn to code by writing code.'}
            </h1>

            <p className="text-base sm:text-lg text-slate-700 max-w-xl leading-relaxed">
              {settings.hero_subtitle ||
                'Read short lessons, run HTML, CSS and JavaScript right in your browser, get instant feedback on every exercise, and earn a certificate anyone can verify.'}
            </p>

            {/* Search Bar */}
            <form onSubmit={handleHeroSearch} className="max-w-xl flex items-center gap-2.5 pt-1">
              <input
                type="text"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                placeholder="Search courses, topics or lessons"
                className="flex-1 px-4 py-3 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-600 shadow-2xs"
              />
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors shadow-xs shrink-0"
              >
                Search
              </button>
            </form>

            {/* Dynamic Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {(categories.length > 0
                ? categories
                : [
                  { id: 1, name: 'HTML', slug: 'html' },
                  { id: 2, name: 'CSS', slug: 'css' },
                  { id: 3, name: 'JavaScript', slug: 'javascript' }
                ]
              ).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/courses?category=${cat.slug}`}
                  className="px-4 py-1.5 rounded-full bg-white border border-slate-300/80 hover:border-brand-400 hover:text-brand-700 text-sm font-medium text-slate-800 transition-colors shadow-2xs"
                >
                  {cat.name.replace(/\s+(Fundamentals|& Modern Styling|& DOM Logic)/gi, '')}
                </Link>
              ))}
              <Link
                to="/courses"
                className="px-4 py-1.5 rounded-full bg-white border border-slate-300/80 hover:border-brand-400 hover:text-brand-700 text-sm font-semibold text-brand-700 transition-colors shadow-2xs"
              >
                All Tracks &rarr;
              </Link>
            </div>
          </div>

          {/* Right Welcome Back Login Card (or Quick Resume Card if Authenticated) */}
          <div className="lg:col-span-5">
            {isAuthenticated ? (
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-7 space-y-5">
                <div className="flex items-center gap-3.5">
                  <div className="h-12 w-12 rounded-2xl bg-brand-600 text-white font-bold text-lg flex items-center justify-center">
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-brand-700 uppercase tracking-wider">Signed in as {user?.role}</p>
                    <h2 className="text-xl font-extrabold text-slate-900">Welcome back, {user?.name}</h2>
                  </div>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Pick up where you left off, run live sandbox challenges, or check your earned certificates.
                </p>
                <div className="space-y-2.5">
                  <Link
                    to={user?.role === 'admin' ? '/admin' : user?.role === 'instructor' ? '/instructor' : '/dashboard'}
                    className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    Open {user?.role === 'admin' ? 'Admin Console' : user?.role === 'instructor' ? 'Instructor Studio' : 'My Dashboard'} <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/courses"
                    className="w-full py-3 bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-semibold rounded-xl text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    Browse All Courses
                  </Link>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-7">
                <h2 className="text-xl font-extrabold text-slate-900">Welcome back</h2>
                <p className="text-sm text-slate-600 mt-1 mb-5">Log in to continue your lessons.</p>

                {loginError && (
                  <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium space-y-1.5">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{loginError}</span>
                    </div>
                    {unverifiedEmail && (
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={handleResendVerification}
                          className="font-bold text-brand-600 hover:underline"
                        >
                          Resend verification email
                        </button>
                        {devVerifyUrl && (
                          <Link to={devVerifyUrl} className="font-bold text-slate-900 underline">
                            Verify now (Local Dev)
                          </Link>
                        )}
                      </div>
                    )}
                    {resendInfo && <p className="text-slate-700">{resendInfo}</p>}
                  </div>
                )}

                <form onSubmit={handleInlineLogin} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-800 mb-1.5">Email address</label>
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-600"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-800 mb-1.5">Password</label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Your password"
                        className="w-full px-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        className="absolute right-3 top-3 text-slate-500 hover:text-slate-700"
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <div className="mt-1.5 text-right">
                      <Link to="/forgot-password" className="text-xs font-semibold text-brand-600 hover:underline">
                        Forgot password?
                      </Link>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loggingIn}
                    className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-sm transition-colors shadow-xs"
                  >
                    {loggingIn ? 'Logging in...' : 'Log in'}
                  </button>
                </form>

                {settings.enable_registration && (
                  <div className="mt-5 pt-4 border-t border-slate-200/80 space-y-2 text-xs text-slate-600">
                    <p>
                      New here?{' '}
                      <Link to="/register" className="font-bold text-brand-600 hover:underline">
                        Create a student account
                      </Link>
                    </p>
                    <p>
                      Teaching a course?{' '}
                      <Link to="/register?role=instructor" className="font-bold text-brand-600 hover:underline">
                        Request an instructor account
                      </Link>
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================= 2. FEATURED COURSES GRID (WITH REAL THUMBNAILS) ================= */}
      <section className="py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">Featured courses</h2>
              <p className="text-sm text-slate-600 mt-0.5">Hands-on coding tracks with live sandbox exercises and certificates.</p>
            </div>
            <Link to="/courses" className="text-sm font-bold text-brand-600 hover:text-brand-700 shrink-0">
              Browse all courses &rarr;
            </Link>
          </div>

          {!loading && featuredCourses.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredCourses.map((course) => {
                const showImage = Boolean(course.thumbnail_url) && !failedThumbIds[course.id];

                return (
                  <Link
                    key={course.id}
                    to={`/courses/${course.id}`}
                    className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md hover:border-brand-300 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="h-44 w-full bg-[#eef2ff] relative overflow-hidden">
                        {showImage ? (
                          <img
                            src={course.thumbnail_url}
                            alt={course.title}
                            onError={() =>
                              setFailedThumbIds((prev) => ({ ...prev, [course.id]: true }))
                            }
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <span className="font-mono text-2xl font-bold text-brand-700">
                              {getCourseGlyph(course.category_slug)}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="p-5">
                        <div className="flex items-center gap-2 mb-3">
                          <span className="px-2.5 py-1 rounded-full bg-brand-50 text-brand-700 border border-brand-200/70 text-xs font-bold">
                            {course.category_name?.split(' ')[0] || 'Track'}
                          </span>
                          <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold capitalize">
                            {course.level}
                          </span>
                        </div>

                        <h3 className="text-lg font-bold text-slate-900 group-hover:text-brand-600 transition-colors leading-snug">
                          {course.title}
                        </h3>
                        <p className="text-sm text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                          {course.description}
                        </p>
                      </div>
                    </div>

                    <div className="px-5 py-3.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-600">
                        Instructor · <strong className="text-slate-800">{course.instructor_name}</strong>
                      </span>
                      <span className="font-bold text-brand-600 group-hover:translate-x-0.5 transition-transform">
                        Open track &rarr;
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ================= 3. INTERACTIVE TRY-IT SANDBOX ================= */}
      {settings.enable_hero_sandbox && (
        <section id="try-it-sandbox" className="py-12">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-6 sm:p-7 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
                    Interactive Playground
                  </span>
                  <h2 className="text-2xl font-extrabold text-slate-900 mt-1">
                    Try writing code right in your browser
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { slug: 'html', label: 'HTML Example' },
                    { slug: 'css', label: 'CSS Example' },
                    { slug: 'javascript', label: 'JS Example' }
                  ].map((preset) => (
                    <button
                      key={preset.slug}
                      type="button"
                      onClick={() => handleTrySnippet(preset.slug)}
                      className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-xs font-bold text-slate-800 transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-slate-950">
                <div className="h-12 px-4 border-b border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    {['html', 'css', 'js'].map((tab) => (
                      <button
                        key={tab}
                        onClick={() => setSandboxTab(tab)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase ${sandboxTab === tab ? 'bg-slate-800 text-white' : 'text-slate-300 hover:text-white'
                          }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setRenderedCode({ ...sandboxCode })}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs transition-colors"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" /> Run Code
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 h-80">
                  <textarea
                    value={sandboxCode[sandboxTab]}
                    onChange={(e) => setSandboxCode((prev) => ({ ...prev, [sandboxTab]: e.target.value }))}
                    className="w-full h-full bg-slate-900 text-slate-100 font-mono text-sm p-4 border-b md:border-b-0 md:border-r border-slate-800 focus:outline-none resize-none leading-relaxed"
                    spellCheck="false"
                  />
                  <iframe
                    title="Interactive Try It Preview"
                    sandbox="allow-scripts"
                    srcDoc={buildDoc(renderedCode.html, renderedCode.css, renderedCode.js)}
                    className="w-full h-full bg-white border-0"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ================= 4. LIVE METRICS, TESTIMONIALS & CTA ================= */}
      <section className="py-10 pb-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-slate-600">Published Courses</span>
                <BookOpen className="h-4 w-4 text-brand-600" />
              </div>
              <div className="text-3xl font-extrabold text-slate-900">{stats.publishedCourses}</div>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-slate-600">Interactive Lessons</span>
                <ShieldCheck className="h-4 w-4 text-brand-600" />
              </div>
              <div className="text-3xl font-extrabold text-slate-900">{stats.totalLessons}</div>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-slate-600">Coding Exercises</span>
                <Code2 className="h-4 w-4 text-brand-600" />
              </div>
              <div className="text-3xl font-extrabold text-slate-900">{stats.totalExercises}</div>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-slate-600">Issued Certificates</span>
                <Award className="h-4 w-4 text-brand-600" />
              </div>
              <div className="text-3xl font-extrabold text-slate-900">{stats.certificatesIssued}</div>
            </div>
          </div>

          {settings.show_testimonials && settings.enable_course_reviews && recentReviews.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {recentReviews.slice(0, 3).map((rev) => (
                <div key={rev.id} className="p-5 rounded-2xl border border-slate-200 bg-white shadow-2xs">
                  <div className="flex items-center gap-0.5 text-amber-500 mb-2">
                    {[...Array(Number(rev.rating))].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">"{rev.comment}"</p>
                  <div className="mt-3 text-xs font-bold text-slate-900">
                    {rev.user_name} ·{' '}
                    <Link to={`/courses/${rev.course_id}`} className="text-brand-600 hover:underline">
                      {rev.course_title}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-3xl bg-white border border-slate-200 p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-2xs">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">
                {settings.cta_banner_title || 'Ready to Start Building Real Web Projects?'}
              </h2>
              <p className="text-sm text-slate-600 mt-1.5 max-w-xl leading-relaxed">
                {settings.cta_banner_subtitle ||
                  'Join thousands of learners writing interactive HTML, CSS, and JavaScript inside our cloud sandbox.'}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Link
                to="/courses"
                className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm transition-colors"
              >
                Explore Curriculum
              </Link>
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm transition-colors"
                >
                  Go to Dashboard <ArrowRight className="h-4 w-4" />
                </Link>
              ) : settings.enable_registration ? (
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm transition-colors"
                >
                  Register Free <ArrowRight className="h-4 w-4" />
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
