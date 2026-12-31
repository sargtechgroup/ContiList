import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Zap,
  ShieldCheck,
  FileCheck2,
  Building2,
  Car,
  Globe2,
  Briefcase,
  Cpu,
  ArrowRight,
  Tag,
  MapPin,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { DealItem } from '../types';

const SPOTLIGHT_ITEMS = [
  {
    flag: 'instant_book',
    title: 'Instant Book (Fixed Price)',
    badge: 'From $99 Flat',
    desc: 'Skip quotes — book furnace tune-ups, carpet cleaning & mobile oil changes instantly.',
    to: '/instant-book',
    icon: Zap,
    accent: 'text-amber-600 bg-amber-50',
  },
  {
    flag: 'contilist_care',
    title: 'ContiList Care Membership',
    badge: '$0 Escrow Fees',
    desc: 'Save $20–$400/job with 0% escrow fees & priority emergency dispatch ($19/mo).',
    to: '/care',
    icon: ShieldCheck,
    accent: 'text-emerald-600 bg-emerald-50',
  },
  {
    flag: 'homefax_reports',
    title: 'HomeFax & AutoFax Reports',
    badge: '$29 Verified Ledger',
    desc: 'Check verified ContiList repair & maintenance history for any home or vehicle VIN.',
    to: '/homefax',
    icon: FileCheck2,
    accent: 'text-indigo-600 bg-indigo-50',
  },
  {
    flag: 'property_portal',
    title: 'Property Manager Portal',
    badge: '100% Free B2B',
    desc: 'Save rental buildings & dispatch plumbing, HVAC & locksmith work orders in seconds.',
    to: '/property-portal',
    icon: Building2,
    accent: 'text-blue-600 bg-blue-50',
  },
  {
    flag: 'fleet_portal',
    title: 'Auto Fleet & Dealerships',
    badge: '2–500 Vehicles',
    desc: 'Batch auto detailing, oil, brakes & windshield quotes for dealerships and fleets.',
    to: '/fleet-portal',
    icon: Car,
    accent: 'text-slate-700 bg-slate-100',
  },
  {
    flag: 'city_partner',
    title: 'City Partner (25% Share)',
    badge: 'Launch Your City',
    desc: 'Onboard local trade & auto pros in your metro and earn 25% of their ContiList spend.',
    to: '/city-partner',
    icon: Globe2,
    accent: 'text-emerald-700 bg-emerald-50',
  },
  {
    flag: 'commercial_insurance',
    title: 'Commercial & Insurance',
    badge: '$10K–$250K RFPs',
    desc: 'Post commercial facility contracts or dispatch urgent storm/collision claims.',
    to: '/commercial',
    icon: Briefcase,
    accent: 'text-amber-700 bg-amber-50',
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

  if (activeItems.length === 0 && !anyPhase5) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-2 mb-5">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
            More Ways to Save &amp; Scale on ContiList
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Instant fixed-price bookings, $0 escrow memberships, verified HomeFax reports &amp; B2B portals.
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
              <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center">
                <Tag className="w-4 h-4" />
              </div>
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

        {activeItems.slice(0, 7).map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.flag}
              to={item.to}
              className="group bg-white rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-md p-5 flex flex-col justify-between transition-all"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${item.accent}`}>
                    <Icon className="w-4 h-4" />
                  </div>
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
          );
        })}

        {anyPhase5 && (
          <Link
            to="/enterprise"
            className="group bg-slate-900 text-white rounded-2xl border border-slate-800 hover:border-amber-400 p-5 flex flex-col justify-between transition-all"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center">
                  <Cpu className="w-4 h-4" />
                </div>
                <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-extrabold uppercase">
                  Pro OS &amp; Fintech
                </span>
              </div>
              <h3 className="font-display font-bold text-sm text-white">
                Enterprise &amp; Pro OS Suite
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
