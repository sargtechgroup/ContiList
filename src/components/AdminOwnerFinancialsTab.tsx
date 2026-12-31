import { useEffect, useState } from 'react';
import {
  DollarSign,
  TrendingUp,
  Lock,
  Download,
  Calculator,
  Target,
  Sliders,
} from 'lucide-react';
import { api } from '../lib/api';

interface RevenueStream {
  key: string;
  name: string;
  revenueUsd: number;
  recurring: boolean;
}

interface OwnerFinancialsData {
  ownerEmail: string;
  grossRevenueUsd: number;
  partnerCommissionsOwedUsd: number;
  netRevenueUsd: number;
  activeMrrUsd: number;
  streams: RevenueStream[];
  kpis: {
    totalCustomers: number;
    totalPros: number;
    verifiedPros: number;
    paidTierPros: number;
    totalRequests: number;
    totalQuotes: number;
    voucherClaims: number;
    escrowVolumeUsd: number;
  };
}

interface ProjectionPreset {
  id: string;
  label: string;
  target: string;
  cities: number;
  prosPerCity: number;
  avgCreditsPerProMo: number;
  paidTierPct: number;
  avgTierPrice: number;
  cityTakeoversPerCity: number;
  instantBookPerCityMo: number;
  escrowVolumePerCityMo: number;
  careMembersPerCity: number;
  homefaxPerCityMo: number;
  proOsSaaSPct: number;
  howToGetThere: string[];
}

const PRESETS: ProjectionPreset[] = [
  {
    id: '1m',
    label: '$1M / Year',
    target: '1–2 Launch Cities',
    cities: 2,
    prosPerCity: 90,
    avgCreditsPerProMo: 240,
    paidTierPct: 35,
    avgTierPrice: 129,
    cityTakeoversPerCity: 12,
    instantBookPerCityMo: 45,
    escrowVolumePerCityMo: 65000,
    careMembersPerCity: 120,
    homefaxPerCityMo: 40,
    proOsSaaSPct: 5,
    howToGetThere: [
      'Launch City #1 (Edmonton) + City #2 (Calgary) with $30/day Google Search Ads on HVAC, Plumbing, Carpet Cleaning & Auto Detailing.',
      'Use /admin → Sales CRM to call/text 20 local Google Maps pros/day (5–45 reviews) offering 50 free credits.',
      'Onboard 15 local Property Managers + 10 Used-Car Lots to feed 300+ free repeat monthly leads.',
      'Convert 35% of active pros onto Priority ($79) or Growth ($199) tiers and sell 12 City Takeover slots ($200/mo) per city.',
    ],
  },
  {
    id: '5m',
    label: '$5M / Year',
    target: '10 North American Metros',
    cities: 10,
    prosPerCity: 85,
    avgCreditsPerProMo: 260,
    paidTierPct: 40,
    avgTierPrice: 159,
    cityTakeoversPerCity: 15,
    instantBookPerCityMo: 65,
    escrowVolumePerCityMo: 90000,
    careMembersPerCity: 200,
    homefaxPerCityMo: 60,
    proOsSaaSPct: 15,
    howToGetThere: [
      'Recruit 10 commission-only City Partners (25% rev-share via /city-partner) across Toronto, Vancouver, Ottawa, Austin, Dallas, Phoenix, Denver, Chicago.',
      'Index all 4,900+ SEO landing pages via /sitemap.xml + Cost Calculator lead magnets for free organic customer traffic.',
      'Push Instant Book ($99–$299 flat-rate jobs at 16% fee) via local Facebook/TikTok Reels & lobby QR Deal Cards.',
      'Upsell 15% of active pros onto ContiList Pro OS ($199/mo) + AI Receptionist ($119/mo) + Trade Payroll ($49/mo).',
    ],
  },
  {
    id: '20m',
    label: '$20M / Year',
    target: '35–50 CA & US Metros',
    cities: 40,
    prosPerCity: 95,
    avgCreditsPerProMo: 280,
    paidTierPct: 45,
    avgTierPrice: 179,
    cityTakeoversPerCity: 18,
    instantBookPerCityMo: 80,
    escrowVolumePerCityMo: 140000,
    careMembersPerCity: 260,
    homefaxPerCityMo: 85,
    proOsSaaSPct: 28,
    howToGetThere: [
      'Scale to 40+ North American metros (~3,800 active paying pros) powered by City Partners & Outbound BDR teams.',
      'Turn ON Phase 5 modules in /admin → Features: ContiList Pro OS ($199/mo), ContiList Pay (1.2% spread), CPC Auctions & Working Capital.',
      'Sign 10+ National Retail/OEM checkout install partnerships (EV chargers, smart thermostats, appliances, tires) via /api/v1/oem/dispatch.',
      'Close 30+ national REIT, hotel & delivery fleet Enterprise SLAs across Canada & USA.',
    ],
  },
  {
    id: '100m',
    label: '$100M+ / Year',
    target: 'Global (CA · US · UK · AU · EU)',
    cities: 120,
    prosPerCity: 140,
    avgCreditsPerProMo: 320,
    paidTierPct: 50,
    avgTierPrice: 199,
    cityTakeoversPerCity: 25,
    instantBookPerCityMo: 130,
    escrowVolumePerCityMo: 250000,
    careMembersPerCity: 450,
    homefaxPerCityMo: 150,
    proOsSaaSPct: 40,
    howToGetThere: [
      'Expand into UK, Australia & EU using localized GBP/AUD/EUR currencies & regional franchise partners.',
      'Launch ContiList Wholesale Supply Marketplace (6%–8% take rate on HVAC, plumbing & auto parts) + Branded Pro Fuel/Credit Cards.',
      'Scale HomeFax & AutoFax verified repair reports via mortgage lenders, real estate brokerages, and used-car marketplaces.',
      'At $100M+ ARR with 70%+ blended SaaS/Fintech gross margins, position for $600M–$1B+ strategic exit or IPO.',
    ],
  },
];

export function AdminOwnerFinancialsTab() {
  const [data, setData] = useState<OwnerFinancialsData | null>(null);
  const [error, setError] = useState('');

  // Interactive Math Simulator State (defaults to $1M/yr preset)
  const [selectedPreset, setSelectedPreset] = useState<string>('1m');
  const [cities, setCities] = useState(2);
  const [prosPerCity, setProsPerCity] = useState(90);
  const [avgCreditsPerProMo, setAvgCreditsPerProMo] = useState(240);
  const [paidTierPct, setPaidTierPct] = useState(35);
  const [avgTierPrice, setAvgTierPrice] = useState(129);
  const [cityTakeoversPerCity, setCityTakeoversPerCity] = useState(12);
  const [instantBookPerCityMo, setInstantBookPerCityMo] = useState(45);
  const [escrowVolumePerCityMo, setEscrowVolumePerCityMo] = useState(65000);
  const [careMembersPerCity, setCareMembersPerCity] = useState(120);
  const [homefaxPerCityMo, setHomefaxPerCityMo] = useState(40);
  const [proOsSaaSPct, setProOsSaaSPct] = useState(5);

  useEffect(() => {
    api<OwnerFinancialsData>('/api/admin/owner-financials')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Restricted to Main Owner Admin.'));
  }, []);

  const applyPreset = (p: ProjectionPreset) => {
    setSelectedPreset(p.id);
    setCities(p.cities);
    setProsPerCity(p.prosPerCity);
    setAvgCreditsPerProMo(p.avgCreditsPerProMo);
    setPaidTierPct(p.paidTierPct);
    setAvgTierPrice(p.avgTierPrice);
    setCityTakeoversPerCity(p.cityTakeoversPerCity);
    setInstantBookPerCityMo(p.instantBookPerCityMo);
    setEscrowVolumePerCityMo(p.escrowVolumePerCityMo);
    setCareMembersPerCity(p.careMembersPerCity);
    setHomefaxPerCityMo(p.homefaxPerCityMo);
    setProOsSaaSPct(p.proOsSaaSPct);
  };

  // --- EXACT UNIT ECONOMICS MATH ---
  const totalPros = cities * prosPerCity;
  const creditsMo = totalPros * avgCreditsPerProMo;
  const membershipsMo = Math.round(totalPros * (paidTierPct / 100)) * avgTierPrice;
  const takeoversMo = cities * cityTakeoversPerCity * 200;
  const instantBookMo = Math.round(cities * instantBookPerCityMo * 195 * 0.16); // $195 avg * 16% fee
  const escrowMo = Math.round(cities * escrowVolumePerCityMo * 0.02); // 2% fee
  const careMo = Math.round(cities * careMembersPerCity * (199 / 12)); // $199/yr annualized monthly
  const homefaxMo = cities * homefaxPerCityMo * 29;
  const proOsMo = Math.round(totalPros * (proOsSaaSPct / 100)) * 199;

  const projectedGrossMo =
    creditsMo + membershipsMo + takeoversMo + instantBookMo + escrowMo + careMo + homefaxMo + proOsMo;
  const projectedGrossYr = projectedGrossMo * 12;

  // Realistic cost structure: ~3% Stripe + ~10% blended City Partner rev-share + ~12% Paid Ads + ~5% Cloud/Support = ~30% total opex
  const estOpexYr = Math.round(projectedGrossYr * 0.3);
  const estNetProfitYr = projectedGrossYr - estOpexYr;
  const estValuation = projectedGrossYr * 6; // 6x ARR blended Marketplace + SaaS + Fintech

  const activePresetObj = PRESETS.find((p) => p.id === selectedPreset) || PRESETS[0];

  const exportCsv = () => {
    if (!data) return;
    const lines = [
      'Stream,Actual_USD,Recurring',
      ...data.streams.map((s) => `"${s.name}",${s.revenueUsd},${s.recurring ? 'Yes' : 'No'}`),
      '',
      `Gross Actual Revenue,${data.grossRevenueUsd},`,
      `Partner Commissions Owed (25%),${data.partnerCommissionsOwedUsd},`,
      `Net Actual Revenue,${data.netRevenueUsd},`,
      '',
      'Projected_Monthly_Model,USD',
      `Lead Credits (${totalPros} pros x $${avgCreditsPerProMo}),${creditsMo}`,
      `Pro Tiers (${paidTierPct}% x $${avgTierPrice}),${membershipsMo}`,
      `City Takeovers (${cities * cityTakeoversPerCity} slots x $200),${takeoversMo}`,
      `Instant Book (16% take rate),${instantBookMo}`,
      `Escrow Fees (2%),${escrowMo}`,
      `ContiList Care ($199/yr),${careMo}`,
      `HomeFax Reports ($29),${homefaxMo}`,
      `Pro OS SaaS ($199/mo),${proOsMo}`,
      `Projected Annual Gross,${projectedGrossYr}`,
      `Estimated Annual Net Profit (70% margin),${estNetProfitYr}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'contilist-owner-executive-financials.csv';
    a.click();
  };

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-3xl p-8 text-center text-red-700 font-semibold text-sm">
        <Lock className="w-6 h-6 mx-auto mb-2" />
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Owner-Only Security Header */}
      <div className="bg-gradient-to-r from-slate-950 via-emerald-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4 border border-emerald-800/60">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-extrabold uppercase mb-2">
            <Lock className="w-3 h-3" /> Main Owner Admin Eyes Only ({data?.ownerEmail || 'asargeant8484@gmail.com'})
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
            Executive Financials, Unit Math &amp; Revenue Projections
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100/80 mt-1">
            Hidden from all other admin accounts. Tracks real platform revenue across all 11 streams
            plus live modeling to $1M → $5M → $20M → $100M/year.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold cursor-pointer shrink-0"
        >
          <Download className="w-4 h-4" /> Export Executive CSV
        </button>
      </div>

      {/* SECTION A: LIVE ACTUALS FROM DATABASE */}
      {data && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-semibold text-slate-500">Live Gross Platform Revenue</div>
              <div className="font-display text-2xl font-extrabold text-slate-900 mt-1">
                ${data.grossRevenueUsd.toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">All 11 revenue streams combined</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-semibold text-slate-500">City Partner 25% Owed</div>
              <div className="font-display text-2xl font-extrabold text-amber-600 mt-1">
                -${data.partnerCommissionsOwedUsd.toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Attributed partner payouts</div>
            </div>
            <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-5">
              <div className="text-xs font-semibold text-emerald-800">Net Platform Revenue</div>
              <div className="font-display text-2xl font-extrabold text-emerald-700 mt-1">
                ${data.netRevenueUsd.toLocaleString()}
              </div>
              <div className="text-[11px] text-emerald-700 mt-0.5">After 25% partner rev-share</div>
            </div>
            <div className="bg-slate-900 text-white rounded-2xl p-5">
              <div className="text-xs font-semibold text-slate-400">Live Platform KPIs</div>
              <div className="font-display text-lg font-extrabold text-white mt-1">
                {data.kpis.totalPros} Pros • {data.kpis.totalCustomers} Customers
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                {data.kpis.totalRequests} leads • {data.kpis.totalQuotes} quotes • {data.kpis.voucherClaims} coupons
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-6">
            <h3 className="font-display font-extrabold text-base text-slate-900 mb-3 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-emerald-600" /> Live Actual Revenue by Stream
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {data.streams.map((s) => (
                <div
                  key={s.key}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-800">{s.name}</div>
                    <div className="text-[10px] text-slate-500">
                      {s.recurring ? 'Recurring MRR' : 'Transactional'}
                    </div>
                  </div>
                  <div className="font-extrabold text-emerald-700">
                    ${s.revenueUsd.toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION B: INTERACTIVE MATH & PROJECTIONS SIMULATOR */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-blue-700 mb-1">
              <Calculator className="w-4 h-4" /> Interactive Unit-Economics Math Model
            </div>
            <h3 className="font-display text-xl font-extrabold text-slate-900">
              Exact Math to Hit $1M → $5M → $20M → $100M/Year
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                  selectedPreset === p.id
                    ? 'bg-slate-900 text-amber-400'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Big Projected Totals */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-900 text-white rounded-2xl p-5">
            <div className="text-xs text-slate-400 font-semibold">Projected Monthly Gross</div>
            <div className="font-display text-2xl font-extrabold text-amber-400 mt-1">
              ${projectedGrossMo.toLocaleString()}/mo
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {cities} cities × {prosPerCity} pros = {totalPros.toLocaleString()} pros
            </div>
          </div>

          <div className="bg-blue-950 text-white rounded-2xl p-5">
            <div className="text-xs text-blue-300 font-semibold">Projected Annual Revenue</div>
            <div className="font-display text-2xl font-extrabold text-white mt-1">
              ${projectedGrossYr.toLocaleString()}/yr
            </div>
            <div className="text-[11px] text-blue-300 mt-0.5">
              ${Math.round(projectedGrossMo / Math.max(1, cities)).toLocaleString()}/mo avg per city
            </div>
          </div>

          <div className="bg-emerald-950 text-white rounded-2xl p-5">
            <div className="text-xs text-emerald-300 font-semibold">Est. Annual Net Profit (~70%)</div>
            <div className="font-display text-2xl font-extrabold text-emerald-400 mt-1">
              ${estNetProfitYr.toLocaleString()}/yr
            </div>
            <div className="text-[11px] text-emerald-200 mt-0.5">
              After ~30% Stripe, Ads, Partners &amp; Cloud
            </div>
          </div>

          <div className="bg-indigo-950 text-white rounded-2xl p-5">
            <div className="text-xs text-indigo-300 font-semibold">Est. Exit Valuation (6× ARR)</div>
            <div className="font-display text-2xl font-extrabold text-indigo-300 mt-1">
              ${estValuation.toLocaleString()}
            </div>
            <div className="text-[11px] text-indigo-200 mt-0.5">
              Blended Marketplace + SaaS multiple
            </div>
          </div>
        </div>

        {/* Sliders + Monthly Math Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3 bg-slate-50 rounded-2xl p-5 border border-slate-200">
            <div className="text-xs font-extrabold uppercase text-slate-700 flex items-center gap-1.5 mb-2">
              <Sliders className="w-3.5 h-3.5 text-blue-600" /> Adjust Your Growth Levers
            </div>
            {[
              { label: 'Active Metro Cities', val: cities, set: setCities, min: 1, max: 150, step: 1, suffix: ' cities' },
              { label: 'Paying Pros per City', val: prosPerCity, set: setProsPerCity, min: 10, max: 250, step: 5, suffix: ' pros' },
              { label: 'Avg Monthly Credit Spend / Pro', val: avgCreditsPerProMo, set: setAvgCreditsPerProMo, min: 50, max: 800, step: 10, prefix: '$' },
              { label: '% Pros on Paid Membership Tier', val: paidTierPct, set: setPaidTierPct, min: 0, max: 80, step: 5, suffix: '%' },
              { label: 'City Takeover Slots / City ($200/mo)', val: cityTakeoversPerCity, set: setCityTakeoversPerCity, min: 0, max: 40, step: 1, suffix: ' slots' },
              { label: 'Instant Book Jobs / City / Mo (16%)', val: instantBookPerCityMo, set: setInstantBookPerCityMo, min: 0, max: 250, step: 5, suffix: ' jobs' },
              { label: 'Escrow Volume / City / Mo (2%)', val: escrowVolumePerCityMo, set: setEscrowVolumePerCityMo, min: 0, max: 400000, step: 10000, prefix: '$' },
              { label: '% Pros on Pro OS SaaS ($199/mo)', val: proOsSaaSPct, set: setProOsSaaSPct, min: 0, max: 60, step: 5, suffix: '%' },
            ].map((s) => (
              <div key={s.label} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold text-slate-700">
                  <span>{s.label}</span>
                  <span className="font-extrabold text-blue-700">
                    {s.prefix || ''}
                    {s.val.toLocaleString()}
                    {s.suffix || ''}
                  </span>
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={s.val}
                  onChange={(e) => s.set(Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <div className="text-xs font-extrabold uppercase text-slate-700 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-600" /> Monthly Revenue Breakdown (Math)
            </div>
            <div className="space-y-2 text-xs">
              {[
                { name: `Lead Credits (${totalPros.toLocaleString()} pros × $${avgCreditsPerProMo}/mo)`, val: creditsMo },
                { name: `Pro Tier Subscriptions (${paidTierPct}% × $${avgTierPrice}/mo)`, val: membershipsMo },
                { name: `Contitiser City Takeovers (${cities * cityTakeoversPerCity} slots × $200)`, val: takeoversMo },
                { name: `Instant Book Fixed-Price (16% on $195 avg)`, val: instantBookMo },
                { name: `Pro OS SaaS (${proOsSaaSPct}% of pros × $199/mo)`, val: proOsMo },
                { name: `Job Escrow Protection (2% fee)`, val: escrowMo },
                { name: `ContiList Care Memberships ($199/yr)`, val: careMo },
                { name: `HomeFax & AutoFax Reports ($29/report)`, val: homefaxMo },
              ].map((row) => {
                const pct = projectedGrossMo > 0 ? Math.round((row.val / projectedGrossMo) * 100) : 0;
                return (
                  <div key={row.name} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex justify-between font-bold text-slate-800">
                      <span>{row.name}</span>
                      <span className="text-emerald-700">
                        ${row.val.toLocaleString()}/mo ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden mt-1.5">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* SECTION C: HOW WE GET THERE PLAYBOOK */}
        <div className="p-6 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h4 className="font-display font-extrabold text-base text-slate-900 flex items-center gap-2">
              <Target className="w-4 h-4 text-amber-700" /> Execution Playbook: How We Reach{' '}
              {activePresetObj.label} ({activePresetObj.target})
            </h4>
          </div>
          <ol className="list-decimal pl-5 space-y-2 text-xs sm:text-sm text-slate-800 leading-relaxed">
            {activePresetObj.howToGetThere.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
