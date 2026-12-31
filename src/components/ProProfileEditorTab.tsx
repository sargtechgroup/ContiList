import { useEffect, useState } from 'react';
import { Globe, ShieldCheck, Upload, Check, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import { api } from '../lib/api';
import { LocationAutocomplete } from './LocationAutocomplete';
import type { ProProfile, ServiceItem, User } from '../types';

export function ProProfileEditorTab({
  user,
  pro,
  onSaved,
}: {
  user: User;
  pro: ProProfile;
  onSaved: () => Promise<void>;
}) {
  const [allServices, setAllServices] = useState<ServiceItem[]>([]);
  const [bizName, setBizName] = useState(pro.business_name);
  const [tagline, setTagline] = useState(pro.tagline);
  const [bio, setBio] = useState(pro.bio);
  const [website, setWebsite] = useState(pro.website || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [location, setLocation] = useState(pro.location);
  const [serviceRadius, setServiceRadius] = useState(pro.service_radius_miles || 25);
  const [startingPrice, setStartingPrice] = useState(pro.starting_price);
  const [yearsExp, setYearsExp] = useState(pro.years_experience);
  const [crewSize, setCrewSize] = useState(pro.crew_size || 'Solo Pro');
  const [responseTime, setResponseTime] = useState(pro.response_time || 'Under 1 hour');
  const [emergencyService, setEmergencyService] = useState(Boolean(pro.emergency_service));
  const [freeEstimates, setFreeEstimates] = useState(pro.free_estimates !== false);
  const [selectedServices, setSelectedServices] = useState<string[]>(pro.services || []);

  // Vetting credentials
  const [licenseNumber, setLicenseNumber] = useState(pro.license_number || '');
  const [insuranceProvider, setInsuranceProvider] = useState(pro.insurance_provider || '');
  const [insurancePolicy, setInsurancePolicy] = useState(pro.insurance_policy || '');
  const [businessReg, setBusinessReg] = useState(pro.business_registration || '');
  const [vettingDocData, setVettingDocData] = useState('');
  const [vettingDocName, setVettingDocName] = useState('');

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api<ServiceItem[]>('/api/services')
      .then(setAllServices)
      .catch(() => {});
  }, []);

  const toggleService = (slug: string) => {
    setSelectedServices((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const handleVettingFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 6 * 1024 * 1024) return;
    setVettingDocName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setVettingDocData(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      const derivedCategories = Array.from(
        new Set(
          allServices
            .filter((s) => selectedServices.includes(s.slug) && s.category_slug)
            .map((s) => s.category_slug as string)
        )
      );
      await api('/api/pros/me', {
        method: 'PUT',
        body: JSON.stringify({
          business_name: bizName,
          tagline,
          bio,
          website,
          phone,
          location,
          service_radius_miles: serviceRadius,
          starting_price: startingPrice,
          years_experience: yearsExp,
          crew_size: crewSize,
          response_time: responseTime,
          emergency_service: emergencyService,
          free_estimates: freeEstimates,
          services: selectedServices,
          categories: derivedCategories.length > 0 ? derivedCategories : pro.categories,
          license_number: licenseNumber,
          insurance_provider: insuranceProvider,
          insurance_policy: insurancePolicy,
          business_registration: businessReg,
          vettingDocData: vettingDocData || undefined,
        }),
      });
      await onSaved();
      setVettingDocData('');
      setVettingDocName('');
      setMsg('Business profile, trade matching, and vetting credentials saved!');
    } catch {
      setMsg('Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const vStatus = pro.verification_status || (pro.verified ? 'verified' : 'pending');

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
      {/* Vetting Status Banner */}
      <div
        className={`rounded-2xl p-4 border flex items-start gap-3 ${
          vStatus === 'verified'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : vStatus === 'rejected'
            ? 'bg-red-50 border-red-200 text-red-900'
            : 'bg-amber-50 border-amber-200 text-amber-900'
        }`}
      >
        {vStatus === 'verified' ? (
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        ) : vStatus === 'rejected' ? (
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
        ) : (
          <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        )}
        <div className="text-xs leading-relaxed">
          <div className="font-bold text-sm">
            {vStatus === 'verified'
              ? 'Verified ContiList Pro'
              : vStatus === 'rejected'
              ? 'Verification Action Needed'
              : 'Vetting Pending Review'}
          </div>
          <div>
            {vStatus === 'verified'
              ? 'Your business credentials have been verified. Your Verified Pro badge is live on your quotes and profile.'
              : pro.vetting_notes ||
                'Add your trade license, liability insurance, and proof document below so our team can approve your Verified Pro badge.'}
          </div>
        </div>
      </div>

      {msg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
          {msg}
        </div>
      )}

      {/* Business Details */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4">
        <h2 className="font-display text-lg font-extrabold text-slate-900">
          Business Info & Job Metrics
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Business Name</label>
            <input
              type="text"
              value={bizName}
              onChange={(e) => setBizName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Business Phone</label>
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
              Business Website
            </label>
            <div className="relative">
              <Globe className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://www.yourbusiness.com"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tagline</label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Service Location (Canada / USA)
            </label>
            <LocationAutocomplete value={location} onChange={setLocation} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Service Radius
            </label>
            <select
              value={serviceRadius}
              onChange={(e) => setServiceRadius(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value={10}>10 mi / 15 km</option>
              <option value={25}>25 mi / 40 km</option>
              <option value={50}>50 mi / 80 km</option>
              <option value={100}>100 mi / 160 km</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Starting Price
            </label>
            <input
              type="text"
              value={startingPrice}
              onChange={(e) => setStartingPrice(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Years Exp.
            </label>
            <input
              type="number"
              min={0}
              value={yearsExp}
              onChange={(e) => setYearsExp(Number(e.target.value))}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Crew Size</label>
            <select
              value={crewSize}
              onChange={(e) => setCrewSize(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option>Solo Pro</option>
              <option>2-5 Crew</option>
              <option>6-15 Crew</option>
              <option>15+ Crew</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Response Time
            </label>
            <select
              value={responseTime}
              onChange={(e) => setResponseTime(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option>Under 15 mins</option>
              <option>Under 30 mins</option>
              <option>Under 1 hour</option>
              <option>Same day</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-5 pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={emergencyService}
              onChange={(e) => setEmergencyService(e.target.checked)}
              className="rounded border-slate-300"
            />
            24/7 Emergency Service
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={freeEstimates}
              onChange={(e) => setFreeEstimates(e.target.checked)}
              className="rounded border-slate-300"
            />
            Free On-Site Estimates
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">About / Bio</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
        </div>
      </div>

      {/* Trade / Service Matching */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-3">
        <div>
          <h2 className="font-display text-lg font-extrabold text-slate-900">
            Matched Trades & Services ({selectedServices.length} selected)
          </h2>
          <p className="text-xs text-slate-500">
            Select all trades you perform so your Lead Feed only shows matching jobs.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto p-3 rounded-2xl bg-slate-50 border border-slate-200">
          {allServices.map((svc) => {
            const active = selectedServices.includes(svc.slug);
            return (
              <button
                key={svc.slug}
                type="button"
                onClick={() => toggleService(svc.slug)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-blue-400'
                }`}
              >
                {active && <Check className="w-3 h-3" />}
                {svc.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Vetting Credentials */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-blue-600" />
          <h2 className="font-display text-lg font-extrabold text-slate-900">
            Vetting, License & Insurance Credentials
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Trade / Contractor License #
            </label>
            <input
              type="text"
              value={licenseNumber}
              onChange={(e) => setLicenseNumber(e.target.value)}
              placeholder="Red Seal / Master License #"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Business Registration (CA BN / US EIN)
            </label>
            <input
              type="text"
              value={businessReg}
              onChange={(e) => setBusinessReg(e.target.value)}
              placeholder="BN or EIN"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Liability Insurance Provider
            </label>
            <input
              type="text"
              value={insuranceProvider}
              onChange={(e) => setInsuranceProvider(e.target.value)}
              placeholder="e.g. Intact, Hiscox, State Farm"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Insurance Policy #
            </label>
            <input
              type="text"
              value={insurancePolicy}
              onChange={(e) => setInsurancePolicy(e.target.value)}
              placeholder="Policy #"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-blue-300 bg-blue-50/50 hover:bg-blue-50 text-xs font-semibold text-blue-700 cursor-pointer">
            <Upload className="w-4 h-4" />
            {vettingDocName || 'Upload / Replace Verification Document (JPG/PNG)'}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleVettingFile}
              className="hidden"
            />
          </label>
          {pro.vetting_doc_url && (
            <a
              href={pro.vetting_doc_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-emerald-700 underline"
            >
              View Current Uploaded Document →
            </a>
          )}
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold shadow-sm cursor-pointer"
      >
        {saving ? 'Saving Profile...' : 'Save All Profile & Vetting Changes'}
      </button>
    </form>
  );
}
