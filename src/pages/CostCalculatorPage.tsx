import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calculator, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { LocationAutocomplete } from '../components/LocationAutocomplete';

const CALCULATORS = [
  {
    slug: 'hvac-furnace',
    name: 'HVAC & Furnace Repair / Install',
    unitLabel: 'Home Size (sq ft)',
    minUnit: 600,
    maxUnit: 4500,
    step: 100,
    defaultUnit: 1800,
    scopes: [
      { label: 'Seasonal Tune-Up / Inspection', base: 110, perUnit: 0.02 },
      { label: 'Furnace / AC Repair', base: 240, perUnit: 0.05 },
      { label: 'Full Furnace Replacement', base: 3200, perUnit: 0.85 },
    ],
  },
  {
    slug: 'carpet-cleaning',
    name: 'Carpet Cleaning Estimator',
    unitLabel: 'Number of Rooms / Areas',
    minUnit: 1,
    maxUnit: 12,
    step: 1,
    defaultUnit: 3,
    scopes: [
      { label: 'Standard Steam Clean', base: 45, perUnit: 38 },
      { label: 'Deep Clean + Pet Stain Treatment', base: 75, perUnit: 52 },
      { label: 'Move-Out Whole-Home Carpet + Rugs', base: 110, perUnit: 60 },
    ],
  },
  {
    slug: 'plumbing',
    name: 'Plumbing & Drain Cost Estimator',
    unitLabel: 'Fixtures / Affected Areas',
    minUnit: 1,
    maxUnit: 8,
    step: 1,
    defaultUnit: 1,
    scopes: [
      { label: 'Leak / Drain / Toilet Repair', base: 110, perUnit: 65 },
      { label: 'Water Heater Replacement', base: 1100, perUnit: 220 },
      { label: 'Kitchen / Bath Pipe Rough-In', base: 850, perUnit: 420 },
    ],
  },
  {
    slug: 'auto-detailing',
    name: 'Mobile Auto Detailing Estimator',
    unitLabel: 'Number of Vehicles',
    minUnit: 1,
    maxUnit: 5,
    step: 1,
    defaultUnit: 1,
    scopes: [
      { label: 'Interior + Exterior Express Detail', base: 0, perUnit: 145 },
      { label: 'Full Shampoo, Clay Bar & Wax', base: 0, perUnit: 240 },
      { label: 'Paint Correction + Ceramic Coating', base: 0, perUnit: 650 },
    ],
  },
  {
    slug: 'roofing',
    name: 'Roof Repair & Replacement Estimator',
    unitLabel: 'Roof Area (sq ft)',
    minUnit: 800,
    maxUnit: 4500,
    step: 100,
    defaultUnit: 1800,
    scopes: [
      { label: 'Leak / Shingle Patch Repair', base: 320, perUnit: 0.15 },
      { label: 'Full Asphalt Shingle Replacement', base: 1800, perUnit: 4.2 },
      { label: 'Metal Roof Upgrade', base: 3200, perUnit: 7.5 },
    ],
  },
];

export function CostCalculatorPage() {
  const [calcIdx, setCalcIdx] = useState(0);
  const [scopeIdx, setScopeIdx] = useState(0);
  const [units, setUnits] = useState(CALCULATORS[0].defaultUnit);
  const [urgent, setUrgent] = useState(false);
  const [city, setCity] = useState(localStorage.getItem('contilist_user_area') || '');

  const calc = CALCULATORS[calcIdx];
  const scope = calc.scopes[scopeIdx] || calc.scopes[0];

  const baseEst = (scope.base + scope.perUnit * units) * (urgent ? 1.25 : 1);
  const low = Math.round((baseEst * 0.85) / 5) * 5;
  const high = Math.round((baseEst * 1.2) / 5) * 5;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold mb-4">
          <Calculator className="w-3.5 h-3.5" /> Free 2026 Canada & USA Cost Estimator
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900">
          Instant Project Cost Calculator
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-xl mx-auto">
          Estimate your project cost in 15 seconds, then compare up to 5 free real quotes from
          vetted local pros.
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        {/* Service Picker */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            1. Select Service
          </label>
          <div className="flex flex-wrap gap-2">
            {CALCULATORS.map((c, idx) => (
              <button
                key={c.slug}
                type="button"
                onClick={() => {
                  setCalcIdx(idx);
                  setScopeIdx(0);
                  setUnits(c.defaultUnit);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  idx === calcIdx
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {/* Scope Picker */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            2. Project Scope
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {calc.scopes.map((s, idx) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setScopeIdx(idx)}
                className={`p-3.5 rounded-xl border text-left text-xs font-semibold cursor-pointer transition-all ${
                  idx === scopeIdx
                    ? 'border-blue-600 bg-blue-50 text-blue-900 ring-1 ring-blue-600'
                    : 'border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Size / Units Slider + City */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-2">
              <span>3. {calc.unitLabel}</span>
              <span className="text-blue-600 font-display text-base">{units.toLocaleString()}</span>
            </div>
            <input
              type="range"
              min={calc.minUnit}
              max={calc.maxUnit}
              step={calc.step}
              value={units}
              onChange={(e) => setUnits(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              4. Your City (Canada / USA)
            </label>
            <LocationAutocomplete
              value={city}
              onChange={setCity}
              placeholder="e.g. Edmonton, AB or Austin, TX"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={urgent}
            onChange={(e) => setUrgent(e.target.checked)}
            className="rounded"
          />
          Need emergency / same-day service (+25% typical rush rate)
        </label>

        {/* Estimated Range Result */}
        <div className="rounded-3xl bg-slate-900 text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5" /> Estimated Market Range
            </div>
            <div className="font-display text-3xl sm:text-4xl font-extrabold">
              ${low.toLocaleString()} – ${high.toLocaleString()}
            </div>
            <div className="text-xs text-slate-300 mt-1.5 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              {scope.label} ({units.toLocaleString()} {calc.unitLabel.toLowerCase()})
              {city ? ` in ${city}` : ''}
            </div>
          </div>

          <Link
            to={`/request?service=${calc.slug}${city ? `&location=${encodeURIComponent(city)}` : ''}`}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shrink-0 transition-colors"
          >
            Get 5 Real Local Quotes <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
