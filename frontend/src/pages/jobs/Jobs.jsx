import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import Navbar from '../../components/Navbar';
import api from '../../api/axios';
import { selectCurrentUser } from '../../store/slices/authSlice';

const TYPE_OPTIONS = ['full-time', 'part-time', 'internship', 'contract', 'freelance'];

export default function Jobs() {
  const user = useSelector(selectCurrentUser);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [remote, setRemote] = useState(false);
  const [applying, setApplying] = useState(null);
  const [myAppIds, setMyAppIds] = useState(new Set());

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const params = { limit: 20 };
      if (search) params.search = search;
      if (type) params.type = type;
      if (remote) params.isRemote = true;
      const { data } = await api.get('/jobs', { params });
      setJobs(data.data.jobs);
      setTotal(data.data.pagination.total);
    } catch { toast.error('Failed to load jobs.'); }
    finally { setLoading(false); }
  };

  const fetchMyApps = async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/jobs/my-applications');
      setMyAppIds(new Set(data.data.applications.map(a => a.job._id)));
    } catch {}
  };

  // Debounce so typing in the search box doesn't fire an API request on
  // every keystroke — type/remote are discrete clicks (dropdown/checkbox)
  // so a short delay there is imperceptible; this matches the same
  // debounce pattern already used for course search in Courses.jsx.
  useEffect(() => {
    const timeout = setTimeout(() => { fetchJobs(); }, 400);
    return () => clearTimeout(timeout);
  }, [search, type, remote]);
  useEffect(() => { fetchMyApps(); }, [user]);

  const onApply = async (jobId) => {
    if (!user) { toast.error('Please login to apply.'); return; }
    setApplying(jobId);
    try {
      await api.post(`/jobs/${jobId}/apply`, {});
      setMyAppIds(prev => new Set([...prev, jobId]));
      toast.success('Application submitted! 🎉');
    } catch (err) { toast.error(err?.response?.data?.message || 'Failed to apply.'); }
    finally { setApplying(null); }
  };

  const SALARY_DISPLAY = (job) => {
    if (!job.salaryMin && !job.salaryMax) return '';
    const fmt = (n) => n >= 100000 ? `₹${(n/100000).toFixed(0)}L` : `₹${(n/1000).toFixed(0)}K`;
    return job.salaryMin && job.salaryMax ? `${fmt(job.salaryMin)}–${fmt(job.salaryMax)} PA` : fmt(job.salaryMin || job.salaryMax);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-1">Job Portal 💼</h1>
          <p className="text-gray-400 text-sm">{total} open positions matched for you</p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-6">
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Search jobs, companies…"
            className="flex-1 min-w-[200px] bg-[#1E1E2E] border border-[#2E2E44] rounded-xl px-4 py-2 text-sm outline-none focus:border-primary" />
          <select value={type} onChange={e => setType(e.target.value)}
            className="bg-[#1E1E2E] border border-[#2E2E44] rounded-xl px-3 py-2 text-sm outline-none">
            <option value="">All Types</option>
            {TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
          </select>
          <label className="flex items-center gap-2 text-sm text-gray-300 bg-[#1E1E2E] border border-[#2E2E44] rounded-xl px-3 py-2 cursor-pointer">
            <input type="checkbox" checked={remote} onChange={e => setRemote(e.target.checked)} className="accent-primary" />
            Remote only
          </label>
        </div>

        {loading && <p className="text-gray-400 text-sm">Loading jobs…</p>}
        <div className="flex flex-col gap-3">
          {jobs.map(job => (
            <div key={job._id} className="bg-[#1E1E2E] border border-[#2E2E44] hover:border-primary rounded-2xl p-5 flex gap-4 transition">
              <div className="w-12 h-12 bg-[#16161F] rounded-xl flex items-center justify-center text-2xl shrink-0">
                {job.companyLogo ? <img src={job.companyLogo} alt="" className="w-full h-full object-cover rounded-xl" /> : '🏢'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div>
                    <h3 className="font-semibold text-sm">{job.title}</h3>
                    <p className="text-xs text-gray-400">{job.company} · {job.location}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {SALARY_DISPLAY(job) && <span className="text-sm font-bold text-accent">{SALARY_DISPLAY(job)}</span>}
                    <span className={`text-xs px-2 py-0.5 rounded-full ${job.isRemote ? 'bg-[#0A3D2C] text-[#34D399]' : 'bg-[#1A2F5E] text-[#60A5FA]'}`}>
                      {job.isRemote ? 'Remote' : job.type}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {job.skills?.slice(0, 5).map(s => (
                    <span key={s} className="text-xs bg-[#16161F] border border-[#2E2E44] px-2 py-0.5 rounded-full text-gray-300">{s}</span>
                  ))}
                </div>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-xs text-gray-500">{new Date(job.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                  {myAppIds.has(job._id) ? (
                    <span className="text-xs text-accent border border-accent px-3 py-1.5 rounded-lg">✓ Applied</span>
                  ) : (
                    <button onClick={() => onApply(job._id)} disabled={applying === job._id}
                      className="text-xs bg-primary hover:bg-primary-dark text-white px-3 py-1.5 rounded-lg disabled:opacity-60">
                      {applying === job._id ? 'Applying…' : 'Apply Now'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        {!loading && jobs.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <div className="text-3xl mb-2">🔍</div>
            <p>No jobs match your filters. Try broadening your search.</p>
          </div>
        )}
      </div>
    </div>
  );
}
