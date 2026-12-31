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
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { Quote, ServiceRequest, User } from '../types';
import { LocationAutocomplete } from '../components/LocationAutocomplete';

export function ProDashboardPage() {
  const { user, demoLogin, refreshUser } = useAuth();
  const [tab, setTab] = useState<'leads' | 'quotes' | 'profile'>('leads');
  const [leads, setLeads] = useState<ServiceRequest[]>([]);
  const [myQuotes, setMyQuotes] = useState<Quote[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQ, setSearchQ] = useState('');
  const [loading, setLoading] = useState(true);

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
    ])
      .then(([l, q]) => {
        setLeads(l);
        setMyQuotes(q);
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

  const handleTopUp = async (amount: number) => {
    try {
      await api<{ user: User; added: number }>('/api/pros/credits/topup', {
        method: 'POST',
        body: JSON.stringify({ amount }),
      });
      await refreshUser();
      setBannerMsg(`Added +${amount} credits to your Pro wallet!`);
    } catch {
      // ignore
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
      setBannerMsg('Quote sent! A direct chat thread has been opened with the customer.');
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
            Sign in with a Pro account to browse local customer leads, send quotes, and win new business.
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
            Browse verified customer requests and respond directly with custom quotes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl px-5 py-3 flex items-center gap-3">
            <Coins className="w-6 h-6 text-amber-400" />
            <div>
              <div className="text-[11px] text-slate-400 uppercase font-semibold">
                Credit Balance
              </div>
              <div className="font-display text-xl font-extrabold text-white">
                {pro?.credits ?? 0} Credits
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleTopUp(25)}
            className="px-4 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            + Add 25 Credits
          </button>
          {pro && (
            <Link
              to={`/pros/${pro.id}`}
              className="px-4 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200"
            >
              View Public Profile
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
      <div className="flex items-center gap-2 border-b border-slate-200 mb-6">
        {[
          { id: 'leads', label: `Available Leads (${leads.length})` },
          { id: 'quotes', label: `My Sent Quotes (${myQuotes.length})` },
          { id: 'profile', label: 'Edit Business Profile' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'leads' | 'quotes' | 'profile')}
            className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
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
              {leads.map((lead) => (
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
                          Posted by <strong className="text-slate-700">{lead.customer_name}</strong>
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
                        {Object.entries(lead.answers || {}).map(([k, v]) => (
                          <span
                            key={k}
                            className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium"
                          >
                            {v}
                          </span>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" /> {lead.location}
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                          <DollarSign className="w-3.5 h-3.5 text-slate-400" /> {lead.budget}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" /> {lead.timeline}
                        </span>
                      </div>
                    </div>

                    <div className="lg:w-52 shrink-0 flex flex-col justify-between items-stretch gap-3 lg:border-l lg:border-slate-100 lg:pl-5">
                      <div className="flex items-center justify-between lg:flex-col lg:items-start">
                        <span className="text-[11px] uppercase font-semibold text-slate-400">
                          Lead Cost
                        </span>
                        <span className="inline-flex items-center gap-1 font-display font-extrabold text-lg text-slate-900">
                          <Coins className="w-4 h-4 text-amber-500" />
                          {lead.credit_cost} Credits
                        </span>
                      </div>

                      {lead.already_quoted ? (
                        <Link
                          to={`/messages?quote=${lead.my_quote_id}`}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold hover:bg-emerald-100"
                        >
                          <MessageSquare className="w-3.5 h-3.5" /> Quote Sent • Chat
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
                          <Send className="w-3.5 h-3.5" /> Send Quote
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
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

      {/* SEND QUOTE MODAL */}
      {quotingLead && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <div className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 uppercase">
                  <Sparkles className="w-3.5 h-3.5" /> Respond to Lead ({quotingLead.credit_cost}{' '}
                  Credits)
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
                    ? 'Sending...'
                    : `Send Quote (${quotingLead.credit_cost} Credits)`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
