import React, { useState, useEffect } from 'react';
import { X, Save, Upload, Image as ImageIcon } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { compressImageFile } from '../../utils/imageUpload';
import api from '../../services/api';

export default function AdminCourseModal({ course, categories, onClose, onSaved }) {
  const { toast } = useToast();

  const [form, setForm] = useState({
    title: '',
    category_id: '',
    level: 'beginner',
    duration_minutes: 120,
    status: 'draft',
    thumbnail_url: '',
    description: ''
  });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewError, setPreviewError] = useState(false);

  useEffect(() => {
    if (course) {
      setForm({
        title: course.title || '',
        category_id: course.category_id || (categories[0]?.id ?? ''),
        level: course.level || 'beginner',
        duration_minutes: course.duration_minutes ?? 120,
        status: course.status || 'draft',
        thumbnail_url: course.thumbnail_url || '',
        description: course.description || ''
      });
      setPreviewError(false);
    }
  }, [course, categories]);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      toast.error('Please select an image smaller than 8MB.');
      return;
    }

    setUploading(true);
    try {
      const dataUrl = await compressImageFile(file, { maxWidth: 960, quality: 0.82 });
      setForm((p) => ({ ...p, thumbnail_url: dataUrl }));
      setPreviewError(false);
      toast.success('Thumbnail ready! Click Save Changes to persist it.');
    } catch (err) {
      toast.error(err.message || 'Failed to process thumbnail image');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put(`/admin/courses/${course.id}`, form);
      if (res.data.success) {
        toast.success('Course and thumbnail updated dynamically!');
        onSaved(res.data.data.course);
        onClose();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update course');
    } finally {
      setSaving(false);
    }
  };

  if (!course) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden my-8">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-brand-600" />
            Edit Course &amp; Thumbnail
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Dynamic Thumbnail Preview & Upload/URL Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="sm:col-span-5">
              {form.thumbnail_url && !previewError ? (
                <img
                  src={form.thumbnail_url}
                  alt={form.title}
                  onError={() => setPreviewError(true)}
                  className="h-28 w-full object-cover rounded-xl border border-slate-200 bg-white"
                />
              ) : (
                <div className="h-28 w-full rounded-xl border border-dashed border-slate-300 bg-white flex items-center justify-center text-center px-3 text-[11px] text-slate-400">
                  {previewError ? 'Image failed to load — verify direct URL or upload file' : 'No Thumbnail'}
                </div>
              )}
            </div>

            <div className="sm:col-span-7 space-y-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Thumbnail Image URL
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={form.thumbnail_url}
                    onChange={(e) => {
                      setPreviewError(false);
                      setForm((p) => ({ ...p, thumbnail_url: e.target.value }));
                    }}
                    placeholder="https://... or upload an image file below"
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-600"
                  />
                  {form.thumbnail_url && (
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewError(false);
                        setForm((p) => ({ ...p, thumbnail_url: '' }));
                      }}
                      className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 text-xs text-slate-500 hover:text-rose-600"
                      title="Clear thumbnail"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer transition-colors">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploading ? 'Uploading...' : 'Upload Image File'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleFileUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
                <span className="text-[11px] text-slate-400">PNG, JPG, WebP (max 5MB)</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Course Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={form.category_id}
                onChange={(e) => setForm((p) => ({ ...p, category_id: Number(e.target.value) }))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Level</label>
                <select
                  value={form.level}
                  onChange={(e) => setForm((p) => ({ ...p, level: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-600"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving Course...' : 'Save Course Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
