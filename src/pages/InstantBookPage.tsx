import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Zap, CheckCircle2, X, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { LocationAutocomplete } from '../components/LocationAutocomplete';

interface InstantPackage {
  id: string;
  service_slug: string;
  service_name: string;
  package_name: string;
  fixed_price_usd: number;
  badge: string;
}

interface InstantBooking {
  id: number;
  package_name: string;
  fixed_price_usd: number;
  location: string;
  preferred_date: string;
  booking_ref: string;
  status: string;
}

export function InstantBookPage() {
  const { user } = useAuth();
  const [packages, setPackages] = useState<InstantPackage[]>([]);
  const [bookings, setBookings] = useState<InstantBooking[]>([]);
  const [selected, setSelected] = useState<InstantPackage | null>(null);
  const [location, setLocation] = useState('');
  const [preferredDate, setPreferredDate] = useState('Tomorrow Morning');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');

  const load = () => {
    api<InstantPackage[]>('/api/instant-book/packages').then(setPackages).catch(() => {});
    if (user) {
      api<InstantBooking[]>('/api/instant-book/mine').then(setBookings).catch(() => {});
    }
  };

  useEffect(() => {
    load();
  }, [user]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    setMsg('');
    try {
      const res = await api<{ booking: InstantBooking }>('/api/instant-book', {
        method: 'POST',
        body: JSON.stringify({
          package_id: selected.id,
          location,
          preferred_date: preferredDate,
          notes,
        }),
      });
      setSelected(null);
      setNotes('');
      setMsg(
        `Instant Booking Confirmed (${res.booking.booking_ref})! Dispatched to the nearest verified local pro.`
      );
      load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Could not complete instant booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold mb-3">
          <Zap className="w-3.5 h-3.5" /> Fixed-Price Instant Book
        </div>
        <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-slate-900">
          Book Standardized Home & Auto Jobs Instantly
        </h1>
        <p className="text-base text-slate-600 mt-3">
          Skip waiting for quotes — lock in transparent flat-rate pricing and ContiList dispatches a
          verified local pro directly to your door.
        </p>
      </div>

      {msg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {msg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {packages.map((pkg) => (
          <div
            key={pkg.id}
            className="bg-white rounded-3xl border border-slate-200 p-6 flex flex-col justify-between shadow-sm hover:border-blue-400 transition-colors"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold uppercase text-blue-600">{pkg.service_name}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-extrabold uppercase">
                  {pkg.badge}
                </span>
              </div>
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                {pkg.package_name}
              </h2>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="font-display text-3xl font-extrabold text-slate-900">
                  ${pkg.fixed_price_usd}
                </span>
                <span className="text-xs text-slate-500 font-semibold">flat rate</span>
              </div>
              <div className="mt-3 text-xs text-slate-500 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" /> Dispatched to vetted
                local pro
              </div>
            </div>

            {user ? (
              <button
                type="button"
                onClick={() => setSelected(pkg)}
                className="mt-6 w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold cursor-pointer"
              >
                Book Now — ${pkg.fixed_price_usd}
              </button>
            ) : (
              <Link
                to="/signup"
                className="mt-6 block text-center w-full py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold"
              >
                Sign In to Book
              </Link>
            )}
          </div>
        ))}
      </div>

      {bookings.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-3">
          <h3 className="font-display font-bold text-lg text-slate-900">
            Your Instant Bookings ({bookings.length})
          </h3>
          <div className="space-y-2">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-mono font-bold text-blue-700 mr-2">{b.booking_ref}</span>
                  <strong className="text-slate-900">{b.package_name}</strong> — ${b.fixed_price_usd}
                  <div className="text-slate-500 mt-0.5">
                    {b.location} • {b.preferred_date}
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold uppercase">
                  {b.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  Confirm Instant Book
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selected.package_name} — <strong>${selected.fixed_price_usd} flat rate</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleBook} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Service Address / City *
                </label>
                <LocationAutocomplete
                  value={location}
                  onChange={setLocation}
                  placeholder="Enter your city or address (Canada / USA)"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Preferred Time Window
                </label>
                <select
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option>Today (ASAP)</option>
                  <option>Tomorrow Morning</option>
                  <option>Tomorrow Afternoon</option>
                  <option>This Weekend</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Special Instructions (optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Gate code, vehicle make/model, or access notes..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
              >
                {submitting ? 'Confirming...' : `Confirm & Dispatch — $${selected.fixed_price_usd}`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
