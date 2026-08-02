import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { loginUser, selectAuthStatus } from '../../store/slices/authSlice';
import FormInput from '../../components/FormInput';
import Button from '../../components/Button';

export default function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const status = useSelector(selectAuthStatus);
  const [form, setForm] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    const result = await dispatch(loginUser(form));
    if (result.meta.requestStatus === 'fulfilled') {
      toast.success('Logged in successfully!');
      const redirectTo = location.state?.from || '/dashboard';
      navigate(redirectTo, { replace: true });
    } else {
      const payload = result.payload;
      toast.error(payload?.message || 'Login failed');
      const errs = {};
      (payload?.fieldErrors || []).forEach((e) => (errs[e.field] = e.message));
      setFieldErrors(errs);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#1A0D3D] to-[#0A0A0F] px-4">
      <div className="w-full max-w-md">
        <Link to="/" className="block text-center text-2xl font-bold mb-6 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          ⬡ SkillSphere
        </Link>
        <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-8">
          <h1 className="text-xl font-bold mb-1">Welcome back 👋</h1>
          <p className="text-sm text-gray-400 mb-6">Sign in to continue learning</p>

          <form onSubmit={onSubmit}>
            <FormInput
              label="Email address"
              type="email"
              name="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={onChange}
              error={fieldErrors.email}
              required
            />
            <FormInput
              label="Password"
              type="password"
              name="password"
              placeholder="••••••••"
              value={form.password}
              onChange={onChange}
              error={fieldErrors.password}
              required
            />
            <div className="flex justify-end mb-4 -mt-2">
              <Link to="/forgot-password" className="text-xs text-primary hover:underline">
                Forgot password?
              </Link>
            </div>
            <Button type="submit" loading={status === 'loading'} className="w-full">
              Sign In →
            </Button>
          </form>

          <p className="text-center text-sm text-gray-400 mt-6">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="text-primary hover:underline">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
