import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Cpu,
  CreditCard,
  Code2,
  Gavel,
  Building,
  ShieldCheck,
  Landmark,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface FeatureInfo {
  key: string;
  label: string;
  phase: string;
  description: string;
  enabled: boolean;
}

const PHASE5_CARDS = [
  {
    key: 'pro_os_saas',
    title: 'ContiList Pro OS — Field Service SaaS ($199/mo)',
    badge: 'Pro Operating System',
    icon: Cpu,
    desc: 'Crew dispatch calendar, live GPS "Your pro is 8 mins away" SMS tracking, digital estimates → work orders, and QuickBooks/Xero sync.',
    cta: 'Activate Pro OS ($199/mo)',
  },
  {
    key: 'contilist_pay',
    title: 'ContiList Pay — Tap-to-Pay & Instant Payouts',
    badge: '1.2% Net Spread',
    icon: CreditCard,
    desc: 'Accept Tap-to-Pay cards on iPhone/Android for all online and offline jobs with optional 1.5% instant bank payouts.',
    cta: 'Enable ContiList Pay',
  },
  {
    key: 'oem_install_api',
    title: 'National Retail & OEM Installation API',
    badge: 'White-Label API',
    icon: Code2,
    desc: 'Embed "Add Professional Installation at Checkout" for EV chargers, smart thermostats, appliances, tires, and online auto-parts brands.',
    cta: 'Request API Sandbox Key',
  },
  {
    key: 'sponsored_auctions',
    title: 'Sponsored Search Bidding Auctions (50 Metros)',
    badge: 'Live CPC Auction',
    icon: Gavel,
    desc: 'Bid dynamically for the #1 sponsored trade position across 50 major Canada & USA metros with daily budget caps.',
    cta: 'Join City Bidding Auction',
  },
  {
    key: 'enterprise_slas',
    title: 'National Enterprise & Franchise SLAs',
    badge: '1,000+ Locations',
    icon: Building,
    desc: 'Multi-region maintenance contracts for national REITs, hotel groups, QSR franchises, and commercial delivery fleets under unified billing.',
    cta: 'Enroll Enterprise Account',
  },
  {
    key: 'home_auto_warranty',
    title: 'ContiList Home & Auto Warranty Plans ($59/mo)',
    badge: 'Full Systems Coverage',
    icon: ShieldCheck,
    desc: 'Comprehensive furnace, AC, plumbing, electrical, and auto protection plans fulfilled directly by ContiList-vetted local pros.',
    cta: 'Enroll Warranty Plan ($59/mo)',
  },
  {
    key: 'pro_working_capital',
    title: 'Pro Working Capital & Van/Tool Financing',
    badge: '$5K – $100K Offers',
    icon: Landmark,
    desc: 'Fast working capital for service vans, diagnostic tools, and seasonal payroll based on your verified ContiList revenue history.',
    cta: 'Check Pre-Qualification',
  },
];

export function Phase5EnterprisePage() {
  const { user } = useAuth();
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [enrolledKeys, setEnrolledKeys] = useState<string[]>([]);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    Promise.all([
      api<{ flags: Record<string, boolean>; list: FeatureInfo[] }>('/api/features'),
      user ? api<Array<{ module_key: string }>>('/api/phase5/enrollments').catch(() => []) : Promise.resolve([]),
    ])
      .then(([feat, enr]) => {
        setFlags(feat.flags || {});
        setEnrolledKeys(Array.isArray(enr) ? enr.map((e) => e.module_key) : []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [user]);

  const handleEnroll = async (moduleKey: string, title: string) => {
    setMsg('');
    try {
      await api('/api/phase5/enroll', {
        method: 'POST',
        body: JSON.stringify({
          module_key: moduleKey,
          organization_name: user?.proProfile?.business_name || user?.name || '',
        }),
      });
      setMsg(`Enrolled in ${title}! Our team & platform automation have activated your access.`);
      load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Could not activate module.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900 text-amber-400 text-xs font-extrabold uppercase mb-3">
          ContiList Enterprise, Pro OS & Fintech Suite
        </div>
        <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-slate-900">
          The Operating System & Financial Rails for North American Trades
        </h1>
        <p className="text-base text-slate-600 mt-3">
          Admin-controlled enterprise modules that can be activated or deactivated live from{' '}
          <strong>/admin → Features (On/Off)</strong>.
        </p>
      </div>

      {msg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {msg}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-56 rounded-3xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {PHASE5_CARDS.map((card) => {
            const Icon = card.icon;
            const isActive = Boolean(flags[card.key]);
            const isEnrolled = enrolledKeys.includes(card.key);

            return (
              <div
                key={card.key}
                className={`rounded-3xl border p-6 flex flex-col justify-between transition-all ${
                  isActive
                    ? 'bg-white border-slate-200 shadow-sm hover:border-blue-400'
                    : 'bg-slate-100/80 border-slate-200 opacity-75'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        isActive ? 'bg-slate-900 text-amber-400' : 'bg-slate-300 text-slate-600'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        isActive
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {isActive ? card.badge : 'Inactive — Coming Soon'}
                    </span>
                  </div>
                  <h2 className="font-display font-bold text-lg text-slate-900">{card.title}</h2>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">{card.desc}</p>
                </div>

                <div className="mt-6">
                  {!isActive ? (
                    <div className="w-full py-2.5 px-3 rounded-xl bg-slate-200 text-slate-600 text-xs font-bold flex items-center justify-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" /> Module Deactivated by Admin
                    </div>
                  ) : !user ? (
                    <Link
                      to="/signup"
                      className="block text-center w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
                    >
                      Sign In to Activate
                    </Link>
                  ) : isEnrolled ? (
                    <div className="w-full py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold text-center">
                      ✓ Enrolled & Active
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleEnroll(card.key, card.title)}
                      className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                    >
                      {card.cta}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
