import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Tag,
  Search,
  MapPin,
  Star,
  ShieldCheck,
  Sparkles,
  Ticket,
  CheckCircle2,
  X,
  Users,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { DealItem } from '../types';

interface ClaimResult {
  voucher_code: string;
  business_name: string;
  pro_id: number;
  pro_phone: string;
  pro_email: string;
  pro_website?: string;
  deal_title: string;
  deal_price: number;
}

interface DealWithClaim extends DealItem {
  business_name?: string;
  my_voucher_code?: string;
}

const CLAIMED_STORAGE_KEY = 'contilist_claimed_deals';

function loadLocalClaims(): Record<number, ClaimResult> {
  try {
    return JSON.parse(localStorage.getItem(CLAIMED_STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

export function DealsPage() {
  const { user } = useAuth();
  const [deals, setDeals] = useState<DealWithClaim[]>([]);
  const [localClaims, setLocalClaims] = useState<Record<number, ClaimResult>>(loadLocalClaims);
  const [category, setCategory] = useState('all');
  const [searchQ, setSearchQ] = useState('');
  const [loading, setLoading] = useState(true);

  const [claimingDeal, setClaimingDeal] = useState<DealItem | null>(null);
  const [claimEmail, setClaimEmail] = useState(user?.email || '');
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState('');
  const [claimedVoucher, setClaimedVoucher] = useState<ClaimResult | null>(null);

  const loadDeals = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== 'all') params.set('category', category);
    if (searchQ.trim()) params.set('q', searchQ.trim());
    api<DealWithClaim[]>(`/api/deals?${params.toString()}`)
      .then(setDeals)
      .catch(() => setDeals([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDeals();
  }, [category, searchQ]);

  useEffect(() => {
    if (user?.email) setClaimEmail(user.email);
  }, [user?.email]);

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimingDeal) return;
    setClaimError('');
    setClaiming(true);
    try {
      const res = await api<ClaimResult>(`/api/deals/${claimingDeal.id}/claim`, {
        method: 'POST',
        body: JSON.stringify({ email: claimEmail }),
      });
      setClaimedVoucher(res);
      setLocalClaims((prev) => {
        const next = { ...prev, [claimingDeal.id]: res };
        localStorage.setItem(CLAIMED_STORAGE_KEY, JSON.stringify(next));
        return next;
      });
      loadDeals();
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : 'Could not claim voucher.');
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Hero Banner */}
      <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white rounded-3xl p-7 sm:p-10 mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-lg">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold uppercase tracking-wider mb-3">
            <Tag className="w-3.5 h-3.5" /> ContiList Local Deals & Coupons
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold">
            Exclusive local deals from verified pros
          </h1>
          <p className="text-emerald-50 text-sm sm:text-base mt-2 leading-relaxed">
            Claim free instant vouchers on Auto Services, Home & Trades, Cleaning, HVAC, and more.
            Pros can advertise deals directly using ContiList credits.
          </p>
        </div>
        <div className="shrink-0">
          <Link
            to={user?.role === 'pro' ? '/pro' : '/signup?role=pro'}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-emerald-800 hover:bg-emerald-50 font-bold text-sm shadow-sm transition-colors"
          >
            <Sparkles className="w-4 h-4" /> Advertise a Deal (From 2 Credits)
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-7">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="Search deals (e.g. Auto Detail, Furnace, Carpet, Oil Change)..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
        >
          <option value="all">All Categories</option>
          <option value="auto-services">Auto Services</option>
          <option value="home-garden">Home, Trades & Contractors</option>
          <option value="business-marketing">Business & Marketing</option>
          <option value="health-wellness">Health & Wellness</option>
          <option value="events-entertainment">Events & Entertainment</option>
        </select>
      </div>

      {/* Deals Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : deals.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          No deals match your search yet. Try clearing filters or request a custom quote!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {deals.map((deal) => {
            const savedClaim = localClaims[deal.id];
            const unlockedBizName = deal.business_name || savedClaim?.business_name;
            const unlockedVoucher = deal.my_voucher_code || savedClaim?.voucher_code;

            return (
              <div
                key={deal.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg hover:border-emerald-300 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-44 bg-slate-100 overflow-hidden">
                    <img
                      src={
                        deal.image_url ||
                        'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80'
                      }
                      alt={deal.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-extrabold shadow-sm">
                      {deal.discount_badge}
                    </span>
                    {deal.featured && (
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-amber-400 text-slate-900 text-[10px] font-extrabold uppercase">
                        Featured Deal
                      </span>
                    )}
                  </div>

                  <div className="p-5">
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                      {unlockedBizName ? (
                        <Link
                          to={`/pros/${deal.pro_id}`}
                          className="inline-flex items-center gap-1 font-bold text-blue-700 hover:underline truncate"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          {unlockedBizName}
                        </Link>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                          <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                          Verified Local Pro
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                        <strong className="text-slate-800">
                          {Number(deal.pro_rating || 4.9).toFixed(1)}
                        </strong>
                      </span>
                    </div>

                    <h2 className="font-display font-bold text-lg text-slate-900 leading-snug mb-2">
                      {deal.title}
                    </h2>
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-3 mb-4">
                      {deal.description}
                    </p>

                    {unlockedVoucher && (
                      <div className="mb-3 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs flex items-center justify-between gap-2">
                        <span className="text-emerald-800 font-semibold">Your Voucher:</span>
                        <span className="font-mono font-extrabold text-emerald-700">
                          {unlockedVoucher}
                        </span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" /> {deal.location}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" /> {deal.claims_count} claimed
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-xs text-slate-400 line-through mr-2">
                      ${Number(deal.original_price).toFixed(0)}
                    </span>
                    <span className="font-display text-2xl font-extrabold text-emerald-700">
                      ${Number(deal.deal_price).toFixed(0)}
                    </span>
                  </div>
                  {unlockedVoucher ? (
                    <Link
                      to={`/pros/${deal.pro_id}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
                    >
                      View {unlockedBizName || 'Company'}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setClaimingDeal(deal);
                        setClaimedVoucher(null);
                        setClaimError('');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition-colors"
                    >
                      <Ticket className="w-4 h-4" /> Claim Voucher
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CLAIM VOUCHER MODAL */}
      {claimingDeal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <div className="text-xs font-bold uppercase text-emerald-600">
                  {claimingDeal.discount_badge} • ${claimingDeal.deal_price}
                </div>
                <h2 className="font-display text-xl font-extrabold text-slate-900 mt-0.5">
                  {claimingDeal.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setClaimingDeal(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {claimedVoucher ? (
              <div className="text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div className="p-4 rounded-2xl bg-slate-900 text-white">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    Your ContiList Voucher Code
                  </div>
                  <div className="font-mono text-2xl font-extrabold text-emerald-400 tracking-widest mt-1">
                    {claimedVoucher.voucher_code}
                  </div>
                </div>
                <div className="text-left p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                  <div className="text-sm font-display font-extrabold text-slate-900">
                    Company: {claimedVoucher.business_name}
                  </div>
                  <div>
                    <strong>Phone:</strong> {claimedVoucher.pro_phone}
                  </div>
                  <div>
                    <strong>Email:</strong> {claimedVoucher.pro_email}
                  </div>
                  {claimedVoucher.pro_website && (
                    <div>
                      <strong>Website:</strong>{' '}
                      <a
                        href={
                          claimedVoucher.pro_website.startsWith('http')
                            ? claimedVoucher.pro_website
                            : `https://${claimedVoucher.pro_website}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 underline"
                      >
                        {claimedVoucher.pro_website}
                      </a>
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <Link
                    to={`/pros/${claimedVoucher.pro_id}`}
                    className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold text-center"
                  >
                    View Pro Profile
                  </Link>
                  <button
                    type="button"
                    onClick={() => setClaimingDeal(null)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleClaim} className="space-y-4">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Enter your email to generate your free voucher code and unlock the business's
                  redemption contact details.
                </p>
                {claimError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                    {claimError}
                  </div>
                )}
                <input
                  type="email"
                  required
                  value={claimEmail}
                  onChange={(e) => setClaimEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  disabled={claiming}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
                >
                  {claiming ? 'Generating Voucher...' : 'Get Free Voucher Code'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
