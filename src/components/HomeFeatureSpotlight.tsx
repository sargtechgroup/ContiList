import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { DealItem } from '../types';

function CustomFeatureIcon({ kind }: { kind: string }) {
  switch (kind) {
    case 'deals':
      return (
        <svg viewBox="0 0 44 44" className="w-11 h-11 shrink-0" fill="none">
          <defs>
            <linearGradient id="icDeals" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F59E0B" />
              <stop offset="1" stopColor="#EA580C" />
            </linearGradient>
          </defs>
          <rect width="44" height="44" rx="13" fill="url(#icDeals)" />
          <path d="M11 17.5a2 2 0 0 1 2-2h18a2 2 0 0 1 2 2v2a2.5 2.5 0 0 0 0 5v2a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2v-2a2.5 2.5 0 0 0 0-5v-2Z" fill="#FFFBEB" />
          <path d="M18.5 26 25.5 18" stroke="#EA580C" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="19" cy="19.5" r="1.6" fill="#EA580C" />
          <circle cx="25" cy="24.5" r="1.6" fill="#EA580C" />
        </svg>
      );
    case 'instant_book':
      return (
        <svg viewBox="0 0 44 44" className="w-11 h-11 shrink-0" fill="none">
          <defs>
            <linearGradient id="icInstant" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F97316" />
              <stop offset="1" stopColor="#DB2777" />
            </linearGradient>
          </defs>
          <rect width="44" height="44" rx="13" fill="url(#icInstant)" />
          <circle cx="22" cy="22" r="11" fill="#FFF7ED" fillOpacity="0.2" stroke="#FFF7ED" strokeWidth="1.8" />
          <path d="M23.5 13 16 23.5h5.5L20.5 31 28 20.5h-5.5L23.5 13Z" fill="#FFFFFF" />
        </svg>
      );
    case 'contilist_care':
      return (
        <svg viewBox="0 0 44 44" className="w-11 h-11 shrink-0" fill="none">
          <defs>
            <linearGradient id="icCare" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#10B981" />
              <stop offset="1" stopColor="#047857" />
            </linearGradient>
          </defs>
          <rect width="44" height="44" rx="13" fill="url(#icCare)" />
          <path d="M22 10.5 32 14.5v7.2c0 5.6-4.2 10.1-10 11.8-5.8-1.7-10-6.2-10-11.8v-7.2L22 10.5Z" fill="#ECFDF5" />
          <path d="M18 22.2 20.8 25l5.4-5.6" stroke="#047857" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'homefax_reports':
      return (
        <svg viewBox="0 0 44 44" className="w-11 h-11 shrink-0" fill="none">
          <defs>
            <linearGradient id="icHomefax" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#6366F1" />
              <stop offset="1" stopColor="#3730A3" />
            </linearGradient>
          </defs>
          <rect width="44" height="44" rx="13" fill="url(#icHomefax)" />
          <rect x="13" y="10.5" width="18" height="23" rx="3" fill="#EEF2FF" />
          <path d="M17 19.5 22 15.5l5 4v5.5h-10v-5.5Z" fill="#4F46E5" />
          <path d="M17 28.5h10" stroke="#6366F1" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'property_portal':
      return (
        <svg viewBox="0 0 44 44" className="w-11 h-11 shrink-0" fill="none">
          <defs>
            <linearGradient id="icProp" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#2563EB" />
              <stop offset="1" stopColor="#1D4ED8" />
            </linearGradient>
          </defs>
          <rect width="44" height="44" rx="13" fill="url(#icProp)" />
          <rect x="11.5" y="13" width="12.5" height="20" rx="2" fill="#EFF6FF" />
          <rect x="24" y="19" width="8.5" height="14" rx="1.8" fill="#BFDBFE" />
          <rect x="14.5" y="16.5" width="2.4" height="2.4" rx="0.5" fill="#2563EB" />
          <rect x="18.8" y="16.5" width="2.4" height="2.4" rx="0.5" fill="#2563EB" />
          <rect x="14.5" y="21.5" width="2.4" height="2.4" rx="0.5" fill="#2563EB" />
          <rect x="18.8" y="21.5" width="2.4" height="2.4" rx="0.5" fill="#2563EB" />
          <rect x="16.4" y="27" width="3.2" height="6" rx="0.6" fill="#1D4ED8" />
        </svg>
      );
    case 'fleet_portal':
      return (
        <svg viewBox="0 0 44 44" className="w-11 h-11 shrink-0" fill="none">
          <defs>
            <linearGradient id="icFleet" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#334155" />
              <stop offset="1" stopColor="#0F172A" />
            </linearGradient>
          </defs>
          <rect width="44" height="44" rx="13" fill="url(#icFleet)" />
          <path d="M11.5 24.5 14 17.5a2 2 0 0 1 1.9-1.3h12.2a2 2 0 0 1 1.9 1.3l2.5 7v5a1.5 1.5 0 0 1-1.5 1.5h-1.8a1.5 1.5 0 0 1-1.5-1.5v-1h-11.4v1a1.5 1.5 0 0 1-1.5 1.5H13a1.5 1.5 0 0 1-1.5-1.5v-5Z" fill="#F8FAFC" />
          <circle cx="16.2" cy="24.5" r="1.8" fill="#0F172A" />
          <circle cx="27.8" cy="24.5" r="1.8" fill="#0F172A" />
          <path d="M16 19.5h12" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'city_partner':
      return (
        <svg viewBox="0 0 44 44" className="w-11 h-11 shrink-0" fill="none">
          <defs>
            <linearGradient id="icCity" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#0D9488" />
              <stop offset="1" stopColor="#065F46" />
            </linearGradient>
          </defs>
          <rect width="44" height="44" rx="13" fill="url(#icCity)" />
          <circle cx="22" cy="22" r="10.5" stroke="#CCFBF1" strokeWidth="2" />
          <ellipse cx="22" cy="22" rx="4.8" ry="10.5" stroke="#CCFBF1" strokeWidth="1.8" />
          <path d="M12 22h20" stroke="#CCFBF1" strokeWidth="1.8" />
          <circle cx="30" cy="14" r="3.5" fill="#FBBF24" />
        </svg>
      );
    case 'commercial_insurance':
      return (
        <svg viewBox="0 0 44 44" className="w-11 h-11 shrink-0" fill="none">
          <defs>
            <linearGradient id="icComm" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#B45309" />
              <stop offset="1" stopColor="#78350F" />
            </linearGradient>
          </defs>
          <rect width="44" height="44" rx="13" fill="url(#icComm)" />
          <rect x="11" y="16" width="22" height="15" rx="3" fill="#FEF3C7" />
          <path d="M17.5 16v-2.2a1.8 1.8 0 0 1 1.8-1.8h5.4a1.8 1.8 0 0 1 1.8 1.8V16" stroke="#FEF3C7" strokeWidth="2" />
          <path d="M11 22.5h22" stroke="#B45309" strokeWidth="2" />
          <rect x="19.5" y="20.5" width="5" height="4" rx="1" fill="#B45309" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 44 44" className="w-11 h-11 shrink-0" fill="none">
          <rect width="44" height="44" rx="13" fill="#FBBF24" />
          <rect x="14" y="14" width="16" height="16" rx="4" fill="#0F172A" />
          <circle cx="22" cy="22" r="3.5" fill="#FBBF24" />
        </svg>
      );
  }
}

const SPOTLIGHT_ITEMS = [
  {
    flag: 'instant_book',
    title: 'Instant Book (Fixed Price)',
    badge: 'From $99 Flat',
    desc: 'Skip quotes — book furnace tune-ups, carpet cleaning & mobile oil changes instantly.',
    to: '/instant-book',
  },
  {
    flag: 'contilist_care',
    title: 'ContiList Care Membership',
    badge: '$0 Escrow Fees',
    desc: 'Save $20–$400/job with 0% escrow fees & priority emergency dispatch ($19/mo).',
    to: '/care',
  },
  {
    flag: 'homefax_reports',
    title: 'HomeFax & AutoFax Reports',
    badge: '$29 Verified Ledger',
    desc: 'Check verified ContiList repair & maintenance history for any home or vehicle VIN.',
    to: '/homefax',
  },
  {
    flag: 'property_portal',
    title: 'Property Manager Portal',
    badge: '100% Free B2B',
    desc: 'Save rental buildings & dispatch plumbing, HVAC & locksmith work orders in seconds.',
    to: '/property-portal',
  },
  {
    flag: 'fleet_portal',
    title: 'Auto Fleet & Dealerships',
    badge: '2–500 Vehicles',
    desc: 'Batch auto detailing, oil, brakes & windshield quotes for dealerships and fleets.',
    to: '/fleet-portal',
  },
  {
    flag: 'city_partner',
    title: 'City Partner (25% Share)',
    badge: 'Launch Your City',
    desc: 'Onboard local trade & auto pros in your metro and earn 25% of their ContiList spend.',
    to: '/city-partner',
  },
  {
    flag: 'commercial_insurance',
    title: 'Commercial Facility Contracts',
    badge: '$10K–$250K RFPs',
    desc: 'Post commercial HVAC, plumbing, electrical & janitorial bids for plazas and offices.',
    to: '/commercial',
  },
];

export function HomeFeatureSpotlight() {
  const { user } = useAuth();
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [deals, setDeals] = useState<DealItem[]>([]);

  useEffect(() => {
    api<{ flags: Record<string, boolean> }>('/api/features')
      .then((res) => setFlags(res.flags || {}))
      .catch(() => {});
    api<DealItem[]>('/api/deals')
      .then((list) => setDeals(Array.isArray(list) ? list.slice(0, 4) : []))
      .catch(() => {});
  }, []);

  const activeItems = SPOTLIGHT_ITEMS.filter((item) => Boolean(flags[item.flag]));
  const isProOrAdmin = user?.role === 'pro' || user?.role === 'admin';
  const anyPhase5 =
    isProOrAdmin &&
    [
      'pro_os_saas',
      'contilist_pay',
      'oem_install_api',
      'sponsored_auctions',
      'enterprise_slas',
      'home_auto_warranty',
      'pro_working_capital',
    ].some((k) => Boolean(flags[k]));

  if (activeItems.length === 0 && !anyPhase5 && deals.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-2 mb-5">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
            More Ways to Save &amp; Scale on ContiList
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Local coupons, instant fixed-price bookings, $0 escrow memberships, verified HomeFax reports &amp; B2B portals.
          </p>
        </div>
        <Link
          to="/deals"
          className="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
        >
          Browse Local Coupons <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Local Deals & Coupons Card (Always Visible) */}
        <Link
          to="/deals"
          className="group bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl border border-amber-200 hover:border-amber-400 hover:shadow-md p-5 flex flex-col justify-between transition-all"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <CustomFeatureIcon kind="deals" />
              <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold uppercase">
                {deals.length > 0 ? `${deals.length} Live Now` : 'Save 20–50%'}
              </span>
            </div>
            <h3 className="font-display font-bold text-sm text-slate-900 group-hover:text-blue-700 transition-colors">
              Local Deals &amp; Coupons
            </h3>
            <p className="text-xs text-slate-700 mt-1 leading-relaxed">
              Claim free instant discount vouchers for home trades, carpet cleaning &amp; auto services.
            </p>
          </div>
          <div className="mt-3 text-xs font-extrabold text-amber-900 inline-flex items-center gap-1">
            View Local Deals <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </Link>

        {activeItems.slice(0, 7).map((item) => (
          <Link
            key={item.flag}
            to={item.to}
            className="group bg-white rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-md p-5 flex flex-col justify-between transition-all"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <CustomFeatureIcon kind={item.flag} />
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-extrabold uppercase">
                  {item.badge}
                </span>
              </div>
              <h3 className="font-display font-bold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                {item.title}
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.desc}</p>
            </div>
            <div className="mt-3 text-xs font-bold text-blue-600 inline-flex items-center gap-1">
              Explore <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </Link>
        ))}

        {anyPhase5 && (
          <Link
            to="/enterprise"
            className="group bg-slate-900 text-white rounded-2xl border border-slate-800 hover:border-amber-400 p-5 flex flex-col justify-between transition-all"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <CustomFeatureIcon kind="enterprise" />
                <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-extrabold uppercase">
                  Pro OS &amp; Fintech
                </span>
              </div>
              <h3 className="font-display font-bold text-sm text-white">
                Pro OS &amp; Business Suite
              </h3>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Crew dispatch, ContiList Pay, OEM API, CPC Auctions &amp; Working Capital.
              </p>
            </div>
            <div className="mt-3 text-xs font-bold text-amber-400 inline-flex items-center gap-1">
              Open Suite <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </Link>
        )}
      </div>

      {/* Live Local Deals Preview Strip (Company names stay hidden until voucher claimed) */}
      {deals.length > 0 && (
        <div className="mt-8 bg-white rounded-3xl border border-slate-200 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold uppercase">
                Live Coupons
              </span>
              <h3 className="font-display font-extrabold text-base text-slate-900">
                Featured Local Deals Near You
              </h3>
            </div>
            <Link
              to="/deals"
              className="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
            >
              See All Deals <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {deals.map((d) => (
              <Link
                key={d.id}
                to="/deals"
                className="group rounded-2xl border border-slate-200 overflow-hidden hover:border-blue-300 hover:shadow-md transition-all flex flex-col bg-slate-50/40"
              >
                <div className="relative h-28 bg-slate-100 overflow-hidden">
                  <img
                    src={d.image_url}
                    alt={d.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold uppercase shadow-sm">
                    {d.discount_badge}
                  </span>
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="font-bold text-xs text-slate-900 line-clamp-1">{d.title}</div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 shrink-0" /> {d.location}
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="text-xs font-extrabold text-emerald-700">
                      ${d.deal_price}{' '}
                      <span className="text-[11px] text-slate-400 line-through font-normal">
                        ${d.original_price}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-blue-600">Claim →</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
