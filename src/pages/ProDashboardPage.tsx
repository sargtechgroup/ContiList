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
  Images,
  Upload,
  Trash2,
  Link2,
  Globe,
  Copy,
  Building2,
  Crown,
  Zap,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type {
  CreditPack,
  CreditTransaction,
  DealItem,
  ProFinancialsResponse,
  ProPhoto,
  Quote,
  ServiceRequest,
  User,
} from '../types';
import { LocationAutocomplete } from '../components/LocationAutocomplete';
import { ProFinancialsTab } from '../components/ProFinancialsTab';
import { ProProfileEditorTab } from '../components/ProProfileEditorTab';
import { ProVerificationTab } from '../components/ProVerificationTab';
import { ProDealsTab } from '../components/ProDealsTab';
import { ProScaleToolsSection } from '../components/ProScaleToolsSection';

const CREDIT_PRICE_USD = 2.5;

export function ProDashboardPage() {
  const { user, refreshUser } = useAuth();
  const [tab, setTab] = useState<'leads' | 'quotes' | 'deals' | 'financials' | 'photos' | 'verification' | 'billing' | 'profile'>('leads');
  const [leads, setLeads] = useState<ServiceRequest[]>([]);
  const [myQuotes, setMyQuotes] = useState<Quote[]>([]);
  const [myDeals, setMyDeals] = useState<DealItem[]>([]);
  const [financials, setFinancials] = useState<ProFinancialsResponse | null>(null);
  const [photos, setPhotos] = useState<ProPhoto[]>([]);
  const [packs, setPacks] = useState<CreditPack[]>([]);
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('mine');
  const [searchQ, setSearchQ] = useState('');
  const [loading, setLoading] = useState(true);

  // Photo Book upload state
  const [photoMode, setPhotoMode] = useState<'upload' | 'url'>('upload');
  const [photoData, setPhotoData] = useState('');
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [photoTitle, setPhotoTitle] = useState('');
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoTag, setPhotoTag] = useState('Completed Project');
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [zoomLeadPhoto, setZoomLeadPhoto] = useState<string | null>(null);

  // Buy credits modal
  const [showPacksModal, setShowPacksModal] = useState(false);
  const [purchasingPack, setPurchasingPack] = useState<string | null>(null);

  // Quote modal state
  const [quotingLead, setQuotingLead] = useState<ServiceRequest | null>(null);
  const [priceEstimate, setPriceEstimate] = useState('');
  const [quoteMessage, setQuoteMessage] = useState('');
  const [exclusiveBuy, setExclusiveBuy] = useState(false);
  const [quoteError, setQuoteError] = useState('');
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);

  // Auto-refill state
  const [autoRefillEnabled, setAutoRefillEnabled] = useState(false);
  const [autoRefillThreshold, setAutoRefillThreshold] = useState(10);
  const [autoRefillPack, setAutoRefillPack] = useState('popular');

  // Contitiser Exclusive City Takeover ($200/mo) state
  const [mySponsorships, setMySponsorships] = useState<
    Array<{ id: number; service_name: string; city: string; headline: string; status: string; clicks: number; expires_at: string }>
  >([]);
  const [catalogServices, setCatalogServices] = useState<Array<{ slug: string; name: string }>>([]);
  const [sponsorService, setSponsorService] = useState('plumbing');
  const [sponsorCity, setSponsorCity] = useState('');
  const [sponsorHeadline, setSponsorHeadline] = useState('');
  const [sponsorSubmitting, setSponsorSubmitting] = useState(false);

  // Profile form state
  const [bizName, setBizName] = useState('');
  const [tagline, setTagline] = useState('');
  const [bio, setBio] = useState('');
  const [website, setWebsite] = useState('');
  const [proLocation, setProLocation] = useState('');
  const [startingPrice, setStartingPrice] = useState('');
  const [profileSaved, setProfileSaved] = useState('');
  const [copiedUuid, setCopiedUuid] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);

  const [bannerMsg, setBannerMsg] = useState('');

  const loadData = () => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set('category', categoryFilter);
    if (searchQ.trim()) params.set('q', searchQ.trim());

    Promise.all([
      api<ServiceRequest[]>(`/api/leads?${params.toString()}`),
      api<Quote[]>('/api/quotes/mine'),
      api<{ pricePerCreditUsd: number; packs: CreditPack[] }>('/api/pricing/credits'),
      api<CreditTransaction[]>('/api/pros/credits/history'),
      api<ProPhoto[]>('/api/pros/me/photos'),
      api<ProFinancialsResponse>('/api/pros/me/financials'),
      api<DealItem[]>('/api/pros/me/deals'),
      api<Array<{ id: number; service_name: string; city: string; headline: string; status: string; clicks: number; expires_at: string }>>('/api/pros/me/sponsorships').catch(() => []),
      api<Array<{ slug: string; name: string }>>('/api/services').catch(() => []),
    ])
      .then(([l, q, pricing, txns, myPhotos, fin, dls, spons, svcs]) => {
        setLeads(l);
        setMyQuotes(q);
        setPacks(pricing.packs);
        setTransactions(txns);
        setPhotos(myPhotos);
        setFinancials(fin);
        setMyDeals(dls);
        setMySponsorships(Array.isArray(spons) ? spons : []);
        setCatalogServices(Array.isArray(svcs) ? svcs : []);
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
        setWebsite(user.proProfile.website || '');
        setProLocation(user.proProfile.location);
        setStartingPrice(user.proProfile.starting_price);
        setAutoRefillEnabled(Boolean(user.proProfile.auto_refill_enabled));
        setAutoRefillThreshold(user.proProfile.auto_refill_threshold || 10);
        setAutoRefillPack(user.proProfile.auto_refill_pack || 'popular');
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

  const handleSelectTier = async (tier: 'priority' | 'growth' | 'agency' | 'cancel') => {
    try {
      if (tier === 'cancel') {
        await api('/api/pros/priority/cancel', { method: 'POST' });
        setBannerMsg('Membership cancelled. Your remaining credits stay in your wallet.');
      } else {
        await api('/api/pros/priority/subscribe', {
          method: 'POST',
          body: JSON.stringify({ tier }),
        });
        setBannerMsg(
          `Upgraded to ContiList ${tier.toUpperCase()} Membership! Monthly credits & early lead access are now active.`
        );
      }
      await refreshUser();
      loadData();
    } catch (err) {
      setBannerMsg(err instanceof Error ? err.message : 'Could not update membership.');
    }
  };

  const handleSaveAutoRefill = async () => {
    try {
      await api('/api/pros/wallet/auto-refill', {
        method: 'PUT',
        body: JSON.stringify({
          enabled: autoRefillEnabled,
          threshold: autoRefillThreshold,
          pack: autoRefillPack,
        }),
      });
      await refreshUser();
      setBannerMsg(
        autoRefillEnabled
          ? `Auto-Refill enabled! Wallet will reload when below ${autoRefillThreshold} credits.`
          : 'Auto-Refill disabled.'
      );
    } catch {
      // ignore
    }
  };

  const handleRenewAnnualBadge = async () => {
    try {
      const res = await api<{ annual_badge_expires: string }>('/api/pros/badge/renew', {
        method: 'POST',
      });
      await refreshUser();
      loadData();
      setBannerMsg(`Annual Verified + Insured Trust Badge renewed until ${res.annual_badge_expires}!`);
    } catch (err) {
      setBannerMsg(err instanceof Error ? err.message : 'Failed to renew badge.');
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
          exclusive: exclusiveBuy,
        }),
      });
      setQuotingLead(null);
      setPriceEstimate('');
      setQuoteMessage('');
      setExclusiveBuy(false);
      setBannerMsg(
        exclusiveBuy
          ? 'Lead locked EXCLUSIVELY for your business (0 competitors)! Customer contact details are unlocked.'
          : 'Lead unlocked & quote sent! Customer contact details are now visible and chat is open.'
      );
      await refreshUser();
      loadData();
    } catch (err) {
      setQuoteError(err instanceof Error ? err.message : 'Failed to send quote.');
    } finally {
      setQuoteSubmitting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setPhotoError('Please choose an image smaller than 6MB.');
      return;
    }
    setPhotoError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoData(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhotoError('');
    setPhotoUploading(true);
    try {
      const created = await api<ProPhoto>('/api/pros/me/photos', {
        method: 'POST',
        body: JSON.stringify({
          imageData: photoMode === 'upload' ? photoData : undefined,
          imageUrl: photoMode === 'url' ? photoUrlInput : undefined,
          title: photoTitle,
          caption: photoCaption,
          category_tag: photoTag,
        }),
      });
      setPhotos((prev) => [created, ...prev]);
      setPhotoData('');
      setPhotoUrlInput('');
      setPhotoTitle('');
      setPhotoCaption('');
      setBannerMsg('Photo added to your public Photo Book!');
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Failed to upload photo.');
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleDeletePhoto = async (photoId: number) => {
    try {
      await api(`/api/pros/me/photos/${photoId}`, { method: 'DELETE' });
      setPhotos((prev) => prev.filter((p) => p.id !== photoId));
      setBannerMsg('Photo removed from your Photo Book.');
    } catch {
      // ignore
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
          website,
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
            <Link
              to="/login"
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50"
            >
              Pro Sign In
            </Link>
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
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
              <UserCheck className="w-4 h-4" /> Verified ContiList Pro
            </span>
            {pro?.priority_plan && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-extrabold uppercase">
                <Crown className="w-3 h-3" /> Priority Member
              </span>
            )}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">
            {pro?.business_name || user.name}
          </h1>
          <p className="text-slate-300 text-sm mt-1">
            Preview leads free • Unlock customer contact & quote at{' '}
            <strong className="text-white">$2.50 / credit</strong>
          </p>
          {user.uuid && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(user.uuid);
                  setCopiedUuid(true);
                  setTimeout(() => setCopiedUuid(false), 1800);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-mono text-slate-300 cursor-pointer"
                title="Click to copy your Account UUID"
              >
                <span>UUID: {user.uuid}</span>
                <Copy className="w-3 h-3 text-slate-400" />
                {copiedUuid && <span className="text-emerald-400 font-sans font-semibold">Copied!</span>}
              </button>

              <button
                type="button"
                onClick={() => {
                  const link = `${window.location.origin}/signup?role=pro&ref=${user.uuid}`;
                  navigator.clipboard?.writeText(link);
                  setCopiedRef(true);
                  setTimeout(() => setCopiedRef(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-[11px] font-semibold text-emerald-200 cursor-pointer"
                title="Share with another trade pro — you both get +20 credits ($50 value) when verified!"
              >
                <Sparkles className="w-3 h-3 text-emerald-300" />
                {copiedRef ? 'Referral Link Copied!' : 'Copy Pro Referral Link (+20 Free Credits)'}
              </button>
            </div>
          )}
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
          <button
            type="button"
            onClick={() => setTab('profile')}
            className="px-4 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white cursor-pointer"
          >
            Edit Profile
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

      {pro?.suspended && (
        <div className="mb-6 p-5 rounded-2xl bg-red-50 border-2 border-red-300 text-red-900 text-sm">
          <div className="font-display font-extrabold text-base">
            Business Account Suspended
          </div>
          <p className="text-xs mt-1 leading-relaxed">
            {pro.suspension_reason ||
              'Your business account has been suspended by ContiList Admin.'}{' '}
            Unlocking leads, sending quotes, purchasing credits, and publishing Local Deals are
            disabled until reinstated. Contact{' '}
            <a href="mailto:support@contilist.com" className="font-bold underline">
              support@contilist.com
            </a>{' '}
            to appeal.
          </p>
        </div>
      )}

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
          { id: 'deals', label: `Local Deals (${myDeals.length})` },
          { id: 'financials', label: 'Financials & ROI' },
          { id: 'photos', label: `Photo Book (${photos.length})` },
          { id: 'verification', label: 'Verification & Docs' },
          { id: 'billing', label: 'Credits & Pricing ($2.50/cr)' },
          { id: 'profile', label: 'Edit Business Profile' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() =>
              setTab(
                t.id as
                  | 'leads'
                  | 'quotes'
                  | 'deals'
                  | 'financials'
                  | 'photos'
                  | 'verification'
                  | 'billing'
                  | 'profile'
              )
            }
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
              <option value="mine">My Matched Categories Only</option>
              <option value="all">All Categories</option>
              <option value="home-garden">Home, Trades & Contractors</option>
              <option value="auto-services">Auto Services</option>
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
                          {lead.is_urgent && (
                            <span className="px-2.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold uppercase">
                              🔥 Urgent Today (2x)
                            </span>
                          )}
                          {lead.is_exclusive_owner && (
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold uppercase">
                              Exclusive Owner
                            </span>
                          )}
                          {lead.already_quoted && (
                            <span className="text-xs text-slate-500">
                              Customer:{' '}
                              <strong className="text-slate-800">{lead.customer_name}</strong>
                            </span>
                          )}
                          {lead.company_name && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-semibold">
                              <Building2 className="w-3 h-3" /> {lead.company_name}
                            </span>
                          )}
                          <span className="text-xs text-slate-400">•</span>
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                              (lead.spots_left ?? 5) <= 2
                                ? 'bg-red-50 text-red-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {lead.spots_left ?? 5} of {lead.max_quotes ?? 5} spots left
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

                        {lead.photos && lead.photos.length > 0 && (
                          <div className="mb-4">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                              Customer Photos ({lead.photos.length})
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {lead.photos.map((ph) => (
                                <button
                                  key={ph.id}
                                  type="button"
                                  onClick={() => setZoomLeadPhoto(ph.image_url)}
                                  className="w-16 h-16 rounded-xl overflow-hidden border border-slate-200 hover:border-blue-500 cursor-pointer"
                                >
                                  <img
                                    src={ph.image_url}
                                    alt={ph.caption || lead.title}
                                    className="w-full h-full object-cover"
                                  />
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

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

                        {/* Contact Details Box (Fully Hidden Until Unlocked) */}
                        {lead.already_quoted ? (
                          <div className="rounded-xl px-3.5 py-2.5 text-xs flex flex-wrap items-center gap-x-5 gap-y-1.5 border bg-emerald-50/70 border-emerald-200 text-emerald-900">
                            <span className="inline-flex items-center gap-1.5 font-semibold">
                              <Unlock className="w-3.5 h-3.5 text-emerald-600" /> Contact Unlocked:
                            </span>
                            <span className="font-semibold">{lead.customer_name}</span>
                            <span className="inline-flex items-center gap-1">
                              <Phone className="w-3.5 h-3.5 opacity-70" />
                              {lead.customer_phone}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Mail className="w-3.5 h-3.5 opacity-70" />
                              {lead.customer_email}
                            </span>
                          </div>
                        ) : (
                          <div className="rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2 border bg-slate-50 border-slate-200/80 text-slate-600">
                            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>
                              Customer name, phone & email are hidden until you unlock this lead (
                              <strong>{lead.credit_cost} credits · ${usdCost.toFixed(2)}</strong>).
                            </span>
                          </div>
                        )}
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
                        ) : lead.priority_locked ? (
                          <button
                            type="button"
                            onClick={() => setTab('billing')}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs font-extrabold cursor-pointer transition-colors"
                          >
                            <Zap className="w-3.5 h-3.5" /> Priority Early Access (
                            {Math.max(1, Math.ceil((lead.early_access_secs_left || 60) / 60))}m)
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setQuotingLead(lead);
                              setExclusiveBuy(false);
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
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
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
                    {q.escrow_status === 'held_in_escrow' && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                        Escrow Held: ${Number(q.escrow_amount || 0).toFixed(0)}
                      </span>
                    )}
                    {q.escrow_status === 'released' && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        Escrow Paid: ${Number(q.escrow_payout || 0).toFixed(0)}
                      </span>
                    )}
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

      {/* LOCAL DEALS / COUPONS TAB */}
      {tab === 'deals' && (
        <ProDealsTab
          deals={myDeals}
          defaultLocation={pro?.location || ''}
          onChanged={async () => {
            await refreshUser();
            loadData();
          }}
        />
      )}

      {/* FINANCIALS & ROI TAB */}
      {tab === 'financials' && (
        <ProFinancialsTab
          financials={financials}
          businessName={pro?.business_name || user.name}
          onReload={loadData}
        />
      )}

      {/* PHOTO BOOK TAB */}
      {tab === 'photos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Add Photo Form */}
          <form
            onSubmit={handleAddPhoto}
            className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 space-y-4 h-fit"
          >
            <div>
              <h2 className="font-display text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <Images className="w-5 h-5 text-blue-600" />
                Add to Your Photo Book
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Showcase your best projects, before & after shots, or team on your public profile.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setPhotoMode('upload')}
                className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  photoMode === 'upload'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                <Upload className="w-3.5 h-3.5" /> Upload File
              </button>
              <button
                type="button"
                onClick={() => setPhotoMode('url')}
                className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  photoMode === 'url'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" /> Image URL
              </button>
            </div>

            {photoError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {photoError}
              </div>
            )}

            {photoMode === 'upload' ? (
              <div>
                <label className="block border-2 border-dashed border-slate-200 hover:border-blue-400 rounded-2xl p-5 text-center cursor-pointer transition-colors bg-slate-50/50">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  {photoData ? (
                    <img
                      src={photoData}
                      alt="Preview"
                      className="max-h-44 mx-auto rounded-xl object-cover"
                    />
                  ) : (
                    <div className="space-y-1.5">
                      <Upload className="w-7 h-7 text-slate-400 mx-auto" />
                      <div className="text-xs font-semibold text-slate-700">
                        Click to choose a photo (JPG, PNG, WEBP)
                      </div>
                      <div className="text-[11px] text-slate-400">Up to 6MB</div>
                    </div>
                  )}
                </label>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Photo URL (https://...)
                </label>
                <input
                  type="url"
                  required={photoMode === 'url'}
                  value={photoUrlInput}
                  onChange={(e) => setPhotoUrlInput(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Photo Title
              </label>
              <input
                type="text"
                value={photoTitle}
                onChange={(e) => setPhotoTitle(e.target.value)}
                placeholder="e.g. Living Room Carpet Deep Clean"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category Tag
              </label>
              <select
                value={photoTag}
                onChange={(e) => setPhotoTag(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-blue-500"
              >
                <option>Completed Project</option>
                <option>Before & After</option>
                <option>Interior</option>
                <option>Outdoor</option>
                <option>Team & Equipment</option>
                <option>Featured Work</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Short Caption
              </label>
              <textarea
                rows={2}
                value={photoCaption}
                onChange={(e) => setPhotoCaption(e.target.value)}
                placeholder="Describe what you did on this job..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={photoUploading || (photoMode === 'upload' && !photoData)}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
            >
              {photoUploading ? 'Uploading...' : 'Add Photo to Book'}
            </button>
          </form>

          {/* Pro's Photo Book Grid */}
          <div className="lg:col-span-7">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Your Photo Book ({photos.length})
              </h2>
              {pro && (
                <Link
                  to={`/pros/${pro.id}`}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  Preview on Public Profile →
                </Link>
              )}
            </div>

            {photos.length === 0 ? (
              <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center text-sm text-slate-500">
                Your Photo Book is empty. Upload photos of your work to win more hires!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden group"
                  >
                    <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                      <img
                        src={photo.image_url}
                        alt={photo.title || 'Portfolio'}
                        className="w-full h-full object-cover"
                      />
                      {photo.category_tag && (
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/90 text-[10px] font-bold text-slate-800">
                          {photo.category_tag}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeletePhoto(photo.id)}
                        className="absolute top-2.5 right-2.5 p-2 rounded-full bg-slate-900/75 hover:bg-red-600 text-white transition-colors cursor-pointer"
                        title="Delete photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="p-3.5">
                      <div className="font-bold text-sm text-slate-900 truncate">
                        {photo.title || 'Untitled Photo'}
                      </div>
                      {photo.caption && (
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                          {photo.caption}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* VERIFICATION & DOCS TAB */}
      {tab === 'verification' && pro && (
        <ProVerificationTab
          pro={pro}
          onSubmitted={async () => {
            await refreshUser();
            loadData();
          }}
        />
      )}

      {/* BILLING & CREDITS TAB */}
      {tab === 'billing' && (
        <div className="space-y-8">
          {/* 3-Tier Pro Memberships ($79 Priority / $199 Growth / $399 Agency) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="font-display text-xl font-extrabold text-slate-900 flex items-center gap-2">
                  <Crown className="w-5 h-5 text-amber-500" />
                  ContiList Pro Memberships
                </h2>
                <p className="text-xs text-slate-500">
                  Get monthly credits, exclusive early access to new leads, and free Featured Local Deals.
                </p>
              </div>
              {pro?.priority_plan && (
                <button
                  type="button"
                  onClick={() => handleSelectTier('cancel')}
                  className="text-xs font-semibold text-slate-500 hover:text-red-600 underline cursor-pointer"
                >
                  Cancel Current Plan ({pro.membership_tier})
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  id: 'priority' as const,
                  name: 'Priority',
                  price: 79,
                  credits: 20,
                  early: '5-min early access',
                  deals: '1 Free Featured Deal/mo',
                  highlight: false,
                },
                {
                  id: 'growth' as const,
                  name: 'Growth',
                  price: 199,
                  credits: 60,
                  early: '10-min early access',
                  deals: '3 Free Featured Deals/mo',
                  highlight: true,
                },
                {
                  id: 'agency' as const,
                  name: 'Agency / Fleet',
                  price: 399,
                  credits: 140,
                  early: '15-min early access + multi-city',
                  deals: 'Unlimited Featured Deals + Top Contitiser',
                  highlight: false,
                },
              ].map((tier) => {
                const isCurrent = pro?.priority_plan && pro?.membership_tier === tier.id;
                return (
                  <div
                    key={tier.id}
                    className={`rounded-3xl p-6 border flex flex-col justify-between ${
                      tier.highlight
                        ? 'bg-slate-900 text-white border-blue-500 shadow-lg'
                        : 'bg-white text-slate-900 border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-display font-extrabold text-lg">{tier.name}</span>
                        {tier.highlight && (
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold uppercase">
                            Best Value
                          </span>
                        )}
                      </div>
                      <div className="mt-3 flex items-baseline gap-1">
                        <span className="font-display text-3xl font-extrabold">${tier.price}</span>
                        <span className={`text-xs ${tier.highlight ? 'text-slate-400' : 'text-slate-500'}`}>
                          /month
                        </span>
                      </div>
                      <ul className={`mt-4 space-y-2 text-xs ${tier.highlight ? 'text-slate-200' : 'text-slate-600'}`}>
                        <li>✓ <strong>+{tier.credits} monthly credits</strong> (${(tier.credits * 2.5).toFixed(0)} value)</li>
                        <li>✓ <strong>{tier.early}</strong> to new leads</li>
                        <li>✓ {tier.deals}</li>
                      </ul>
                    </div>
                    <button
                      type="button"
                      disabled={isCurrent}
                      onClick={() => handleSelectTier(tier.id)}
                      className={`mt-5 w-full py-2.5 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                        isCurrent
                          ? 'bg-emerald-600 text-white opacity-90'
                          : tier.highlight
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                          : 'bg-blue-600 hover:bg-blue-700 text-white'
                      }`}
                    >
                      {isCurrent ? '✓ Active Plan' : `Activate ${tier.name} ($${tier.price}/mo)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Auto-Refill Wallet + Annual Verified Badge ($99/yr) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display font-bold text-sm text-slate-900">
                    Auto-Refill Credit Wallet (Never Miss a Lead)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Automatically reload credits when your balance drops low.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={autoRefillEnabled}
                  onChange={(e) => setAutoRefillEnabled(e.target.checked)}
                  className="w-4 h-4 rounded cursor-pointer"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Reload Pack</label>
                  <select
                    value={autoRefillPack}
                    onChange={(e) => setAutoRefillPack(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="starter">20 Credits ($50)</option>
                    <option value="popular">40 Credits ($100)</option>
                    <option value="growth">100 Credits ($250)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">When Below</label>
                  <input
                    type="number"
                    min={4}
                    max={100}
                    value={autoRefillThreshold}
                    onChange={(e) => setAutoRefillThreshold(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleSaveAutoRefill}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                Save Auto-Refill Settings
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-sm text-slate-900">
                  Annual "Verified + Insured" Trust Badge ($99/year)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Covers annual manual license & COI renewal review and keeps your priority trust
                  badge active on every quote.
                </p>
                {pro?.annual_badge_expires && (
                  <div className="mt-2 text-xs font-bold text-emerald-700">
                    ✓ Active through {pro.annual_badge_expires}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={handleRenewAnnualBadge}
                className="w-fit px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                {pro?.annual_badge_expires ? 'Extend Badge (+1 Year · $99)' : 'Activate Annual Badge ($99/yr)'}
              </button>
            </div>
          </div>

          {/* Contitiser Exclusive City Takeover ($200/mo) */}
          <div className="bg-gradient-to-br from-amber-50 via-white to-orange-50 rounded-3xl border border-amber-200 p-6 space-y-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold uppercase tracking-wider mb-1">
                Exclusive 1-Per-City Slot
              </span>
              <h3 className="font-display font-extrabold text-lg text-slate-900">
                Contitiser Sponsored City Takeover ($200/mo)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Lock the #1 Featured Sponsor spotlight in the Contitiser box for your trade & city —
                only <strong>1 pro per trade per city</strong> can claim it.
              </p>
            </div>

            {mySponsorships.length > 0 && (
              <div className="space-y-2">
                {mySponsorships.map((sp) => (
                  <div
                    key={sp.id}
                    className="p-3 rounded-xl bg-white border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <strong className="text-slate-900">
                        {sp.service_name} — {sp.city}
                      </strong>{' '}
                      <span className="text-slate-500">({sp.headline})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold uppercase text-[10px]">
                        {sp.status}
                      </span>
                      <span className="text-slate-500 font-semibold">{sp.clicks} clicks</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSponsorSubmitting(true);
                setBannerMsg('');
                try {
                  await api('/api/pros/sponsorships', {
                    method: 'POST',
                    body: JSON.stringify({
                      service_slug: sponsorService,
                      city: sponsorCity || pro?.location || '',
                      headline: sponsorHeadline,
                    }),
                  });
                  setSponsorHeadline('');
                  setBannerMsg('Contitiser Exclusive City Takeover is now LIVE in the spotlight box!');
                  await refreshUser();
                  loadData();
                } catch (err) {
                  setBannerMsg(err instanceof Error ? err.message : 'Could not activate sponsorship.');
                } finally {
                  setSponsorSubmitting(false);
                }
              }}
              className="grid grid-cols-1 md:grid-cols-4 gap-3"
            >
              <select
                value={sponsorService}
                onChange={(e) => setSponsorService(e.target.value)}
                className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium"
              >
                {catalogServices.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={sponsorCity}
                onChange={(e) => setSponsorCity(e.target.value)}
                placeholder={pro?.location || 'City (e.g. Edmonton, AB)'}
                className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs"
              />
              <input
                type="text"
                required
                value={sponsorHeadline}
                onChange={(e) => setSponsorHeadline(e.target.value)}
                placeholder="Spotlight headline (no phone/URL)"
                className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs"
              />
              <button
                type="submit"
                disabled={sponsorSubmitting}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                {sponsorSubmitting ? 'Activating...' : 'Claim City Slot ($200/mo)'}
              </button>
            </form>
          </div>

          {/* Pro Scale Tools: AI Receptionist, Trade Supply Card, Invoicing & BNPL Financing */}
          <ProScaleToolsSection onChanged={() => { refreshUser(); loadData(); }} />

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

          <div className="text-xs text-slate-500">
            All credit pack purchases, Priority memberships, and lead unlocks are governed by our{' '}
            <Link to="/credit-terms" className="text-blue-600 font-semibold underline">
              Full Credit & Billing Terms of Service
            </Link>
            .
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
      {tab === 'profile' && pro && (
        <ProProfileEditorTab
          user={user}
          pro={pro}
          onSaved={async () => {
            await refreshUser();
            loadData();
          }}
        />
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
              {quotingLead.exclusive_available && (
                <label className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={exclusiveBuy}
                    onChange={(e) => setExclusiveBuy(e.target.checked)}
                    className="mt-0.5 rounded"
                  />
                  <div>
                    <div className="font-extrabold text-amber-950">
                      ⚡ Exclusive Buy-It-Now (3x Credits —{' '}
                      {quotingLead.exclusive_credit_cost ?? quotingLead.credit_cost * 3} cr · $
                      {(
                        (quotingLead.exclusive_credit_cost ?? quotingLead.credit_cost * 3) *
                        CREDIT_PRICE_USD
                      ).toFixed(2)}
                      )
                    </div>
                    <div className="text-amber-800 mt-0.5">
                      Lock this lead 100% exclusively for your business — 0 other pros can quote it.
                    </div>
                  </div>
                </label>
              )}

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
                    : (() => {
                        const cr = exclusiveBuy
                          ? quotingLead.exclusive_credit_cost ?? quotingLead.credit_cost * 3
                          : quotingLead.credit_cost;
                        return `${exclusiveBuy ? 'Buy Exclusively' : 'Unlock & Send'} (${cr} cr · $${(
                          cr * CREDIT_PRICE_USD
                        ).toFixed(2)})`;
                      })()}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CUSTOMER LEAD PHOTO ZOOM */}
      {zoomLeadPhoto && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4"
          onClick={() => setZoomLeadPhoto(null)}
        >
          <button
            type="button"
            onClick={() => setZoomLeadPhoto(null)}
            className="absolute top-5 right-5 p-2 rounded-full bg-slate-900/80 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={zoomLeadPhoto}
            alt="Customer project"
            className="max-h-[85vh] max-w-full rounded-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
