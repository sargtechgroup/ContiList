import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Car, Send, CheckCircle2, Layers } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { LocationAutocomplete } from '../components/LocationAutocomplete';
import type { ServiceItem } from '../types';

interface FleetBatch {
  id: number;
  fleet_name: string;
  vehicle_count: number;
  service_name: string;
  location: string;
  notes: string;
  request_status: string;
  quotes_count: number;
  created_at: string;
}

export function FleetPortalPage() {
  const { user } = useAuth();
  const [batches, setBatches] = useState<FleetBatch[]>([]);
  const [autoServices, setAutoServices] = useState<ServiceItem[]>([]);
  const [fleetName, setFleetName] = useState('');
  const [vehicleCount, setVehicleCount] = useState(10);
  const [serviceSlug, setServiceSlug] = useState('auto-detailing');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');

  const loadData = () => {
    api<ServiceItem[]>('/api/services')
      .then((svcs) => {
        const auto = svcs.filter((s) => s.category_slug === 'auto-services');
        setAutoServices(auto.length > 0 ? auto : svcs);
      })
      .catch(() => {});
    if (user) {
      api<FleetBatch[]>('/api/fleet-portal/batches').then(setBatches).catch(() => {});
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMsg('');
    try {
      await api('/api/fleet-portal/dispatch', {
        method: 'POST',
        body: JSON.stringify({
          fleet_name: fleetName,
          vehicle_count: vehicleCount,
          service_slug: serviceSlug,
          location,
          notes,
        }),
      });
      setNotes('');
      setMsg(`Commercial fleet batch for ${vehicleCount} vehicles dispatched! Local auto pros are quoting now.`);
      loadData();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Could not dispatch fleet batch.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold mb-2">
            <Car className="w-3.5 h-3.5" /> Auto Fleet & Dealership Bulk Portal
          </div>
          <h1 className="font-display text-3xl font-extrabold text-slate-900">
            Batch Auto Detailing, Brakes, Oil & Glass Quotes
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Built for used-car dealerships, delivery vans, and rideshare fleets. Request bulk
            pricing for 5 to 500 vehicles in 1 submission.
          </p>
        </div>
        {user && (
          <Link
            to="/dashboard"
            className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
          >
            Compare Fleet Quotes
          </Link>
        )}
      </div>

      {!user ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Sign in to submit Commercial Auto Fleet Requests
          </h2>
          <Link
            to="/signup"
            className="inline-flex px-6 py-3 rounded-xl bg-blue-600 text-white text-sm font-bold"
          >
            Create Free Fleet Account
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
            onSubmit={handleDispatch}
            className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4"
          >
            <h2 className="font-display text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" /> Submit Bulk Vehicle Request
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Dealership / Fleet Name *
                </label>
                <input
                  type="text"
                  required
                  value={fleetName}
                  onChange={(e) => setFleetName(e.target.value)}
                  placeholder="e.g. Northside Auto Sales"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Number of Vehicles *
                </label>
                <input
                  type="number"
                  min={2}
                  max={500}
                  required
                  value={vehicleCount}
                  onChange={(e) => setVehicleCount(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Auto Service Needed *
                </label>
                <select
                  value={serviceSlug}
                  onChange={(e) => setServiceSlug(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  {autoServices.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Lot / Yard City (Canada or USA) *
              </label>
              <LocationAutocomplete
                value={location}
                onChange={setLocation}
                placeholder="e.g. Edmonton, AB or Dallas, TX"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Vehicle Types & Service Details
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. 12 SUVs & sedans needing full interior/exterior detailing on-lot every Friday..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Dispatching Batch...' : `Request Bulk Quotes for ${vehicleCount} Vehicles`}
            </button>
          </form>

          {batches.length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-3">
              <h3 className="font-display font-bold text-base text-slate-900">
                Dispatched Fleet Batches ({batches.length})
              </h3>
              <div className="space-y-2">
                {batches.map((b) => (
                  <div
                    key={b.id}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        {b.fleet_name} • {b.vehicle_count} Vehicles ({b.service_name})
                      </div>
                      <div className="text-slate-500 mt-0.5">{b.location}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 font-semibold">
                        {b.quotes_count || 0} quote(s)
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold uppercase">
                        {b.request_status || 'open'}
                      </span>
                    </div>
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
