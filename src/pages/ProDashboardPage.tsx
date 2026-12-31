import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Coins,
  MapPin,
  Clock,
  DollarSign,
  Send,
  CheckCircle2,
  MessageSquare,
  Briefcase,
  Search,
  Sparkles,
  UserCheck,
  X,
  Lock,
  Unlock,
  Mail,
  Phone,
  CreditCard,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { CreditPack, CreditTransaction, Quote, ServiceRequest, User } from '../types';
import { LocationAutocomplete } from '../components/LocationAutocomplete';

const CREDIT_PRICE_USD = 2.5;

export function ProDashboardPage() {
  const { user, demoLogin, refreshUser } = useAuth();
  const [tab, setTab] = useState<'leads' | 'quotes' | 'billing' | 'profile'>('leads');
  const [leads, setLeads] = useState<ServiceRequest[]>([]);
  const [myQuotes, setMyQuotes] = useState<Quote[]>([]);
  const [packs, setPacks] = useState<CreditPack[]>([]);
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQ, setSearchQ] = useState('');
  const [loading, setLoading] = useState(true);

  // Buy credits modal
  const [showPacksModal, setShowPacksModal] = useState(false);
  const [purchasingPack, setPurchasingPack] = useState<string | null>(null);

  // Quote modal state
  const [quotingLead, setQuotingLead] = useState<ServiceRequest | null>(null);
  const [priceEstimate, setPriceEstimate] = useState('');
  const [quoteMessage, setQuoteMessage] = useState('');
  const [quoteError, setQuoteError] = useState('');
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);

  // Profile form state
  const [bizName, setBizName] = useState('');
  const [tagline, setTagline] = useState('');
  const [bio, setBio] = useState('');
  const [proLocation, setProLocation] = useState('');
  const [startingPrice, setStartingPrice] = useState('');
  const [profileSaved, setProfileSaved] = useState('');

  const [bannerMsg, setBannerMsg] = useState('');

  const loadData = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (categoryFilter !== 'all') params.set('category', categoryFilter);
    if (searchQ.trim()) params.set('q', searchQ.trim());

    Promise.all([
      api<ServiceRequest[]>(`/api/leads?${params.toString()}`),
      api<Quote[]>('/api/quotes/mine'),
      api<{ pricePerCreditUsd: number; packs: CreditPack[] }>('/api/pricing/credits'),
      api<CreditTransaction[]>('/api/pros/credits/history'),
    ])
      .then(([l, q, pricing, txns]) => {
        setLeads(l);
        setMyQuotes(q);
        setPacks(pricing.packs);
        setTransactions(txns);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user?.role === 'pro') {
      loadData();
      if (user.proProfile) {
        setBizName(user.proProfile.business_name);
        setTagline(user.proProfile.tagline);
        setBio(user.proProfile.bio);
        setProLocation(user.proProfile.location);
        setStartingPrice(user.proProfile.starting_price);
      }
    } else {
      setLoading(false);
    }
  }, [user, categoryFilter, searchQ]);

  const handleBuyPack = async (pack: CreditPack) => {
    setPurchasingPack(pack.id);
    try {
      const res = await api<{ user: User; added: number; amountUsd: number }>(
        '/api/pros/credits/topup',
        {
          method: 'POST',
          body: JSON.stringify({ packId: pack.id }),
        }
      );
      await refreshUser();
      loadData();
      setShowPacksModal(false);
      setBannerMsg(
        `Added +${res.added} credits ($${res.amountUsd.toFixed(2)} at $2.50/credit) to your Pro wallet!`
      );
    } catch {
      // ignore
    } finally {
      setPurchasingPack(null);
    }
  };

  const handleSubmitQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quotingLead) return;
    setQuoteError('');
    setQuoteSubmitting(true);
    try {
      await api('/api/quotes', {
        method: 'POST',
        body: JSON.stringify({
          request_id: quotingLead.id,
          price_estimate: priceEstimate,
          message: quoteMessage,
        }),
      });
      setQuotingLead(null);
      setPriceEstimate('');
      setQuoteMessage('');
      setBannerMsg(
        'Lead unlocked & quote sent! Customer contact details are now visible and chat is open.'
      );
      await refreshUser();
      loadData();
    } catch (err) {
      setQuoteError(err instanceof Error ? err.message : 'Failed to send quote.');
    } finally {
      setQuoteSubmitting(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaved('');
    try {
      await api('/api/pros/me', {
        method: 'PUT',
        body: JSON.stringify({
          business_name: bizName,
          tagline,
          bio,
          location: proLocation,
          starting_price: startingPrice,
        }),
      });
      await refreshUser();
      setProfileSaved('Business profile updated!');
    } catch {
      setProfileSaved('Failed to update profile.');
    }
  };

  if (!user || user.role !== 'pro') {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-3xl border border-slate-200 p-8">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4">
            <Briefcase className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 mb-2">
            ContiList Pro Lead Marketplace
          </h1>
          <p className="text-sm text-slate-600 mb-6">
            Sign in with a Pro account to browse local customer leads ($2.50/credit), unlock
            customer contact details, and send quotes.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/signup?role=pro"
              className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
            >
              Join as a Pro
            </Link>
            <button
              type="button"
              onClick={() => demoLogin('pro')}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Try Demo Pro Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  const pro = user.proProfile;
  const creditBalance = pro?.credits ?? 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9">
      {/* Pro Header & Credits */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <UserCheck className="w-4 h-4" /> Verified ContiList Pro
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">
            {pro?.business_name || user.name}
          </h1>
          <p className="text-slate-300 text-sm mt-1">
            Preview leads free • Unlock customer contact & quote at{' '}
            <strong className="text-white">$2.50 / credit</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 flex items-center gap-3">
            <Coins className="w-6 h-6 text-amber-400" />
            <div>
              <div className="text-[11px] text-slate-400 uppercase font-semibold">
                Credit Balance ($2.50/cr)
              </div>
              <div className="font-display text-xl font-extrabold text-white">
                {creditBalance} Credits{' '}
                <span className="text-xs font-medium text-slate-400">
                  (${(creditBalance * CREDIT_PRICE_USD).toFixed(2)})
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowPacksModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <CreditCard className="w-4 h-4" /> Buy Credits
          </button>
          {pro && (
            <Link
              to={`/pros/${pro.id}`}
              className="px-4 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200"
            >
              Public Profile
            </Link>
          )}
        </div>
      </div>

      {bannerMsg && (
        <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" />
            {bannerMsg}
          </span>
          <button type="button" onClick={() => setBannerMsg('')} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 mb-6 overflow-x-auto">
        {[
          { id: 'leads', label: `Available Leads (${leads.length})` },
          { id: 'quotes', label: `My Sent Quotes (${myQuotes.length})` },
          { id: 'billing', label: 'Credits & Pricing ($2.50/cr)' },
          { id: 'profile', label: 'Edit Business Profile' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'leads' | 'quotes' | 'billing' | 'profile')}
            className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              tab === t.id
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* LEADS TAB */}
      {tab === 'leads' && (
        <div>
          <div className="flex flex-col sm:flex-row gap-3 mb-6">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search leads by service, keyword, or city..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
            >
              <option value="all">All Categories</option>
              <option value="home-garden">Home & Garden</option>
              <option value="business-marketing">Business & Marketing</option>
              <option value="health-wellness">Health & Wellness</option>
              <option value="events-entertainment">Events & Entertainment</option>
              <option value="lessons-training">Lessons & Training</option>
              <option value="photography-video">Photography & Video</option>
              <option value="tech-it">Tech & IT Support</option>
              <option value="legal-financial">Legal & Financial</option>
            </select>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-40 rounded-2xl bg-slate-200/70 animate-pulse" />
              ))}
            </div>
          ) : leads.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              No matching leads right now. Try broadening your category filter.
            </div>
          ) : (
            <div className="space-y-4">
              {leads.map((lead) => {
                const usdCost =
                  lead.credit_cost_usd ?? Number((lead.credit_cost * CREDIT_PRICE_USD).toFixed(2));
                return (
                  <div
                    key={lead.id}
                    className="bg-white rounded-2xl border border-slate-200 p-6 hover:border-blue-200 hover:shadow-md transition-all"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
                            {lead.service_name}
                          </span>
                          <span className="text-xs text-slate-500">
                            Customer:{' '}
                            <strong className="text-slate-800">{lead.customer_name}</strong>
                          </span>
                          <span className="text-xs text-slate-400">•</span>
                          <span className="text-xs text-slate-500">
                            {lead.quotes_count || 0} pros responded
                          </span>
                        </div>

                        <h3 className="font-display text-lg font-bold text-slate-900 mb-2">
                          {lead.title}
                        </h3>

                        {lead.description && (
                          <p className="text-sm text-slate-600 mb-4 leading-relaxed">
                            {lead.description}
                          </p>
                        )}

                        <div className="flex flex-wrap gap-2 mb-4">
                          {Object.entries(lead.answers || {}).map(([k, v]) => {
                            const prettyKey = k
                              .replace(/([a-z])([A-Z])/g, '$1 $2')
                              .replace(/^./, (c) => c.toUpperCase());
                            return (
                              <span
                                key={k}
                                className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium"
                              >
                                <span className="text-slate-500">{prettyKey}:</span> {v}
                              </span>
                            );
                          })}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-500 mb-4">
                          <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" /> {lead.location}
                          </span>
                          <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                            <DollarSign className="w-3.5 h-3.5 text-slate-400" /> Budget:{' '}
                            {lead.budget}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400" /> {lead.timeline}
                          </span>
                        </div>

                        {/* Contact Details Box (Locked vs Unlocked) */}
                        <div
                          className={`rounded-xl px-3.5 py-2.5 text-xs flex flex-wrap items-center gap-x-5 gap-y-1.5 border ${
                            lead.already_quoted
                              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                              : 'bg-slate-50 border-slate-200/80 text-slate-600'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5 font-semibold">
                            {lead.already_quoted ? (
                              <>
                                <Unlock className="w-3.5 h-3.5 text-emerald-600" /> Contact Unlocked:
                              </>
                            ) : (
                              <>
                                <Lock className="w-3.5 h-3.5 text-slate-400" /> Contact Locked:
                              </>
                            )}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3.5 h-3.5 opacity-70" />
                            {lead.customer_phone}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5 opacity-70" />
                            {lead.customer_email}
                          </span>
                        </div>
                      </div>

                      <div className="lg:w-56 shrink-0 flex flex-col justify-between items-stretch gap-3 lg:border-l lg:border-slate-100 lg:pl-5">
                        <div className="flex items-center justify-between lg:flex-col lg:items-start">
                          <span className="text-[11px] uppercase font-semibold text-slate-400">
                            Unlock & Contact Cost
                          </span>
                          <div className="flex items-baseline gap-2 mt-0.5">
                            <span className="inline-flex items-center gap-1 font-display font-extrabold text-lg text-slate-900">
                              <Coins className="w-4 h-4 text-amber-500" />
                              {lead.credit_cost} Credits
                            </span>
                            <span className="text-xs font-bold text-slate-500">
                              (${usdCost.toFixed(2)})
                            </span>
                          </div>
                        </div>

                        {lead.already_quoted ? (
                          <Link
                            to={`/messages?quote=${lead.my_quote_id}`}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold hover:bg-emerald-100"
                          >
                            <MessageSquare className="w-3.5 h-3.5" /> Unlocked • Message Client
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setQuotingLead(lead);
                              setQuoteError('');
                            }}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm cursor-pointer transition-colors"
                          >
                            <Send className="w-3.5 h-3.5" /> Unlock & Send Quote
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MY QUOTES TAB */}
      {tab === 'quotes' && (
        <div className="space-y-4">
          {myQuotes.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              You haven't sent any quotes yet. Browse available leads to respond to customers!
            </div>
          ) : (
            myQuotes.map((q) => (
              <div
                key={q.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-blue-600">{q.service_name}</span>
                    <span
                      className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        q.status === 'accepted'
                          ? 'bg-emerald-100 text-emerald-800'
                          : q.status === 'declined'
                          ? 'bg-slate-100 text-slate-500'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {q.status === 'accepted' ? 'Hired!' : q.status}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900">{q.request_title}</h3>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Client: {q.customer_name} • {q.request_location} • Your Quote:{' '}
                    <strong className="text-slate-900">{q.price_estimate}</strong>
                  </div>
                </div>
                <Link
                  to={`/messages?quote=${q.id}`}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shrink-0"
                >
                  <MessageSquare className="w-3.5 h-3.5" /> Open Chat
                </Link>
              </div>
            ))
          )}
        </div>
      )}

      {/* BILLING & CREDITS TAB */}
      {tab === 'billing' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {packs.map((pack) => (
              <div
                key={pack.id}
                className={`bg-white rounded-2xl border p-6 flex flex-col justify-between relative ${
                  pack.popular
                    ? 'border-blue-600 ring-2 ring-blue-600/15 shadow-md'
                    : 'border-slate-200'
                }`}
              >
                {pack.popular && (
                  <span className="absolute -top-3 left-5 px-3 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold uppercase tracking-wider">
                    Most Popular
                  </span>
                )}
                <div>
                  <div className="text-sm font-bold text-slate-900">{pack.name}</div>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="font-display text-3xl font-extrabold text-slate-900">
                      ${pack.priceUsd}
                    </span>
                    <span className="text-xs text-slate-500">USD</span>
                  </div>
                  <div className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">
                    <Coins className="w-4 h-4 text-amber-500" />
                    {pack.credits} Credits
                  </div>
                  <p className="text-xs text-slate-500 mt-3">
                    $2.50 per credit • Contact approx.{' '}
                    <strong>
                      {Math.floor(pack.credits / 8)}–{Math.floor(pack.credits / 4)}
                    </strong>{' '}
                    customers
                  </p>
                </div>
                <button
                  type="button"
                  disabled={purchasingPack === pack.id}
                  onClick={() => handleBuyPack(pack)}
                  className={`mt-5 w-full py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    pack.popular
                      ? 'bg-blue-600 hover:bg-blue-700 text-white'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  {purchasingPack === pack.id
                    ? 'Adding...'
                    : `Buy ${pack.credits} Credits ($${pack.priceUsd})`}
                </button>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="font-display text-lg font-bold text-slate-900 mb-4">
              Recent Credit Activity
            </h2>
            {transactions.length === 0 ? (
              <p className="text-sm text-slate-500">
                No credit transactions yet. Purchase a pack or unlock a lead to see history here.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {transactions.map((t) => (
                  <div
                    key={t.id}
                    className="py-3 flex items-center justify-between gap-4 text-sm"
                  >
                    <div>
                      <div className="font-medium text-slate-900">{t.description}</div>
                      <div className="text-xs text-slate-400">{t.created_at}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`font-bold ${
                          t.credits_delta > 0 ? 'text-emerald-600' : 'text-slate-900'
                        }`}
                      >
                        {t.credits_delta > 0 ? `+${t.credits_delta}` : t.credits_delta} Credits
                      </div>
                      <div className="text-xs text-slate-500">
                        ${Number(t.amount_usd).toFixed(2)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* EDIT PROFILE TAB */}
      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-2xl bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4"
        >
          <h2 className="font-display text-xl font-bold text-slate-900">
            Business Profile Settings
          </h2>
          {profileSaved && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
              {profileSaved}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Business Name
            </label>
            <input
              type="text"
              value={bizName}
              onChange={(e) => setBizName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tagline</label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Service Location (Canada / USA)
              </label>
              <LocationAutocomplete
                value={proLocation}
                onChange={setProLocation}
                placeholder="City, address, ZIP or postal code"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Starting Price
              </label>
              <input
                type="text"
                value={startingPrice}
                onChange={(e) => setStartingPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Bio</label>
            <textarea
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
          >
            Save Changes
          </button>
        </form>
      )}

      {/* BUY CREDITS MODAL */}
      {showPacksModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200">
            <div className="flex items-start justify-between gap-3 mb-5">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-slate-900">
                  Buy ContiList Lead Credits
                </h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  Simple flat rate: <strong>$2.50 per credit</strong>. Credits never expire.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPacksModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {packs.map((pack) => (
                <button
                  key={pack.id}
                  type="button"
                  disabled={purchasingPack === pack.id}
                  onClick={() => handleBuyPack(pack)}
                  className={`text-left p-5 rounded-2xl border transition-all cursor-pointer ${
                    pack.popular
                      ? 'border-blue-600 bg-blue-50/40 hover:bg-blue-50'
                      : 'border-slate-200 hover:border-blue-400 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{pack.name}</span>
                    {pack.popular && (
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-600 text-white">
                        Popular
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="font-display text-2xl font-extrabold text-slate-900">
                      ${pack.priceUsd}
                    </span>
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-blue-700">
                      <Coins className="w-4 h-4 text-amber-500" />
                      {pack.credits} Credits
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-2">
                    $2.50/credit • ~{Math.floor(pack.credits / 8)}–{Math.floor(pack.credits / 4)}{' '}
                    customer unlocks
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SEND QUOTE / UNLOCK LEAD MODAL */}
      {quotingLead && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <div className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 uppercase">
                  <Sparkles className="w-3.5 h-3.5" /> Unlock & Contact ({quotingLead.credit_cost}{' '}
                  Credits · ${(quotingLead.credit_cost * CREDIT_PRICE_USD).toFixed(2)})
                </div>
                <h2 className="font-display text-xl font-extrabold text-slate-900 mt-1">
                  {quotingLead.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setQuotingLead(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {quoteError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                {quoteError}
              </div>
            )}

            <form onSubmit={handleSubmitQuote} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Your Price Estimate *
                </label>
                <input
                  type="text"
                  required
                  value={priceEstimate}
                  onChange={(e) => setPriceEstimate(e.target.value)}
                  placeholder="e.g. $275 flat rate or $90/hr"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Personal Message to {quotingLead.customer_name} *
                </label>
                <textarea
                  rows={4}
                  required
                  value={quoteMessage}
                  onChange={(e) => setQuoteMessage(e.target.value)}
                  placeholder="Introduce your business, explain what's included in your quote, and share your earliest availability..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuotingLead(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={quoteSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" />
                  {quoteSubmitting
                    ? 'Unlocking...'
                    : `Unlock & Send (${quotingLead.credit_cost} cr · $${(
                        quotingLead.credit_cost * CREDIT_PRICE_USD
                      ).toFixed(2)})`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
