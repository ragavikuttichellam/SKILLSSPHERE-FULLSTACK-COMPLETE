import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/DashboardLayout';
import api from '../../api/axios';
import { uploadApi } from '../../api/uploadApi';

const CATEGORIES = ['Web Development','Data Science','Design','Mobile Development','DevOps','Cybersecurity','Cloud Computing','AI & Machine Learning','Business'];
const LEVELS = ['Beginner','Intermediate','Advanced','All Levels'];
const MAX_THUMBNAIL_BYTES = 5 * 1024 * 1024;

export default function CreateCourse() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [uploadingThumbnail, setUploadingThumbnail] = useState(false);
  const [form, setForm] = useState({
    title: '', subtitle: '', description: '', category: '', level: 'All Levels',
    price: 0, discountPrice: '', language: 'English',
    requirements: [''], learningOutcomes: [''], thumbnail: null,
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const setArr = (k, i, v) => setForm(f => { const a = [...f[k]]; a[i] = v; return { ...f, [k]: a }; });
  const addArr = (k) => setForm(f => ({ ...f, [k]: [...f[k], ''] }));
  const removeArr = (k, i) => setForm(f => ({ ...f, [k]: f[k].filter((_, x) => x !== i) }));

  const handleThumbnailSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow re-selecting the same file later
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Please choose a JPEG, PNG, or WEBP image.'); return;
    }
    if (file.size > MAX_THUMBNAIL_BYTES) {
      toast.error('Image is too large. Maximum size is 5MB.'); return;
    }
    setUploadingThumbnail(true);
    try {
      const { data } = await uploadApi.uploadImage(file, 'course-thumbnail');
      set('thumbnail', data.data);
      toast.success('Thumbnail uploaded!');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to upload thumbnail.');
    } finally {
      setUploadingThumbnail(false);
    }
  };

  const handleSubmit = async (e, submitForReview = false) => {
    e.preventDefault();
    if (!form.title || !form.description || !form.category) {
      toast.error('Title, description and category are required.'); return;
    }
    setSaving(true);
    try {
      const { thumbnail, ...formWithoutThumbnail } = form;
      const payload = {
        ...formWithoutThumbnail,
        requirements: form.requirements.filter(Boolean),
        learningOutcomes: form.learningOutcomes.filter(Boolean),
        discountPrice: form.discountPrice ? Number(form.discountPrice) : null,
        price: Number(form.price),
        ...(thumbnail ? { thumbnail } : {}),
      };
      // POST /courses always creates the course as a draft (backend-enforced,
      // regardless of any status field sent here) — so "submit for review"
      // needs a separate follow-up PATCH to actually move it to pending_review.
      const { data } = await api.post('/courses', payload);
      if (submitForReview) {
        await api.patch(`/courses/${data.data.course._id}`, { status: 'pending_review' });
        toast.success('Course submitted for review!');
      } else {
        toast.success('Draft saved!');
      }
      // Straight to adding lessons — a course with no video content isn't
      // usable yet, so that's the natural next step, not the course list.
      navigate(`/instructor/courses/${data.data.course._id}/lessons`, {
        state: { courseTitle: data.data.course.title },
      });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to create course');
    } finally { setSaving(false); }
  };

  const inputCls = 'w-full bg-[#16161F] border border-[#2E2E44] rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-primary';

  return (
    <DashboardLayout>
      <div className="p-6 text-white max-w-3xl">
        <div className="mb-6">
          <h1 className="text-xl font-bold">Create New Course ➕</h1>
          <p className="text-gray-400 text-sm mt-1">Share your knowledge with 10M+ learners</p>
        </div>

        <form onSubmit={(e) => handleSubmit(e, false)}>
          <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-6 mb-5">
            <h2 className="font-semibold mb-4">Basic Information</h2>
            <div className="flex flex-col gap-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1.5">Course Title *</label>
                <input value={form.title} onChange={e => set('title', e.target.value)} className={inputCls}
                  placeholder="e.g. Complete React & Next.js Masterclass 2025" required />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1.5">Subtitle</label>
                <input value={form.subtitle} onChange={e => set('subtitle', e.target.value)} className={inputCls}
                  placeholder="A brief description shown in search results" />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1.5">Description *</label>
                <textarea value={form.description} onChange={e => set('description', e.target.value)}
                  className={`${inputCls} resize-none`} rows={5} required
                  placeholder="Describe what students will learn, prerequisites, and what makes this course unique..." />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-400 mb-1.5">Category *</label>
                  <select value={form.category} onChange={e => set('category', e.target.value)} className={inputCls} required>
                    <option value="">Select category</option>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1.5">Level</label>
                  <select value={form.level} onChange={e => set('level', e.target.value)} className={inputCls}>
                    {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1.5">Price (₹)</label>
                  <input type="number" min="0" value={form.price} onChange={e => set('price', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1.5">Discount Price (₹) — optional</label>
                  <input type="number" min="0" value={form.discountPrice} onChange={e => set('discountPrice', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1.5">Language</label>
                  <input value={form.language} onChange={e => set('language', e.target.value)} className={inputCls} />
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1.5">Thumbnail</label>
                <div className="flex items-center gap-4">
                  <div className="w-32 h-20 rounded-lg bg-[#16161F] border border-[#2E2E44] overflow-hidden flex items-center justify-center shrink-0">
                    {form.thumbnail?.url ? (
                      <img src={form.thumbnail.url} alt="Course thumbnail preview" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-2xl">🖼️</span>
                    )}
                  </div>
                  <label className="cursor-pointer bg-[#2E2E44] hover:bg-[#3A3A54] text-white text-xs px-4 py-2 rounded-lg transition">
                    {uploadingThumbnail ? 'Uploading…' : form.thumbnail ? 'Change image' : 'Upload image'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={uploadingThumbnail}
                      onChange={handleThumbnailSelect}
                    />
                  </label>
                  <span className="text-xs text-gray-500">JPEG, PNG or WEBP · up to 5MB</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-6 mb-5">
            <h2 className="font-semibold mb-4">Learning Outcomes</h2>
            <p className="text-xs text-gray-400 mb-3">What will students be able to do after completing this course?</p>
            {form.learningOutcomes.map((o, i) => (
              <div key={i} className="flex gap-2 mb-2">
                <input value={o} onChange={e => setArr('learningOutcomes', i, e.target.value)} className={`${inputCls} flex-1`}
                  placeholder={`Outcome ${i + 1}`} />
                {form.learningOutcomes.length > 1 && (
                  <button type="button" onClick={() => removeArr('learningOutcomes', i)}
                    className="text-gray-400 hover:text-red-400 px-2">✕</button>
                )}
              </div>
            ))}
            <button type="button" onClick={() => addArr('learningOutcomes')}
              className="text-xs text-primary hover:underline mt-1">+ Add outcome</button>
          </div>

          <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-6 mb-5">
            <h2 className="font-semibold mb-4">Requirements</h2>
            <p className="text-xs text-gray-400 mb-3">What should students know or have before taking this course?</p>
            {form.requirements.map((r, i) => (
              <div key={i} className="flex gap-2 mb-2">
                <input value={r} onChange={e => setArr('requirements', i, e.target.value)} className={`${inputCls} flex-1`}
                  placeholder={`Requirement ${i + 1}`} />
                {form.requirements.length > 1 && (
                  <button type="button" onClick={() => removeArr('requirements', i)}
                    className="text-gray-400 hover:text-red-400 px-2">✕</button>
                )}
              </div>
            ))}
            <button type="button" onClick={() => addArr('requirements')}
              className="text-xs text-primary hover:underline mt-1">+ Add requirement</button>
          </div>

          <div className="flex gap-3 flex-wrap">
            <button type="submit" disabled={saving || uploadingThumbnail}
              className="bg-[#2E2E44] hover:bg-[#3A3A54] text-white px-6 py-2.5 rounded-xl text-sm disabled:opacity-60">
              {saving ? 'Saving…' : '💾 Save as Draft'}
            </button>
            <button type="button" disabled={saving || uploadingThumbnail} onClick={(e) => handleSubmit(e, true)}
              className="bg-primary hover:bg-primary-dark text-white px-6 py-2.5 rounded-xl text-sm disabled:opacity-60">
              {saving ? 'Submitting…' : '🚀 Submit for Review'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
