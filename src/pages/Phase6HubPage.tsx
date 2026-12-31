import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Globe,
  Users,
  FileCheck2,
  Download,
  Search,
  CheckCircle2,
  Lock,
  Plus,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

type P6Tab = 'intl_expansion' | 'contractor_payroll' | 'homefax_reports';

export function Phase6HubPage({ initialTab = 'intl_expansion' }: { initialTab?: P6Tab }) {
  const { user } = useAuth();
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [tab, setTab] = useState<P6Tab>(initialTab);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // 1. International Expansion
  const [intlData, setIntlData] = useState<{ currencies: any[]; cities: any[]; launches: any[] } | null>(null);
  const [launchCity, setLaunchCity] = useState('London, UK');
  const [partnerOrg, setPartnerOrg] = useState('');

  // 2. Contractor Payroll & T4A/1099
  const [payroll, setPayroll] = useState<{ crew: any[]; runs: any[]; monthlyPlatformFeeUsd: number } | null>(null);
  const [workerName, setWorkerName] = useState('');
  const [workerEmail, setWorkerEmail] = useState('');
  const [workerType, setWorkerType] = useState<'subcontractor' | 'employee'>('subcontractor');
  const [taxForm, setTaxForm] = useState<'T4A' | '1099-NEC' | 'T4' | 'W-2'>('T4A');
  const [hourlyRate, setHourlyRate] = useState('42');
  const [runHours, setRunHours] = useState('40');
  const [runLabel, setRunLabel] = useState('Bi-Weekly Payrun');

  // 3. HomeFax / AutoFax
  const [assetType, setAssetType] = useState<'home' | 'vehicle'>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [records, setRecords] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [recAsset, setRecAsset] = useState('');
  const [recService, setRecService] = useState('Furnace Replacement');
  const [recSummary, setRecSummary] = useState('');
  const [recCost, setRecCost] = useState('4200');
  const [recDate, setRecDate] = useState(new Date().toISOString().slice(0, 10));

  useEffect(() => {
    api<{ flags: Record<string, boolean> }>('/api/features')
      .then((res) => setFlags(res.flags || {}))
      .catch(() => {});
  }, []);

  const enabled = Boolean(flags[tab]);

  const loadTab = () => {
    if (!enabled) return;
    if (tab === 'intl_expansion') {
      api<{ currencies: any[]; cities: any[]; launches: any[] }>('/api/phase6/intl/markets')
        .then(setIntlData)
        .catch(() => {});
    } else if (tab === 'contractor_payroll' && user) {
      api<{ crew: any[]; runs: any[]; monthlyPlatformFeeUsd: number }>('/api/phase6/payroll/me')
        .then(setPayroll)
        .catch(() => {});
    } else if (tab === 'homefax_reports' && user) {
      api<any[]>('/api/phase6/homefax/orders').then(setOrders).catch(() => {});
    }
  };

  useEffect(() => {
    setMsg('');
    setErr('');
    loadTab();
  }, [tab, enabled, user]);

  const exportTaxFormsCsv = () => {
    const crew = payroll?.crew || [];
    const header = 'WorkerName,Email,Type,TaxForm,HourlyRateUSD,YTD_Paid_USD\n';
    const rows = crew
      .map((c) => `"${c.full_name}","${c.email}",${c.worker_type},${c.tax_form},${c.hourly_rate_usd},${c.ytd_paid_usd}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'contilist-cra-t4a-irs-1099-summary.csv';
    a.click();
  };

  const isHomeFaxOnly = initialTab === 'homefax_reports';
  const isProOrAdmin = user?.role === 'pro' || user?.role === 'admin';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white rounded-3xl p-7 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold uppercase mb-2">
            {isHomeFaxOnly ? 'ContiList HomeFax & AutoFax' : 'ContiList Pro Tools & Global Partners'}
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold">
            {isHomeFaxOnly
              ? 'Verified Home & Vehicle Service History Reports'
              : 'Contractor Payroll & International Partner Hub'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            {isHomeFaxOnly
              ? 'Look up verified ContiList maintenance, HVAC, roofing, and auto repair records before you buy or sell.'
              : 'Built exclusively for verified ContiList contractors and regional launch partners.'}
          </p>
        </div>
      </div>

      {/* Tab Switcher — only shown on Pro/Partner hub (never exposes contractor tools on /homefax) */}
      {!isHomeFaxOnly && isProOrAdmin && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { key: 'contractor_payroll' as P6Tab, label: 'Contractor Payroll & T4A/1099', sub: '$49/mo + $8/tech', icon: Users },
            { key: 'intl_expansion' as P6Tab, label: 'International Partners (UK, AU & EU)', sub: 'GBP · AUD · EUR · VAT/GST', icon: Globe },
            { key: 'homefax_reports' as P6Tab, label: 'HomeFax & AutoFax Ledger', sub: 'Log Verified Pro Repairs', icon: FileCheck2 },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            const on = Boolean(flags[t.key]);
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                    : 'bg-white border-slate-200 hover:border-blue-400 text-slate-800'
                }`}
              >
                <Icon className={`w-5 h-5 shrink-0 ${active ? 'text-amber-400' : 'text-blue-600'}`} />
                <div>
                  <div className="text-xs font-extrabold">{t.label}</div>
                  <div className={`text-[11px] ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                    {on ? t.sub : 'Coming Soon'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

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

      {!isHomeFaxOnly && !isProOrAdmin ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3">
          <Lock className="w-8 h-8 text-blue-600 mx-auto" />
          <h2 className="font-display text-xl font-bold text-slate-900">
            Contractor / Pro Account Required
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
            Trade Payroll, CRA T4A / IRS 1099 automation, and International Partner tools are only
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
      ) : !enabled ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3">
          <Lock className="w-8 h-8 text-slate-400 mx-auto" />
          <h2 className="font-display text-xl font-bold text-slate-900">Coming Soon in Your Region</h2>
          <p className="text-xs text-slate-600">
            This feature is currently being rolled out. Check back soon!
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
          {/* 1. INTERNATIONAL EXPANSION */}
          {tab === 'intl_expansion' && (
            <>
              <div>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  International Markets (UK, Australia & European Union)
                </h2>
                <p className="text-xs text-slate-500">
                  Localized currencies, VAT/GST compliance, and regional City Partner territories.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {(intlData?.currencies || []).map((c) => (
                  <div key={c.code} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                    <div className="font-extrabold text-slate-900">{c.symbol} {c.code}</div>
                    <div className="text-slate-600 font-semibold">{c.region}</div>
                    <div className="text-[10px] text-blue-700 font-bold mt-0.5">{c.tax}</div>
                  </div>
                ))}
              </div>

              {user ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setErr('');
                    try {
                      await api('/api/phase6/intl/launch', {
                        method: 'POST',
                        body: JSON.stringify({ city: launchCity, partner_org: partnerOrg }),
                      });
                      setPartnerOrg('');
                      setMsg(`International ContiList territory launched in ${launchCity}!`);
                      loadTab();
                    } catch (e2) {
                      setErr(e2 instanceof Error ? e2.message : 'Launch failed.');
                    }
                  }}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-3"
                >
                  <select value={launchCity} onChange={(e) => setLaunchCity(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold">
                    {(intlData?.cities || []).map((c) => (
                      <option key={c.label} value={c.label}>
                        {c.label} ({c.currency} · {c.tax})
                      </option>
                    ))}
                  </select>
                  <input value={partnerOrg} onChange={(e) => setPartnerOrg(e.target.value)} placeholder="Regional Partner / Franchise Name (optional)" className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs" />
                  <button type="submit" className="py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer">
                    Launch International Metro
                  </button>
                </form>
              ) : (
                <Link to="/signup" className="inline-flex px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">
                  Sign In to Launch an International Metro
                </Link>
              )}

              {(intlData?.launches || []).length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase text-slate-500">Active International Metros</h3>
                  {intlData!.launches.map((l) => (
                    <div key={l.id} className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200 flex flex-wrap justify-between gap-2 text-xs">
                      <div>
                        <strong>{l.city}</strong> ({l.currency} • {l.tax_label})
                        {l.partner_org ? ` — Partner: ${l.partner_org}` : ''}
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold uppercase">{l.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* 2. CONTRACTOR PAYROLL & 1099/T4A */}
          {tab === 'contractor_payroll' && (
            !user || user.role !== 'pro' ? (
              <div className="text-center py-8 space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900">Pro Account Required for Trade Payroll</h2>
                <Link to="/signup?role=pro" className="inline-flex px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">
                  Sign In as a Pro
                </Link>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-extrabold text-slate-900">
                      Contractor Payroll, Crew Benefits & CRA T4A / IRS 1099-NEC Automation
                    </h2>
                    <p className="text-xs text-slate-500">
                      Simple pricing: <strong>$49/mo base + $8/tech</strong> • Current plan estimate:{' '}
                      <strong className="text-emerald-700">${payroll?.monthlyPlatformFeeUsd ?? 49}/mo</strong>
                    </p>
                  </div>
                  {(payroll?.crew?.length || 0) > 0 && (
                    <button
                      type="button"
                      onClick={exportTaxFormsCsv}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> Export T4A / 1099-NEC CSV
                    </button>
                  )}
                </div>

                {/* Add Crew Member */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setErr('');
                    try {
                      await api('/api/phase6/payroll/crew', {
                        method: 'POST',
                        body: JSON.stringify({
                          full_name: workerName,
                          email: workerEmail,
                          worker_type: workerType,
                          tax_form: taxForm,
                          hourly_rate_usd: Number(hourlyRate),
                        }),
                      });
                      setWorkerName('');
                      setWorkerEmail('');
                      setMsg('Technician / subcontractor added to payroll!');
                      loadTab();
                    } catch (e2) {
                      setErr(e2 instanceof Error ? e2.message : 'Could not add crew member.');
                    }
                  }}
                  className="grid grid-cols-1 sm:grid-cols-6 gap-2.5"
                >
                  <input required value={workerName} onChange={(e) => setWorkerName(e.target.value)} placeholder="Tech / Sub Name *" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                  <input value={workerEmail} onChange={(e) => setWorkerEmail(e.target.value)} placeholder="Email" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                  <select value={workerType} onChange={(e) => setWorkerType(e.target.value as any)} className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs">
                    <option value="subcontractor">Subcontractor</option>
                    <option value="employee">Employee</option>
                  </select>
                  <select value={taxForm} onChange={(e) => setTaxForm(e.target.value as any)} className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs">
                    <option value="T4A">CRA T4A (CA)</option>
                    <option value="1099-NEC">IRS 1099-NEC (US)</option>
                    <option value="T4">CRA T4 (CA)</option>
                    <option value="W-2">IRS W-2 (US)</option>
                  </select>
                  <input type="number" min={15} value={hourlyRate} onChange={(e) => setHourlyRate(e.target.value)} placeholder="$/hr" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                  <button type="submit" className="inline-flex items-center justify-center gap-1 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer">
                    <Plus className="w-3.5 h-3.5" /> Add Tech
                  </button>
                </form>

                {/* Run Instant Payrun */}
                {(payroll?.crew?.length || 0) > 0 && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const r = await api<any>('/api/phase6/payroll/run', {
                        method: 'POST',
                        body: JSON.stringify({ hours_per_worker: Number(runHours), period_label: runLabel }),
                      });
                      setMsg(`Instant Crew Payrun completed! Gross $${Number(r.gross_payroll_usd).toLocaleString()} across ${r.crew_count} tech(s).`);
                      loadTab();
                    }}
                    className="p-4 rounded-2xl bg-blue-50 border border-blue-200 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="text-xs font-bold text-blue-900">
                      Run Instant Crew Payrun ({payroll!.crew.length} tech(s))
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input value={runLabel} onChange={(e) => setRunLabel(e.target.value)} className="px-3 py-1.5 rounded-lg border border-blue-200 bg-white text-xs" />
                      <input type="number" min={1} max={200} value={runHours} onChange={(e) => setRunHours(e.target.value)} className="w-20 px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white text-xs" />
                      <span className="text-xs text-blue-800 font-semibold">hrs/tech</span>
                      <button type="submit" className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-extrabold cursor-pointer">
                        Run Payroll Now
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-2">
                  {(payroll?.crew || []).map((c) => (
                    <div key={c.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap justify-between gap-2 text-xs">
                      <div>
                        <strong>{c.full_name}</strong> ({c.worker_type} • <span className="text-blue-700 font-bold">{c.tax_form}</span>) — ${c.hourly_rate_usd}/hr
                      </div>
                      <div className="font-extrabold text-emerald-700">YTD Paid: ${Number(c.ytd_paid_usd).toLocaleString()}</div>
                    </div>
                  ))}
                </div>
              </>
            )
          )}

          {/* 3. HOMEFAX / AUTOFAX VERIFIED SERVICE HISTORY */}
          {tab === 'homefax_reports' && (
            <>
              <div>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  HomeFax & AutoFax — Verified Property & Vehicle Service History Ledger
                </h2>
                <p className="text-xs text-slate-500">
                  Look up verified ContiList maintenance records for homebuyers, realtors, insurers & used-car buyers ($29 Standard / $49 Lender-Certified).
                </p>
              </div>

              {/* Search Bar */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const r = await api<{ records: any[] }>(
                    `/api/phase6/homefax/search?type=${assetType}&q=${encodeURIComponent(searchQuery)}`
                  );
                  setRecords(r.records || []);
                  setMsg(`Found ${(r.records || []).length} verified service record(s) for "${searchQuery}".`);
                }}
                className="flex flex-wrap gap-2.5"
              >
                <select value={assetType} onChange={(e) => setAssetType(e.target.value as any)} className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold">
                  <option value="home">Home / Property Address</option>
                  <option value="vehicle">Vehicle VIN / Plate</option>
                </select>
                <input
                  required
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={assetType === 'home' ? 'Enter property address (e.g. 123 Maple St, Edmonton)' : 'Enter 17-digit VIN or Plate'}
                  className="flex-1 min-w-60 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs"
                />
                <button type="submit" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer">
                  <Search className="w-3.5 h-3.5" /> Lookup History
                </button>
                {user && searchQuery.trim() && (
                  <button
                    type="button"
                    onClick={async () => {
                      const ord = await api<any>('/api/phase6/homefax/orders', {
                        method: 'POST',
                        body: JSON.stringify({ asset_type: assetType, asset_identifier: searchQuery, tier: 'standard' }),
                      });
                      setMsg(`Official HomeFax Report issued (${ord.report_ref}) — $29!`);
                      loadTab();
                    }}
                    className="px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    Order Official Report ($29)
                  </button>
                )}
              </form>

              {records.length > 0 && (
                <div className="space-y-2">
                  {records.map((r) => (
                    <div key={r.id} className="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-200 flex flex-wrap justify-between gap-2 text-xs">
                      <div>
                        <span className="font-bold text-emerald-800 mr-2">{r.service_date}</span>
                        <strong>{r.service_name}</strong> — {r.summary}
                        <div className="text-slate-500 mt-0.5">Asset: {r.asset_identifier} • Verified By: {r.performed_by}</div>
                      </div>
                      <div className="font-bold text-slate-900">${Number(r.verified_cost_usd || 0).toLocaleString()}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Log a Verified Record */}
              {user && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await api('/api/phase6/homefax/records', {
                      method: 'POST',
                      body: JSON.stringify({
                        asset_type: assetType,
                        asset_identifier: recAsset,
                        service_name: recService,
                        summary: recSummary,
                        verified_cost_usd: Number(recCost),
                        service_date: recDate,
                      }),
                    });
                    setRecSummary('');
                    setMsg('Verified maintenance record added to ContiList HomeFax ledger!');
                  }}
                  className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
                >
                  <div className="text-xs font-extrabold text-slate-900 uppercase">
                    Log Verified Maintenance Record to Ledger
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input required value={recAsset} onChange={(e) => setRecAsset(e.target.value)} placeholder={assetType === 'home' ? 'Property Address *' : 'Vehicle VIN *'} className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs" />
                    <input required value={recService} onChange={(e) => setRecService(e.target.value)} placeholder="Service Performed *" className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs" />
                    <input type="date" value={recDate} onChange={(e) => setRecDate(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                    <input required value={recSummary} onChange={(e) => setRecSummary(e.target.value)} placeholder="Work & warranty summary *" className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs" />
                    <input type="number" value={recCost} onChange={(e) => setRecCost(e.target.value)} placeholder="Verified Cost $" className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs" />
                    <button type="submit" className="py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer">
                      Add Verified Record
                    </button>
                  </div>
                </form>
              )}

              {orders.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase text-slate-500">Your Purchased HomeFax / AutoFax Reports</div>
                  {orders.map((o) => (
                    <div key={o.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between text-xs">
                      <span><strong className="font-mono text-blue-700 mr-2">{o.report_ref}</strong>{o.asset_identifier} ({o.asset_type})</span>
                      <span className="font-bold text-emerald-700">${o.price_usd} Paid</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
