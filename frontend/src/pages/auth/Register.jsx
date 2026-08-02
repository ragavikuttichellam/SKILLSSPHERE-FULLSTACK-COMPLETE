import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { registerUser, selectAuthStatus } from '../../store/slices/authSlice';
import FormInput from '../../components/FormInput';
import Button from '../../components/Button';

export default function Register() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const status = useSelector(selectAuthStatus);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    role: 'student',
  });
  const [fieldErrors, setFieldErrors] = useState({});

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    const result = await dispatch(registerUser(form));
    if (result.meta.requestStatus === 'fulfilled') {
      const payload = result.payload;
      toast.success(payload?.message || 'Account created! Check your email to verify.');
      navigate('/login', { replace: true });
    } else {
      const payload = result.payload;
      toast.error(payload?.message || 'Registration failed');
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
          <h1 className="text-xl font-bold mb-1">Join SkillSphere 🚀</h1>
          <p className="text-sm text-gray-400 mb-6">Start learning for free today</p>

          <form onSubmit={onSubmit}>
            <div className="grid grid-cols-2 gap-3">
              <FormInput
                label="First name"
                name="firstName"
                placeholder="Jane"
                value={form.firstName}
                onChange={onChange}
                error={fieldErrors.firstName}
                required
              />
              <FormInput
                label="Last name"
                name="lastName"
                placeholder="Doe"
                value={form.lastName}
                onChange={onChange}
                error={fieldErrors.lastName}
                required
              />
            </div>
            <FormInput
              label="Email"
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
              placeholder="Min 8 characters, 1 upper, 1 lower, 1 number"
              value={form.password}
              onChange={onChange}
              error={fieldErrors.password}
              required
            />
            <div className="mb-4">
              <label className="block text-sm text-gray-400 mb-1.5">I want to</label>
              <select
                name="role"
                value={form.role}
                onChange={onChange}
                className="w-full bg-[#16161F] border border-[#2E2E44] rounded-lg px-3 py-2.5 text-sm text-white outline-none focus:border-primary"
              >
                <option value="student">Learn new skills</option>
                <option value="instructor">Teach & earn</option>
              </select>
            </div>
            <Button type="submit" loading={status === 'loading'} className="w-full">
              Create Free Account →
            </Button>
          </form>

          <p className="text-center text-sm text-gray-400 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
