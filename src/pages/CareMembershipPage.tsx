import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, CheckCircle2, Sparkles, Zap, Lock } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface CareMembership {
  plan: 'monthly' | 'annual';
  price_usd: number;
  status: 'active' | 'cancelled';
  expires_at: string;
}

export function CareMembershipPage() {
  const { user } = useAuth();
  const [membership, setMembership] = useState<CareMembership | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');

  const load = () => {
    if (!user) return;
    api<{ membership: CareMembership | null }>('/api/care/me')
      .then((res) => setMembership(res.membership))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, [user]);

  const handleSubscribe = async (plan: 'monthly' | 'annual') => {
    setSubmitting(true);
    setMsg('');
    try {
      const res = await api<{ membership: CareMembership }>('/api/care/subscribe', {
        method: 'POST',
        body: JSON.stringify({ plan }),
      });
      setMembership(res.membership);
      setMsg(
        `Welcome to ContiList Care (${plan === 'annual' ? '$199/yr' : '$19/mo'})! Your 2% Escrow Protection fees are now $0.`
      );
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Could not activate membership.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    await api('/api/care/cancel', { method: 'POST' });
    setMsg('ContiList Care membership cancelled.');
    load();
  };

  const isActive = membership?.status === 'active';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="text-center max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold mb-4">
          <Sparkles className="w-3.5 h-3.5" /> ContiList Care — Home & Auto Protection
        </div>
        <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-slate-900">
          $0 Escrow Fees + Priority Home & Auto Dispatch
        </h1>
        <p className="text-base text-slate-600 mt-3">
          One simple membership that pays for itself on your very first furnace, roofing, renovation,
          or auto repair job.
        </p>
      </div>

      {msg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold text-center">
          {msg}
        </div>
      )}

      {isActive && (
        <div className="bg-emerald-950 text-white rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase text-emerald-400">
              Active ContiList Care Member
            </div>
            <div className="font-display text-xl font-extrabold mt-0.5">
              {membership.plan === 'annual' ? 'Annual Plan ($199/yr)' : 'Monthly Plan ($19/mo)'} •
              Valid through {membership.expires_at}
            </div>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            className="px-4 py-2 rounded-xl border border-emerald-700 text-xs font-semibold text-emerald-200 hover:bg-emerald-900 cursor-pointer"
          >
            Cancel Membership
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Monthly */}
        <div className="bg-white rounded-3xl border border-slate-200 p-7 flex flex-col justify-between space-y-6">
          <div>
            <div className="text-sm font-bold text-slate-500 uppercase">Monthly Flexibility</div>
            <div className="font-display text-4xl font-extrabold text-slate-900 mt-2">
              $19<span className="text-base font-medium text-slate-400">/mo</span>
            </div>
            <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
              <li className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-600 shrink-0" /> 0% ContiList Escrow Protection
                Fees (save $20–$400/job)
              </li>
              <li className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-blue-600 shrink-0" /> Priority Emergency Dispatch for
                Plumbing, HVAC & Locksmith
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" /> Exclusive Member-Only
                Local Deals & Auto Vouchers
              </li>
            </ul>
          </div>
          {user ? (
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSubscribe('monthly')}
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold cursor-pointer"
            >
              {isActive && membership?.plan === 'monthly' ? 'Current Plan' : 'Start Monthly ($19/mo)'}
            </button>
          ) : (
            <Link
              to="/signup"
              className="block text-center w-full py-3 rounded-xl bg-slate-900 text-white text-sm font-bold"
            >
              Sign Up to Activate
            </Link>
          )}
        </div>

        {/* Annual */}
        <div className="bg-gradient-to-br from-slate-900 to-blue-950 text-white rounded-3xl border border-blue-700 p-7 flex flex-col justify-between space-y-6 relative shadow-xl">
          <span className="absolute -top-3 right-6 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-[11px] font-extrabold uppercase">
            Save $29/yr • Best Value
          </span>
          <div>
            <div className="text-sm font-bold text-blue-300 uppercase">Annual Home & Auto Care</div>
            <div className="font-display text-4xl font-extrabold text-white mt-2">
              $199<span className="text-base font-medium text-blue-200">/year</span>
            </div>
            <ul className="mt-5 space-y-2.5 text-sm text-slate-200">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> Everything in Monthly
                ($0 Escrow Fees all year)
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> Priority Seasonal
                Furnace & AC Tune-Up Booking
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> VIP Instant-Book
                Auto Detailing & Oil Change Perks
              </li>
            </ul>
          </div>
          {user ? (
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSubscribe('annual')}
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-extrabold cursor-pointer"
            >
              {isActive && membership?.plan === 'annual' ? 'Current Active Plan' : 'Activate Annual ($199/yr)'}
            </button>
          ) : (
            <Link
              to="/signup"
              className="block text-center w-full py-3 rounded-xl bg-amber-400 text-slate-950 text-sm font-extrabold"
            >
              Sign Up for Annual Care
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
