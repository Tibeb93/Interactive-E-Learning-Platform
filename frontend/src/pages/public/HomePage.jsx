import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Code,
  BookOpen,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Terminal,
  Award,
  Play,
  RotateCcw,
  ShieldCheck,
  Star,
  Check,
  Cpu
} from 'lucide-react';
import api from '../../services/api';

const PRESET_SNIPPETS = {
  button: {
    title: 'Interactive Button',
    html: `<div class="card">\n  <h2>Hello Developer!</h2>\n  <p>Click the button to test JavaScript execution.</p>\n  <button onclick="changeColor()">Click Me</button>\n</div>`,
    css: `body {\n  font-family: sans-serif;\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  min-height: 100vh;\n  margin: 0;\n  background: #f8fafc;\n}\n.card {\n  background: white;\n  padding: 24px;\n  border-radius: 16px;\n  box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);\n  text-align: center;\n}\nh2 { margin-top: 0; color: #0f172a; }\np { color: #64748b; font-size: 14px; }\nbutton {\n  background: #4f46e5;\n  color: white;\n  border: none;\n  padding: 10px 20px;\n  border-radius: 8px;\n  font-weight: 600;\n  cursor: pointer;\n}`,
    js: `function changeColor() {\n  const btn = document.querySelector('button');\n  btn.style.background = btn.style.background === 'rgb(22, 163, 74)' ? '#4f46e5' : '#16a34a';\n  btn.innerText = 'Color Changed!';\n}`
  },
  card: {
    title: 'Profile Card',
    html: `<div class="profile">\n  <div class="avatar">JS</div>\n  <div class="info">\n    <h3>Sarah Jenkins</h3>\n    <p>Full-Stack Instructor</p>\n    <span class="badge">Verified Educator</span>\n  </div>\n</div>`,
    css: `body {\n  font-family: sans-serif;\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  min-height: 100vh;\n  margin: 0;\n  background: #f8fafc;\n}\n.profile {\n  display: flex;\n  align-items: center;\n  gap: 16px;\n  background: white;\n  padding: 20px 24px;\n  border-radius: 16px;\n  border: 1px solid #e2e8f0;\n}\n.avatar {\n  width: 50px;\n  height: 50px;\n  background: #4f46e5;\n  color: white;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  border-radius: 50%;\n  font-weight: bold;\n}\n.info h3 { margin: 0; font-size: 16px; color: #0f172a; }\n.info p { margin: 2px 0 6px; font-size: 13px; color: #64748b; }\n.badge {\n  background: #eef2ff;\n  color: #4f46e5;\n  font-size: 10px;\n  font-weight: 700;\n  padding: 3px 8px;\n  border-radius: 12px;\n}`,
    js: ``
  }
};

export default function HomePage() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  // Live Try-It-Yourself Hero Sandbox State
  const [activePreset, setActivePreset] = useState('button');
  const [demoCode, setDemoCode] = useState(PRESET_SNIPPETS.button);
  const [renderedDemo, setRenderedDemo] = useState(PRESET_SNIPPETS.button);
  const [demoTab, setDemoTab] = useState('html'); // 'html' | 'css' | 'js'

  const iframeRef = useRef(null);

  useEffect(() => {
    async function loadFeaturedCourses() {
      try {
        const res = await api.get('/courses?limit=3');
        if (res.data.success) {
          setCourses(res.data.data.courses);
        }
      } catch (err) {
        console.error('Failed to load courses', err);
      } finally {
        setLoading(false);
      }
    }
    loadFeaturedCourses();
  }, []);

  const handleSelectPreset = (key) => {
    setActivePreset(key);
    setDemoCode(PRESET_SNIPPETS[key]);
    setRenderedDemo(PRESET_SNIPPETS[key]);
  };

  const handleRunDemo = () => {
    setRenderedDemo({ ...demoCode });
  };

  const buildDoc = (html, css, js) => {
    return `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>${css}</style></head><body>${html}<script>${js}<\/script></body></html>`;
  };

  return (
    <div className="flex-1 bg-white">
      {/* 1. Hero Section */}
      <section className="border-b border-slate-200 pt-16 pb-20 sm:pt-20 sm:pb-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {/* Subtle Tag Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold mb-6">
            <Sparkles className="h-3.5 w-3.5 text-slate-500" />
            W3Schools-Inspired · Sandboxed Browser Execution · Verifiable Certificates
          </div>

          {/* Unified Solid Headline */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight max-w-4xl mx-auto leading-tight">
            Learn to Code with Live Browser Practice
          </h1>

          {/* Subtitle */}
          <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Master HTML5, CSS3, and JavaScript through interactive step-by-step tutorials, an in-browser isolated code editor, automatic instant test evaluations, and verifiable credentials.
          </p>

          {/* CTA Buttons */}
          <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
            <Link
              to="/courses"
              className="inline-flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white font-semibold px-6 py-3 rounded-xl shadow-sm hover:shadow transition-all text-sm"
            >
              <BookOpen className="h-4 w-4" /> Browse Curriculum
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold px-6 py-3 rounded-xl transition-all text-sm"
            >
              Create Free Account <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Live "Try It Yourself" Sandbox Widget on the Hero */}
          <div className="mt-14 max-w-4xl mx-auto bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden shadow-2xl text-left">
            {/* Widget Toolbar */}
            <div className="h-12 bg-slate-950 border-b border-slate-800 px-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Terminal className="h-4 w-4 text-slate-400" /> Live Interactive Sandbox
                </span>
                <span className="text-[10px] bg-slate-800 text-slate-400 font-mono px-2 py-0.5 rounded">
                  Try It Yourself
                </span>
              </div>

              {/* Presets and Run button */}
              <div className="flex items-center gap-2">
                <div className="hidden sm:flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-xs">
                  {Object.keys(PRESET_SNIPPETS).map((key) => (
                    <button
                      key={key}
                      onClick={() => handleSelectPreset(key)}
                      className={`px-2.5 py-1 rounded font-medium text-xs transition-colors ${
                        activePreset === key ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {PRESET_SNIPPETS[key].title}
                    </button>
                  ))}
                </div>

                <button
                  onClick={handleRunDemo}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg shadow transition-all active:scale-95"
                >
                  <Play className="h-3 w-3 fill-current" /> Run Code
                </button>
              </div>
            </div>

            {/* Split Editor and Preview Body */}
            <div className="grid grid-cols-1 md:grid-cols-2 h-72 sm:h-80 bg-slate-900">
              {/* Code Input Side */}
              <div className="flex flex-col border-r border-slate-800 h-full overflow-hidden">
                <div className="h-8 bg-slate-950 border-b border-slate-800/80 px-3 flex items-center gap-1">
                  {['html', 'css', 'js'].map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setDemoTab(tab)}
                      className={`px-2.5 py-0.5 text-xs font-semibold rounded ${
                        demoTab === tab ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      {tab.toUpperCase()}
                    </button>
                  ))}
                </div>
                <textarea
                  value={demoCode[demoTab]}
                  onChange={(e) => setDemoCode((prev) => ({ ...prev, [demoTab]: e.target.value }))}
                  className="w-full flex-1 bg-slate-900 text-slate-200 font-mono text-xs p-4 focus:outline-none resize-none leading-relaxed"
                  spellCheck="false"
                />
              </div>

              {/* Sandboxed Live Output Side */}
              <div className="flex flex-col bg-white h-full overflow-hidden">
                <div className="h-8 bg-slate-100 border-b border-slate-200 px-3 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                  <span>Isolated Output Preview</span>
                  <span className="text-emerald-600 font-semibold font-mono text-[10px]">sandbox="allow-scripts"</span>
                </div>
                <div className="flex-1 relative overflow-hidden bg-white">
                  <iframe
                    ref={iframeRef}
                    title="Live Hero Demo"
                    sandbox="allow-scripts"
                    srcDoc={buildDoc(renderedDemo.html, renderedDemo.css, renderedDemo.js)}
                    className="w-full h-full border-0"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Platform Trust & Quality Metric Strip */}
      <section className="bg-slate-50 border-b border-slate-200 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
              <div className="h-8 w-8 mx-auto mb-2 text-slate-800 flex items-center justify-center">
                <ShieldCheck className="h-6 w-6 text-emerald-600" />
              </div>
              <div className="text-xl font-extrabold text-slate-900">Zero Server Risk</div>
              <p className="text-xs text-slate-500 mt-1">100% Client-Side Sandboxing</p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
              <div className="h-8 w-8 mx-auto mb-2 text-slate-800 flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6 text-brand-600" />
              </div>
              <div className="text-xl font-extrabold text-slate-900">Instant Evaluation</div>
              <p className="text-xs text-slate-500 mt-1">Cheerio DOM & CSS Rules</p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
              <div className="h-8 w-8 mx-auto mb-2 text-slate-800 flex items-center justify-center">
                <Cpu className="h-6 w-6 text-purple-600" />
              </div>
              <div className="text-xl font-extrabold text-slate-900">Dynamic Progress</div>
              <p className="text-xs text-slate-500 mt-1">19 Relational Database Tables</p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
              <div className="h-8 w-8 mx-auto mb-2 text-slate-800 flex items-center justify-center">
                <Award className="h-6 w-6 text-amber-500" />
              </div>
              <div className="text-xl font-extrabold text-slate-900">QR Verifiable</div>
              <p className="text-xs text-slate-500 mt-1">Vector PDF Certificates</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. "How It Works" 3-Step Guided Journey */}
      <section className="py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">How CodeLearn Works</h2>
            <p className="text-slate-500 text-sm mt-2">
              A structured, interactive pedagogy designed to take learners from zero to certified developers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm flex flex-col justify-between">
              <div>
                <span className="h-8 w-8 rounded-full bg-slate-100 text-slate-800 font-bold text-xs flex items-center justify-center mb-6">
                  01
                </span>
                <h3 className="text-xl font-bold text-slate-900">Study Structured Lessons</h3>
                <p className="text-slate-600 text-sm mt-3 leading-relaxed">
                  Learn through concise, syntax-highlighted Markdown tutorials that clearly explain HTML semantics, CSS rules, and JavaScript logic without unnecessary fluff.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-600" /> Sequential module syllabus
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm flex flex-col justify-between">
              <div>
                <span className="h-8 w-8 rounded-full bg-slate-100 text-slate-800 font-bold text-xs flex items-center justify-center mb-6">
                  02
                </span>
                <h3 className="text-xl font-bold text-slate-900">Practice in Monaco Sandbox</h3>
                <p className="text-slate-600 text-sm mt-3 leading-relaxed">
                  Write HTML, CSS, and JS side-by-side in Monaco Editor. Watch your code render live in the isolated sandbox, and receive instant automated diagnostic test feedback.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-600" /> Virtual console interceptor
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm flex flex-col justify-between">
              <div>
                <span className="h-8 w-8 rounded-full bg-slate-100 text-slate-800 font-bold text-xs flex items-center justify-center mb-6">
                  03
                </span>
                <h3 className="text-xl font-bold text-slate-900">Earn Verifiable Credentials</h3>
                <p className="text-slate-600 text-sm mt-3 leading-relaxed">
                  Complete 100% of the lessons, pass all coding challenges, and pass the timed assessment exam to unlock a vector PDF certificate with a scannable QR verification code.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-600" /> Public registry proof
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Featured Curriculum Tracks */}
      <section className="py-20 border-b border-slate-200 bg-slate-50/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-10 gap-4">
            <div>
              <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Featured Learning Tracks</h2>
              <p className="text-slate-500 text-sm mt-1">Structured curriculum designed for rapid, practical mastery.</p>
            </div>
            <Link to="/courses" className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1">
              View All Tracks <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="bg-white rounded-3xl border border-slate-200 h-80 animate-pulse p-4" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {courses.map((course) => (
                <div
                  key={course.id}
                  className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
                >
                  <div>
                    <img
                      src={course.thumbnail_url}
                      alt={course.title}
                      className="h-44 w-full object-cover"
                    />
                    <div className="p-6">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 uppercase tracking-wider">
                          {course.category_name}
                        </span>
                        <span className="text-xs text-slate-400 capitalize">{course.level}</span>
                      </div>

                      <h3 className="font-bold text-slate-900 text-lg line-clamp-1 mt-1">{course.title}</h3>
                      <p className="text-slate-600 text-xs mt-2 line-clamp-2 leading-relaxed">{course.description}</p>
                    </div>
                  </div>

                  <div className="p-6 pt-0">
                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <img src={course.instructor_avatar} alt={course.instructor_name} className="h-6 w-6 rounded-full object-cover" />
                        <span className="text-xs text-slate-600 font-medium">{course.instructor_name}</span>
                      </div>
                      <Link
                        to={`/courses/${course.id}`}
                        className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-100 transition-colors"
                      >
                        Syllabus &rarr;
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. Student Reviews & Social Proof */}
      <section className="py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Loved by Learners</h2>
            <p className="text-slate-500 text-sm mt-1">Feedback from students practicing and earning credentials on CodeLearn.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1 text-amber-500 mb-3">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="text-xs text-slate-700 leading-relaxed italic">
                  "The in-browser sandbox is lightning fast. I didn't need to configure any local tools or worry about setup bugs. Just opened the browser and practiced HTML5 tags."
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center text-xs">
                  AM
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-900">Alex Mercer</p>
                  <p className="text-[10px] text-slate-400">Completed HTML5 Essentials</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1 text-amber-500 mb-3">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="text-xs text-slate-700 leading-relaxed italic">
                  "The automated rule checker is incredible. Instead of simple string matching, it understands actual HTML tag counts and CSS properties, giving real diagnostic feedback."
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-purple-100 text-purple-700 font-bold flex items-center justify-center text-xs">
                  DK
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-900">Daniel Kim</p>
                  <p className="text-[10px] text-slate-400">Frontend Enthusiast</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1 text-amber-500 mb-3">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="text-xs text-slate-700 leading-relaxed italic">
                  "The QR code on the certificate works instantly. I added the verification link directly to my LinkedIn profile, and anyone can verify the credential in one click."
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-xs">
                  EL
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-900">Elena Rostova</p>
                  <p className="text-[10px] text-slate-400">Junior Web Developer</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Bottom Call to Action */}
      <section className="py-16 sm:py-20 bg-slate-900 text-white text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Ready to Master Modern Web Development?</h2>
          <p className="mt-3 text-sm sm:text-base text-slate-400 max-w-xl mx-auto">
            Join CodeLearn today. Write code in the sandboxed browser editor, pass exercises, and earn verifiable certificates.
          </p>

          <div className="mt-8 flex justify-center gap-4">
            <Link
              to="/register"
              className="px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-sm shadow transition-all flex items-center gap-2"
            >
              Sign Up Free <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
