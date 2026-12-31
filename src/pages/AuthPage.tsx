import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Upload,
  Check,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { LocationAutocomplete } from '../components/LocationAutocomplete';
import type { Category, ServiceItem } from '../types';

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, register } = useAuth();

  const initialRole = searchParams.get('role') === 'pro' || searchParams.get('ref') || searchParams.get('partner') ? 'pro' : 'customer';
  const referralUuid = searchParams.get('ref') || '';
  const partnerCode = searchParams.get('partner') || '';
  const [role, setRole] = useState<'customer' | 'pro'>(initialRole);
  const [proStep, setProStep] = useState<1 | 2>(1);

  // Core account fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');

  // Pro trade & metrics fields
  const [businessName, setBusinessName] = useState('');
  const [website, setWebsite] = useState('');
  const [tagline, setTagline] = useState('');
  const [category, setCategory] = useState('home-garden');
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [allServices, setAllServices] = useState<ServiceItem[]>([]);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [serviceRadius, setServiceRadius] = useState(25);
  const [yearsExp, setYearsExp] = useState(5);
  const [crewSize, setCrewSize] = useState('Solo Pro');
  const [startingPrice, setStartingPrice] = useState('$95/hr');
  const [emergencyService, setEmergencyService] = useState(false);
  const [freeEstimates, setFreeEstimates] = useState(true);

  // Pro vetting fields
  const [licenseNumber, setLicenseNumber] = useState('');
  const [insuranceProvider, setInsuranceProvider] = useState('');
  const [insurancePolicy, setInsurancePolicy] = useState('');
  const [businessReg, setBusinessReg] = useState('');
  const [vettingDocData, setVettingDocData] = useState('');
  const [vettingDocName, setVettingDocName] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Forgot / Reset Password flow
  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');
  const [resetMsg, setResetMsg] = useState('');

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetMsg('');
    setError('');
    try {
      const res = await api<{ message: string; devResetCode?: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: resetEmail }),
      });
      setResetMsg(
        res.devResetCode
          ? `${res.message} (Dev code: ${res.devResetCode})`
          : res.message
      );
      setResetStep('confirm');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset code.');
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetMsg('');
    setError('');
    try {
      const res = await api<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: resetEmail,
          code: resetCode,
          newPassword: resetNewPass,
        }),
      });
      setResetMsg(res.message);
      setShowReset(false);
      setResetStep('request');
      setEmail(resetEmail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset password.');
    }
  };

  useEffect(() => {
    if (mode === 'signup') {
      Promise.all([
        api<Category[]>('/api/categories'),
        api<ServiceItem[]>('/api/services'),
      ])
        .then(([cats, svcs]) => {
          setAllCategories(cats);
          setAllServices(svcs);
        })
        .catch(() => {});
    }
  }, [mode]);

  const categoryServices = allServices.filter((s) => s.category_slug === category);

  const toggleService = (slug: string) => {
    setSelectedServices((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const handleVettingFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setError('Verification image must be under 6MB.');
      return;
    }
    setVettingDocName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setVettingDocData(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'signup' && role === 'pro' && proStep === 1) {
      if (!name.trim() || !email.trim() || !password || !businessName.trim()) {
        setError('Please complete your name, email, password, and business name.');
        return;
      }
      setProStep(2);
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const u = await login(email, password);
        navigate(u.role === 'admin' ? '/admin' : u.role === 'pro' ? '/pro' : '/dashboard');
      } else {
        const selectedCats = Array.from(
          new Set([
            category,
            ...allServices
              .filter((s) => selectedServices.includes(s.slug) && s.category_slug)
              .map((s) => s.category_slug as string),
          ])
        );
        const u = await register({
          name,
          email,
          password,
          phone,
          role,
          location,
          business_name: businessName,
          website,
          tagline,
          category,
          categories: selectedCats,
          services: selectedServices,
          service_radius_miles: serviceRadius,
          years_experience: yearsExp,
          crew_size: crewSize,
          starting_price: startingPrice,
          emergency_service: emergencyService,
          free_estimates: freeEstimates,
          license_number: licenseNumber,
          insurance_provider: insuranceProvider,
          insurance_policy: insurancePolicy,
          business_registration: businessReg,
          vettingDocData,
          referred_by_uuid: referralUuid,
          partner_code: partnerCode,
        });
        navigate(u.role === 'pro' ? '/pro' : '/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const isWide = mode === 'signup' && role === 'pro';

  return (
    <div className={`${isWide ? 'max-w-2xl' : 'max-w-md'} mx-auto px-4 py-10 sm:py-14`}>
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-7 sm:p-9">
        <div className="text-center mb-6">
          <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white font-display font-extrabold text-xl flex items-center justify-center mx-auto mb-3 shadow-sm shadow-blue-600/20">
            C
          </div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            {mode === 'login' ? 'Welcome back to ContiList' : 'Create your ContiList account'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {mode === 'login'
              ? 'Sign in to manage requests, quotes, and messages.'
              : role === 'pro'
              ? `Pro Onboarding — Step ${proStep} of 2 (+50 free lead credits)`
              : 'Get free quotes from vetted local pros.'}
          </p>
        </div>

        {mode === 'signup' && (
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl mb-5">
            <button
              type="button"
              onClick={() => {
                setRole('customer');
                setProStep(1);
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                role === 'customer'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              I need a service
            </button>
            <button
              type="button"
              onClick={() => setRole('pro')}
              className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                role === 'pro'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              I'm a Trade / Pro
            </button>
          </div>
        )}

        {mode === 'signup' && referralUuid && role === 'pro' && (
          <div className="mb-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium">
            <strong>Pro Referral Applied!</strong> Once your account is manually verified, both you
            and the referring Pro automatically receive <strong>+20 Bonus Credits ($50 value)</strong>.
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* LOGIN OR CUSTOMER SIGNUP OR PRO STEP 1 */}
          {(mode === 'login' || role === 'customer' || proStep === 1) && (
            <>
              {mode === 'signup' && (
                <div className={isWide ? 'grid grid-cols-1 sm:grid-cols-2 gap-4' : 'space-y-4'}>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Jordan Taylor"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(416) 555-0199"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              )}

              <div className={isWide ? 'grid grid-cols-1 sm:grid-cols-2 gap-4' : 'space-y-4'}>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {mode === 'signup' && (
                <div className={isWide ? 'grid grid-cols-1 sm:grid-cols-3 gap-4' : ''}>
                  <div className={isWide ? 'sm:col-span-2' : ''}>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Address, City, ZIP / Postal Code (Canada & USA)
                    </label>
                    <LocationAutocomplete
                      value={location}
                      onChange={setLocation}
                      placeholder="e.g. Toronto, ON or Austin, TX"
                    />
                  </div>
                  {isWide && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Service Radius
                      </label>
                      <select
                        value={serviceRadius}
                        onChange={(e) => setServiceRadius(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-blue-500"
                      >
                        <option value={10}>10 mi / 15 km</option>
                        <option value={25}>25 mi / 40 km</option>
                        <option value={50}>50 mi / 80 km</option>
                        <option value={100}>100 mi / 160 km</option>
                      </select>
                    </div>
                  )}
                </div>
              )}

              {mode === 'signup' && role === 'pro' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Business Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="Summit Plumbing & HVAC"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Business Website (optional)
                      </label>
                      <input
                        type="url"
                        value={website}
                        onChange={(e) => setWebsite(e.target.value)}
                        placeholder="https://www.yourbusiness.com"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Primary Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-blue-500"
                    >
                      {allCategories.length > 0 ? (
                        allCategories.map((c) => (
                          <option key={c.slug} value={c.slug}>
                            {c.name}
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="home-garden">Home, Trades & Contractors</option>
                          <option value="auto-services">Auto Services</option>
                        </>
                      )}
                    </select>
                  </div>

                  {/* Exact Trade / Service Multi-Select */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Select Your Exact Trades / Services ({selectedServices.length} selected)
                    </label>
                    <p className="text-[11px] text-slate-500 mb-2">
                      We match you only to leads that fit the exact trades you choose below.
                    </p>
                    <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-3 rounded-xl bg-slate-50 border border-slate-200">
                      {categoryServices.map((svc) => {
                        const active = selectedServices.includes(svc.slug);
                        return (
                          <button
                            key={svc.slug}
                            type="button"
                            onClick={() => toggleService(svc.slug)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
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
                </>
              )}
            </>
          )}

          {/* PRO STEP 2: JOB METRICS & VETTING */}
          {mode === 'signup' && role === 'pro' && proStep === 2 && (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Business & Job Metrics
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Years Experience
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={yearsExp}
                      onChange={(e) => setYearsExp(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Team / Crew Size
                    </label>
                    <select
                      value={crewSize}
                      onChange={(e) => setCrewSize(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm"
                    >
                      <option>Solo Pro</option>
                      <option>2-5 Crew</option>
                      <option>6-15 Crew</option>
                      <option>15+ Crew</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Starting Rate
                    </label>
                    <input
                      type="text"
                      value={startingPrice}
                      onChange={(e) => setStartingPrice(e.target.value)}
                      placeholder="$95/hr"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Short Business Tagline
                  </label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="Red Seal Master Plumber & Furnace Specialist — upfront pricing"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm"
                  />
                </div>

                <div className="flex flex-wrap gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={emergencyService}
                      onChange={(e) => setEmergencyService(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    24/7 Emergency Service Available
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
              </div>

              {/* Vetting & Credentials */}
              <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-200/80 space-y-3">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" /> Pro Vetting & Verification
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Submit your trade license, insurance, and business registration to earn the{' '}
                    <strong>Verified Pro</strong> badge (you can also add or update these later in
                    your Profile).
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Trade / Contractor License #
                    </label>
                    <input
                      type="text"
                      value={licenseNumber}
                      onChange={(e) => setLicenseNumber(e.target.value)}
                      placeholder="e.g. Red Seal # / State License #"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Business Reg. (CA BN / US EIN)
                    </label>
                    <input
                      type="text"
                      value={businessReg}
                      onChange={(e) => setBusinessReg(e.target.value)}
                      placeholder="e.g. 123456789RC0001 or XX-XXXXXXX"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm"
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
                      placeholder="e.g. Intact, State Farm, Hiscox"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm"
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
                      placeholder="Policy number ($2M CGL)"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm"
                    />
                  </div>
                </div>

                <label className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 border-dashed border-blue-300 bg-white hover:bg-blue-50/40 text-xs font-semibold text-blue-700 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  {vettingDocName
                    ? `Uploaded: ${vettingDocName}`
                    : 'Upload Proof of License, Insurance COI, or ID (JPG/PNG)'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleVettingFile}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}

          {mode === 'signup' && (role === 'customer' || proStep === 2) && (
            <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer pt-1">
              <input type="checkbox" required className="mt-0.5 rounded border-slate-300" />
              <span>
                I agree to ContiList's{' '}
                <Link to="/terms" className="text-blue-600 font-semibold hover:underline">
                  Terms & Conditions
                </Link>
                ,{' '}
                <Link to="/privacy" className="text-blue-600 font-semibold hover:underline">
                  Privacy Policy
                </Link>
                {role === 'pro' && (
                  <>
                    , and{' '}
                    <Link to="/pro-policy" className="text-blue-600 font-semibold hover:underline">
                      Pro Code & Credit Refund Policy
                    </Link>
                  </>
                )}
                .
              </span>
            </label>
          )}

          <div className="flex items-center gap-2 pt-1">
            {mode === 'signup' && role === 'pro' && proStep === 2 && (
              <button
                type="button"
                onClick={() => setProStep(1)}
                className="px-4 py-3 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold text-sm shadow-sm shadow-blue-600/20 transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              {mode === 'login' ? (
                loading ? 'Signing in...' : 'Sign In'
              ) : role === 'pro' && proStep === 1 ? (
                <>
                  Next: Job Metrics & Vetting <ArrowRight className="w-4 h-4" />
                </>
              ) : role === 'pro' ? (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  {loading ? 'Submitting...' : 'Submit Pro Application (+50 Credits)'}
                </>
              ) : loading ? (
                'Creating account...'
              ) : (
                'Create Free Account'
              )}
            </button>
          </div>
        </form>

        <div className="mt-6 text-center text-xs text-slate-500 space-y-2">
          {mode === 'login' ? (
            <>
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setShowReset((v) => !v);
                    setResetEmail(email);
                    setResetMsg('');
                  }}
                  className="font-semibold text-slate-600 hover:text-blue-600 underline cursor-pointer"
                >
                  Forgot your password?
                </button>
              </div>
              <div>
                New to ContiList?{' '}
                <Link to="/signup" className="font-semibold text-blue-600 hover:text-blue-700">
                  Create an account
                </Link>
              </div>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-blue-600 hover:text-blue-700">
                Log in
              </Link>
            </>
          )}
        </div>

        {mode === 'login' && showReset && (
          <div className="mt-5 pt-5 border-t border-slate-200 space-y-3">
            <div className="text-xs font-bold text-slate-900">Reset Your Password</div>
            {resetMsg && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
                {resetMsg}
              </div>
            )}
            {resetStep === 'request' ? (
              <form onSubmit={handleRequestReset} className="space-y-2.5">
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="Enter your account email"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                >
                  Send 6-Digit Reset Code
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmReset} className="space-y-2.5">
                <input
                  type="text"
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="6-digit reset code"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
                <input
                  type="password"
                  required
                  value={resetNewPass}
                  onChange={(e) => setResetNewPass(e.target.value)}
                  placeholder="New password (8+ chars, letter + number)"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer"
                >
                  Update Password
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
