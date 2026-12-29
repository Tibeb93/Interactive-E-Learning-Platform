import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Play,
  ArrowRight,
  Star,
  BookOpen,
  Code2,
  Award,
  ShieldCheck,
  Terminal,
  RotateCcw
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { getHeroBaseStyle, getHeroImageOpacity, isLightHero } from '../../utils/heroTheme';
import api from '../../services/api';

const HERO_SANDBOX_DEFAULT = {
  html: `<div class="card">\n  <h3>Interactive Preview</h3>\n  <p>Edit HTML, CSS or JS and click Run Code.</p>\n</div>`,
  css: `/* style.css */\n.card {\n  display: grid;\n  gap: 12px;\n  padding: 20px;\n  border-radius: 12px;\n}`,
  js: `// app.js\nconsole.log("Sandbox ready!");`
};

const EXAMPLE_CODE_BY_CATEGORY = {
  html: {
    label: 'HTML Example',
    glyph: '</> HTML',
    html: `<!DOCTYPE html>\n<html>\n<head>\n  <title>HTML Tutorial</title>\n</head>\n<body>\n  <h1>This is a Heading</h1>\n  <p>This is a paragraph.</p>\n</body>\n</html>`,
    css: `body { font-family: sans-serif; padding: 20px; }\nh1 { color: #4f46e5; }`,
    js: ''
  },
  css: {
    label: 'CSS Example',
    glyph: '</> CSS',
    html: `<div class="card">\n  <h2>Styled Card</h2>\n  <p>Built with clean CSS3 rules.</p>\n</div>`,
    css: `body { font-family: sans-serif; background: #f8fafc; padding: 20px; }\n.card {\n  background: white;\n  padding: 20px;\n  border-radius: 12px;\n  border: 1px solid #e2e8f0;\n}`,
    js: ''
  },
  javascript: {
    label: 'JavaScript Example',
    glyph: '</> JavaScript',
    html: `<h2 id="demo">Click the button</h2>\n<button onclick="greet()">Click Me</button>`,
    css: `body { font-family: sans-serif; padding: 20px; }\nbutton { background: #4f46e5; color: white; border: none; padding: 10px 18px; border-radius: 8px; cursor: pointer; }`,
    js: `function greet() {\n  document.getElementById("demo").innerHTML = "Hello Developer!";\n}`
  }
};

function getCourseBadgeGlyph(slug, categoryName) {
  const s = (slug || categoryName || '').toLowerCase();
  if (s.includes('html')) return '</> HTML';
  if (s.includes('css')) return '</> CSS';
  if (s.includes('js') || s.includes('javascript')) return '</> JavaScript';
  return `</> ${(categoryName || 'Code').split(' ')[0]}`;
}

function formatDurationHours(minutes) {
  const mins = Number(minutes) || 60;
  const hrs = Math.max(1, Math.round(mins / 60));
  return `${hrs} h`;
}

export default function HomePage() {
  const { isAuthenticated, user } = useAuth();
  const { settings, stats, recentReviews } = useSettings();
  const location = useLocation();

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failedThumbIds, setFailedThumbIds] = useState({});
  const [heroBgFailed, setHeroBgFailed] = useState(false);

  useEffect(() => {
    setHeroBgFailed(false);
  }, [settings.hero_bg_image]);

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.slice(1);
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [location.hash]);

  // Hero floating sandbox state (CSS selected by default matching mockup)
  const [heroTab, setHeroTab] = useState('css');
  const [heroCode, setHeroCode] = useState(HERO_SANDBOX_DEFAULT);
  const [heroRendered, setHeroRendered] = useState(HERO_SANDBOX_DEFAULT);
  const [showHeroOutput, setShowHeroOutput] = useState(false);

  // Full Try-It Playground state below
  const [sandboxTab, setSandboxTab] = useState('html');
  const [sandboxCode, setSandboxCode] = useState(EXAMPLE_CODE_BY_CATEGORY.html);
  const [renderedCode, setRenderedCode] = useState(EXAMPLE_CODE_BY_CATEGORY.html);

  useEffect(() => {
    async function loadCourses() {
      try {
        const res = await api.get('/courses?limit=8');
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

  const handleRunHeroCode = () => {
    setHeroRendered({ ...heroCode });
    setShowHeroOutput(true);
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

  const featuredCourses = courses.slice(0, 4);
  const heroBgImage = settings.hero_bg_image?.trim();
  const hasHeroImage = Boolean(heroBgImage) && !heroBgFailed;
  const heroImageOpacity = getHeroImageOpacity(settings);
  const lightHero = isLightHero(settings);
  const heroBaseStyle = getHeroBaseStyle(settings);
  const dashboardPath =
    user?.role === 'admin' ? '/admin' : user?.role === 'instructor' ? '/instructor' : '/dashboard';
  const secondaryCtaText = settings.hero_cta_secondary?.trim() || '';
  const isRegisterSecondaryCta = /account|register|sign\s*up/i.test(secondaryCtaText);
  const showSecondaryCta = Boolean(
    secondaryCtaText &&
    (isRegisterSecondaryCta ? settings.enable_registration : settings.enable_hero_sandbox)
  );
  const secondaryCtaClass = `inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold border transition-colors ${lightHero
    ? 'bg-white hover:bg-slate-50 border-slate-300 text-slate-800'
    : 'bg-white/5 hover:bg-white/10 border-white/15 text-white'
    }`;

  return (
    <div className="flex-1 bg-white">
      {/* ================= 1. FULL-SCREEN CENTERED HERO + FLOATING SANDBOX ================= */}
      <section
        style={heroBaseStyle}
        className="relative -mt-16 pt-20 sm:pt-24 pb-8 sm:pb-10 min-h-[100svh] flex flex-col justify-center transition-colors"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {hasHeroImage && (
            <img
              src={heroBgImage}
              alt=""
              onError={() => setHeroBgFailed(true)}
              style={{ opacity: heroImageOpacity }}
              className="w-full h-full object-cover object-center transition-opacity duration-300"
            />
          )}
          {hasHeroImage ? (
            <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/15 to-black/45" />
          ) : (
            !lightHero && (
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_62%,rgba(79,70,229,0.22),transparent_60%)]" />
            )
          )}
        </div>

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center w-full">
          {/* Top Pill (hidden when Admin clears hero_badge) */}
          {settings.hero_badge?.trim() && (
            <div
              className={`inline-flex items-center px-4 py-1.5 rounded-full text-xs font-medium border mb-4 ${lightHero
                ? 'bg-brand-50 border-brand-200 text-brand-700'
                : 'bg-white/5 border-white/15 text-slate-300'
                }`}
            >
              {settings.hero_badge}
            </div>
          )}

          {/* Proportional Standard Professional Headline (hidden when Admin clears hero_title) */}
          {settings.hero_title?.trim() && (
            <h1
              className={`text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] max-w-2xl mx-auto ${lightHero ? 'text-slate-900' : 'text-white'
                }`}
            >
              {settings.hero_title}
            </h1>
          )}

          {/* Proportional Subtitle (hidden when Admin clears hero_subtitle) */}
          {settings.hero_subtitle?.trim() && (
            <p
              className={`mt-3 text-sm sm:text-base max-w-xl mx-auto leading-relaxed ${lightHero ? 'text-slate-600' : 'text-slate-300'
                }`}
            >
              {settings.hero_subtitle}
            </p>
          )}

          {/* Dual Centered CTA Buttons */}
          {(settings.hero_cta_primary?.trim() || isAuthenticated || showSecondaryCta) && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {settings.hero_cta_primary?.trim() && (
                <Link
                  to="/courses"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-sm font-semibold transition-all shadow-lg shadow-brand-600/25"
                >
                  {settings.hero_cta_primary} <ArrowRight className="h-4 w-4" />
                </Link>
              )}

              {isAuthenticated ? (
                <Link to={dashboardPath} className={secondaryCtaClass}>
                  Open Dashboard
                </Link>
              ) : isRegisterSecondaryCta && settings.enable_registration ? (
                <Link to="/register" className={secondaryCtaClass}>
                  {secondaryCtaText}
                </Link>
              ) : !isRegisterSecondaryCta && settings.enable_hero_sandbox && secondaryCtaText ? (
                <a href="#try-it-sandbox" className={secondaryCtaClass}>
                  {secondaryCtaText}
                </a>
              ) : null}
            </div>
          )}

          {/* Floating Sandbox Card */}
          <div className="relative z-10 max-w-2xl mx-auto mt-6 text-left">
            <div className="rounded-2xl bg-[#0d1226] border border-slate-700/70 shadow-2xl shadow-brand-950/30 overflow-hidden">
              {/* Top Chrome Bar */}
              <div className="px-4 py-3 bg-[#111730] border-b border-slate-800/80 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </div>
                <span className="text-xs font-mono text-slate-400 flex items-center gap-1">
                  <Terminal className="h-3.5 w-3.5 text-slate-400" /> sandbox
                </span>
              </div>

              {/* Language Tabs */}
              <div className="px-4 pt-3 pb-2 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {[
                    { key: 'html', label: 'HTML' },
                    { key: 'css', label: 'CSS' },
                    { key: 'js', label: 'JS' }
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setHeroTab(tab.key);
                        setShowHeroOutput(false);
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${heroTab === tab.key && !showHeroOutput
                        ? 'bg-brand-600 text-white'
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {showHeroOutput && (
                  <button
                    type="button"
                    onClick={() => setShowHeroOutput(false)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-300 hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Edit code
                  </button>
                )}
              </div>

              {/* Code Editor / Live Preview */}
              {showHeroOutput ? (
                <div className="px-4 pb-3">
                  <iframe
                    title="Hero Sandbox Preview"
                    sandbox="allow-scripts"
                    srcDoc={buildDoc(heroRendered.html, heroRendered.css, heroRendered.js)}
                    className="w-full h-40 sm:h-44 rounded-xl bg-white border border-slate-800"
                  />
                </div>
              ) : (
                <div className="px-4 pb-2">
                  <textarea
                    value={heroCode[heroTab]}
                    onChange={(e) =>
                      setHeroCode((prev) => ({ ...prev, [heroTab]: e.target.value }))
                    }
                    spellCheck="false"
                    aria-label="Hero sandbox editor"
                    className="w-full h-40 sm:h-44 bg-transparent text-slate-200 font-mono text-[13px] leading-relaxed focus:outline-none resize-none"
                  />
                </div>
              )}

              {/* Bottom Bar */}
              <div className="px-4 py-3 bg-[#0a0f20] border-t border-slate-800/80 flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-emerald-400">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Isolated browser sandbox
                </span>
                <button
                  type="button"
                  onClick={handleRunHeroCode}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-colors"
                >
                  Run Code
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 2. VALUE PILLARS (1 · 2 · 3) ================= */}
      <section id="how-it-works" className="pt-16 sm:pt-20 pb-14 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h2 className="text-2xl sm:text-[28px] font-extrabold text-slate-900 tracking-tight">
              Everything you need to learn by doing
            </h2>
            {/* <p className="text-sm sm:text-base text-slate-500 mt-1.5">
              Built around practice, feedback and proof of completion.
            </p> */}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-6 rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
              <div className="h-8 w-8 rounded-lg bg-brand-50 text-brand-700 text-sm font-bold flex items-center justify-center mb-4">
                1
              </div>
              <h3 className="text-base font-bold text-slate-900">Write code in the browser</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                An editor with HTML, CSS and JavaScript tabs runs your code safely inside an isolated sandbox.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
              <div className="h-8 w-8 rounded-lg bg-brand-50 text-brand-700 text-sm font-bold flex items-center justify-center mb-4">
                2
              </div>
              <h3 className="text-base font-bold text-slate-900">Instant, automatic feedback</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Each exercise is checked against rules and tells you exactly which checks passed.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
              <div className="h-8 w-8 rounded-lg bg-brand-50 text-brand-700 text-sm font-bold flex items-center justify-center mb-4">
                3
              </div>
              <h3 className="text-base font-bold text-slate-900">Certificates anyone can verify</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Finish a course and download a PDF with a QR code that links to a public check page.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 3. FEATURED COURSES ================= */}
      <section className="py-10 pb-16 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl sm:text-[28px] font-extrabold text-slate-900 tracking-tight">
                Featured courses
              </h2>
              {/* <p className="text-sm sm:text-base text-slate-500 mt-1">
                Pick a track and start today.
              </p> */}
            </div>
            <Link to="/courses" className="text-sm font-semibold text-brand-600 hover:text-brand-700 shrink-0">
              Browse all &rarr;
            </Link>
          </div>

          {!loading && featuredCourses.length > 0 && (
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 ${featuredCourses.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
                } gap-5`}
            >
              {featuredCourses.map((course) => {
                const showImage = Boolean(course.thumbnail_url) && !failedThumbIds[course.id];
                const shortCat = course.category_name?.split(' ')[0] || 'Track';

                return (
                  <Link
                    key={course.id}
                    to={`/courses/${course.id}`}
                    className="group rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs hover:shadow-md hover:border-brand-300 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="h-36 w-full bg-[#0a0f24] relative overflow-hidden">
                        {showImage && (
                          <img
                            src={course.thumbnail_url}
                            alt={course.title}
                            onError={() =>
                              setFailedThumbIds((prev) => ({ ...prev, [course.id]: true }))
                            }
                            className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-300"
                          />
                        )}
                        <div
                          className={`absolute inset-0 ${showImage
                            ? 'bg-gradient-to-t from-black/45 via-transparent to-black/20'
                            : 'bg-gradient-to-tr from-[#0a0f24] via-[#0a0f24]/70 to-transparent'
                            }`}
                        />
                        <span className="absolute top-3 left-3 font-mono text-xs font-semibold text-white bg-[#0a0f24]/80 backdrop-blur-xs px-2.5 py-1 rounded-lg border border-white/10">
                          {getCourseBadgeGlyph(course.category_slug, course.category_name)}
                        </span>
                      </div>

                      <div className="p-5">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold">
                          {shortCat}
                        </span>
                        <h3 className="text-base font-bold text-slate-900 group-hover:text-brand-600 transition-colors mt-2.5 line-clamp-1">
                          {course.title}
                        </h3>
                        <p className="text-sm text-slate-500 mt-1">
                          {course.lessons_count ? `${course.lessons_count} lessons · ` : ''}
                          {formatDurationHours(course.duration_minutes)}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ================= 4. FULL INTERACTIVE PLAYGROUND ================= */}
      {settings.enable_hero_sandbox && (
        <section id="try-it-sandbox" className="py-12 bg-[#f8f9fc] border-t border-slate-200/70">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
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

      {/* ================= 5. LIVE METRICS & VERIFIED REVIEWS ================= */}
      <section className="py-10 pb-14 bg-[#f8f9fc]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-slate-600">Published Courses</span>
                <BookOpen className="h-4 w-4 text-brand-600" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900">{stats.publishedCourses}</div>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-slate-600">Interactive Lessons</span>
                <ShieldCheck className="h-4 w-4 text-brand-600" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900">{stats.totalLessons}</div>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-slate-600">Coding Exercises</span>
                <Code2 className="h-4 w-4 text-brand-600" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900">{stats.totalExercises}</div>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-slate-600">Issued Certificates</span>
                <Award className="h-4 w-4 text-brand-600" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900">{stats.certificatesIssued}</div>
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
        </div>
      </section>
    </div>
  );
}
