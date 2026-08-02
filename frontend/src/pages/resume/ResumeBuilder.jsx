import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/DashboardLayout';
import api from '../../api/axios';

const TABS = ['Personal', 'Experience', 'Education', 'Skills', 'Projects', 'Certifications'];

export default function ResumeBuilder() {
  const [tab, setTab] = useState('Personal');
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiReview, setAiReview] = useState('');
  const [form, setForm] = useState({
    template: 'modern',
    personalInfo: { fullName: '', email: '', phone: '', location: '', linkedin: '', github: '', website: '', summary: '' },
    skills: [],
    experience: [],
    education: [],
    projects: [],
    certifications: [],
    languages: [],
  });
  const [skillInput, setSkillInput] = useState('');

  useEffect(() => {
    api.get('/resume').then(({ data }) => { if (data.data.resume) setForm(data.data.resume); }).catch(() => {});
  }, []);

  const setPInfo = (field, val) => setForm(f => ({ ...f, personalInfo: { ...f.personalInfo, [field]: val } }));

  const addSkill = () => {
    if (!skillInput.trim()) return;
    setForm(f => ({ ...f, skills: [...f.skills, skillInput.trim()] }));
    setSkillInput('');
  };
  const removeSkill = (idx) => setForm(f => ({ ...f, skills: f.skills.filter((_, i) => i !== idx) }));

  const addExp = () => setForm(f => ({ ...f, experience: [...f.experience, { company: '', role: '', location: '', startDate: '', endDate: '', current: false, description: '' }] }));
  const setExp = (i, k, v) => setForm(f => { const e = [...f.experience]; e[i] = { ...e[i], [k]: v }; return { ...f, experience: e }; });

  const addEdu = () => setForm(f => ({ ...f, education: [...f.education, { institution: '', degree: '', field: '', startDate: '', endDate: '', gpa: '' }] }));
  const setEdu = (i, k, v) => setForm(f => { const e = [...f.education]; e[i] = { ...e[i], [k]: v }; return { ...f, education: e }; });

  const save = async () => {
    setSaving(true);
    try { await api.put('/resume', form); toast.success('Resume saved!'); }
    catch { toast.error('Failed to save resume.'); }
    finally { setSaving(false); }
  };

  const getAiReview = async () => {
    setAiLoading(true);
    const text = `Name: ${form.personalInfo.fullName}\nSummary: ${form.personalInfo.summary}\nSkills: ${form.skills.join(', ')}\nExperience: ${form.experience.map(e => `${e.role} at ${e.company}`).join('; ')}`;
    try {
      const { data } = await api.post('/ai/review-resume', { resumeText: text, targetRole: 'Software Developer' });
      setAiReview(data.data.review);
    } catch { toast.error('AI review failed. Check OPENAI_API_KEY.'); }
    finally { setAiLoading(false); }
  };

  const inputCls = 'w-full bg-[#16161F] border border-[#2E2E44] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-primary';

  return (
    <DashboardLayout>
      <div className="p-6 text-white max-w-5xl">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div><h1 className="text-xl font-bold">Resume Builder 📄</h1><p className="text-gray-400 text-sm">ATS-friendly resumes with AI suggestions</p></div>
          <div className="flex gap-2 flex-wrap">
            <button onClick={getAiReview} disabled={aiLoading} className="text-sm border border-primary text-primary hover:bg-primary hover:text-white px-4 py-2 rounded-xl transition disabled:opacity-60">
              {aiLoading ? 'Reviewing…' : '🤖 AI Review'}
            </button>
            <button onClick={save} disabled={saving} className="text-sm bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-xl disabled:opacity-60">
              {saving ? 'Saving…' : '💾 Save Resume'}
            </button>
          </div>
        </div>

        {aiReview && (
          <div className="bg-[#1A0D3D] border border-primary rounded-xl p-4 mb-6 text-sm text-gray-300 whitespace-pre-wrap">
            <div className="font-semibold text-primary mb-2">🤖 AI Review</div>
            {aiReview}
            <button onClick={() => setAiReview('')} className="mt-3 text-xs text-gray-500 hover:text-white">✕ Dismiss</button>
          </div>
        )}

        <div className="flex gap-1 mb-6 bg-[#16161F] rounded-xl p-1 overflow-x-auto">
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg text-sm whitespace-nowrap transition ${tab === t ? 'bg-[#1E1E2E] text-white font-medium' : 'text-gray-400 hover:text-white'}`}>
              {t}
            </button>
          ))}
        </div>

        <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-6">
          {tab === 'Personal' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[['fullName','Full Name'], ['email','Email'], ['phone','Phone'], ['location','Location'], ['linkedin','LinkedIn URL'], ['github','GitHub URL'], ['website','Website']].map(([k, label]) => (
                <div key={k}>
                  <label className="block text-xs text-gray-400 mb-1">{label}</label>
                  <input value={form.personalInfo[k]} onChange={e => setPInfo(k, e.target.value)} className={inputCls} />
                </div>
              ))}
              <div className="sm:col-span-2">
                <label className="block text-xs text-gray-400 mb-1">Professional Summary</label>
                <textarea value={form.personalInfo.summary} onChange={e => setPInfo('summary', e.target.value)} rows={4} className={`${inputCls} resize-none`} placeholder="Brief, impactful summary…" />
              </div>
            </div>
          )}

          {tab === 'Skills' && (
            <div>
              <div className="flex gap-2 mb-4">
                <input value={skillInput} onChange={e => setSkillInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addSkill()}
                  className={`${inputCls} flex-1`} placeholder="Type a skill and press Enter" />
                <button onClick={addSkill} className="bg-primary text-white px-4 rounded-lg text-sm">Add</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {form.skills.map((s, i) => (
                  <span key={i} className="flex items-center gap-1.5 bg-[#16161F] border border-[#2E2E44] px-3 py-1 rounded-full text-sm">
                    {s}
                    <button onClick={() => removeSkill(i)} className="text-gray-500 hover:text-red-400">✕</button>
                  </span>
                ))}
              </div>
            </div>
          )}

          {tab === 'Experience' && (
            <div>
              {form.experience.map((exp, i) => (
                <div key={i} className="mb-6 pb-6 border-b border-[#2E2E44] last:border-0">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                    {[['company','Company'], ['role','Job Title'], ['location','Location']].map(([k, label]) => (
                      <div key={k}><label className="block text-xs text-gray-400 mb-1">{label}</label>
                      <input value={exp[k]} onChange={e => setExp(i, k, e.target.value)} className={inputCls} /></div>
                    ))}
                    <div><label className="block text-xs text-gray-400 mb-1">Start Date</label>
                    <input value={exp.startDate} onChange={e => setExp(i, 'startDate', e.target.value)} className={inputCls} placeholder="Jan 2023" /></div>
                    <div><label className="block text-xs text-gray-400 mb-1">End Date</label>
                    <input value={exp.endDate} onChange={e => setExp(i, 'endDate', e.target.value)} className={inputCls} placeholder="Present" /></div>
                  </div>
                  <textarea value={exp.description} onChange={e => setExp(i, 'description', e.target.value)} rows={3}
                    className={`${inputCls} resize-none`} placeholder="• Key achievements and responsibilities…" />
                </div>
              ))}
              <button onClick={addExp} className="text-sm border border-dashed border-[#2E2E44] hover:border-primary text-gray-400 hover:text-primary px-4 py-2 rounded-xl w-full">
                + Add Experience
              </button>
            </div>
          )}

          {tab === 'Education' && (
            <div>
              {form.education.map((edu, i) => (
                <div key={i} className="mb-6 pb-6 border-b border-[#2E2E44] last:border-0">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[['institution','Institution'], ['degree','Degree'], ['field','Field of Study'], ['gpa','GPA / Grade']].map(([k, label]) => (
                      <div key={k}><label className="block text-xs text-gray-400 mb-1">{label}</label>
                      <input value={edu[k]} onChange={e => setEdu(i, k, e.target.value)} className={inputCls} /></div>
                    ))}
                    <div><label className="block text-xs text-gray-400 mb-1">Start Date</label>
                    <input value={edu.startDate} onChange={e => setEdu(i, 'startDate', e.target.value)} className={inputCls} placeholder="2019" /></div>
                    <div><label className="block text-xs text-gray-400 mb-1">End Date</label>
                    <input value={edu.endDate} onChange={e => setEdu(i, 'endDate', e.target.value)} className={inputCls} placeholder="2023" /></div>
                  </div>
                </div>
              ))}
              <button onClick={addEdu} className="text-sm border border-dashed border-[#2E2E44] hover:border-primary text-gray-400 hover:text-primary px-4 py-2 rounded-xl w-full">
                + Add Education
              </button>
            </div>
          )}

          {(tab === 'Projects' || tab === 'Certifications') && (
            <div className="text-center py-12 text-gray-400">
              <div className="text-3xl mb-2">{tab === 'Projects' ? '🚀' : '🏅'}</div>
              <p className="text-sm">Fill Personal, Experience, Education & Skills first, then add {tab.toLowerCase()} here.</p>
              <button onClick={save} className="mt-4 text-sm bg-primary text-white px-5 py-2 rounded-xl">Save Current Progress</button>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
