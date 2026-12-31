import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Send, CheckCircle2 } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { LocationAutocomplete } from '../components/LocationAutocomplete';
import type { ServiceItem } from '../types';

interface CommercialItem {
  id: number;
  contract_type: 'commercial_b2b' | 'insurance_claim';
  organization_name: string;
  service_name: string;
  location: string;
  estimated_value_usd: number;
  claim_or_rfp_ref: string;
  quotes_count: number;
  request_status: string;
}

export function CommercialContractsPage() {
  const { user } = useAuth();
  const [mode] = useState<'commercial_b2b'>('commercial_b2b');
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [items, setItems] = useState<CommercialItem[]>([]);
  const [orgName, setOrgName] = useState('');
  const [serviceSlug, setServiceSlug] = useState('hvac-heating');
  const [location, setLocation] = useState('');
  const [estValue, setEstValue] = useState(25000);
  const [refCode, setRefCode] = useState('');
  const [scope, setScope] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');

  const load = () => {
    api<ServiceItem[]>('/api/services').then(setServices).catch(() => {});
    if (user) {
      api<CommercialItem[]>('/api/commercial/mine').then(setItems).catch(() => {});
    }
  };

  useEffect(() => {
    load();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMsg('');
    try {
      await api('/api/commercial/submit', {
        method: 'POST',
        body: JSON.stringify({
          contract_type: mode,
          organization_name: orgName,
          service_slug: serviceSlug,
          location,
          estimated_value_usd: estValue,
          claim_or_rfp_ref: refCode,
          scope,
        }),
      });
      setScope('');
      setRefCode('');
      setMsg('Commercial RFP posted! Vetted commercial contractors can now submit formal bids.');
      load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Could not submit.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 text-amber-400 text-xs font-bold mb-2">
          <Briefcase className="w-3.5 h-3.5" /> Commercial &amp; Facility B2B Portal
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900">
          Commercial &amp; Facility Maintenance Contracts
        </h1>
        <p className="text-sm text-slate-600 mt-2">
          Post $10K–$250K commercial HVAC, plumbing, electrical, snow removal, and janitorial
          contracts for plazas, offices, restaurants, warehouses, and HOAs.
        </p>
      </div>

      {!user ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Sign in to submit a Commercial Facility RFP
          </h2>
          <Link
            to="/signup"
            className="inline-flex px-6 py-3 rounded-xl bg-blue-600 text-white text-sm font-bold"
          >
            Create Free Commercial Account
          </Link>
        </div>
      ) : (
        <>
          {msg && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> {msg}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Organization / Property Group *
                </label>
                <input
                  type="text"
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="e.g. Summit Commercial Properties"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Primary Trade / Restoration Service *
                </label>
                <select
                  value={serviceSlug}
                  onChange={(e) => setServiceSlug(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  {services.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Estimated Contract / Claim Value (USD) *
                </label>
                <input
                  type="number"
                  min={1000}
                  step={500}
                  required
                  value={estValue}
                  onChange={(e) => setEstValue(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  RFP / PO Reference (optional)
                </label>
                <input
                  type="text"
                  value={refCode}
                  onChange={(e) => setRefCode(e.target.value)}
                  placeholder="e.g. CLM-2026-8841"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Site City (Canada / USA) *
                </label>
                <LocationAutocomplete
                  value={location}
                  onChange={setLocation}
                  placeholder="e.g. Toronto, ON"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Detailed Scope of Work / Damage Summary *
              </label>
              <textarea
                rows={4}
                required
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                placeholder="Describe square footage, SLA terms, insurance requirements, or restoration urgency..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Publishing...' : 'Publish Commercial RFP'}
            </button>
          </form>

          {items.length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-3">
              <h3 className="font-display font-bold text-base text-slate-900">
                Your Dispatched Contracts & Claims ({items.length})
              </h3>
              <div className="space-y-2">
                {items.map((it) => (
                  <div
                    key={it.id}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-bold uppercase text-blue-700 mr-2">
                        {it.contract_type === 'insurance_claim' ? 'Insurance Claim' : 'Commercial RFP'}
                      </span>
                      <strong className="text-slate-900">
                        {it.organization_name} — {it.service_name} (${Number(it.estimated_value_usd).toLocaleString()})
                      </strong>
                      <div className="text-slate-500 mt-0.5">{it.location}</div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 font-semibold">
                      {it.quotes_count || 0} bid(s)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
