import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../api/axios';

export default function VerifyCertificate() {
  const { verificationId } = useParams();
  const [cert, setCert] = useState(null);
  const [state, setState] = useState('loading');

  useEffect(() => {
    api.get(`/certificates/verify/${verificationId}`)
      .then(({ data }) => { setCert(data.data.certificate); setState('valid'); })
      .catch(() => setState('invalid'));
  }, [verificationId]);

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white flex flex-col items-center justify-center px-4 text-center">
      <Link to="/" className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-8">
        ⬡ SkillSphere
      </Link>
      {state === 'loading' && <p className="text-gray-400">Verifying certificate…</p>}
      {state === 'invalid' && (
        <div className="bg-[#1E1E2E] border border-red-500 rounded-2xl p-8 max-w-md">
          <div className="text-4xl mb-3">❌</div>
          <h1 className="text-xl font-bold mb-2">Invalid Certificate</h1>
          <p className="text-gray-400 text-sm">This certificate could not be verified. The ID may be incorrect or the certificate may have been revoked.</p>
        </div>
      )}
      {state === 'valid' && cert && (
        <div className="bg-gradient-to-br from-[#1A0D3D] to-[#0A1A2A] border-2 border-primary rounded-2xl p-8 max-w-md w-full">
          <div className="text-4xl mb-2">✅</div>
          <div className="text-xs font-semibold text-primary tracking-widest uppercase mb-4">Verified Certificate</div>
          <h2 className="text-2xl font-bold mb-1">{cert.studentName}</h2>
          <p className="text-gray-400 text-sm mb-2">successfully completed</p>
          <h3 className="text-lg font-semibold text-accent mb-1">{cert.courseTitle}</h3>
          {cert.instructorName && <p className="text-xs text-gray-400 mb-3">Instructor: {cert.instructorName}</p>}
          <div className="text-xs text-gray-500 mt-4 pt-4 border-t border-[#2E2E44]">
            Issued on {new Date(cert.issuedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            <br />ID: {cert.verificationId}
          </div>
        </div>
      )}
    </div>
  );
}
