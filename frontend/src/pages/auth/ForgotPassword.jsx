import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authApi } from '../../api/authApi';
import FormInput from '../../components/FormInput';
import Button from '../../components/Button';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authApi.forgotPassword({ email });
      setSent(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#1A0D3D] to-[#0A0A0F] px-4">
      <div className="w-full max-w-md">
        <Link to="/" className="block text-center text-2xl font-bold mb-6 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          ⬡ SkillSphere
        </Link>
        <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-8">
          {sent ? (
            <>
              <h1 className="text-xl font-bold mb-2">Check your email 📬</h1>
              <p className="text-sm text-gray-400 mb-6">
                If an account exists for <strong>{email}</strong>, we&apos;ve sent a password reset link.
                It expires in 15 minutes.
              </p>
              <Link to="/login" className="text-primary text-sm hover:underline">
                ← Back to sign in
              </Link>
            </>
          ) : (
            <>
              <h1 className="text-xl font-bold mb-1">Forgot password?</h1>
              <p className="text-sm text-gray-400 mb-6">Enter your email and we&apos;ll send you a reset link.</p>
              <form onSubmit={onSubmit}>
                <FormInput
                  label="Email address"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <Button type="submit" loading={loading} className="w-full">
                  Send Reset Link
                </Button>
              </form>
              <p className="text-center text-sm text-gray-400 mt-6">
                <Link to="/login" className="text-primary hover:underline">
                  ← Back to sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
