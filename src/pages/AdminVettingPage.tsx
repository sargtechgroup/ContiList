import { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Clock,
  XCircle,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  MapPin,
} from 'lucide-react';
import { api } from '../lib/api';
import type { ProProfile } from '../types';

export function AdminVettingPage() {
  const [pros, setPros] = useState<ProProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [notesById, setNotesById] = useState<Record<number, string>>({});
  const [banner, setBanner] = useState('');

  const loadPros = () => {
    setLoading(true);
    api<ProProfile[]>('/api/admin/pros/vetting')
      .then(setPros)
      .catch(() => setPros([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPros();
  }, []);

  const handleDecision = async (proId: number, status: 'verified' | 'rejected' | 'pending') => {
    setBanner('');
    try {
      const res = await api<{ ok: boolean; status: string; idPhotoPurged?: boolean }>(
        `/api/admin/pros/${proId}/vetting`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status, notes: notesById[proId] || '' }),
        }
      );
      setBanner(
        `Updated pro #${proId} to "${status}".${
          res.idPhotoPurged ? ' Government ID photo has been permanently deleted from server.' : ''
        }`
      );
      loadPros();
    } catch {
      setBanner('Failed to update vetting status.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
          <ShieldCheck className="w-4 h-4" /> ContiList Operator Panel
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
          Pro Vetting & Verification Queue
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Review trade licenses, liability insurance, business registrations (CA BN / US EIN), and
          uploaded documents before granting the Verified Pro badge.
        </p>
      </div>

      {banner && (
        <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
          {banner}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-36 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {pros.map((pro) => {
            const st = pro.verification_status || (pro.verified ? 'verified' : 'pending');
            return (
              <div
                key={pro.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col lg:flex-row justify-between gap-6"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display font-bold text-lg text-slate-900">
                      {pro.business_name}
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                        st === 'verified'
                          ? 'bg-emerald-50 text-emerald-700'
                          : st === 'rejected'
                          ? 'bg-red-50 text-red-700'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {st === 'verified' ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : st === 'rejected' ? (
                        <XCircle className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      {st}
                    </span>
                  </div>

                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span>
                      Owner: <strong className="text-slate-800">{pro.owner_name}</strong> ({pro.owner_email})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {pro.location} ({pro.service_radius_miles || 25} mi)
                    </span>
                    {pro.user_uuid && (
                      <span className="font-mono text-[11px]">UUID: {pro.user_uuid}</span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                      <div className="text-[10px] uppercase font-bold text-slate-400">License #</div>
                      <div className="font-semibold text-slate-800">
                        {pro.license_number || 'Not provided'}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                      <div className="text-[10px] uppercase font-bold text-slate-400">Insurance</div>
                      <div className="font-semibold text-slate-800">
                        {pro.insurance_provider
                          ? `${pro.insurance_provider} ${pro.insurance_policy || ''}`
                          : 'Not provided'}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                      <div className="text-[10px] uppercase font-bold text-slate-400">BN / EIN</div>
                      <div className="font-semibold text-slate-800">
                        {pro.business_registration || 'Not provided'}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                      <div className="text-[10px] uppercase font-bold text-slate-400">Metrics</div>
                      <div className="font-semibold text-slate-800">
                        {pro.years_experience} yrs • {pro.crew_size || 'Solo Pro'}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                    {pro.id_doc_url ? (
                      <a
                        href={pro.id_doc_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 font-semibold text-amber-800 hover:bg-amber-100"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" /> Inspect Gov ID (Auto-deletes on review)
                      </a>
                    ) : pro.id_verified_at ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Gov ID Verified & Permanently Deleted
                      </span>
                    ) : null}
                    {pro.vetting_doc_url && (
                      <a
                        href={pro.vetting_doc_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" /> Trade License Doc
                      </a>
                    )}
                    {pro.insurance_doc_url && (
                      <a
                        href={pro.insurance_doc_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" /> Insurance COI Doc
                      </a>
                    )}
                    {pro.website && (
                      <a
                        href={pro.website.startsWith('http') ? pro.website : `https://${pro.website}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-blue-600"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> {pro.website}
                      </a>
                    )}
                  </div>
                </div>

                <div className="lg:w-64 shrink-0 flex flex-col justify-between gap-2 lg:border-l lg:border-slate-100 lg:pl-5">
                  <input
                    type="text"
                    value={notesById[pro.id] ?? pro.vetting_notes ?? ''}
                    onChange={(e) =>
                      setNotesById((prev) => ({ ...prev, [pro.id]: e.target.value }))
                    }
                    placeholder="Reviewer note (optional)..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDecision(pro.id, 'verified')}
                      className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Approve & Verify
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(pro.id, 'rejected')}
                      className="flex-1 py-2 rounded-xl border border-red-200 hover:bg-red-50 text-red-700 text-xs font-bold cursor-pointer"
                    >
                      Request Docs
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
