import { useEffect, useState, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authApi } from '../../api/authApi';

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [state, setState] = useState('verifying');
  const [message, setMessage] = useState('');
  const hasRun = useRef(false); // guards against StrictMode's double-invoke

  useEffect(() => {
    if (!token) {
      setState('error');
      setMessage('Verification link is missing a token.');
      return;
    }
    if (hasRun.current) return;
    hasRun.current = true;

    authApi
      .verifyEmail(token)
      .then(() => setState('success'))
      .catch((err) => {
        setState('error');
        setMessage(err?.response?.data?.message || 'Verification link is invalid or has expired.');
      });
  }, [token]);




  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#1A0D3D] to-[#0A0A0F] px-4">
      <div className="w-full max-w-md text-center">
        <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-8">
          {state === 'verifying' && <p className="text-gray-400">Verifying your email…</p>}
          {state === 'success' && (
            <>
              <div className="text-4xl mb-3">✅</div>
              <h1 className="text-xl font-bold mb-2">Email verified!</h1>
              <p className="text-sm text-gray-400 mb-6">Your account is now fully activated.</p>
              <Link to="/dashboard" className="text-primary hover:underline text-sm">
                Go to dashboard →
              </Link>
            </>
          )}
          {state === 'error' && (
            <>
              <div className="text-4xl mb-3">⚠️</div>
              <h1 className="text-xl font-bold mb-2">Verification failed</h1>
              <p className="text-sm text-gray-400 mb-6">{message}</p>
              <Link to="/dashboard" className="text-primary hover:underline text-sm">
                ← Back to dashboard
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
