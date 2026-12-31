import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LifeBuoy,
  Upload,
  CheckCircle2,
  ShieldAlert,
  Clock,
  FileText,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface RemediationCase {
  id: number;
  case_ref: string;
  business_name: string;
  pro_business_name?: string;
  request_title?: string;
  issue_category: string;
  desired_outcome: string;
  description: string;
  evidence_photo_url: string;
  status: 'open' | 'pro_notified' | 'in_review' | 'resolved' | 'closed';
  resolution_notes: string;
  created_at: string;
}

interface CustomerJob {
  request_id: number;
  title: string;
  service_name: string;
  status: string;
  pro_id: number | null;
  business_name: string | null;
}

const STATUS_BADGE: Record<string, string> = {
  open: 'bg-amber-100 text-amber-800',
  pro_notified: 'bg-blue-100 text-blue-800',
  in_review: 'bg-indigo-100 text-indigo-800',
  resolved: 'bg-emerald-100 text-emerald-800',
  closed: 'bg-slate-200 text-slate-700',
};

export function CustomerRemediationPage() {
  const { user } = useAuth();
  const [cases, setCases] = useState<RemediationCase[]>([]);
  const [jobs, setJobs] = useState<CustomerJob[]>([]);
  const [requestId, setRequestId] = useState<string>('');
  const [bizName, setBizName] = useState('');
  const [category, setCategory] = useState('Quality / Workmanship Issue');
  const [outcome, setOutcome] = useState('Pro Return & Fix');
  const [description, setDescription] = useState('');
  const [photoData, setPhotoData] = useState('');
  const [photoName, setPhotoName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = () => {
    if (!user) return;
    api<{ cases: RemediationCase[]; jobs: CustomerJob[] }>('/api/remediation/mine')
      .then((res) => {
        setCases(res.cases || []);
        setJobs(res.jobs || []);
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, [user]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setErr('Evidence photo must be under 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPhotoData(String(reader.result || ''));
      setPhotoName(file.name);
      setErr('');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMsg('');
    setErr('');
    try {
      const res = await api<{ case: RemediationCase }>('/api/remediation/cases', {
        method: 'POST',
        body: JSON.stringify({
          request_id: requestId ? Number(requestId) : null,
          business_name: bizName,
          issue_category: category,
          desired_outcome: outcome,
          description,
          evidencePhotoData: photoData,
        }),
      });
      setDescription('');
      setBizName('');
      setRequestId('');
      setPhotoData('');
      setPhotoName('');
      setMsg(
        `Remediation Case ${res.case.case_ref} opened! Our Trust & Remediation team will review your case and contact the business.`
      );
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not open remediation case.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="bg-slate-900 text-white rounded-3xl p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold mb-2">
            <LifeBuoy className="w-3.5 h-3.5" /> Customer Remediation &amp; Resolution Center
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold">
            Need Help Resolving an Issue with a Pro?
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1.5 max-w-2xl">
            Report a no-show, incomplete work, billing disagreement, or escrow refund request. Our
            Remediation Team logs every case, notifies the business, and enforces platform
            accountability.
          </p>
        </div>
        {user && (
          <Link
            to="/dashboard"
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold shrink-0"
          >
            Back to My Requests
          </Link>
        )}
      </div>

      {!user ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Sign in to open or track a Remediation Case
          </h2>
          <Link
            to="/login"
            className="inline-flex px-6 py-3 rounded-xl bg-blue-600 text-white text-sm font-bold"
          >
            Sign In to Your Account
          </Link>
        </div>
      ) : (
        <>
          {msg && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> {msg}
            </div>
          )}
          {err && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm font-semibold">
              {err}
            </div>
          )}

          {/* File a Remediation Case */}
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4"
          >
            <h2 className="font-display text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" /> Open a New Remediation Case
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Related ContiList Project (optional)
                </label>
                <select
                  value={requestId}
                  onChange={(e) => {
                    setRequestId(e.target.value);
                    const found = jobs.find((j) => String(j.request_id) === e.target.value);
                    if (found?.business_name) setBizName(found.business_name);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                >
                  <option value="">Select a project or leave blank...</option>
                  {jobs.map((j) => (
                    <option key={j.request_id} value={j.request_id}>
                      {j.title} {j.business_name ? `(${j.business_name})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Company / Pro Name
                </label>
                <input
                  type="text"
                  value={bizName}
                  onChange={(e) => setBizName(e.target.value)}
                  placeholder="Business name involved"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Issue Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                >
                  <option>Quality / Workmanship Issue</option>
                  <option>No-Show / Ghosted</option>
                  <option>Incomplete Work</option>
                  <option>Pricing / Billing Disagreement</option>
                  <option>Escrow Deposit Refund Request</option>
                  <option>Property Damage Claim</option>
                  <option>Safety / Conduct Report</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Desired Resolution *
                </label>
                <select
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                >
                  <option>Pro Return &amp; Fix</option>
                  <option>Escrow Deposit Refund</option>
                  <option>Partial Refund / Price Adjustment</option>
                  <option>Platform Investigation &amp; Account Review</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Describe What Happened *
              </label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Include dates, agreed quote amount, what went wrong, and any steps you already took with the pro..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">
                <Upload className="w-4 h-4 text-blue-600" />
                {photoName ? `Attached: ${photoName}` : 'Attach Photo Evidence (optional)'}
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
              >
                {submitting ? 'Submitting Case...' : 'Submit Remediation Case'}
              </button>
            </div>
          </form>

          {/* My Remediation Cases */}
          <div className="space-y-4">
            <h2 className="font-display text-lg font-extrabold text-slate-900">
              Your Remediation Cases ({cases.length})
            </h2>
            {cases.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                You have no open or past remediation cases.
              </div>
            ) : (
              cases.map((c) => (
                <div
                  key={c.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-extrabold text-blue-700">
                        {c.case_ref}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          STATUS_BADGE[c.status] || STATUS_BADGE.open
                        }`}
                      >
                        {c.status.replace('_', ' ')}
                      </span>
                      <span className="text-xs font-bold text-slate-800">{c.issue_category}</span>
                    </div>
                    <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {c.created_at?.slice(0, 10)}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600">
                    <strong>Pro:</strong> {c.pro_business_name || c.business_name || 'Not specified'} •{' '}
                    <strong>Desired Outcome:</strong> {c.desired_outcome}
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{c.description}</p>

                  {c.evidence_photo_url && (
                    <a
                      href={c.evidence_photo_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block"
                    >
                      <img
                        src={c.evidence_photo_url}
                        alt="Case evidence"
                        className="h-24 rounded-xl border border-slate-200 object-cover"
                      />
                    </a>
                  )}

                  {c.resolution_notes && (
                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                      <strong>ContiList Remediation Update:</strong> {c.resolution_notes}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="p-4 rounded-2xl bg-slate-100 border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <div>
              <strong>Neutral Remediation Notice:</strong> ContiList.com facilitates communication,
              escrow holds/refunds, and platform enforcement (including pro warnings and account
              suspensions). All professionals are independent contractors; ContiList does not
              assume legal liability for workmanship or property claims. See{' '}
              <Link to="/terms" className="text-blue-600 font-semibold hover:underline">
                Terms &amp; Conditions
              </Link>
              .
            </div>
          </div>
        </>
      )}
    </div>
  );
}
