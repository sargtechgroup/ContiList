import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  MapPin,
  Clock,
  DollarSign,
  Star,
  CheckCircle2,
  MessageSquare,
  ShieldCheck,
  Inbox,
  RotateCcw,
  XCircle,
  ThumbsDown,
  X,
  Camera,
  Copy,
  Lock,
  Sparkles,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { Quote, ServiceRequest } from '../types';

const STATUS_STYLES: Record<string, string> = {
  open: 'bg-blue-50 text-blue-700 border-blue-200',
  quoted: 'bg-amber-50 text-amber-800 border-amber-200',
  hired: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-slate-100 text-slate-700 border-slate-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
};

export function CustomerDashboardPage() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState('');

  // Decline / disagree with price modal
  const [decliningQuote, setDecliningQuote] = useState<Quote | null>(null);
  const [declineReason, setDeclineReason] = useState('Price is too high');
  const [counterPrice, setCounterPrice] = useState('');
  const [declineNote, setDeclineNote] = useState('');
  const [declining, setDeclining] = useState(false);

  // Photo lightbox
  const [zoomPhotoUrl, setZoomPhotoUrl] = useState<string | null>(null);
  const [copiedUuid, setCopiedUuid] = useState(false);

  // Automated review reminders & inline review modal
  const [pendingReviews, setPendingReviews] = useState<
    Array<{
      request_id: number;
      request_title: string;
      service_name: string;
      pro_id: number;
      business_name: string;
    }>
  >([]);
  const [reviewingJob, setReviewingJob] = useState<{
    request_id: number;
    request_title: string;
    service_name: string;
    pro_id: number;
    business_name: string;
  } | null>(null);
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revSubmitting, setRevSubmitting] = useState(false);

  // In-Platform Job Deposit / Escrow (2% fee) modal
  const [escrowQuote, setEscrowQuote] = useState<Quote | null>(null);
  const [escrowAmount, setEscrowAmount] = useState('');
  const [escrowNotes, setEscrowNotes] = useState('');
  const [escrowSubmitting, setEscrowSubmitting] = useState(false);

  const loadRequests = () => {
    setLoading(true);
    Promise.all([
      api<ServiceRequest[]>('/api/requests/mine'),
      api<
        Array<{
          request_id: number;
          request_title: string;
          service_name: string;
          pro_id: number;
          business_name: string;
        }>
      >('/api/reviews/pending').catch(() => []),
    ])
      .then(([reqs, pend]) => {
        setRequests(reqs);
        setPendingReviews(Array.isArray(pend) ? pend : []);
      })
      .catch(() => setRequests([]))
      .finally(() => setLoading(false));
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewingJob) return;
    setRevSubmitting(true);
    setActionMsg('');
    try {
      await api(`/api/pros/${reviewingJob.pro_id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({
          rating: revRating,
          title: revTitle,
          comment: revComment,
          service_name: reviewingJob.service_name,
          request_id: reviewingJob.request_id,
        }),
      });
      setReviewingJob(null);
      setRevTitle('');
      setRevComment('');
      setRevRating(5);
      setActionMsg('Thank you! Your verified review has been published.');
      loadRequests();
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Could not submit review.');
    } finally {
      setRevSubmitting(false);
    }
  };

  const handleFundEscrow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!escrowQuote) return;
    setEscrowSubmitting(true);
    setActionMsg('');
    try {
      const res = await api<{ deposit: { payment_ref: string; deposit_amount_usd: number; platform_fee_usd: number } }>(
        '/api/escrow/deposits',
        {
          method: 'POST',
          body: JSON.stringify({
            quote_id: escrowQuote.id,
            deposit_amount_usd: Number(escrowAmount),
            notes: escrowNotes,
          }),
        }
      );
      setEscrowQuote(null);
      setEscrowAmount('');
      setEscrowNotes('');
      setActionMsg(
        `Escrow Protected (${res.deposit.payment_ref}): $${res.deposit.deposit_amount_usd.toFixed(2)} held safely (2% fee: $${res.deposit.platform_fee_usd.toFixed(2)}). Release funds once the work is completed!`
      );
      loadRequests();
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Could not create escrow deposit.');
    } finally {
      setEscrowSubmitting(false);
    }
  };

  const handleReleaseEscrow = async (escrowId: number) => {
    setActionMsg('');
    try {
      await api(`/api/escrow/deposits/${escrowId}/release`, { method: 'PATCH' });
      setActionMsg('Escrow funds released to your professional! Don’t forget to leave a verified review.');
      loadRequests();
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Could not release escrow funds.');
    }
  };

  useEffect(() => {
    if (user) loadRequests();
    else setLoading(false);
  }, [user]);

  const handleAcceptQuote = async (quoteId: number) => {
    setActionMsg('');
    try {
      await api(`/api/quotes/${quoteId}/accept`, { method: 'PATCH' });
      setActionMsg(
        'Quote accepted! You have hired this professional and can coordinate in Messages.'
      );
      loadRequests();
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Could not accept quote.');
    }
  };

  const handleDeclineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!decliningQuote) return;
    setDeclining(true);
    setActionMsg('');
    try {
      await api(`/api/quotes/${decliningQuote.id}/decline`, {
        method: 'PATCH',
        body: JSON.stringify({
          reason: declineReason,
          counter_price: counterPrice,
          note: declineNote,
        }),
      });
      setDecliningQuote(null);
      setCounterPrice('');
      setDeclineNote('');
      setActionMsg(
        'Quote declined and your feedback was sent to the pro. Your request remains open for other quotes, or you can repost it anytime.'
      );
      loadRequests();
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Could not decline quote.');
    } finally {
      setDeclining(false);
    }
  };

  const handleUpdateStatus = async (reqId: number, status: 'completed' | 'cancelled' | 'open') => {
    setActionMsg('');
    try {
      await api(`/api/requests/${reqId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setActionMsg(
        status === 'cancelled'
          ? 'Request cancelled. You can repost it anytime if you still need this service.'
          : status === 'completed'
          ? 'Project marked as completed!'
          : 'Request reopened for new quotes.'
      );
      loadRequests();
    } catch {
      // ignore
    }
  };

  const handleRepost = async (reqId: number) => {
    setActionMsg('');
    try {
      await api(`/api/requests/${reqId}/repost`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setActionMsg(
        'Service request reposted! New local professionals can now see your request, specs, and photos and send fresh quotes.'
      );
      loadRequests();
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Could not repost request.');
    }
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-3xl border border-slate-200 p-8">
          <h1 className="font-display text-2xl font-extrabold text-slate-900 mb-2">
            Sign in to view your requests
          </h1>
          <p className="text-sm text-slate-600 mb-6">
            Track incoming quotes, hire or decline professionals, repost requests, and message pros
            from your ContiList dashboard.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/login"
              className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
            >
              Log In
            </Link>
            <Link
              to="/signup"
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50"
            >
              Create Free Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            My Service Requests
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Compare quotes, hire a pro, decline quotes you disagree with, or repost your request
            anytime.
          </p>
          {user.uuid && (
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(user.uuid);
                setCopiedUuid(true);
                setTimeout(() => setCopiedUuid(false), 1800);
              }}
              className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-[11px] font-mono text-slate-600 cursor-pointer"
              title="Click to copy your Account UUID"
            >
              <span>Account UUID: {user.uuid}</span>
              <Copy className="w-3 h-3 text-slate-400" />
              {copiedUuid && <span className="text-emerald-600 font-sans font-semibold">Copied!</span>}
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/remediation"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors"
          >
            Remediation Center
          </Link>
          <Link
            to="/request"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm shadow-blue-600/20 transition-colors"
          >
            <Plus className="w-4 h-4" /> Post New Request
          </Link>
        </div>
      </div>

      {actionMsg && (
        <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            {actionMsg}
          </span>
          <button type="button" onClick={() => setActionMsg('')} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* AUTOMATED REVIEW REMINDER BANNER */}
      {pendingReviews.length > 0 && (
        <div className="mb-6 p-5 rounded-3xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
                Review Reminder • Help Local Homeowners
              </div>
              <h3 className="font-display font-bold text-base text-slate-900 mt-0.5">
                How did {pendingReviews[0].business_name} do on &ldquo;{pendingReviews[0].request_title}&rdquo;?
              </h3>
              <p className="text-xs text-slate-600">
                Takes 30 seconds — your verified rating helps keep ContiList pros accountable.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setReviewingJob(pendingReviews[0]);
              setRevRating(5);
              setRevTitle('');
              setRevComment('');
            }}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold cursor-pointer shrink-0"
          >
            Leave Verified Review
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-44 rounded-3xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4">
            <Inbox className="w-7 h-7" />
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900 mb-2">
            No service requests yet
          </h2>
          <p className="text-sm text-slate-600 mb-6 max-w-md mx-auto">
            Post what you need in under 60 seconds — including photos and custom details — and
            receive free quotes from vetted local pros.
          </p>
          <Link
            to="/request"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> Get Free Quotes
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {requests.map((req) => (
            <div
              key={req.id}
              className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm"
            >
              <div className="p-6 border-b border-slate-100">
                <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                        {req.service_name}
                      </span>
                      <span
                        className={`text-[11px] font-semibold uppercase px-2.5 py-0.5 rounded-full border ${
                          STATUS_STYLES[req.status] || STATUS_STYLES.open
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      {req.title}
                    </h2>
                  </div>

                  {/* Request Actions: Complete / Cancel / Repost */}
                  <div className="flex flex-wrap items-center gap-2">
                    {req.status === 'hired' && (
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(req.id, 'completed')}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Mark Completed
                      </button>
                    )}

                    {(req.status === 'open' || req.status === 'quoted') && (
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(req.id, 'cancelled')}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 hover:border-red-300 hover:bg-red-50 hover:text-red-700 text-slate-600 text-xs font-semibold cursor-pointer transition-colors"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Cancel Request
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleRepost(req.id)}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
                      title="Repost this service request to get fresh quotes"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Repost Service
                    </button>
                  </div>
                </div>

                {req.description && (
                  <p className="text-sm text-slate-600 mb-4 leading-relaxed">
                    {req.description}
                  </p>
                )}

                {req.answers && Object.keys(req.answers).length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {Object.entries(req.answers).map(([k, v]) => {
                      const prettyKey = k
                        .replace(/([a-z])([A-Z])/g, '$1 $2')
                        .replace(/^./, (c) => c.toUpperCase());
                      return (
                        <span
                          key={k}
                          className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium"
                        >
                          <span className="text-slate-500">{prettyKey}:</span> {v}
                        </span>
                      );
                    })}
                  </div>
                )}

                {/* Customer Uploaded Project Photos */}
                {req.photos && req.photos.length > 0 && (
                  <div className="mb-4">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1">
                      <Camera className="w-3.5 h-3.5" /> Attached Project Photos ({req.photos.length})
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {req.photos.map((ph) => (
                        <button
                          key={ph.id}
                          type="button"
                          onClick={() => setZoomPhotoUrl(ph.image_url)}
                          className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 hover:border-blue-400 cursor-pointer transition-colors"
                        >
                          <img
                            src={ph.image_url}
                            alt={ph.caption || req.title}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {req.location}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5" /> Budget: {req.budget}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {req.timeline}
                  </span>
                </div>
              </div>

              {/* Incoming Quotes */}
              <div className="bg-slate-50/70 p-6">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Received Quotes ({req.quotes?.length || 0})
                </h3>

                {!req.quotes || req.quotes.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Local professionals are reviewing your request. Quotes typically arrive within
                    1 hour.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {req.quotes.map((q) => (
                      <div
                        key={q.id}
                        className={`bg-white rounded-2xl border p-5 flex flex-col justify-between ${
                          q.status === 'accepted'
                            ? 'border-emerald-400 ring-1 ring-emerald-400/40'
                            : q.status === 'declined'
                            ? 'border-slate-200 opacity-80'
                            : 'border-slate-200'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2 mb-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className="w-10 h-10 rounded-xl text-white font-bold text-xs flex items-center justify-center shrink-0"
                                style={{ backgroundColor: q.pro_color || '#2563eb' }}
                              >
                                {(q.business_name || 'PR').slice(0, 2).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <Link
                                  to={`/pros/${q.pro_id}`}
                                  className="font-bold text-sm text-slate-900 hover:text-blue-600 flex items-center gap-1 truncate"
                                >
                                  {q.business_name}
                                  <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                </Link>
                                <div className="text-xs text-slate-500 flex items-center gap-1.5">
                                  <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                                  <span className="font-semibold text-slate-800">
                                    {Number(q.rating || 5).toFixed(1)}
                                  </span>
                                  <span>({q.reviews_count || 0})</span>
                                </div>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <div className="text-[10px] uppercase font-semibold text-slate-400">
                                Quote
                              </div>
                              <div className="text-sm font-extrabold text-slate-900">
                                {q.price_estimate}
                              </div>
                            </div>
                          </div>

                          <p className="text-sm text-slate-600 mb-3 leading-relaxed">
                            "{q.message}"
                          </p>

                          {q.pro_deals && q.pro_deals.length > 0 && (
                            <div className="mb-3 space-y-1.5">
                              {q.pro_deals.map((d) => (
                                <div
                                  key={d.id}
                                  className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-2 text-xs"
                                >
                                  <div>
                                    <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-extrabold uppercase mr-1.5">
                                      {d.discount_badge}
                                    </span>
                                    <strong className="text-slate-900">{d.title}</strong>{' '}
                                    <span className="text-emerald-700 font-bold">
                                      (${d.deal_price})
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        const res = await api<{ voucher_code: string; business_name: string }>(
                                          `/api/deals/${d.id}/claim`,
                                          { method: 'POST', body: JSON.stringify({}) }
                                        );
                                        setActionMsg(
                                          `Voucher Claimed for ${res.business_name}: ${res.voucher_code} — mention this code in Messages!`
                                        );
                                      } catch (err) {
                                        setActionMsg(err instanceof Error ? err.message : 'Could not claim coupon.');
                                      }
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                                  >
                                    Claim Coupon
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          {q.status === 'declined' && (q.decline_reason || q.counter_price) && (
                            <div className="mb-3 p-2.5 rounded-xl bg-red-50/70 border border-red-200/70 text-xs text-red-800">
                              <strong>Declined:</strong> {q.decline_reason || 'Price disagreed'}
                              {q.counter_price && (
                                <span className="ml-1.5">
                                  • Your target: <strong>{q.counter_price}</strong>
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                          <Link
                            to={`/messages?quote=${q.id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                          >
                            <MessageSquare className="w-3.5 h-3.5" /> Message
                          </Link>

                          {q.status === 'accepted' ? (
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Hired
                              </span>
                              {!q.escrow_status ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEscrowQuote(q);
                                    setEscrowAmount('');
                                    setEscrowNotes('');
                                  }}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                                >
                                  <Lock className="w-3 h-3 text-amber-400" /> Pay Deposit Safely (2% Escrow)
                                </button>
                              ) : q.escrow_status === 'held_in_escrow' && q.escrow_id ? (
                                <button
                                  type="button"
                                  onClick={() => handleReleaseEscrow(q.escrow_id!)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                                >
                                  <Lock className="w-3 h-3" /> Release ${Number(q.escrow_amount || 0).toFixed(0)} Escrow
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-blue-50 text-blue-700 text-[11px] font-bold">
                                  <Lock className="w-3 h-3" /> Escrow Released (${Number(q.escrow_amount || 0).toFixed(0)})
                                </span>
                              )}
                            </div>
                          ) : q.status === 'sent' &&
                            req.status !== 'hired' &&
                            req.status !== 'completed' &&
                            req.status !== 'cancelled' ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setDecliningQuote(q);
                                  setDeclineReason('Price is too high');
                                  setCounterPrice('');
                                  setDeclineNote('');
                                }}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 hover:border-red-300 hover:bg-red-50 hover:text-red-700 text-slate-600 text-xs font-semibold cursor-pointer transition-colors"
                              >
                                <ThumbsDown className="w-3.5 h-3.5" /> Decline / Counter
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAcceptQuote(q.id)}
                                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                              >
                                Hire Pro
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs font-semibold text-slate-400 capitalize">
                              {q.status}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-8 p-4 rounded-2xl bg-slate-100 border border-slate-200 text-xs text-slate-500 leading-relaxed">
        <strong>Independent Contractor Notice:</strong> Professionals on ContiList.com are
        independent businesses, not employees or agents of ContiList. ContiList.com is a neutral
        lead-matching platform and holds no responsibility for workmanship, pricing, licensing,
        insurance, or disputes. Always confirm credentials and get a written agreement before work
        begins. See our{' '}
        <Link to="/terms" className="text-blue-600 font-semibold hover:underline">
          Terms & Conditions
        </Link>
        .
      </div>

      {/* DECLINE / DISAGREE WITH PRICE MODAL */}
      {decliningQuote && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-200">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  Decline Quote / Disagree with Price
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {decliningQuote.business_name} quoted{' '}
                  <strong className="text-slate-800">{decliningQuote.price_estimate}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDecliningQuote(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleDeclineSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Reason for declining
                </label>
                <select
                  value={declineReason}
                  onChange={(e) => setDeclineReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-blue-500"
                >
                  <option>Price is too high</option>
                  <option>Outside my budget</option>
                  <option>Need a different scope / timeline</option>
                  <option>Chose another professional</option>
                  <option>No longer need this service</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Your target / counter price (optional)
                </label>
                <input
                  type="text"
                  value={counterPrice}
                  onChange={(e) => setCounterPrice(e.target.value)}
                  placeholder="e.g. $120 flat rate or under $1,500"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Note to pro (optional)
                </label>
                <textarea
                  rows={3}
                  value={declineNote}
                  onChange={(e) => setDeclineNote(e.target.value)}
                  placeholder="Let the pro know if you'd like them to revise their quote or if you're passing..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDecliningQuote(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={declining}
                  className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  {declining ? 'Declining...' : 'Decline Quote'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ESCROW DEPOSIT MODAL (2% FEE) */}
      {escrowQuote && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-200">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <div className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase text-blue-700 mb-1">
                  <Lock className="w-3.5 h-3.5" /> ContiList Safe Escrow (2% Fee)
                </div>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  Protect Your Job Deposit
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pro: <strong>{escrowQuote.business_name}</strong> • Quote: {escrowQuote.price_estimate}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEscrowQuote(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFundEscrow} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Deposit Amount (USD, $50 – $50,000) *
                </label>
                <input
                  type="number"
                  min={50}
                  max={50000}
                  step="0.01"
                  required
                  value={escrowAmount}
                  onChange={(e) => setEscrowAmount(e.target.value)}
                  placeholder="e.g. 1500"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              {Number(escrowAmount) >= 50 && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <div className="flex justify-between text-slate-600">
                    <span>Deposit Held in Escrow:</span>
                    <strong className="text-slate-900">${Number(escrowAmount).toFixed(2)}</strong>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>ContiList Escrow Protection Fee (2%):</span>
                    <strong className="text-blue-700">${(Number(escrowAmount) * 0.02).toFixed(2)}</strong>
                  </div>
                  <div className="flex justify-between text-slate-700 pt-1 border-t border-slate-200">
                    <span>Net Payout to Pro on Release:</span>
                    <strong className="text-emerald-700">${(Number(escrowAmount) * 0.98).toFixed(2)}</strong>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Milestone / Release Condition (optional)
                </label>
                <input
                  type="text"
                  value={escrowNotes}
                  onChange={(e) => setEscrowNotes(e.target.value)}
                  placeholder="e.g. Release upon furnace installation & inspection"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEscrowQuote(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={escrowSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  {escrowSubmitting ? 'Securing...' : 'Hold Deposit in Escrow'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LEAVE VERIFIED REVIEW MODAL */}
      {reviewingJob && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-200">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  Rate {reviewingJob.business_name}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Project: {reviewingJob.request_title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewingJob(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Star Rating
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRevRating(n)}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          n <= revRating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Review Headline *
                </label>
                <input
                  type="text"
                  required
                  value={revTitle}
                  onChange={(e) => setRevTitle(e.target.value)}
                  placeholder="e.g. Fast, clean, and fair pricing!"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Your Experience *
                </label>
                <textarea
                  rows={3}
                  required
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="Share how the work went (no phone numbers or emails)..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReviewingJob(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={revSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-slate-950 text-sm font-extrabold cursor-pointer"
                >
                  {revSubmitting ? 'Publishing...' : 'Publish Verified Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PHOTO ZOOM MODAL */}
      {zoomPhotoUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4"
          onClick={() => setZoomPhotoUrl(null)}
        >
          <button
            type="button"
            onClick={() => setZoomPhotoUrl(null)}
            className="absolute top-5 right-5 p-2 rounded-full bg-slate-900/80 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={zoomPhotoUrl}
            alt="Project photo"
            className="max-h-[85vh] max-w-full rounded-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
