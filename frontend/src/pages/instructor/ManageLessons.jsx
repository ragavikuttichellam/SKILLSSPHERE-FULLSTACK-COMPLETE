import { useEffect, useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/DashboardLayout';
import Button from '../../components/Button';
import { courseApi } from '../../api/courseApi';

const emptyForm = { title: '', description: '', videoUrl: '', durationMinutes: '', order: '', isFreePreview: false };

export default function ManageLessons() {
  const { id: courseId } = useParams();
  const location = useLocation();
  const [courseTitle, setCourseTitle] = useState(location.state?.courseTitle || '');
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const refreshLessons = () => {
    courseApi.listLessons(courseId)
      .then(({ data }) => setLessons(data.data.lessons))
      .catch(() => toast.error('Failed to load lessons.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    refreshLessons();
    if (!location.state?.courseTitle) {
      courseApi.getMine()
        .then(({ data }) => {
          const match = data.data.courses.find((c) => c._id === courseId);
          if (match) setCourseTitle(match.title);
        })
        .catch(() => {});
    }
    // Intentionally only re-runs on courseId — refreshLessons/location.state
    // are re-created every render, and re-fetching on those would just loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  const nextOrder = lessons.length ? Math.max(...lessons.map((l) => l.order)) + 1 : 1;

  const startAdd = () => {
    setEditingId(null);
    setForm({ ...emptyForm, order: nextOrder });
    setShowForm(true);
  };

  const startEdit = (lesson) => {
    setEditingId(lesson._id);
    setForm({
      title: lesson.title,
      description: lesson.description || '',
      videoUrl: lesson.videoUrl,
      durationMinutes: lesson.durationMinutes || 0,
      order: lesson.order,
      isFreePreview: lesson.isFreePreview,
    });
    setShowForm(true);
  };

  const cancelForm = () => { setEditingId(null); setForm(emptyForm); setShowForm(false); };

  const onChange = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.videoUrl || form.order === '') {
      toast.error('Title, video URL, and order are required.'); return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        description: form.description,
        videoUrl: form.videoUrl,
        durationMinutes: Number(form.durationMinutes) || 0,
        order: Number(form.order),
        isFreePreview: form.isFreePreview,
      };
      if (editingId) {
        await courseApi.updateLesson(editingId, payload);
        toast.success('Lesson updated.');
      } else {
        await courseApi.createLesson(courseId, payload);
        toast.success('Lesson added.');
      }
      cancelForm();
      refreshLessons();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save lesson.');
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (lessonId) => {
    if (!window.confirm('Delete this lesson? This cannot be undone.')) return;
    try {
      await courseApi.deleteLesson(lessonId);
      toast.success('Lesson deleted.');
      if (editingId === lessonId) cancelForm();
      refreshLessons();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to delete lesson.');
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6 text-white max-w-3xl">
        <Link to="/instructor" className="text-xs text-gray-400 hover:text-white">← Back to Instructor Dashboard</Link>
        <h1 className="text-xl font-bold mt-2 mb-1">Manage Lessons 🎬</h1>
        {courseTitle && <p className="text-gray-400 text-sm mb-6">{courseTitle}</p>}

        <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-5 mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold">{editingId ? 'Edit Lesson' : 'Add Lesson'}</h2>
            {!showForm && (
              <button onClick={startAdd} type="button" className="text-xs text-primary hover:underline">
                + New lesson
              </button>
            )}
          </div>

          {showForm && (
            <form onSubmit={onSubmit} className="space-y-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Lesson Title *</label>
                <input value={form.title} onChange={(e) => onChange('title', e.target.value)}
                  className="w-full bg-[#0A0A0F] border border-[#2E2E44] rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
                  placeholder="e.g. Introduction to Variables" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Video URL *</label>
                <input value={form.videoUrl} onChange={(e) => onChange('videoUrl', e.target.value)}
                  className="w-full bg-[#0A0A0F] border border-[#2E2E44] rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
                  placeholder="https://www.youtube.com/watch?v=..." />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Description</label>
                <textarea value={form.description} onChange={(e) => onChange('description', e.target.value)}
                  rows={2}
                  className="w-full bg-[#0A0A0F] border border-[#2E2E44] rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary resize-none"
                  placeholder="Optional lesson summary" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Duration (minutes)</label>
                  <input type="number" min="0" value={form.durationMinutes}
                    onChange={(e) => onChange('durationMinutes', e.target.value)}
                    className="w-full bg-[#0A0A0F] border border-[#2E2E44] rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Order (position) *</label>
                  <input type="number" min="0" value={form.order}
                    onChange={(e) => onChange('order', e.target.value)}
                    className="w-full bg-[#0A0A0F] border border-[#2E2E44] rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary" />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-300">
                <input type="checkbox" checked={form.isFreePreview}
                  onChange={(e) => onChange('isFreePreview', e.target.checked)} />
                Allow free preview (visible to non-enrolled visitors)
              </label>
              <div className="flex gap-2 pt-1">
                <Button type="submit" loading={saving}>{editingId ? 'Save Changes' : '+ Add Lesson'}</Button>
                <Button type="button" variant="secondary" onClick={cancelForm}>Cancel</Button>
              </div>
            </form>
          )}
        </div>

        <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-5">
          <h2 className="font-semibold mb-3">Curriculum ({lessons.length} lesson{lessons.length !== 1 ? 's' : ''})</h2>
          {loading && <p className="text-gray-400 text-sm">Loading…</p>}
          {!loading && lessons.length === 0 && (
            <p className="text-gray-400 text-sm">No lessons yet — add your first one above.</p>
          )}
          <div className="flex flex-col gap-2">
            {lessons.map((l, i) => (
              <div key={l._id} className="flex items-center gap-3 p-3 rounded-xl border border-[#2E2E44] hover:border-primary/50 transition">
                <span className="text-xs text-gray-500 w-6">{i + 1}.</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{l.title}</div>
                  <div className="text-xs text-gray-500 truncate">{l.videoUrl}</div>
                </div>
                {l.isFreePreview && <span className="text-xs text-accent border border-accent rounded-full px-2 py-0.5 shrink-0">Preview</span>}
                <span className="text-xs text-gray-500 shrink-0">{l.durationMinutes}m</span>
                <button onClick={() => startEdit(l)} className="text-xs text-primary hover:underline shrink-0">Edit</button>
                <button onClick={() => onDelete(l._id)} className="text-xs text-red-400 hover:underline shrink-0">Delete</button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
