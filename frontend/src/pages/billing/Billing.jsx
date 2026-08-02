import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  fetchSubscription,
  fetchInvoices,
  cancelSubscription,
  subscribeToPlan,
  selectSubscription,
  selectSubStatus,
  selectInvoices,
  selectInvoiceStatus,
  selectCheckoutStatus,
} from '../../store/slices/billingSlice';
import { selectCurrentUser } from '../../store/slices/authSlice';

const PLAN_LABELS = { free: 'Free', pro: 'Pro ⚡', premium: 'Premium 👑' };
const PLAN_COLORS = {
  free: 'bg-[#2E2E44] text-gray-300',
  pro: 'bg-[#2D1F6E] text-[#A78BFA]',
  premium: 'bg-[#0A3D2C] text-[#34D399]',
};

export default function Billing() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const subscription = useSelector(selectSubscription);
  const subStatus = useSelector(selectSubStatus);
  const invoices = useSelector(selectInvoices);
  const invoiceStatus = useSelector(selectInvoiceStatus);
  const checkoutStatus = useSelector(selectCheckoutStatus);

  useEffect(() => {
    dispatch(fetchSubscription());
    dispatch(fetchInvoices());
  }, [dispatch]);

  const onCancel = async () => {
    if (!window.confirm('Cancel subscription? You keep access until the current period ends.')) return;
    const result = await dispatch(cancelSubscription());
    if (result.meta.requestStatus === 'fulfilled') toast.success('Subscription cancelled.');
    else toast.error('Could not cancel subscription.');
  };

  const onUpgrade = async (plan) => {
    const result = await dispatch(
      subscribeToPlan({
        plan,
        userName: `${user.firstName} ${user.lastName}`,
        userEmail: user.email,
      })
    );
    if (result.meta.requestStatus === 'fulfilled') {
      toast.success(`🎉 ${plan} plan activated! A receipt has been emailed to you.`);
      dispatch(fetchSubscription());
    } else {
      const msg = result.payload;
      if (msg !== 'Payment cancelled.') toast.error(msg || 'Payment failed.');
    }
  };

  const currentPlan = user?.plan || 'free';
  const isLoading = checkoutStatus === 'creating_order';

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white p-6 md:p-8">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold">Billing & Subscription</h1>
            <p className="text-gray-400 text-sm mt-1">Manage your plan and payment history</p>
          </div>
          <Link to="/dashboard" className="text-sm text-primary hover:underline">
            ← Dashboard
          </Link>
        </div>

        {/* CURRENT PLAN */}
        <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-6 mb-6">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <div className="text-sm text-gray-400 mb-1">Current Plan</div>
              <span className={`text-sm font-semibold px-3 py-1 rounded-full ${PLAN_COLORS[currentPlan]}`}>
                {PLAN_LABELS[currentPlan]}
              </span>
              {subscription?.currentPeriodEnd && (
                <div className="text-xs text-gray-400 mt-2">
                  {subscription.cancelAtPeriodEnd ? '⚠️ Cancels' : '🔄 Renews'} on{' '}
                  {new Date(subscription.currentPeriodEnd).toLocaleDateString('en-IN', {
                    day: 'numeric', month: 'long', year: 'numeric',
                  })}
                </div>
              )}
            </div>
            <div className="flex gap-2 flex-wrap">
              {currentPlan !== 'premium' && (
                <button
                  onClick={() => navigate('/pricing')}
                  className="text-sm bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-lg"
                >
                  ⬆ Upgrade Plan
                </button>
              )}
              {currentPlan !== 'free' && !subscription?.cancelAtPeriodEnd && (
                <button
                  onClick={onCancel}
                  className="text-sm border border-red-500 text-red-400 hover:bg-red-950 px-4 py-2 rounded-lg"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>

          {/* PLAN FEATURE SUMMARY */}
          <div className="mt-4 pt-4 border-t border-[#2E2E44]">
            <div className="text-xs text-gray-400 mb-2">Your plan includes</div>
            <div className="flex flex-wrap gap-2">
              {(currentPlan === 'free'
                ? ['200+ free courses', 'Community', 'Basic AI']
                : currentPlan === 'pro'
                ? ['All 8000+ courses', 'Unlimited AI', 'Mock Interviews', 'Resume Builder', 'Certificates']
                : ['Everything in Pro', 'Mentorship', 'Career Counseling', 'Coding Practice', 'Job Placement']
              ).map((f) => (
                <span key={f} className="text-xs bg-[#16161F] border border-[#2E2E44] px-2.5 py-1 rounded-full text-gray-300">
                  ✓ {f}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* QUICK UPGRADE CARDS (shown when not premium) */}
        {currentPlan !== 'premium' && (
          <div className={`grid gap-4 mb-6 ${currentPlan === 'free' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
            {currentPlan === 'free' && (
              <div className="bg-gradient-to-br from-[#1A0D3D] to-[#1E1E2E] border border-primary rounded-2xl p-5">
                <div className="text-xs text-primary font-semibold mb-1">Most Popular</div>
                <div className="text-lg font-bold mb-1">Pro Plan</div>
                <div className="text-2xl font-extrabold text-accent mb-3">₹499<span className="text-sm font-normal text-gray-400">/mo</span></div>
                <button
                  onClick={() => onUpgrade('pro')}
                  disabled={isLoading}
                  className="w-full bg-primary hover:bg-primary-dark text-white py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60"
                >
                  {isLoading ? 'Opening payment…' : 'Upgrade to Pro →'}
                </button>
              </div>
            )}
            <div className="bg-gradient-to-br from-[#0A1A0A] to-[#1E1E2E] border border-accent rounded-2xl p-5">
              <div className="text-xs text-accent font-semibold mb-1">Best Value</div>
              <div className="text-lg font-bold mb-1">Premium Plan</div>
              <div className="text-2xl font-extrabold text-accent mb-3">₹999<span className="text-sm font-normal text-gray-400">/mo</span></div>
              <button
                onClick={() => onUpgrade('premium')}
                disabled={isLoading}
                className="w-full bg-accent hover:bg-accent-dark text-white py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60"
              >
                {isLoading ? 'Opening payment…' : 'Upgrade to Premium →'}
              </button>
            </div>
          </div>
        )}

        {/* INVOICE HISTORY */}
        <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-6">
          <h2 className="font-semibold mb-4">Invoice History</h2>

          {invoiceStatus === 'loading' && <p className="text-gray-400 text-sm">Loading invoices…</p>}

          {invoiceStatus === 'succeeded' && invoices.length === 0 && (
            <div className="text-center py-8">
              <p className="text-gray-400 text-sm">No payments yet.</p>
            </div>
          )}

          {invoices.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#2E2E44]">
                    <th className="text-left py-2 text-gray-400 font-medium">Date</th>
                    <th className="text-left py-2 text-gray-400 font-medium">Description</th>
                    <th className="text-left py-2 text-gray-400 font-medium">Amount</th>
                    <th className="text-left py-2 text-gray-400 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr key={inv._id} className="border-b border-[#16161F] hover:bg-[#16161F]">
                      <td className="py-3 text-gray-400">
                        {new Date(inv.paidAt).toLocaleDateString('en-IN', {
                          day: 'numeric', month: 'short', year: 'numeric',
                        })}
                      </td>
                      <td className="py-3">
                        {inv.type === 'course' && inv.course
                          ? inv.course.title
                          : `${inv.plan?.charAt(0).toUpperCase() + inv.plan?.slice(1)} Plan`}
                      </td>
                      <td className="py-3 font-semibold text-accent">
                        ₹{(inv.amount / 100).toFixed(0)}
                      </td>
                      <td className="py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          inv.status === 'refunded' ? 'bg-[#3D0A0A] text-[#F87171]'
                          : inv.status === 'partially_refunded' ? 'bg-[#3D2F0A] text-[#FBBF24]'
                          : 'bg-[#0A3D2C] text-[#34D399]'
                        }`}>
                          {inv.status === 'refunded' ? 'Refunded'
                            : inv.status === 'partially_refunded' ? 'Partially Refunded'
                            : 'Paid'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
