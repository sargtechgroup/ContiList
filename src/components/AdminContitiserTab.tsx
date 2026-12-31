import { useEffect, useState } from 'react';
import {
  Megaphone,
  Sparkles,
  Copy,
  Check,
  Trash2,
  PauseCircle,
  PlayCircle,
  MousePointerClick,
  QrCode,
  Printer,
  Crown,
  Globe,
  Bell,
} from 'lucide-react';
import { api } from '../lib/api';
import { LocationAutocomplete } from './LocationAutocomplete';
import { AdminContiBotSection } from './AdminContiBotSection';
import type { ServiceItem } from '../types';

interface ContitiserCampaign {
  id: number;
  name: string;
  goal: string;
  service_slug: string;
  service_name: string;
  city: string;
  headline: string;
  ad_copy: string;
  cta_text: string;
  cta_url: string;
  google_ads: {
    headlines?: string[];
    descriptions?: string[];
    keywords?: string[];
    landingUrl?: string;
  };
  social_copy: string;
  outreach_script: string;
  active: boolean;
  clicks: number;
  created_at: string;
}

interface ContitiserSponsorship {
  id: number;
  pro_id: number;
  pro_business_name: string;
  pro_email: string;
  service_slug: string;
  service_name: string;
  city: string;
  headline: string;
  tagline: string;
  monthly_price_usd: number;
  status: 'active' | 'paused' | 'expired';
  clicks: number;
  expires_at: string;
}

export function AdminContitiserTab() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [campaigns, setCampaigns] = useState<ContitiserCampaign[]>([]);
  const [sponsorships, setSponsorships] = useState<ContitiserSponsorship[]>([]);
  const [reminderMsg, setReminderMsg] = useState('');
  const [goal, setGoal] = useState<string>('get_customers');
  const [serviceSlug, setServiceSlug] = useState('plumbing');
  const [city, setCity] = useState('Toronto, ON');
  const [generating, setGenerating] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  const loadData = () => {
    Promise.all([
      api<ServiceItem[]>('/api/services'),
      api<ContitiserCampaign[]>('/api/admin/contitiser'),
      api<ContitiserSponsorship[]>('/api/admin/sponsorships'),
    ])
      .then(([svcs, camps, spon]) => {
        setServices(svcs);
        setCampaigns(camps);
        setSponsorships(spon);
      })
      .catch(() => {});
  };

  const handleToggleSponsor = async (id: number) => {
    await api(`/api/admin/sponsorships/${id}/toggle`, { method: 'PATCH' });
    loadData();
  };

  const handleDeleteSponsor = async (id: number) => {
    await api(`/api/admin/sponsorships/${id}`, { method: 'DELETE' });
    loadData();
  };

  const handleRunReviewReminders = async () => {
    setReminderMsg('');
    try {
      const res = await api<{ eligibleCount: number; newlyQueued: number }>(
        '/api/admin/review-reminders/run',
        { method: 'POST' }
      );
      setReminderMsg(
        `Checked hired/completed jobs: ${res.eligibleCount} awaiting review, ${res.newlyQueued} new reminder(s) queued.`
      );
    } catch {
      setReminderMsg('Could not run review reminders.');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      await api('/api/admin/contitiser/generate', {
        method: 'POST',
        body: JSON.stringify({ goal, service_slug: serviceSlug, city }),
      });
      loadData();
    } catch {
      // ignore
    } finally {
      setGenerating(false);
    }
  };

  const handleToggle = async (id: number) => {
    await api(`/api/admin/contitiser/${id}/toggle`, { method: 'PATCH' });
    loadData();
  };

  const handleDelete = async (id: number) => {
    await api(`/api/admin/contitiser/${id}`, { method: 'DELETE' });
    loadData();
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1800);
  };

  return (
    <div className="space-y-8">
      {/* ContiBot — Autonomous Scheduled AI Advertising Bot */}
      <AdminContiBotSection onPublished={loadData} />

      {/* Contitiser Generator Box */}
      <form
        onSubmit={handleGenerate}
        className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-3xl p-6 sm:p-8 border border-slate-700 space-y-5"
      >
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-extrabold uppercase tracking-wider mb-2">
            <Megaphone className="w-3.5 h-3.5" /> Contitiser — Automatic Ad Engine
          </div>
          <h2 className="font-display text-2xl font-extrabold">
            Launch an Automated Local Ad Campaign in 1 Click
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Automatically publishes a rotating spotlight ad in the live <strong>Contitiser</strong>{' '}
            box on ContiList.com AND generates ready-to-paste Google Search Ads, Facebook/Nextdoor
            posts, and Google Maps Pro outreach scripts.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Campaign Goal
            </label>
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white text-slate-900 text-sm font-medium"
            >
              <option value="get_customers">Get Customer Quote Requests</option>
              <option value="recruit_pros">Recruit Local Pros (50 Free Credits)</option>
              <option value="promote_deals">Promote Local Deals &amp; Vouchers</option>
              <option value="instant_book">Promote Instant Book (Fixed Price)</option>
              <option value="contilist_care">Promote ContiList Care ($0 Escrow)</option>
              <option value="property_fleet">Recruit Property Managers &amp; Auto Fleets</option>
              <option value="city_partner">Recruit City Partners (25% Rev-Share)</option>
              <option value="homefax">Promote HomeFax &amp; AutoFax Reports ($29)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Target Trade / Service
            </label>
            <select
              value={serviceSlug}
              onChange={(e) => setServiceSlug(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white text-slate-900 text-sm font-medium"
            >
              {services.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Target City (Canada / USA)
            </label>
            <LocationAutocomplete
              value={city}
              onChange={setCity}
              placeholder="e.g. Toronto, ON or Austin, TX"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={generating}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-extrabold text-sm cursor-pointer transition-colors"
        >
          <Sparkles className="w-4 h-4" />
          {generating ? 'Launching...' : 'Auto-Generate & Activate in Contitiser'}
        </button>
      </form>

      {/* SEO Sitemap & Automated Review Reminders Bar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-blue-700 mb-1">
              <Globe className="w-3.5 h-3.5" /> Dynamic SEO XML Sitemap
            </div>
            <p className="text-xs text-slate-600">
              Auto-indexes all <strong>{services.length} services × 100 Canada & USA cities</strong>{' '}
              ({(services.length * 100).toLocaleString()}+ SEO landing pages).
            </p>
          </div>
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shrink-0"
          >
            View sitemap.xml
          </a>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-emerald-700 mb-1">
              <Bell className="w-3.5 h-3.5" /> Automated Review Reminders
            </div>
            <p className="text-xs text-slate-600">
              {reminderMsg || 'Prompt hired/completed customers to leave verified 5-star reviews.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleRunReviewReminders}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            Run Batch Now
          </button>
        </div>
      </div>

      {/* Paid Sponsored City Takeovers ($200/mo Exclusive Slots) */}
      <div className="bg-white rounded-3xl border border-amber-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-amber-700 mb-1">
              <Crown className="w-4 h-4" /> Sponsored City Takeovers ($200/mo Exclusive Slots)
            </div>
            <h3 className="font-display font-extrabold text-lg text-slate-900">
              Active City Sponsors ({sponsorships.filter((s) => s.status === 'active').length}) • $
              {sponsorships
                .filter((s) => s.status === 'active')
                .reduce((acc, s) => acc + Number(s.monthly_price_usd || 0), 0)
                .toLocaleString()}
              /mo MRR
            </h3>
          </div>
        </div>

        {sponsorships.length === 0 ? (
          <p className="text-xs text-slate-500">
            No pros have claimed an exclusive $200/mo City Takeover slot yet. Pros can claim 1
            exclusive trade+city spotlight directly from their Pro Dashboard → Credits & Growth tab.
          </p>
        ) : (
          <div className="space-y-2.5">
            {sponsorships.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-amber-50/50 border border-amber-200/70"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        s.status === 'active'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {s.status}
                    </span>
                    <span className="text-xs font-bold text-slate-900">
                      {s.service_name} — {s.city}
                    </span>
                    <span className="text-xs font-extrabold text-emerald-700">
                      ${s.monthly_price_usd}/mo
                    </span>
                    <span className="text-xs text-slate-500">• {s.clicks} clicks</span>
                  </div>
                  <div className="text-xs text-slate-700 mt-1">
                    <strong>{s.pro_business_name}</strong> ({s.pro_email}): &ldquo;{s.headline}&rdquo;
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleSponsor(s.id)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    {s.status === 'active' ? 'Pause' : 'Resume'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSponsor(s.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Printable QR Code Local Deals Flyer Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-24 h-24 rounded-2xl border-2 border-slate-900 p-1.5 bg-white shrink-0 flex items-center justify-center">
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
                `${window.location.origin}/deals`
              )}`}
              alt="ContiList Local Deals QR Code"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-emerald-700 mb-1">
              <QrCode className="w-4 h-4" /> Offline Flyer & Lobby Deal Card
            </div>
            <h3 className="font-display font-extrabold text-lg text-slate-900">
              Scan for 30% Off Local Auto, Home & Cleaning Deals
            </h3>
            <p className="text-xs text-slate-600 mt-0.5 max-w-md">
              Print and place in local coffee shops, gyms, and apartment lobbies — every scan opens{' '}
              <strong>ContiList Local Deals</strong> directly on their phone.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer shrink-0"
        >
          <Printer className="w-4 h-4" /> Print QR Flyer
        </button>
      </div>

      {/* Active & Saved Campaigns */}
      <div className="space-y-4">
        <h3 className="font-display text-lg font-extrabold text-slate-900">
          Contitiser Campaigns ({campaigns.length})
        </h3>

        {campaigns.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            No Contitiser campaigns yet. Generate your first automated campaign above!
          </div>
        ) : (
          campaigns.map((c) => {
            const googlePackText = [
              `Landing URL: ${c.google_ads?.landingUrl || ''}`,
              `Headlines: ${(c.google_ads?.headlines || []).join(' | ')}`,
              `Descriptions: ${(c.google_ads?.descriptions || []).join(' / ')}`,
              `Keywords: ${(c.google_ads?.keywords || []).join(', ')}`,
            ].join('\n');

            return (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          c.active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {c.active ? 'Live in Contitiser' : 'Paused'}
                      </span>
                      <span className="text-xs text-slate-500 inline-flex items-center gap-1 font-semibold">
                        <MousePointerClick className="w-3.5 h-3.5 text-blue-600" /> {c.clicks} clicks
                      </span>
                    </div>
                    <h4 className="font-display font-bold text-lg text-slate-900 mt-1">
                      {c.headline}
                    </h4>
                    <p className="text-xs text-slate-600 mt-0.5">{c.ad_copy}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggle(c.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      {c.active ? (
                        <>
                          <PauseCircle className="w-3.5 h-3.5" /> Pause
                        </>
                      ) : (
                        <>
                          <PlayCircle className="w-3.5 h-3.5" /> Activate
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      className="p-2 rounded-xl border border-red-200 hover:bg-red-50 text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Ready-to-Paste Ad Kits */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between font-bold text-slate-800">
                      <span>Google Search Ads Kit</span>
                      <button
                        type="button"
                        onClick={() => copyText(`g-${c.id}`, googlePackText)}
                        className="inline-flex items-center gap-1 text-blue-600 cursor-pointer"
                      >
                        {copiedKey === `g-${c.id}` ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}{' '}
                        Copy
                      </button>
                    </div>
                    <div className="text-[11px] text-slate-600 whitespace-pre-line">
                      {googlePackText}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between font-bold text-slate-800">
                      <span>Facebook / Nextdoor Post</span>
                      <button
                        type="button"
                        onClick={() => copyText(`s-${c.id}`, c.social_copy)}
                        className="inline-flex items-center gap-1 text-blue-600 cursor-pointer"
                      >
                        {copiedKey === `s-${c.id}` ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}{' '}
                        Copy
                      </button>
                    </div>
                    <div className="text-[11px] text-slate-600 whitespace-pre-line">
                      {c.social_copy}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between font-bold text-slate-800">
                      <span>Google Maps Pro Outreach SMS</span>
                      <button
                        type="button"
                        onClick={() => copyText(`o-${c.id}`, c.outreach_script)}
                        className="inline-flex items-center gap-1 text-blue-600 cursor-pointer"
                      >
                        {copiedKey === `o-${c.id}` ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}{' '}
                        Copy
                      </button>
                    </div>
                    <div className="text-[11px] text-slate-600 whitespace-pre-line">
                      {c.outreach_script}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
