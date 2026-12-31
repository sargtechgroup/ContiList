import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe2, Copy, Check, DollarSign, Users, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { LocationAutocomplete } from '../components/LocationAutocomplete';

interface PartnerDashboardData {
  enrolled: boolean;
  partner?: {
    partner_code: string;
    city: string;
    commission_rate: number;
    status: string;
  };
  pros?: Array<{
    id: number;
    business_name: string;
    location: string;
    verification_status: string;
    membership_tier: string;
    total_spend_usd: number;
    created_at: string;
  }>;
  stats?: {
    totalProsOnboarded: number;
    verifiedPros: number;
    totalProSpendUsd: number;
    commissionRatePct: number;
    commissionEarnedUsd: number;
  };
}

export function CityPartnerDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<PartnerDashboardData | null>(null);
  const [city, setCity] = useState('');
  const [enrolling, setEnrolling] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = () => {
    if (!user) return;
    api<PartnerDashboardData>('/api/city-partner/me')
      .then(setData)
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, [user]);

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!city.trim()) return;
    setEnrolling(true);
    try {
      await api('/api/city-partner/enroll', {
        method: 'POST',
        body: JSON.stringify({ city }),
      });
      load();
    } finally {
      setEnrolling(false);
    }
  };

  const partnerLink = data?.partner
    ? `${window.location.origin}/signup?role=pro&partner=${data.partner.partner_code}`
    : '';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold mb-2">
          <Globe2 className="w-3.5 h-3.5" /> City Partner / Franchise Dashboard (25% Rev-Share)
        </div>
        <h1 className="font-display text-3xl font-extrabold text-slate-900">
          Launch ContiList in Your City & Earn 25% Commission
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Onboard local plumbers, HVAC techs, electricians, cleaners, and auto shops with your
          tracked partner link — earn 25% of their ContiList credit & membership spend automatically.
        </p>
      </div>

      {!user ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Sign in to activate your City Partner Dashboard
          </h2>
          <Link
            to="/signup"
            className="inline-flex px-6 py-3 rounded-xl bg-blue-600 text-white text-sm font-bold"
          >
            Create Account & Join Partner Program
          </Link>
        </div>
      ) : !data?.enrolled ? (
        <form
          onSubmit={handleEnroll}
          className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 max-w-xl space-y-4"
        >
          <h2 className="font-display text-xl font-extrabold text-slate-900">
            Claim Your City Partner Code (25% Rev-Share)
          </h2>
          <p className="text-xs text-slate-600">
            Choose your primary Canadian or US launch metro to generate your unique tracking link
            and commission ledger.
          </p>
          <LocationAutocomplete
            value={city}
            onChange={setCity}
            placeholder="e.g. Calgary, AB or Austin, TX"
          />
          <button
            type="submit"
            disabled={enrolling}
            className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
          >
            {enrolling ? 'Generating Code...' : 'Activate 25% City Partner Account'}
          </button>
        </form>
      ) : (
        <>
          {/* Partner Link Box */}
          <div className="bg-slate-900 text-white rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold uppercase text-amber-400">
                Active Territory: {data.partner?.city} • Code: {data.partner?.partner_code}
              </div>
              <div className="text-sm font-mono text-slate-200 mt-1 break-all">{partnerLink}</div>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(partnerLink);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer shrink-0"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Link Copied!' : 'Copy Pro Onboarding Link'}
            </button>
          </div>

          {/* Commission Statement Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-semibold text-slate-500 flex items-center justify-between">
                <span>Pros Onboarded</span>
                <Users className="w-4 h-4 text-blue-600" />
              </div>
              <div className="font-display text-2xl font-extrabold text-slate-900 mt-1">
                {data.stats?.totalProsOnboarded || 0}
              </div>
              <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                {data.stats?.verifiedPros || 0} verified & active
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-semibold text-slate-500 flex items-center justify-between">
                <span>Attributed Pro Spend</span>
                <ShieldCheck className="w-4 h-4 text-blue-600" />
              </div>
              <div className="font-display text-2xl font-extrabold text-slate-900 mt-1">
                ${(data.stats?.totalProSpendUsd || 0).toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Credits, memberships & sponsorships
              </div>
            </div>

            <div className="bg-emerald-950 text-white rounded-2xl p-5">
              <div className="text-xs font-semibold text-emerald-300 flex items-center justify-between">
                <span>Your {data.stats?.commissionRatePct || 25}% Commission</span>
                <DollarSign className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="font-display text-2xl font-extrabold text-emerald-400 mt-1">
                ${(data.stats?.commissionEarnedUsd || 0).toLocaleString()}
              </div>
              <div className="text-[11px] text-emerald-200 mt-0.5">
                Automated monthly rev-share statement
              </div>
            </div>
          </div>

          {/* Onboarded Pros Ledger */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-3">
            <h2 className="font-display text-lg font-extrabold text-slate-900">
              Your Onboarded Local Pros ({data.pros?.length || 0})
            </h2>
            {!data.pros || data.pros.length === 0 ? (
              <p className="text-xs text-slate-500">
                No pros have signed up with your link yet. Share your onboarding link with local
                trades and auto shops — they get 50 free credits and you earn 25% of their spend!
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">Business</th>
                      <th className="py-2.5 px-3">City</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Total Spend</th>
                      <th className="py-2.5 px-3">Your 25% Share</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.pros.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 px-3 font-bold text-slate-900">{p.business_name}</td>
                        <td className="py-3 px-3 text-slate-600">{p.location}</td>
                        <td className="py-3 px-3 capitalize font-semibold">{p.verification_status}</td>
                        <td className="py-3 px-3 font-semibold">${Number(p.total_spend_usd || 0).toFixed(2)}</td>
                        <td className="py-3 px-3 font-extrabold text-emerald-700">
                          ${(Number(p.total_spend_usd || 0) * 0.25).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
