import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';

const STATS = [{ val: '10M+', label: 'Learners' }, { val: '500+', label: 'Instructors' }, { val: '8,000+', label: 'Courses' }, { val: '95%', label: 'Job Placement' }];
const CATS = [
  { icon: '💻', label: 'Web Development', count: '2,400+' },
  { icon: '📊', label: 'Data Science', count: '1,200+' },
  { icon: '🎨', label: 'Design', count: '980+' },
  { icon: '🤖', label: 'AI & ML', count: '1,100+' },
  { icon: '☁️', label: 'Cloud', count: '820+' },
  { icon: '🔒', label: 'Cybersecurity', count: '560+' },
  { icon: '📱', label: 'Mobile', count: '740+' },
  { icon: '💼', label: 'Business', count: '1,560+' },
];
const FEATURES = [
  { icon: '🤖', title: 'AI Learning Assistant', desc: 'Get instant explanations, generate quizzes, build career roadmaps, and review your resume — all powered by GPT.' },
  { icon: '🎤', title: 'Mock Interviews', desc: 'Practice technical and HR interviews with AI-powered questions and real-time feedback scoring.' },
  { icon: '📄', title: 'Resume Builder', desc: 'Build ATS-friendly resumes with live preview, AI suggestions, and one-click PDF export.' },
  { icon: '💼', title: 'Job Portal', desc: 'Browse 240+ curated tech jobs matched to your skills. Apply directly from the platform.' },
  { icon: '🏆', title: 'Verified Certificates', desc: 'Earn verifiable certificates with unique QR codes. Share on LinkedIn with one click.' },
  { icon: '👥', title: 'Community', desc: 'Join 500K+ peers. Ask questions, share projects, find mentors, and study together.' },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white">
      <Navbar />

      {/* HERO */}
      <section className="relative text-center px-4 py-24 overflow-hidden" style={{ background: 'radial-gradient(ellipse at 50% 0%,#1A0D3D 0%,#0A0A0F 70%)' }}>
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, #6C47FF 0%, transparent 50%), radial-gradient(circle at 80% 20%, #00C896 0%, transparent 50%)' }} />
        <div className="relative max-w-4xl mx-auto">
          <span className="inline-block text-xs px-3 py-1.5 rounded-full bg-[#2D1F6E] text-[#A78BFA] mb-5 font-medium">
            🚀 India&apos;s #1 Tech Learning Platform
          </span>
          <h1 className="text-4xl md:text-6xl font-extrabold leading-tight mb-4">
            Master Skills That<br />
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">Build Real Careers</span>
          </h1>
          <p className="text-gray-400 max-w-xl mx-auto mb-8 leading-relaxed text-lg">
            Learn from 500+ expert instructors, practice with AI, ace interviews, build your resume, and land your dream job — all in one place.
          </p>
          <div className="flex gap-3 justify-center flex-wrap mb-12">
            <Link to="/register" className="bg-primary hover:bg-primary-dark text-white px-8 py-3.5 rounded-xl font-semibold text-base transition">
              Get Started Free →
            </Link>
            <Link to="/courses" className="bg-[#16161F] border border-[#2E2E44] hover:border-primary text-white px-8 py-3.5 rounded-xl font-semibold text-base transition">
              Browse Courses
            </Link>
          </div>
          <div className="flex justify-center gap-10 flex-wrap">
            {STATS.map(s => (
              <div key={s.label} className="text-center">
                <div className="text-2xl font-bold text-primary">{s.val}</div>
                <div className="text-xs text-gray-400 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="py-16 px-4 bg-[#111118]">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-2">Browse by Category</h2>
          <p className="text-gray-400 text-center text-sm mb-8">8,000+ courses across every tech domain</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {CATS.map(c => (
              <Link key={c.label} to={`/courses?category=${encodeURIComponent(c.label)}`}
                className="bg-[#1E1E2E] border border-[#2E2E44] hover:border-primary rounded-2xl p-4 text-center transition group">
                <div className="text-3xl mb-2">{c.icon}</div>
                <div className="text-sm font-medium group-hover:text-primary transition">{c.label}</div>
                <div className="text-xs text-gray-500 mt-1">{c.count} courses</div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="py-16 px-4">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-2">Everything You Need</h2>
          <p className="text-gray-400 text-center text-sm mb-10">Not just courses — a complete career acceleration platform</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map(f => (
              <div key={f.title} className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-5 hover:border-primary transition group">
                <div className="text-2xl mb-3">{f.icon}</div>
                <h3 className="font-semibold mb-2 group-hover:text-primary transition">{f.title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING TEASER */}
      <section className="py-16 px-4 bg-[#111118]">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-2xl font-bold mb-2">Simple, Transparent Pricing</h2>
          <p className="text-gray-400 text-sm mb-8">Start free. Upgrade when you need more.</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            {[
              { name: 'Free', price: '₹0', features: ['200+ courses', 'Community', 'Basic AI'], cta: 'Get Started' },
              { name: 'Pro', price: '₹499/mo', features: ['All 8,000+ courses', 'Unlimited AI', 'Resume builder', 'Mock interviews'], cta: 'Start Free Trial', featured: true },
              { name: 'Premium', price: '₹999/mo', features: ['Everything in Pro', '1-on-1 mentorship', 'Career counseling'], cta: 'Get Premium' },
            ].map(p => (
              <div key={p.name} className={`rounded-2xl border-2 p-5 ${p.featured ? 'border-primary bg-gradient-to-b from-[#1A0D3D] to-[#1E1E2E]' : 'border-[#2E2E44] bg-[#1E1E2E]'}`}>
                {p.featured && <div className="text-xs text-primary font-semibold mb-1">Most Popular</div>}
                <div className="font-bold mb-1">{p.name}</div>
                <div className="text-2xl font-extrabold text-accent mb-4">{p.price}</div>
                <ul className="text-sm text-gray-300 space-y-1.5 mb-5 text-left">
                  {p.features.map(f => <li key={f} className="flex gap-2"><span className="text-accent">✓</span>{f}</li>)}
                </ul>
                <Link to="/register" className={`block text-center text-sm py-2.5 rounded-xl transition ${p.featured ? 'bg-primary hover:bg-primary-dark text-white' : 'border border-[#2E2E44] hover:border-primary text-gray-300'}`}>
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>
          <Link to="/pricing" className="text-primary hover:underline text-sm">View full pricing details →</Link>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4" style={{ background: 'linear-gradient(135deg,#1A0D3D,#0A1A2A)' }}>
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-extrabold mb-3">Ready to Build Your Dream Career?</h2>
          <p className="text-gray-400 mb-8">Join 10M+ learners who transformed their careers with SkillSphere.</p>
          <Link to="/register" className="bg-primary hover:bg-primary-dark text-white px-10 py-4 rounded-xl font-semibold text-base inline-block transition">
            Start Learning for Free →
          </Link>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#111118] border-t border-[#2E2E44] py-10 px-4">
        <div className="max-w-5xl mx-auto flex flex-wrap justify-between gap-8 mb-8">
          <div>
            <div className="text-lg font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-2">⬡ SkillSphere</div>
            <p className="text-sm text-gray-400 max-w-xs">India&apos;s most comprehensive tech learning ecosystem. Learn, build, and get hired.</p>
          </div>
          {[
            { title: 'Platform', links: [{ label: 'Courses', to: '/courses' }, { label: 'Jobs', to: '/jobs' }, { label: 'Community', to: '/community' }] },
            { title: 'Legal', links: [{ label: 'Privacy Policy', to: '/privacy' }, { label: 'Terms of Service', to: '/terms' }, { label: 'Refund Policy', to: '/terms' }] },
          ].map(col => (
            <div key={col.title}>
              <div className="font-semibold text-sm mb-3">{col.title}</div>
              {col.links.map(l => (
                <Link key={l.label} to={l.to} className="block text-sm text-gray-400 hover:text-white mb-2">
                  {l.label}
                </Link>
              ))}
            </div>
          ))}
          <div>
            <div className="font-semibold text-sm mb-3">Company</div>
            {['About', 'Careers', 'Contact', 'Blog'].map(l => (
              <div key={l} className="text-sm text-gray-400 mb-2">{l}</div>
            ))}
          </div>
        </div>
        <div className="border-t border-[#2E2E44] pt-6 flex flex-wrap justify-between gap-3 text-xs text-gray-500">
          <span>© 2025 SkillSphere Technologies Pvt. Ltd. All rights reserved.</span>
          <span>🇮🇳 Made in India · Powered by React & Node.js</span>
        </div>
      </footer>
    </div>
  );
}
