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
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { ServiceRequest } from '../types';

const STATUS_STYLES: Record<string, string> = {
  open: 'bg-blue-50 text-blue-700 border-blue-200',
  quoted: 'bg-amber-50 text-amber-800 border-amber-200',
  hired: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-slate-100 text-slate-700 border-slate-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
};

export function CustomerDashboardPage() {
  const { user, demoLogin } = useAuth();
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState('');

  const loadRequests = () => {
    setLoading(true);
    api<ServiceRequest[]>('/api/requests/mine')
      .then(setRequests)
      .catch(() => setRequests([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user) loadRequests();
    else setLoading(false);
  }, [user]);

  const handleAcceptQuote = async (quoteId: number) => {
    setActionMsg('');
    try {
      await api(`/api/quotes/${quoteId}/accept`, { method: 'PATCH' });
      setActionMsg('Quote accepted! You have hired this professional and can coordinate in Messages.');
      loadRequests();
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Could not accept quote.');
    }
  };

  const handleMarkComplete = async (reqId: number) => {
    try {
      await api(`/api/requests/${reqId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'completed' }),
      });
      loadRequests();
    } catch {
      // ignore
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
            Track incoming quotes, hire professionals, and message pros from your ContiList dashboard.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/login"
              className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
            >
              Log In
            </Link>
            <button
              type="button"
              onClick={() => demoLogin('customer')}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Try Demo Customer
            </button>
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
            Compare quotes from local professionals and hire your favorite pro.
          </p>
        </div>
        <Link
          to="/request"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm shadow-blue-600/20 transition-colors"
        >
          <Plus className="w-4 h-4" /> Post New Request
        </Link>
      </div>

      {actionMsg && (
        <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          {actionMsg}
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
            Post what you need in under 60 seconds and receive free, tailored quotes from vetted local pros.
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

                  {req.status === 'hired' && (
                    <button
                      type="button"
                      onClick={() => handleMarkComplete(req.id)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Mark Project Completed
                    </button>
                  )}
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
                    Local professionals are reviewing your request. Quotes typically arrive within 1 hour.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {req.quotes.map((q) => (
                      <div
                        key={q.id}
                        className={`bg-white rounded-2xl border p-5 flex flex-col justify-between ${
                          q.status === 'accepted'
                            ? 'border-emerald-400 ring-1 ring-emerald-400/40'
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

                          <p className="text-sm text-slate-600 mb-4 leading-relaxed">
                            "{q.message}"
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                          <Link
                            to={`/messages?quote=${q.id}`}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                          >
                            <MessageSquare className="w-3.5 h-3.5" /> Message
                          </Link>

                          {q.status === 'accepted' ? (
                            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Hired
                            </span>
                          ) : q.status === 'sent' && req.status !== 'hired' && req.status !== 'completed' ? (
                            <button
                              type="button"
                              onClick={() => handleAcceptQuote(q.id)}
                              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                            >
                              Hire Pro
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400 capitalize">{q.status}</span>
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
    </div>
  );
}
