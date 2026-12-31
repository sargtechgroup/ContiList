import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Car, Home, Globe2, CheckCircle2, ArrowRight } from 'lucide-react';
import { api } from '../lib/api';
import { LocationAutocomplete } from '../components/LocationAutocomplete';

const PROGRAMS = [
  {
    id: 'property-manager',
    title: 'Property Managers & Landlords',
    badge: '100% Free to Post',
    portalUrl: '/property-portal',
    portalLabel: 'Open Multi-Unit Portal',
    icon: Building2,
    desc: 'Post recurring plumbing, HVAC, carpet cleaning, locksmith, and handyman jobs across all your rental units or condo buildings in seconds.',
  },
  {
    id: 'auto-fleet',
    title: 'Auto Fleets & Dealerships',
    badge: 'Fleet Maintenance',
    portalUrl: '/fleet-portal',
    portalLabel: 'Open Fleet Bulk Portal',
    icon: Car,
    desc: 'Get fast competitive quotes on mobile auto detailing, oil changes, brakes, tires, and windshield repair for used-car lots and commercial fleets.',
  },
  {
    id: 'real-estate',
    title: 'Real Estate Agents (Move-In / Move-Out)',
    badge: 'Co-Branded Link',
    portalUrl: '/request',
    portalLabel: 'Post Client Request',
    icon: Home,
    desc: 'Give your homebuyers & sellers a trusted link for pre-closing painting, carpet cleaning, moving, and inspection repairs.',
  },
  {
    id: 'city-partner',
    title: 'City Partners / Franchise Licensing',
    badge: '25% Revenue Share',
    portalUrl: '/city-partner',
    portalLabel: 'Open 25% Partner Dashboard',
    icon: Globe2,
    desc: 'Launch and onboard local trade & auto pros in your Canadian or US metro while ContiList runs the platform, mobile apps, and billing.',
  },
];

export function PartnersPage() {
  const [partnerType, setPartnerType] = useState('property-manager');
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [monthlyVolume, setMonthlyVolume] = useState('10 - 30 jobs / month');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api('/api/partners/apply', {
        method: 'POST',
        body: JSON.stringify({
          partner_type: partnerType,
          name,
          company_name: companyName,
          email,
          phone,
          city,
          monthly_volume: monthlyVolume,
          notes,
        }),
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit partner application.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center max-w-3xl mx-auto mb-10">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold mb-4">
          ContiList B2B & City Partner Network
        </div>
        <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-slate-900">
          Partner with ContiList.com
        </h1>
        <p className="text-base text-slate-600 mt-3">
          Whether you manage 50 rental units, run a vehicle fleet, close real estate deals, or want
          to launch ContiList in your city on a 25% revenue share — we built a dedicated program for
          you.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {PROGRAMS.map((p) => {
          const Icon = p.icon;
          const active = partnerType === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setPartnerType(p.id)}
              className={`text-left p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                active
                  ? 'bg-blue-50/70 border-blue-600 ring-2 ring-blue-600/15 shadow-sm'
                  : 'bg-white border-slate-200 hover:border-blue-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    {p.badge}
                  </span>
                </div>
                <h2 className="font-display font-bold text-base text-slate-900 mb-1.5">
                  {p.title}
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">{p.desc}</p>
              </div>
              <Link
                to={p.portalUrl}
                onClick={(e) => e.stopPropagation()}
                className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700"
              >
                {p.portalLabel} <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </button>
          );
        })}
      </div>

      <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200 p-7 sm:p-9 shadow-sm">
        {submitted ? (
          <div className="text-center py-6 space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="font-display text-2xl font-extrabold text-slate-900">
              Partner Application Received!
            </h2>
            <p className="text-sm text-slate-600">
              Our team will reach out to <strong>{email}</strong> within 24 hours to activate your
              partner account.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="font-display text-xl font-extrabold text-slate-900">
              Apply for:{' '}
              <span className="text-blue-600">
                {PROGRAMS.find((p) => p.id === partnerType)?.title}
              </span>
            </h2>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Company / Brokerage / Fleet *
                </label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  City / Metro (Canada or USA) *
                </label>
                <LocationAutocomplete required value={city} onChange={setCity} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Estimated Volume
                </label>
                <select
                  value={monthlyVolume}
                  onChange={(e) => setMonthlyVolume(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option>5 - 10 jobs / month</option>
                  <option>10 - 30 jobs / month</option>
                  <option>30 - 100 jobs / month</option>
                  <option>100+ jobs / month or Full City Launch</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tell us about your portfolio or city goals
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Partner Application'}{' '}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
