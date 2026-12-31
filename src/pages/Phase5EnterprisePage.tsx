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
  Download,
  Send,
  Zap,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { ServiceItem } from '../types';

const MODULES = [
  { key: 'pro_os_saas', label: 'Pro OS SaaS', price: '$199/mo', icon: Cpu },
  { key: 'contilist_pay', label: 'ContiList Pay', price: '1.2% Spread', icon: CreditCard },
  { key: 'oem_install_api', label: 'Retail/OEM API', price: 'White-Label', icon: Code2 },
  { key: 'sponsored_auctions', label: 'CPC Auctions', price: '50 Metros', icon: Gavel },
  { key: 'enterprise_slas', label: 'Enterprise SLAs', price: 'Multi-Site', icon: Building },
  { key: 'home_auto_warranty', label: 'Warranty Plans', price: '$59/mo', icon: ShieldCheck },
  { key: 'pro_working_capital', label: 'Working Capital', price: '$5K–$100K', icon: Landmark },
] as const;

type ModKey = (typeof MODULES)[number]['key'];

export function Phase5EnterprisePage() {
  const { user } = useAuth();
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [activeMod, setActiveMod] = useState<ModKey>('pro_os_saas');
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Module 1: Pro OS
  const [jobs, setJobs] = useState<any[]>([]);
  const [jobCust, setJobCust] = useState('');
  const [jobAddr, setJobAddr] = useState('');
  const [jobSvc, setJobSvc] = useState('Furnace Repair');
  const [jobTech, setJobTech] = useState('Lead Tech');
  const [jobDate, setJobDate] = useState('Tomorrow 9:00 AM');
  const [jobAmt, setJobAmt] = useState('450');

  // Module 2: ContiList Pay
  const [txns, setTxns] = useState<any[]>([]);
  const [payCust, setPayCust] = useState('');
  const [payDesc, setPayDesc] = useState('');
  const [payGross, setPayGross] = useState('850');
  const [payInstant, setPayInstant] = useState(true);

  // Module 3: OEM API
  const [oemKeys, setOemKeys] = useState<any[]>([]);
  const [oemBrand, setOemBrand] = useState('');
  const [testCity, setTestCity] = useState('Toronto, ON');

  // Module 4: Auctions
  const [auctions, setAuctions] = useState<any[]>([]);
  const [bidSvc, setBidSvc] = useState('plumbing');
  const [bidCity, setBidCity] = useState('Edmonton, AB');
  const [bidCpc, setBidCpc] = useState('12');
  const [bidDaily, setBidDaily] = useState('120');

  // Module 5: Enterprise SLAs
  const [slas, setSlas] = useState<any[]>([]);
  const [slaBrand, setSlaBrand] = useState('');
  const [slaLocs, setSlaLocs] = useState('35');
  const [slaTrades, setSlaTrades] = useState('HVAC, Plumbing, Electrical, Snow Removal');
  const [slaTier, setSlaTier] = useState('4-Hour Response');

  // Module 6: Warranty Plans
  const [warrantyPlan, setWarrantyPlan] = useState<any>(null);
  const [warrantyClaims, setWarrantyClaims] = useState<any[]>([]);
  const [claimSys, setClaimSys] = useState('Furnace / Heating');
  const [claimIssue, setClaimIssue] = useState('');
  const [claimLoc, setClaimLoc] = useState('');

  // Module 7: Working Capital
  const [capitalOffer, setCapitalOffer] = useState<{ eligible: boolean; maxOfferUsd: number; applications: any[] } | null>(null);
  const [capAmt, setCapAmt] = useState('15000');
  const [capPurpose, setCapPurpose] = useState('Service Van & Diagnostic Equipment');

  useEffect(() => {
    api<{ flags: Record<string, boolean> }>('/api/features')
      .then((res) => setFlags(res.flags || {}))
      .catch(() => {});
    api<ServiceItem[]>('/api/services').then(setServices).catch(() => {});
  }, []);

  const isEnabled = Boolean(flags[activeMod]);

  const loadModuleData = () => {
    if (!isEnabled) return;
    if (activeMod === 'pro_os_saas' && user) {
      api<any[]>('/api/phase5/pro-os/jobs').then(setJobs).catch(() => {});
    } else if (activeMod === 'contilist_pay' && user) {
      api<any[]>('/api/phase5/pay/txns').then(setTxns).catch(() => {});
    } else if (activeMod === 'oem_install_api' && user) {
      api<any[]>('/api/phase5/oem/keys').then(setOemKeys).catch(() => {});
    } else if (activeMod === 'sponsored_auctions') {
      api<any[]>('/api/phase5/auctions').then(setAuctions).catch(() => {});
    } else if (activeMod === 'enterprise_slas' && user) {
      api<any[]>('/api/phase5/enterprise-slas').then(setSlas).catch(() => {});
    } else if (activeMod === 'home_auto_warranty' && user) {
      api<{ plan: any; claims: any[] }>('/api/phase5/warranty/me')
        .then((r) => {
          setWarrantyPlan(r.plan);
          setWarrantyClaims(r.claims || []);
        })
        .catch(() => {});
    } else if (activeMod === 'pro_working_capital' && user) {
      api<{ eligible: boolean; maxOfferUsd: number; applications: any[] }>('/api/phase5/capital/offer')
        .then(setCapitalOffer)
        .catch(() => {});
    }
  };

  useEffect(() => {
    setMsg('');
    setErr('');
    loadModuleData();
  }, [activeMod, isEnabled, user]);

  const exportQuickBooksCsv = () => {
    const header = 'JobID,Customer,Service,Tech,Scheduled,Status,AmountUSD\n';
    const rows = jobs
      .map((j) => `${j.id},"${j.customer_name}","${j.service_name}","${j.assigned_tech}","${j.scheduled_for}",${j.status},${j.amount_usd}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'contilist-pro-os-quickbooks.csv';
    a.click();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="bg-slate-950 text-white rounded-3xl p-7 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold uppercase mb-2">
            ContiList Business &amp; Pro Suite
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold">
            ContiList Pro OS, Payments &amp; Enterprise Solutions
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Built for verified contractors, service fleets, retail partners, and enterprise property groups.
          </p>
        </div>
        {user?.role === 'admin' && (
          <Link
            to="/admin"
            className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shrink-0"
          >
            Manage Modules
          </Link>
        )}
      </div>

      {/* Module Switcher Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {MODULES.map((m) => {
          const Icon = m.icon;
          const active = activeMod === m.key;
          const on = Boolean(flags[m.key]);
          return (
            <button
              key={m.key}
              type="button"
              onClick={() => setActiveMod(m.key)}
              className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                  : 'bg-white border-slate-200 hover:border-blue-400 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <Icon className={`w-4 h-4 ${active ? 'text-amber-400' : 'text-blue-600'}`} />
                <span
                  className={`w-2 h-2 rounded-full ${on ? 'bg-emerald-500' : 'bg-slate-300'}`}
                  title={on ? 'Active' : 'Inactive'}
                />
              </div>
              <div className="text-xs font-bold leading-tight">{m.label}</div>
              <div className={`text-[10px] mt-0.5 ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                {on ? m.price : 'Inactive'}
              </div>
            </button>
          );
        })}
      </div>

      {msg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {msg}
        </div>
      )}
      {err && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
          {err}
        </div>
      )}

      {/* Module Workspace */}
      {!user || (user.role !== 'pro' && user.role !== 'admin') ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-extrabold text-slate-900">
            Verified Pro Account Required
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
            ContiList Pro OS, Payments, Sponsored Auctions, and Working Capital are exclusively
            available to signed-in ContiList professionals.
          </p>
          <div className="flex items-center justify-center gap-3 pt-1">
            <Link to="/login" className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold">
              Pro Sign In
            </Link>
            <Link to="/signup?role=pro" className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">
              Join as a Pro
            </Link>
          </div>
        </div>
      ) : !isEnabled ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-extrabold text-slate-900">
            Coming Soon in Your Region
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
            <strong>{MODULES.find((m) => m.key === activeMod)?.label}</strong> is not yet active in
            your region. Check back soon!
          </p>
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className="inline-flex px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
            >
              Activate in Admin Portal
            </Link>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
          {/* 1. PRO OS SAAS */}
          {activeMod === 'pro_os_saas' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-extrabold text-slate-900">
                    ContiList Pro OS — Crew Dispatch, GPS ETA & QuickBooks Export
                  </h2>
                  <p className="text-xs text-slate-500">
                    Schedule jobs, update live technician ETA status, and export QuickBooks/Xero CSV.
                  </p>
                </div>
                {jobs.length > 0 && (
                  <button
                    type="button"
                    onClick={exportQuickBooksCsv}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Export QuickBooks CSV
                  </button>
                )}
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setErr('');
                  try {
                    await api('/api/phase5/pro-os/jobs', {
                      method: 'POST',
                      body: JSON.stringify({
                        customer_name: jobCust,
                        address: jobAddr,
                        service_name: jobSvc,
                        assigned_tech: jobTech,
                        scheduled_for: jobDate,
                        amount_usd: Number(jobAmt),
                      }),
                    });
                    setJobCust('');
                    setJobAddr('');
                    setMsg('Field job scheduled in ContiList Pro OS!');
                    loadModuleData();
                  } catch (e2) {
                    setErr(e2 instanceof Error ? e2.message : 'Failed to schedule job.');
                  }
                }}
                className="grid grid-cols-1 sm:grid-cols-3 gap-3"
              >
                <input required value={jobCust} onChange={(e) => setJobCust(e.target.value)} placeholder="Customer Name *" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <input required value={jobAddr} onChange={(e) => setJobAddr(e.target.value)} placeholder="Job Site Address *" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <input required value={jobSvc} onChange={(e) => setJobSvc(e.target.value)} placeholder="Service *" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <input value={jobTech} onChange={(e) => setJobTech(e.target.value)} placeholder="Assigned Tech" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <input required value={jobDate} onChange={(e) => setJobDate(e.target.value)} placeholder="Date & Time *" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <div className="flex gap-2">
                  <input type="number" value={jobAmt} onChange={(e) => setJobAmt(e.target.value)} placeholder="$ Amount" className="w-28 px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                  <button type="submit" className="flex-1 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer">Schedule Job</button>
                </div>
              </form>

              <div className="space-y-2">
                {jobs.map((j) => (
                  <div key={j.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <strong>{j.customer_name}</strong> — {j.service_name} (${j.amount_usd}) • Tech: {j.assigned_tech}
                      <div className="text-slate-500">{j.address} • {j.scheduled_for} {j.status === 'en_route' ? `• GPS ETA: ${j.eta_minutes} mins` : ''}</div>
                    </div>
                    <select
                      value={j.status}
                      onChange={async (e) => {
                        await api(`/api/phase5/pro-os/jobs/${j.id}/status`, {
                          method: 'PATCH',
                          body: JSON.stringify({ status: e.target.value, eta_minutes: 8 }),
                        });
                        loadModuleData();
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-bold"
                    >
                      <option value="scheduled">Scheduled</option>
                      <option value="en_route">En Route (GPS ETA 8m)</option>
                      <option value="on_site">On Site</option>
                      <option value="completed">Completed ✓</option>
                    </select>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* 2. CONTILIST PAY */}
          {activeMod === 'contilist_pay' && (
            <>
              <div>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  ContiList Pay — Tap-to-Pay & Instant Bank Payouts
                </h2>
                <p className="text-xs text-slate-500">
                  Process online & offline customer cards (1.2% net spread + optional 1.5% instant payout).
                </p>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setErr('');
                  try {
                    const r = await api<any>('/api/phase5/pay/charge', {
                      method: 'POST',
                      body: JSON.stringify({
                        customer_name: payCust,
                        description: payDesc,
                        gross_amount_usd: Number(payGross),
                        instant_payout: payInstant,
                      }),
                    });
                    setPayCust('');
                    setPayDesc('');
                    setMsg(`Payment captured (${r.txn_ref}): Net pro payout $${r.net_payout_usd.toFixed(2)}`);
                    loadModuleData();
                  } catch (e2) {
                    setErr(e2 instanceof Error ? e2.message : 'Charge failed.');
                  }
                }}
                className="grid grid-cols-1 sm:grid-cols-4 gap-3"
              >
                <input required value={payCust} onChange={(e) => setPayCust(e.target.value)} placeholder="Customer Name *" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <input required value={payDesc} onChange={(e) => setPayDesc(e.target.value)} placeholder="Job Description *" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <input required type="number" min={10} value={payGross} onChange={(e) => setPayGross(e.target.value)} placeholder="Amount USD *" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <button type="submit" className="py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer">Capture Tap-to-Pay</button>
              </form>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={payInstant} onChange={(e) => setPayInstant(e.target.checked)} />
                <Zap className="w-3.5 h-3.5 text-amber-500" /> Instant Payout to Bank (+1.5% fee)
              </label>
              <div className="space-y-2">
                {txns.map((t) => (
                  <div key={t.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap justify-between gap-2 text-xs">
                    <div>
                      <span className="font-mono font-bold text-blue-700 mr-2">{t.txn_ref}</span>
                      <strong>{t.customer_name}</strong> — {t.description}
                    </div>
                    <div className="font-bold text-emerald-700">
                      Gross ${Number(t.gross_amount_usd).toFixed(2)} → Net Payout ${Number(t.net_payout_usd).toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* 3. RETAIL & OEM INSTALL API */}
          {activeMod === 'oem_install_api' && (
            <>
              <div>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  National Retail & OEM Installation Dispatch API
                </h2>
                <p className="text-xs text-slate-500">
                  Generate a partner API key and dispatch white-label checkout installations via{' '}
                  <code>POST /api/v1/oem/dispatch</code>.
                </p>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await api('/api/phase5/oem/keys', {
                    method: 'POST',
                    body: JSON.stringify({ brand_name: oemBrand }),
                  });
                  setOemBrand('');
                  setMsg('New OEM API key generated!');
                  loadModuleData();
                }}
                className="flex flex-wrap gap-3"
              >
                <input required value={oemBrand} onChange={(e) => setOemBrand(e.target.value)} placeholder="Retailer / OEM Brand Name (e.g. ChargePoint Canada)" className="flex-1 min-w-60 px-3.5 py-2 rounded-xl border border-slate-200 text-xs" />
                <button type="submit" className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer">Generate API Key</button>
              </form>
              <div className="space-y-3">
                {oemKeys.map((k) => (
                  <div key={k.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <strong className="text-slate-900">{k.brand_name}</strong> •{' '}
                        <span className="font-mono text-blue-700">{k.api_key}</span>
                      </div>
                      <span className="font-bold text-emerald-700">{k.dispatches_count} installs dispatched</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input value={testCity} onChange={(e) => setTestCity(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs" />
                      <button
                        type="button"
                        onClick={async () => {
                          const r = await api<any>('/api/v1/oem/dispatch', {
                            method: 'POST',
                            body: JSON.stringify({
                              api_key: k.api_key,
                              product_name: 'Level-2 Home EV Charger',
                              service_slug: 'electrical-services',
                              location: testCity,
                            }),
                          });
                          setMsg(`Test OEM Install Dispatched! Lead #${r.dispatchId} live for ${testCity} pros.`);
                          loadModuleData();
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white font-bold cursor-pointer"
                      >
                        <Send className="w-3 h-3" /> Send Test Checkout Dispatch
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* 4. SPONSORED SEARCH AUCTIONS */}
          {activeMod === 'sponsored_auctions' && (
            <>
              <div>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  Sponsored Search Bidding Auctions (50 North American Metros)
                </h2>
                <p className="text-xs text-slate-500">
                  Highest CPC bid wins the #1 sponsored position for that trade & city.
                </p>
              </div>
              {user?.role === 'pro' && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setErr('');
                    try {
                      await api('/api/phase5/auctions/bid', {
                        method: 'POST',
                        body: JSON.stringify({
                          service_slug: bidSvc,
                          city: bidCity,
                          cpc_bid_usd: Number(bidCpc),
                          daily_budget_usd: Number(bidDaily),
                        }),
                      });
                      setMsg(`Live CPC bid ($${bidCpc}/click) placed for ${bidCity}!`);
                      loadModuleData();
                    } catch (e2) {
                      setErr(e2 instanceof Error ? e2.message : 'Bid failed.');
                    }
                  }}
                  className="grid grid-cols-1 sm:grid-cols-5 gap-2.5"
                >
                  <select value={bidSvc} onChange={(e) => setBidSvc(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs">
                    {services.map((s) => (
                      <option key={s.slug} value={s.slug}>{s.name}</option>
                    ))}
                  </select>
                  <input required value={bidCity} onChange={(e) => setBidCity(e.target.value)} placeholder="City" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                  <input required type="number" min={1} max={100} value={bidCpc} onChange={(e) => setBidCpc(e.target.value)} placeholder="CPC Bid ($)" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                  <input required type="number" min={10} value={bidDaily} onChange={(e) => setBidDaily(e.target.value)} placeholder="Daily Cap ($)" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                  <button type="submit" className="py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold cursor-pointer">Place CPC Bid</button>
                </form>
              )}
              <div className="space-y-2">
                {auctions.map((a, idx) => (
                  <div key={a.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap justify-between gap-2 text-xs">
                    <div>
                      <span className="font-extrabold text-amber-700 mr-2">#{idx + 1}</span>
                      <strong>{a.business_name}</strong> — {a.service_name} in {a.city}
                    </div>
                    <div className="font-bold text-slate-900">
                      ${Number(a.cpc_bid_usd).toFixed(2)}/click • Daily Cap: ${a.daily_budget_usd}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* 5. NATIONAL ENTERPRISE SLAs */}
          {activeMod === 'enterprise_slas' && (
            <>
              <div>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  National Enterprise & Franchise SLAs (5–1,000+ Locations)
                </h2>
                <p className="text-xs text-slate-500">
                  Unified multi-region maintenance contracts for REITs, hotels, QSR chains, and fleets.
                </p>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await api('/api/phase5/enterprise-slas', {
                    method: 'POST',
                    body: JSON.stringify({
                      brand_name: slaBrand,
                      locations_count: Number(slaLocs),
                      trades_summary: slaTrades,
                      sla_tier: slaTier,
                    }),
                  });
                  setSlaBrand('');
                  setMsg('National Enterprise SLA Contract created!');
                  loadModuleData();
                }}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                <input required value={slaBrand} onChange={(e) => setSlaBrand(e.target.value)} placeholder="REIT / Franchise / Hotel Group Name *" className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs" />
                <input required type="number" min={5} value={slaLocs} onChange={(e) => setSlaLocs(e.target.value)} placeholder="Number of Locations *" className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs" />
                <input required value={slaTrades} onChange={(e) => setSlaTrades(e.target.value)} placeholder="Covered Trades *" className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs" />
                <select value={slaTier} onChange={(e) => setSlaTier(e.target.value)} className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs">
                  <option>2-Hour Emergency SLA</option>
                  <option>4-Hour Response</option>
                  <option>24-Hour Priority SLA</option>
                </select>
                <button type="submit" className="sm:col-span-2 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer">Activate Multi-Region SLA</button>
              </form>
              <div className="space-y-2">
                {slas.map((s) => (
                  <div key={s.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap justify-between gap-2 text-xs">
                    <div><strong>{s.brand_name}</strong> ({s.locations_count} sites) • {s.trades_summary}</div>
                    <div className="font-bold text-emerald-700">${Number(s.monthly_fee_usd).toLocaleString()}/mo • {s.sla_tier}</div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* 6. HOME & AUTO WARRANTY PLANS */}
          {activeMod === 'home_auto_warranty' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-extrabold text-slate-900">
                    ContiList Home & Auto Warranty Protection Plan ($59/mo)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Covers furnace, AC, plumbing, electrical, and auto powertrain claims fulfilled by vetted local pros.
                  </p>
                </div>
                {!warrantyPlan ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await api('/api/phase5/warranty/activate', { method: 'POST' });
                      setMsg('Home & Auto Warranty Protection ($59/mo) activated!');
                      loadModuleData();
                    }}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer"
                  >
                    Activate $59/mo Protection
                  </button>
                ) : (
                  <span className="px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                    ✓ Active Warranty Plan ($59/mo)
                  </span>
                )}
              </div>

              {warrantyPlan && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await api('/api/phase5/warranty/claims', {
                      method: 'POST',
                      body: JSON.stringify({
                        system_type: claimSys,
                        issue_summary: claimIssue,
                        location: claimLoc,
                      }),
                    });
                    setClaimIssue('');
                    setMsg('Warranty claim filed & dispatched to a vetted ContiList pro!');
                    loadModuleData();
                  }}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-2.5"
                >
                  <select value={claimSys} onChange={(e) => setClaimSys(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs">
                    <option>Furnace / Heating</option>
                    <option>Air Conditioning</option>
                    <option>Plumbing / Water Heater</option>
                    <option>Electrical Panel</option>
                    <option>Auto Powertrain / Brakes</option>
                  </select>
                  <input required value={claimIssue} onChange={(e) => setClaimIssue(e.target.value)} placeholder="Describe issue *" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                  <input required value={claimLoc} onChange={(e) => setClaimLoc(e.target.value)} placeholder="City / Address *" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                  <button type="submit" className="py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer">File Warranty Claim</button>
                </form>
              )}

              <div className="space-y-2">
                {warrantyClaims.map((c) => (
                  <div key={c.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap justify-between gap-2 text-xs">
                    <div>
                      <span className="font-mono font-bold text-blue-700 mr-2">{c.claim_ref}</span>
                      <strong>{c.system_type}</strong> — {c.issue_summary} ({c.location})
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold uppercase">{c.status}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* 7. PRO WORKING CAPITAL */}
          {activeMod === 'pro_working_capital' && (
            <>
              <div>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  Pro Working Capital & Van/Tool Financing ($5K – $100K)
                </h2>
                <p className="text-xs text-slate-500">
                  Pre-qualified funding offers powered by your live ContiList job & payment volume (4% origination fee).
                </p>
              </div>
              {capitalOffer && (
                <div className="p-5 rounded-2xl bg-emerald-950 text-white flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-emerald-300 font-bold uppercase">Instant Pre-Qualified Offer</div>
                    <div className="font-display text-3xl font-extrabold text-emerald-400">
                      Up to ${capitalOffer.maxOfferUsd.toLocaleString()}
                    </div>
                  </div>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await api('/api/phase5/capital/apply', {
                        method: 'POST',
                        body: JSON.stringify({
                          requested_amount_usd: Number(capAmt),
                          purpose: capPurpose,
                        }),
                      });
                      setMsg(`Working Capital application for $${Number(capAmt).toLocaleString()} submitted!`);
                      loadModuleData();
                    }}
                    className="flex flex-wrap gap-2"
                  >
                    <input type="number" min={1000} max={capitalOffer.maxOfferUsd} value={capAmt} onChange={(e) => setCapAmt(e.target.value)} className="w-28 px-3 py-2 rounded-xl bg-white text-slate-900 text-xs font-bold" />
                    <input value={capPurpose} onChange={(e) => setCapPurpose(e.target.value)} className="w-56 px-3 py-2 rounded-xl bg-white text-slate-900 text-xs" />
                    <button type="submit" className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer">Apply Now</button>
                  </form>
                </div>
              )}
              <div className="space-y-2">
                {(capitalOffer?.applications || []).map((a: any) => (
                  <div key={a.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap justify-between gap-2 text-xs">
                    <div>
                      <strong>${Number(a.requested_amount_usd).toLocaleString()}</strong> — {a.purpose} (4% fee: ${Number(a.origination_fee_usd).toFixed(2)})
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold uppercase">{a.status}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
