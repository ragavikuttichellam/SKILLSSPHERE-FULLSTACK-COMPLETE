import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { subscribeToPlan, selectCheckoutStatus } from '../../store/slices/billingSlice';
import { selectCurrentUser } from '../../store/slices/authSlice';

const PLANS = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    tag: null,
    color: 'border-[#2E2E44]',
    features: [
      '200+ free courses',
      'Community access',
      'Basic AI assistant (5/day)',
      'Job portal browsing',
      'Course certificates',
    ],
    missing: ['Unlimited AI', 'Mock interviews', 'Resume builder', 'Priority support'],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 499,
    tag: 'Most Popular',
    color: 'border-primary',
    bg: 'bg-gradient-to-b from-[#1A0D3D] to-[#1E1E2E]',
    features: [
      'All 8,000+ courses',
      'Unlimited AI assistant',
      'Mock interview sessions',
      'Resume builder & AI review',
      'Verified certificates',
      'Priority support',
      'Job alerts & applications',
    ],
    missing: ['1-on-1 mentorship', 'Career counseling'],
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 999,
    tag: 'Best Value',
    color: 'border-[#00C896]',
    features: [
      'Everything in Pro',
      '1-on-1 mentorship sessions',
      'Career counseling',
      'Coding practice (LeetCode-style)',
      'Job placement support',
      'Early access to new features',
    ],
    missing: [],
  },
];

export default function Pricing() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const checkoutStatus = useSelector(selectCheckoutStatus);

  const onSelectPlan = async (planId) => {
    if (planId === 'free') return;

    if (!user) {
      navigate('/register', { state: { from: '/pricing' } });
      return;
    }

    const result = await dispatch(
      subscribeToPlan({
        plan: planId,
        userName: `${user.firstName} ${user.lastName}`,
        userEmail: user.email,
      })
    );

    if (result.meta.requestStatus === 'fulfilled') {
      toast.success(`🎉 ${planId.charAt(0).toUpperCase() + planId.slice(1)} plan activated!`);
      navigate('/billing');
    } else {
      const msg = result.payload;
      if (msg !== 'Payment cancelled.') toast.error(msg || 'Payment failed. Please try again.');
    }
  };

  const isLoading = checkoutStatus === 'creating_order';

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white py-16 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-3xl md:text-4xl font-extrabold mb-3">
            Simple, Transparent Pricing
          </h1>
          <p className="text-gray-400 max-w-lg mx-auto">
            Start free. Upgrade when you need more. Cancel anytime.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-2xl border-2 ${plan.color} ${plan.bg || 'bg-[#1E1E2E]'} p-7 flex flex-col`}
            >
              {plan.tag && (
                <span className="self-start text-xs px-3 py-1 rounded-full bg-primary text-white mb-3 font-medium">
                  {plan.tag}
                </span>
              )}

              <div className="text-lg font-bold mb-1">{plan.name}</div>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-4xl font-extrabold">
                  {plan.price === 0 ? '₹0' : `₹${plan.price}`}
                </span>
                {plan.price > 0 && <span className="text-gray-400 text-sm">/month</span>}
              </div>

              <ul className="flex flex-col gap-2.5 mb-6 flex-1 text-sm">
                {plan.features.map((f) => (
                  <li key={f} className="flex gap-2 items-start text-gray-200">
                    <span className="text-accent mt-0.5">✓</span> {f}
                  </li>
                ))}
                {plan.missing.map((f) => (
                  <li key={f} className="flex gap-2 items-start text-gray-500">
                    <span className="mt-0.5">✕</span> {f}
                  </li>
                ))}
              </ul>

              <button
                onClick={() => onSelectPlan(plan.id)}
                disabled={isLoading || plan.id === 'free'}
                className={`w-full py-3 rounded-xl text-sm font-semibold transition disabled:opacity-60 disabled:cursor-not-allowed
                  ${plan.id === 'free'
                    ? 'bg-[#2E2E44] text-gray-300 cursor-default'
                    : plan.id === 'pro'
                    ? 'bg-primary hover:bg-primary-dark text-white'
                    : 'bg-accent hover:bg-accent-dark text-white'
                  }`}
              >
                {plan.id === 'free'
                  ? user ? 'Your current plan' : 'Get started free'
                  : isLoading
                  ? 'Opening payment…'
                  : user?.plan === plan.id
                  ? 'Current plan'
                  : `Get ${plan.name}`}
              </button>
            </div>
          ))}
        </div>

        <p className="text-center text-xs text-gray-500 mt-8">
          All payments are processed securely via Razorpay. Prices shown include GST.
        </p>
      </div>
    </div>
  );
}
