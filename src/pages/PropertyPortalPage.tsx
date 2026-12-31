import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Plus, Trash2, Send, CheckCircle2, AlertTriangle, MapPin } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { LocationAutocomplete } from '../components/LocationAutocomplete';
import type { ServiceItem } from '../types';

interface ManagedProperty {
  id: number;
  property_name: string;
  address: string;
  units_count: number;
  property_type: string;
}

interface DispatchedRequest {
  id: number;
  title: string;
  service_name: string;
  location: string;
  status: string;
  is_urgent: number;
  quotes_count: number;
  created_at: string;
}

export function PropertyPortalPage() {
  const { user } = useAuth();
  const [properties, setProperties] = useState<ManagedProperty[]>([]);
  const [requests, setRequests] = useState<DispatchedRequest[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [msg, setMsg] = useState('');

  // Add property form
  const [propName, setPropName] = useState('');
  const [propAddress, setPropAddress] = useState('');
  const [unitsCount, setUnitsCount] = useState(24);
  const [propType, setPropType] = useState('Apartment Building');

  // Dispatch work order form
  const [selectedPropId, setSelectedPropId] = useState<number>(0);
  const [unitLabel, setUnitLabel] = useState('');
  const [serviceSlug, setServiceSlug] = useState('plumbing');
  const [workTitle, setWorkTitle] = useState('');
  const [workDesc, setWorkDesc] = useState('');
  const [isUrgent, setIsUrgent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadData = () => {
    api<ServiceItem[]>('/api/services').then(setServices).catch(() => {});
    if (!user) return;
    api<{ properties: ManagedProperty[]; requests: DispatchedRequest[] }>('/api/property-portal/properties')
      .then((res) => {
        setProperties(res.properties);
        setRequests(res.requests);
        if (res.properties.length > 0 && !selectedPropId) {
          setSelectedPropId(res.properties[0].id);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const handleAddProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      const created = await api<ManagedProperty>('/api/property-portal/properties', {
        method: 'POST',
        body: JSON.stringify({
          property_name: propName,
          address: propAddress,
          units_count: unitsCount,
          property_type: propType,
        }),
      });
      setPropName('');
      setPropAddress('');
      setSelectedPropId(created.id);
      setMsg(`Added "${created.property_name}" (${created.units_count} units) to your portfolio.`);
      loadData();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Could not add property.');
    }
  };

  const handleDeleteProperty = async (id: number) => {
    await api(`/api/property-portal/properties/${id}`, { method: 'DELETE' });
    loadData();
  };

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPropId) return;
    setSubmitting(true);
    setMsg('');
    try {
      await api('/api/property-portal/dispatch', {
        method: 'POST',
        body: JSON.stringify({
          property_id: selectedPropId,
          unit_label: unitLabel,
          service_slug: serviceSlug,
          title: workTitle,
          description: workDesc,
          is_urgent: isUrgent,
        }),
      });
      setUnitLabel('');
      setWorkTitle('');
      setWorkDesc('');
      setIsUrgent(false);
      setMsg('Work order dispatched! Matched local trade pros are being notified now.');
      loadData();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Could not dispatch work order.');
    } finally {
      setSubmitting(false);
    }
  };

  const totalUnits = properties.reduce((acc, p) => acc + Number(p.units_count || 0), 0);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold mb-2">
            <Building2 className="w-3.5 h-3.5" /> Property Manager Multi-Unit Portal
          </div>
          <h1 className="font-display text-3xl font-extrabold text-slate-900">
            Manage Buildings & Dispatch Local Trades
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            100% free for landlords, condo boards, and property managers. Save all your properties
            once and dispatch plumbing, HVAC, carpet cleaning, locksmith & handyman work orders in
            seconds.
          </p>
        </div>
        {user && (
          <div className="flex items-center gap-3">
            <div className="px-4 py-2 rounded-2xl bg-white border border-slate-200 text-xs font-bold text-slate-700">
              {properties.length} Properties • {totalUnits} Units
            </div>
            <Link
              to="/dashboard"
              className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
            >
              View Incoming Quotes
            </Link>
          </div>
        )}
      </div>

      {!user ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Sign in to access your Multi-Unit Property Portal
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Create a free ContiList customer account to store your rental buildings and dispatch
            work orders to vetted local pros.
          </p>
          <Link
            to="/signup"
            className="inline-flex px-6 py-3 rounded-xl bg-blue-600 text-white text-sm font-bold"
          >
            Create Free Property Manager Account
          </Link>
        </div>
      ) : (
        <>
          {msg && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> {msg}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Add Property */}
            <form
              onSubmit={handleAddProperty}
              className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-blue-600" /> Add Managed Property
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={propName}
                  onChange={(e) => setPropName(e.target.value)}
                  placeholder="Building / Complex Name"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
                <select
                  value={propType}
                  onChange={(e) => setPropType(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option>Apartment Building</option>
                  <option>Condo / HOA</option>
                  <option>Townhome Complex</option>
                  <option>Commercial Plaza</option>
                  <option>Airbnb / Short-Term Portfolio</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <LocationAutocomplete
                    value={propAddress}
                    onChange={setPropAddress}
                    placeholder="Property address or city (Canada / USA)"
                  />
                </div>
                <input
                  type="number"
                  min={1}
                  max={2000}
                  value={unitsCount}
                  onChange={(e) => setUnitsCount(Number(e.target.value))}
                  placeholder="Units"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                Save Property to Portfolio
              </button>

              {properties.length > 0 && (
                <div className="pt-4 border-t border-slate-100 space-y-2">
                  {properties.map((p) => (
                    <div
                      key={p.id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-900">
                          {p.property_name} ({p.units_count} units)
                        </div>
                        <div className="text-slate-500 flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> {p.address}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteProperty(p.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </form>

            {/* 1-Click Work Order Dispatch */}
            <form
              onSubmit={handleDispatch}
              className="bg-white rounded-3xl border border-blue-200 p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <Send className="w-4 h-4 text-blue-600" /> Dispatch Maintenance Work Order
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  required
                  value={selectedPropId}
                  onChange={(e) => setSelectedPropId(Number(e.target.value))}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value={0}>Select property...</option>
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.property_name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={unitLabel}
                  onChange={(e) => setUnitLabel(e.target.value)}
                  placeholder="Unit # / Suite (optional)"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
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
              <input
                type="text"
                required
                value={workTitle}
                onChange={(e) => setWorkTitle(e.target.value)}
                placeholder="Work order summary (e.g. Furnace no heat in Unit 304)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
              <textarea
                rows={3}
                value={workDesc}
                onChange={(e) => setWorkDesc(e.target.value)}
                placeholder="Access instructions, scope of work (no phone numbers/emails)..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
              <label className="flex items-center gap-2 text-xs font-bold text-red-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isUrgent}
                  onChange={(e) => setIsUrgent(e.target.checked)}
                />
                <AlertTriangle className="w-3.5 h-3.5" /> Emergency — Need a Pro TODAY (Priority Dispatch)
              </label>
              <button
                type="submit"
                disabled={submitting || !selectedPropId}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
              >
                {submitting ? 'Dispatching...' : 'Dispatch Free Work Order to Local Pros'}
              </button>
            </form>
          </div>

          {/* Active Dispatched Work Orders */}
          {requests.length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-3">
              <h3 className="font-display font-bold text-base text-slate-900">
                Recent Work Orders ({requests.length})
              </h3>
              <div className="space-y-2">
                {requests.map((r) => (
                  <div
                    key={r.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-bold text-blue-600 mr-2">{r.service_name}</span>
                      <span className="font-bold text-slate-900">{r.title}</span>
                      <div className="text-slate-500 mt-0.5">{r.location}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 font-semibold text-slate-700">
                        {r.quotes_count} quote(s)
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold uppercase">
                        {r.status}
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
