import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Play,
  ArrowRight,
  Star,
  BookOpen,
  Code2,
  Award,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import api from '../../services/api';

const EXAMPLE_CODE_BY_CATEGORY = {
  html: {
    label: 'HTML Example',
    html: `<!DOCTYPE html>\n<html>\n<head>\n  <title>HTML Tutorial</title>\n</head>\n<body>\n  <h1>This is a Heading</h1>\n  <p>This is a paragraph.</p>\n</body>\n</html>`,
    css: `body { font-family: sans-serif; padding: 20px; }\nh1 { color: #4f46e5; }`,
    js: ''
  },
  css: {
    label: 'CSS Example',
    html: `<div class="card">\n  <h2>Styled Card</h2>\n  <p>Built with clean CSS3 rules.</p>\n</div>`,
    css: `body { font-family: sans-serif; background: #f8fafc; padding: 20px; }\n.card {\n  background: white;\n  padding: 20px;\n  border-radius: 12px;\n  border: 1px solid #e2e8f0;\n}`,
    js: ''
  },
  javascript: {
    label: 'JavaScript Example',
    html: `<h2 id="demo">Click the button</h2>\n<button onclick="greet()">Click Me</button>`,
    css: `body { font-family: sans-serif; padding: 20px; }\nbutton { background: #4f46e5; color: white; border: none; padding: 10px 18px; border-radius: 8px; cursor: pointer; }`,
    js: `function greet() {\n  document.getElementById("demo").innerHTML = "Hello Developer!";\n}`
  }
};

export default function HomePage() {
  const { isAuthenticated } = useAuth();
  const { settings, stats, recentReviews } = useSettings();
  const navigate = useNavigate();

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [heroSearch, setHeroSearch] = useState('');

  // Interactive Sandbox state (shared for "Try it Yourself" buttons)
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

  return (
    <div className="flex-1 bg-white">
      {/* ================= 1. CLEAN MODERN HERO BANNER ================= */}
      <section className="bg-slate-900 text-white py-20 sm:py-24 px-4 border-b border-slate-800">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight text-white">
            {settings.hero_title || 'Learn to Code with Live Browser Practice'}
          </h1>

          <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            {settings.hero_subtitle}
          </p>

          {/* Direct Tutorial & Course Search */}
          <form onSubmit={handleHeroSearch} className="mt-8 max-w-xl mx-auto flex rounded-full overflow-hidden bg-white shadow-lg border border-slate-200/20">
            <input
              type="text"
              value={heroSearch}
              onChange={(e) => setHeroSearch(e.target.value)}
              placeholder="Search tutorials & tracks, e.g. HTML, CSS, JavaScript..."
              className="flex-1 px-6 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              className="px-7 bg-brand-600 hover:bg-brand-700 text-white font-semibold flex items-center justify-center transition-colors"
              aria-label="Search Courses"
            >
              <Search className="h-5 w-5" />
            </button>
          </form>

          {/* Simple Action Links */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-sm font-semibold">
            <Link to="/courses" className="text-slate-200 underline underline-offset-4 hover:text-white transition-colors">
              {settings.hero_cta_primary || 'Browse Curriculum'}
            </Link>
            {!isAuthenticated && settings.enable_registration && (
              <>
                <span className="text-slate-600">·</span>
                <Link to="/register" className="text-brand-400 hover:text-brand-300 transition-colors">
                  {settings.hero_cta_secondary || 'Create Free Account'} &rarr;
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ================= 2. CLEAN ALTERNATING TRACK SHOWCASE BANDS ================= */}
      {!loading && courses.length > 0 && (
        <div>
          {courses.map((course, idx) => {
            const snippet = EXAMPLE_CODE_BY_CATEGORY[course.category_slug] || EXAMPLE_CODE_BY_CATEGORY.html;
            const previewCode =
              course.category_slug === 'css'
                ? snippet.css
                : course.category_slug === 'javascript'
                  ? snippet.js
                  : snippet.html;

            const isEven = idx % 2 === 0;

            return (
              <section
                key={course.id}
                className={`${isEven ? 'bg-white' : 'bg-slate-50'} border-b border-slate-200 py-14 sm:py-16`}
              >
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                  {/* Left: Course Info & Direct CTAs */}
                  <div className="lg:col-span-5 text-center lg:text-left space-y-4">
                    <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-brand-50 border border-brand-100 text-brand-700">
                      {course.category_name} · {course.level}
                    </span>

                    <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                      {course.title}
                    </h2>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      {course.description}
                    </p>

                    <div className="pt-2 flex flex-wrap justify-center lg:justify-start gap-3">
                      <Link
                        to={`/courses/${course.id}`}
                        className="px-6 py-2.5 rounded-full bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs shadow-xs transition-colors"
                      >
                        Start {course.category_slug?.toUpperCase() || 'Course'}
                      </Link>
                      <Link
                        to={`/courses/${course.id}/quiz`}
                        className="px-6 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors"
                      >
                        Get Certified
                      </Link>
                    </div>
                  </div>

                  {/* Right: Modern Crisp Code Example Card */}
                  <div className="lg:col-span-7">
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 shadow-sm">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                          {snippet.label}
                        </h3>
                        <span className="text-[11px] font-mono text-slate-400">Live Snippet</span>
                      </div>

                      <div className="bg-white border border-slate-200 border-l-4 border-l-brand-600 rounded-xl p-4 overflow-x-auto">
                        <pre className="text-xs font-mono text-slate-800 leading-relaxed">
                          <code>{previewCode}</code>
                        </pre>
                      </div>

                      {settings.enable_hero_sandbox && (
                        <div className="mt-4">
                          <button
                            type="button"
                            onClick={() => handleTrySnippet(course.category_slug)}
                            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors"
                          >
                            Try it Yourself &raquo;
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* ================= 3. CLEAN INTERACTIVE SANDBOX ================= */}
      {settings.enable_hero_sandbox && (
        <section id="try-it-sandbox" className="py-16 bg-slate-900 text-white border-b border-slate-800">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-extrabold tracking-tight">Live Browser Code Editor</h2>
              <p className="text-sm text-slate-400 mt-1">
                Test HTML, CSS, and JavaScript inside an isolated sandboxed frame — zero setup required.
              </p>
            </div>

            <div className="bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
              <div className="h-12 px-4 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-1">
                  {['html', 'css', 'js'].map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setSandboxTab(tab)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold uppercase ${sandboxTab === tab ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                        }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setRenderedCode({ ...sandboxCode })}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs transition-colors"
                >
                  <Play className="h-3 w-3 fill-current" /> Run Code
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 h-72">
                <textarea
                  value={sandboxCode[sandboxTab]}
                  onChange={(e) => setSandboxCode((prev) => ({ ...prev, [sandboxTab]: e.target.value }))}
                  className="w-full h-full bg-slate-900 text-slate-100 font-mono text-xs p-4 border-b md:border-b-0 md:border-r border-slate-800 focus:outline-none resize-none leading-relaxed"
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
        </section>
      )}

      {/* ================= 4. LIVE PLATFORM METRICS + REVIEWS + CTA ================= */}
      <section className="py-16 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <BookOpen className="h-5 w-5 text-brand-600 mx-auto mb-1" />
              <div className="text-xl font-extrabold text-slate-900">{stats.publishedCourses}</div>
              <div className="text-xs text-slate-500">Published Courses</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <ShieldCheck className="h-5 w-5 text-brand-600 mx-auto mb-1" />
              <div className="text-xl font-extrabold text-slate-900">{stats.totalLessons}</div>
              <div className="text-xs text-slate-500">Interactive Lessons</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <Code2 className="h-5 w-5 text-brand-600 mx-auto mb-1" />
              <div className="text-xl font-extrabold text-slate-900">{stats.totalExercises}</div>
              <div className="text-xs text-slate-500">Coding Exercises</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <Award className="h-5 w-5 text-brand-600 mx-auto mb-1" />
              <div className="text-xl font-extrabold text-slate-900">{stats.certificatesIssued}</div>
              <div className="text-xs text-slate-500">Issued Certificates</div>
            </div>
          </div>

          {settings.show_testimonials && settings.enable_course_reviews && recentReviews.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {recentReviews.slice(0, 3).map((rev) => (
                <div key={rev.id} className="p-5 rounded-2xl border border-slate-200 bg-white">
                  <div className="flex items-center gap-0.5 text-amber-500 mb-2">
                    {[...Array(Number(rev.rating))].map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">"{rev.comment}"</p>
                  <div className="mt-3 text-[11px] font-semibold text-slate-900">
                    {rev.user_name} ·{' '}
                    <Link to={`/courses/${rev.course_id}`} className="text-brand-600 hover:underline">
                      {rev.course_title}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-3xl bg-slate-50 border border-slate-200 p-8 sm:p-10 text-center">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {settings.cta_banner_title}
            </h2>
            <p className="text-sm text-slate-600 mt-2 max-w-xl mx-auto">
              {settings.cta_banner_subtitle}
            </p>
            <div className="mt-6 flex justify-center gap-3">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs transition-colors"
                >
                  Go to My Dashboard <ArrowRight className="h-4 w-4" />
                </Link>
              ) : settings.enable_registration ? (
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs transition-colors"
                >
                  Sign Up for Free <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link
                  to="/courses"
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors"
                >
                  Browse Courses <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
