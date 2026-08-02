import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authApi } from '../../api/authApi';
import FormInput from '../../components/FormInput';
import Button from '../../components/Button';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      toast.error('Reset link is missing a token. Please request a new one.');
      return;
    }
    setLoading(true);
    try {
      await authApi.resetPassword({ token, password });
      toast.success('Password reset! Please log in.');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Reset link is invalid or has expired.');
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
          <h1 className="text-xl font-bold mb-1">Reset your password</h1>
          <p className="text-sm text-gray-400 mb-6">Choose a new password for your account.</p>
          <form onSubmit={onSubmit}>
            <FormInput
              label="New password"
              type="password"
              placeholder="Min 8 characters, 1 upper, 1 lower, 1 number"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Button type="submit" loading={loading} className="w-full">
              Reset Password
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
