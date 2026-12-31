import { useEffect, useState } from 'react';
import { LifeBuoy, Ban, CheckCircle2, ExternalLink } from 'lucide-react';
import { api } from '../lib/api';

interface AdminRemediationCase {
  id: number;
  case_ref: string;
  customer_name: string;
  customer_email: string;
  pro_id: number | null;
  business_name: string;
  pro_business_name: string | null;
  pro_suspended: boolean;
  request_title: string | null;
  issue_category: string;
  desired_outcome: string;
  description: string;
  evidence_photo_url: string;
  status: 'open' | 'pro_notified' | 'in_review' | 'resolved' | 'closed';
  resolution_notes: string;
  created_at: string;
}

export function AdminRemediationTab() {
  const [cases, setCases] = useState<AdminRemediationCase[]>([]);
  const [notesById, setNotesById] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState('');

  const load = () => {
    api<AdminRemediationCase[]>('/api/admin/remediation')
      .then((rows) => {
        setCases(rows);
        const map: Record<number, string> = {};
        for (const r of rows) map[r.id] = r.resolution_notes || '';
        setNotesById(map);
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpdate = async (id: number, status: AdminRemediationCase['status']) => {
    setMsg('');
    await api(`/api/admin/remediation/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, resolution_notes: notesById[id] || '' }),
    });
    setMsg(`Updated case #${id} to "${status.replace('_', ' ')}".`);
    load();
  };

  const handleSuspendPro = async (proId: number, caseRef: string) => {
    setMsg('');
    await api(`/api/admin/pros/${proId}/suspend`, {
      method: 'PATCH',
      body: JSON.stringify({
        suspended: true,
        reason: `Suspended via Customer Remediation Case ${caseRef}`,
      }),
    });
    setMsg(`Pro #${proId} has been suspended and their deals paused.`);
    load();
  };

  const openCount = cases.filter((c) => c.status === 'open' || c.status === 'in_review').length;

  return (
    <div className="space-y-6">
      <div className="bg-slate-900 text-white rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-amber-400 mb-1">
            <LifeBuoy className="w-4 h-4" /> Customer Remediation &amp; Enforcement Queue
          </div>
          <h2 className="font-display text-2xl font-extrabold">
            Review Disputes, Inspect Photo Evidence &amp; Enforce Standards
          </h2>
        </div>
        <div className="text-right">
          <div className="font-display text-2xl font-extrabold text-amber-400">{openCount}</div>
          <div className="text-[11px] text-slate-400">Open / In-Review Cases</div>
        </div>
      </div>

      {msg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {msg}
        </div>
      )}

      {cases.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No customer remediation cases submitted yet.
        </div>
      ) : (
        <div className="space-y-4">
          {cases.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-extrabold text-blue-700">
                      {c.case_ref}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold uppercase">
                      {c.status.replace('_', ' ')}
                    </span>
                    <span className="text-xs font-bold text-slate-900">{c.issue_category}</span>
                  </div>
                  <div className="text-xs text-slate-600 mt-1">
                    <strong>Customer:</strong> {c.customer_name} ({c.customer_email}) •{' '}
                    <strong>Pro:</strong> {c.pro_business_name || c.business_name || 'N/A'}
                    {c.pro_suspended && (
                      <span className="ml-1.5 px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-bold">
                        SUSPENDED
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500">
                    Desired Outcome: <strong>{c.desired_outcome}</strong>
                    {c.request_title ? ` • Project: ${c.request_title}` : ''}
                  </div>
                </div>

                {c.pro_id && !c.pro_suspended && (
                  <button
                    type="button"
                    onClick={() => handleSuspendPro(c.pro_id!, c.case_ref)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-bold cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" /> Suspend Pro
                  </button>
                )}
              </div>

              <p className="text-sm text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                {c.description}
              </p>

              {c.evidence_photo_url && (
                <a
                  href={c.evidence_photo_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> View Uploaded Evidence Photo
                </a>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-slate-100">
                <input
                  type="text"
                  value={notesById[c.id] || ''}
                  onChange={(e) => setNotesById((prev) => ({ ...prev, [c.id]: e.target.value }))}
                  placeholder="Write resolution update visible to the customer..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <select
                  value={c.status}
                  onChange={(e) =>
                    handleUpdate(c.id, e.target.value as AdminRemediationCase['status'])
                  }
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                >
                  <option value="open">Open</option>
                  <option value="pro_notified">Pro Notified</option>
                  <option value="in_review">In Review</option>
                  <option value="resolved">Resolved ✓</option>
                  <option value="closed">Closed</option>
                </select>
                <button
                  type="button"
                  onClick={() => handleUpdate(c.id, c.status)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  Save Update
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
