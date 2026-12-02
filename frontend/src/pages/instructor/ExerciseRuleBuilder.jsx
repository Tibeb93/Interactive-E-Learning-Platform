import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Save, Code2, Eye, EyeOff } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

const DEFAULT_RULE_BY_TYPE = {
  html_structure: { selector: 'h1', minCount: 1, containsText: '', hasAttribute: '', message: 'Add at least one <h1> heading.' },
  css_rule: { selector: '.card', property: 'padding', value: '24px', message: 'Set .card padding to 24px.' },
  js_test: { pattern: 'function\\s+greet', requiresHtmlSelector: '', expectedLog: '', message: 'Define a greet function.' },
  text_match: { pattern: 'Hello', message: 'Include the greeting text.' }
};

export default function ExerciseRuleBuilder({ lesson, onUpdated }) {
  const { toast } = useToast();

  const [instructions, setInstructions] = useState('');
  const [checkType, setCheckType] = useState('html_structure');
  const [rules, setRules] = useState([{ ...DEFAULT_RULE_BY_TYPE.html_structure }]);
  const [starterCode, setStarterCode] = useState({ html: '', css: '', js: '' });
  const [starterTab, setStarterTab] = useState('html');
  const [showJson, setShowJson] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!lesson) return;
    if (lesson.exercise) {
      setInstructions(lesson.exercise.instructions || '');
      setCheckType(lesson.exercise.check_type || 'html_structure');
      try {
        const parsedRules = typeof lesson.exercise.check_rules === 'string'
          ? JSON.parse(lesson.exercise.check_rules)
          : lesson.exercise.check_rules;
        setRules(Array.isArray(parsedRules) && parsedRules.length > 0 ? parsedRules : [{ ...DEFAULT_RULE_BY_TYPE.html_structure }]);
      } catch {
        setRules([{ ...DEFAULT_RULE_BY_TYPE.html_structure }]);
      }
      try {
        const parsedStarter = typeof lesson.exercise.starter_code === 'string'
          ? JSON.parse(lesson.exercise.starter_code)
          : lesson.exercise.starter_code;
        setStarterCode({ html: parsedStarter?.html || '', css: parsedStarter?.css || '', js: parsedStarter?.js || '' });
      } catch {
        setStarterCode({ html: '', css: '', js: '' });
      }
    } else {
      setInstructions(`### Coding Challenge\n\nComplete the requirements for **${lesson.title}**.`);
      setCheckType('html_structure');
      setRules([{ ...DEFAULT_RULE_BY_TYPE.html_structure }]);
      setStarterCode({ html: '<!-- Write your HTML here -->\n', css: '', js: '' });
    }
  }, [lesson]);

  const handleTypeChange = (nextType) => {
    setCheckType(nextType);
    setRules([{ ...DEFAULT_RULE_BY_TYPE[nextType] }]);
  };

  const handleRuleChange = (index, field, value) => {
    setRules((prev) =>
      prev.map((rule, idx) => {
        if (idx !== index) return rule;
        if (field === 'count' || field === 'minCount') {
          const parsed = value === '' ? undefined : Number(value);
          return { ...rule, [field]: parsed };
        }
        return { ...rule, [field]: value };
      })
    );
  };

  const cleanRulesPayload = () => {
    return rules.map((r) => {
      const obj = {};
      Object.entries(r).forEach(([k, v]) => {
        if (v !== '' && v !== undefined && v !== null) {
          obj[k] = v;
        }
      });
      return obj;
    });
  };

  const handleSaveExercise = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        instructions,
        check_type: checkType,
        check_rules: cleanRulesPayload(),
        starter_code: starterCode
      };
      const res = await api.put(`/instructor/lessons/${lesson.id}/exercise`, payload);
      if (res.data.success) {
        toast.success('Automated exercise rules saved!');
        if (onUpdated) onUpdated();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save exercise');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExercise = async () => {
    if (!lesson?.exercise?.id) return;
    try {
      const res = await api.delete(`/instructor/exercises/${lesson.exercise.id}`);
      if (res.data.success) {
        toast.info('Coding challenge removed from lesson');
        if (onUpdated) onUpdated();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to remove exercise');
    }
  };

  if (!lesson) {
    return (
      <div className="p-8 text-center text-sm text-slate-500 bg-slate-50 rounded-2xl border border-slate-200">
        Select a lesson from the dropdown above to build or edit its automated evaluation rules.
      </div>
    );
  }

  return (
    <form onSubmit={handleSaveExercise} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Code2 className="h-4 w-4 text-brand-600" />
            {lesson.exercise ? 'Edit Automated Challenge' : 'Attach New Coding Challenge'}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Lesson: {lesson.title}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowJson((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {showJson ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showJson ? 'Hide JSON' : 'Inspect JSON'}
          </button>

          {lesson.exercise && (
            <button
              type="button"
              onClick={handleDeleteExercise}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 text-xs font-semibold"
            >
              <Trash2 className="h-3.5 w-3.5" /> Remove
            </button>
          )}
        </div>
      </div>

      {/* Instructions & Check Type */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Challenge Instructions (Markdown)
          </label>
          <textarea
            rows={4}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Evaluation Engine (`check_type`)
          </label>
          <select
            value={checkType}
            onChange={(e) => handleTypeChange(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="html_structure">HTML DOM Structure (Cheerio)</option>
            <option value="css_rule">CSS Rule Matcher</option>
            <option value="js_test">JavaScript & Console Test</option>
            <option value="text_match">Regex Text Match</option>
          </select>
          <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
            Rules defined below automatically serialize into structured JSON evaluated server-side.
          </p>
        </div>
      </div>

      {/* Visual Rules Builder */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Validation Rules ({rules.length})
          </span>
          <button
            type="button"
            onClick={() => setRules((prev) => [...prev, { ...DEFAULT_RULE_BY_TYPE[checkType] }])}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" /> Add Rule
          </button>
        </div>

        {rules.map((rule, idx) => (
          <div key={idx} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">Rule #{idx + 1}</span>
              {rules.length > 1 && (
                <button
                  type="button"
                  onClick={() => setRules((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-xs text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              )}
            </div>

            {checkType === 'html_structure' && (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">CSS Selector</label>
                  <input
                    type="text"
                    value={rule.selector || ''}
                    onChange={(e) => handleRuleChange(idx, 'selector', e.target.value)}
                    placeholder="e.g. h1, form input"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Min Count</label>
                  <input
                    type="number"
                    min="0"
                    value={rule.minCount ?? ''}
                    onChange={(e) => handleRuleChange(idx, 'minCount', e.target.value)}
                    placeholder="e.g. 1"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Contains Text</label>
                  <input
                    type="text"
                    value={rule.containsText || ''}
                    onChange={(e) => handleRuleChange(idx, 'containsText', e.target.value)}
                    placeholder="Optional text"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Required Attribute</label>
                  <input
                    type="text"
                    value={rule.hasAttribute || ''}
                    onChange={(e) => handleRuleChange(idx, 'hasAttribute', e.target.value)}
                    placeholder="e.g. href, alt"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
              </div>
            )}

            {checkType === 'css_rule' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Selector</label>
                  <input
                    type="text"
                    value={rule.selector || ''}
                    onChange={(e) => handleRuleChange(idx, 'selector', e.target.value)}
                    placeholder=".card"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">CSS Property</label>
                  <input
                    type="text"
                    value={rule.property || ''}
                    onChange={(e) => handleRuleChange(idx, 'property', e.target.value)}
                    placeholder="display"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Expected Value</label>
                  <input
                    type="text"
                    value={rule.value || ''}
                    onChange={(e) => handleRuleChange(idx, 'value', e.target.value)}
                    placeholder="flex"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
              </div>
            )}

            {checkType === 'js_test' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">JS Regex Pattern</label>
                  <input
                    type="text"
                    value={rule.pattern || ''}
                    onChange={(e) => handleRuleChange(idx, 'pattern', e.target.value)}
                    placeholder="addEventListener"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Required HTML Selector</label>
                  <input
                    type="text"
                    value={rule.requiresHtmlSelector || ''}
                    onChange={(e) => handleRuleChange(idx, 'requiresHtmlSelector', e.target.value)}
                    placeholder="#btn"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Expected Console Log</label>
                  <input
                    type="text"
                    value={rule.expectedLog || ''}
                    onChange={(e) => handleRuleChange(idx, 'expectedLog', e.target.value)}
                    placeholder="Optional log text"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            )}

            {checkType === 'text_match' && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Regex Pattern</label>
                <input
                  type="text"
                  value={rule.pattern || ''}
                  onChange={(e) => handleRuleChange(idx, 'pattern', e.target.value)}
                  placeholder="Pattern to match in HTML/CSS/JS"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Diagnostic Feedback Message</label>
              <input
                type="text"
                value={rule.message || ''}
                onChange={(e) => handleRuleChange(idx, 'message', e.target.value)}
                placeholder="Message displayed to students on check"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                required
              />
            </div>
          </div>
        ))}
      </div>

      {/* Starter Code Tabs */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-semibold text-slate-700">Challenge Starter Code</label>
          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
            {['html', 'css', 'js'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStarterTab(tab)}
                className={`px-2.5 py-0.5 text-[11px] font-bold rounded-md uppercase ${
                  starterTab === tab ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
        <textarea
          rows={5}
          value={starterCode[starterTab] || ''}
          onChange={(e) => setStarterCode((prev) => ({ ...prev, [starterTab]: e.target.value }))}
          className="w-full rounded-xl border border-slate-800 bg-slate-900 text-slate-100 font-mono text-xs p-3 focus:outline-none focus:ring-2 focus:ring-brand-500"
          spellCheck="false"
        />
      </div>

      {/* Live Generated JSON Preview */}
      {showJson && (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
          <div className="px-4 py-2 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <span className="text-[11px] font-mono font-bold text-amber-400">
              Generated MySQL `check_rules` JSON Payload
            </span>
            <span className="text-[10px] font-mono text-slate-400">check_type: "{checkType}"</span>
          </div>
          <pre className="p-4 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed">
            {JSON.stringify(cleanRulesPayload(), null, 2)}
          </pre>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm transition-all"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving Exercise...' : 'Save Exercise & Rules'}
        </button>
      </div>
    </form>
  );
}
