import React, { useState, useEffect } from 'react';
import { HelpCircle, Plus, Trash2, Save, CheckCircle2 } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

export default function QuizManager({ courseId, quiz, onUpdated }) {
  const { settings } = useSettings();
  const { toast } = useToast();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [passMark, setPassMark] = useState(settings.default_quiz_pass_mark || 80);
  const [timeLimit, setTimeLimit] = useState(settings.default_quiz_time_minutes || 15);
  const [savingQuiz, setSavingQuiz] = useState(false);

  // New question state
  const [prompt, setPrompt] = useState('');
  const [qType, setQType] = useState('multiple_choice');
  const [options, setOptions] = useState([
    { label: '', is_correct: true },
    { label: '', is_correct: false },
    { label: '', is_correct: false },
    { label: '', is_correct: false }
  ]);
  const [addingQuestion, setAddingQuestion] = useState(false);

  useEffect(() => {
    if (quiz) {
      setTitle(quiz.title || '');
      setDescription(quiz.description || '');
      setPassMark(quiz.pass_mark ?? 80);
      setTimeLimit(quiz.time_limit_minutes ?? 15);
    } else {
      setTitle('Final Certification Exam');
      setDescription('Complete this timed assessment to unlock your verifiable PDF certificate.');
      setPassMark(settings.default_quiz_pass_mark || 80);
      setTimeLimit(settings.default_quiz_time_minutes || 15);
    }
  }, [quiz, courseId, settings.default_quiz_pass_mark, settings.default_quiz_time_minutes]);

  const handleSaveQuizMeta = async (e) => {
    e.preventDefault();
    setSavingQuiz(true);
    try {
      const res = await api.put(`/instructor/courses/${courseId}/quiz`, {
        title,
        description,
        pass_mark: Number(passMark),
        time_limit_minutes: Number(timeLimit)
      });
      if (res.data.success) {
        toast.success('Certification quiz settings saved!');
        if (onUpdated) onUpdated();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save quiz');
    } finally {
      setSavingQuiz(false);
    }
  };

  const handleTypeSwitch = (nextType) => {
    setQType(nextType);
    if (nextType === 'true_false') {
      setOptions([
        { label: 'True', is_correct: true },
        { label: 'False', is_correct: false }
      ]);
    } else {
      setOptions([
        { label: '', is_correct: true },
        { label: '', is_correct: false },
        { label: '', is_correct: false },
        { label: '', is_correct: false }
      ]);
    }
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    if (!quiz?.id) {
      toast.error('Save quiz settings first before adding questions.');
      return;
    }

    const cleanOptions = options.filter((o) => o.label.trim() !== '');
    if (cleanOptions.length < 2) {
      toast.error('Provide at least 2 answer options.');
      return;
    }

    setAddingQuestion(true);
    try {
      const res = await api.post(`/instructor/quizzes/${quiz.id}/questions`, {
        prompt,
        type: qType,
        options: cleanOptions
      });
      if (res.data.success) {
        toast.success('Question added to exam!');
        setPrompt('');
        handleTypeSwitch(qType);
        if (onUpdated) onUpdated();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add question');
    } finally {
      setAddingQuestion(false);
    }
  };

  const handleDeleteQuestion = async (questionId) => {
    try {
      const res = await api.delete(`/instructor/questions/${questionId}`);
      if (res.data.success) {
        toast.info('Question deleted');
        if (onUpdated) onUpdated();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete question');
    }
  };

  return (
    <div className="space-y-8">
      {/* Quiz Metadata Card */}
      <form onSubmit={handleSaveQuizMeta} className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-brand-600" /> Certification Quiz Configuration
          </h3>
          <button
            type="submit"
            disabled={savingQuiz}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            <Save className="h-3.5 w-3.5" /> {savingQuiz ? 'Saving...' : quiz ? 'Update Quiz' : 'Create Quiz'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Quiz Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pass Mark (%)</label>
              <input
                type="number"
                min="1"
                max="100"
                value={passMark}
                onChange={(e) => setPassMark(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Time (mins)</label>
              <input
                type="number"
                min="1"
                max="180"
                value={timeLimit}
                onChange={(e) => setTimeLimit(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
          />
        </div>
      </form>

      {/* Questions List & Add Form */}
      {quiz && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Existing Questions */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Question Bank ({quiz.questions?.length || 0})
            </h4>

            {(!quiz.questions || quiz.questions.length === 0) ? (
              <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-2xl border border-slate-200">
                No questions added yet. Add your first exam question on the right.
              </div>
            ) : (
              quiz.questions.map((q, idx) => (
                <div key={q.id} className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900">
                      {idx + 1}. {q.prompt}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(q.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 rounded"
                      title="Delete question"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="space-y-1">
                    {q.options?.map((opt) => (
                      <div
                        key={opt.id}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] flex items-center justify-between ${
                          opt.is_correct
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold'
                            : 'bg-slate-50 text-slate-600'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {opt.is_correct ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" /> : null}
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Add New Question Form */}
          <form onSubmit={handleAddQuestion} className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4 h-fit">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-brand-600" /> Add Exam Question
            </h4>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Question Type</label>
              <select
                value={qType}
                onChange={(e) => handleTypeSwitch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
              >
                <option value="multiple_choice">Multiple Choice</option>
                <option value="true_false">True / False</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Question Prompt</label>
              <textarea
                rows={2}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Enter question text..."
                required
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Answer Options (select the correct answer)
              </label>
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correct_option"
                    checked={opt.is_correct}
                    onChange={() =>
                      setOptions((prev) =>
                        prev.map((o, i) => ({ ...o, is_correct: i === idx }))
                      )
                    }
                    className="h-4 w-4 text-brand-600"
                  />
                  <input
                    type="text"
                    value={opt.label}
                    onChange={(e) =>
                      setOptions((prev) =>
                        prev.map((o, i) => (i === idx ? { ...o, label: e.target.value } : o))
                      )
                    }
                    placeholder={`Option ${idx + 1}`}
                    required={idx < 2}
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={addingQuestion}
              className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
            >
              {addingQuestion ? 'Adding Question...' : 'Add Question to Quiz'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
