import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/DashboardLayout';
import api from '../../api/axios';

export default function Certificates() {
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/certificates/mine')
      .then(({ data }) => setCerts(data.data.certificates))
      .catch(() => toast.error('Failed to load certificates'))
      .finally(() => setLoading(false));
  }, []);

  const handleDownload = (cert) => {
    const html = `<!DOCTYPE html>
<html><head><meta charset="UTF-8">
<style>
  body { margin: 0; font-family: 'Georgia', serif; background: #fff; }
  .cert { width: 900px; min-height: 620px; border: 12px double #6C47FF; padding: 60px; text-align: center; position: relative; }
  .logo { font-size: 24px; font-weight: bold; color: #6C47FF; margin-bottom: 40px; }
  .sub { color: #666; font-size: 16px; margin-bottom: 20px; letter-spacing: 4px; text-transform: uppercase; }
  .name { font-size: 48px; color: #1a1a2e; margin: 12px 0; }
  .course { font-size: 22px; color: #6C47FF; font-style: italic; margin: 16px 0 30px; }
  .meta { color: #888; font-size: 14px; margin-top: 40px; }
  .verify { color: #6C47FF; font-size: 12px; margin-top: 20px; }
</style></head>
<body><div class="cert">
  <div class="logo">⬡ SkillSphere</div>
  <div class="sub">Certificate of Completion</div>
  <p style="color:#666">This is to certify that</p>
  <div class="name">${cert.studentName}</div>
  <p style="color:#666">has successfully completed</p>
  <div class="course">${cert.courseTitle}</div>
  <div class="meta">Issued: ${new Date(cert.issuedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
  ${cert.instructorName ? `<div class="meta">Instructor: ${cert.instructorName}</div>` : ''}
  <div class="verify">Verification ID: ${cert.verificationId}</div>
</div></body></html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `certificate-${cert.courseTitle.replace(/\s+/g, '-')}.html`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Certificate downloaded!');
  };

  return (
    <DashboardLayout>
      <div className="p-6 text-white">
        <div className="mb-6">
          <h1 className="text-xl font-bold mb-1">My Certificates 🏆</h1>
          <p className="text-gray-400 text-sm">{certs.length} certificate{certs.length !== 1 ? 's' : ''} earned</p>
        </div>

        {loading && <p className="text-gray-400 text-sm">Loading…</p>}

        {!loading && certs.length === 0 && (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">🎓</div>
            <p className="text-gray-400 mb-2">No certificates yet.</p>
            <p className="text-gray-500 text-sm mb-6">Complete 100% of a course to earn your certificate.</p>
            <Link to="/courses" className="bg-primary text-white px-6 py-2.5 rounded-xl text-sm">
              Browse Courses →
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {certs.map(cert => (
            <div key={cert._id}
              className="relative rounded-2xl overflow-hidden border border-primary"
              style={{ background: 'linear-gradient(135deg,#1A0D3D,#0A1A2A)' }}>
              {/* decorative circles */}
              <div className="absolute -top-8 -right-8 w-28 h-28 rounded-full bg-primary opacity-10" />
              <div className="absolute -bottom-6 -left-6 w-20 h-20 rounded-full bg-accent opacity-10" />

              <div className="relative p-6 text-center">
                <div className="text-3xl mb-2">🏆</div>
                <div className="text-xs font-semibold text-primary tracking-widest uppercase mb-1">Certificate of Completion</div>
                <h3 className="text-lg font-bold mb-1">{cert.courseTitle}</h3>
                <p className="text-sm text-gray-400 mb-1">Awarded to <span className="text-white font-medium">{cert.studentName}</span></p>
                {cert.instructorName && <p className="text-xs text-gray-500 mb-3">Instructor: {cert.instructorName}</p>}
                <p className="text-xs text-gray-500 mb-4">
                  {new Date(cert.issuedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
                <div className="flex gap-2 justify-center flex-wrap">
                  <button
                    onClick={() => handleDownload(cert)}
                    className="text-xs bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-lg transition">
                    ⬇ Download
                  </button>
                  <button
                    onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/verify/${cert.verificationId}`); toast.success('Verification link copied!'); }}
                    className="text-xs border border-[#2E2E44] text-gray-300 hover:text-white px-4 py-2 rounded-lg transition">
                    🔗 Share
                  </button>
                </div>
                <p className="text-xs text-gray-600 mt-3 font-mono">{cert.verificationId.slice(0, 18)}…</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
