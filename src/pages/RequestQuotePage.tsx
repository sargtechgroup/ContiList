import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Clock,
  Plus,
  X,
  Camera,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { ServiceItem, User } from '../types';
import { LocationAutocomplete } from '../components/LocationAutocomplete';

interface MatchedProSummary {
  id: number;
  business_name: string;
  rating: number;
  reviews_count: number;
  location: string;
  response_time: string;
  verified: number;
  avatar_color: string;
}

export function RequestQuotePage() {
  const [searchParams] = useSearchParams();
  const { user, setAuthSession } = useAuth();

  const [services, setServices] = useState<ServiceItem[]>([]);
  const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '');
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [customServiceName, setCustomServiceName] = useState(searchParams.get('q') || '');

  const [step, setStep] = useState(1);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeline, setTimeline] = useState('Within a week');
  const [isUrgent, setIsUrgent] = useState(false);
  const [budget, setBudget] = useState('$250 - $750');
  const [location, setLocation] = useState(
    searchParams.get('location') || user?.location || localStorage.getItem('contilist_user_area') || ''
  );
  const [title, setTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [description, setDescription] = useState('');
  const [customDetails, setCustomDetails] = useState<Array<{ id: string; label: string; value: string }>>([]);
  const [newDetailLabel, setNewDetailLabel] = useState('');
  const [newDetailValue, setNewDetailValue] = useState('');
  const [projectPhotos, setProjectPhotos] = useState<Array<{ id: string; imageData: string; name: string }>>([]);

  // Guest signup fields if not logged in
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPassword, setGuestPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedData, setSubmittedData] = useState<{
    matchedPros: MatchedProSummary[];
    matchedDeals?: Array<{
      id: number;
      title: string;
      description: string;
      discount_badge: string;
      original_price: number;
      deal_price: number;
      location: string;
      featured: boolean;
    }>;
    serviceName: string;
  } | null>(null);
  const [claimedVouchers, setClaimedVouchers] = useState<
    Record<number, { voucher_code: string; business_name: string }>
  >({});

  const preferredPro = searchParams.get('pro');

  useEffect(() => {
    api<ServiceItem[]>('/api/services')
      .then((list) => {
        setServices(list);
        const slugParam = searchParams.get('service');
        if (slugParam) {
          const found = list.find((s) => s.slug === slugParam);
          if (found) {
            setSelectedService(found);
            setCustomServiceName(found.name);
            setStep(2);
          }
        }
      })
      .catch(() => {});
  }, [searchParams]);

  const activeQuestions = selectedService?.questions || [
    {
      key: 'scope',
      label: 'What best describes the size of your project?',
      options: ['Small task', 'Medium project', 'Large / multi-day project', 'Ongoing service'],
    },
  ];

  const categoryParam = searchParams.get('category') || '';

  const filteredServices = services.filter((s) => {
    if (categoryParam && !searchTerm.trim()) {
      return s.category_slug === categoryParam;
    }
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return s.name.toLowerCase().includes(q) || (s.category_name || '').toLowerCase().includes(q);
  });

  const handleSelectService = (svc: ServiceItem) => {
    setSelectedService(svc);
    setCustomServiceName(svc.name);
    setAnswers({});
    setStep(2);
  };

  const quickDetailTemplates = [
    { label: 'Carpet Cleaning', placeholder: 'e.g. 3 bedrooms + stairs' },
    { label: 'Number of Rooms', placeholder: 'e.g. 4 rooms' },
    { label: 'Square Footage (sq ft)', placeholder: 'e.g. 1,800 sq ft' },
    { label: 'Bathrooms', placeholder: 'e.g. 2.5 baths' },
    { label: 'Pets / Special Care', placeholder: 'e.g. Dog-friendly products' },
    { label: 'Materials / Equipment', placeholder: 'e.g. Pro brings supplies' },
  ];

  const handleAddCustomDetail = (label?: string, value?: string) => {
    const finalLabel = (label ?? newDetailLabel).trim();
    const finalValue = (value ?? newDetailValue).trim();
    if (!finalLabel) return;
    setCustomDetails((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random()}`, label: finalLabel, value: finalValue },
    ]);
    if (label === undefined) {
      setNewDetailLabel('');
      setNewDetailValue('');
    }
  };

  const handleUpdateCustomDetail = (id: string, field: 'label' | 'value', val: string) => {
    setCustomDetails((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: val } : item))
    );
  };

  const handleRemoveCustomDetail = (id: string) => {
    setCustomDetails((prev) => prev.filter((item) => item.id !== id));
  };

  const handleProjectPhotosChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const remainingSlots = Math.max(0, 6 - projectPhotos.length);
    for (const file of files.slice(0, remainingSlots)) {
      if (file.size > 6 * 1024 * 1024) continue;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setProjectPhotos((prev) => [
            ...prev,
            { id: `${Date.now()}-${Math.random()}`, imageData: reader.result as string, name: file.name },
          ]);
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const handleRemoveProjectPhoto = (id: string) => {
    setProjectPhotos((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const mergedAnswers: Record<string, string> = { ...answers };
      for (const item of customDetails) {
        if (item.label.trim() && item.value.trim()) {
          mergedAnswers[item.label.trim()] = item.value.trim();
        }
      }
      if (newDetailLabel.trim() && newDetailValue.trim()) {
        mergedAnswers[newDetailLabel.trim()] = newDetailValue.trim();
      }

      const serviceName = selectedService?.name || customServiceName || 'General Service';
      const resolvedTitle = title.trim() || `${serviceName} needed in ${location}`;
      const res = await api<{
        matchedPros: MatchedProSummary[];
        matchedDeals?: Array<{
          id: number;
          title: string;
          description: string;
          discount_badge: string;
          original_price: number;
          deal_price: number;
          location: string;
          featured: boolean;
        }>;
        auth?: { token: string; user: User } | null;
      }>('/api/requests', {
        method: 'POST',
        body: JSON.stringify({
          service_slug: selectedService?.slug,
          service_name: serviceName,
          category_slug: selectedService?.category_slug,
          title: resolvedTitle,
          company_name: companyName,
          description: preferredPro
            ? `[Requested with preference for ${preferredPro}] ${description}`
            : description,
          location,
          budget,
          timeline: isUrgent ? 'Urgent — Need a pro TODAY (Emergency)' : timeline,
          is_urgent: isUrgent,
          answers: mergedAnswers,
          photos: projectPhotos.map((p) => ({ imageData: p.imageData, caption: p.name })),
          guest_name: guestName,
          guest_email: guestEmail,
          guest_password: guestPassword,
        }),
      });

      if (res.auth) {
        setAuthSession(res.auth.token, res.auth.user);
      }

      setSubmittedData({
        matchedPros: res.matchedPros,
        matchedDeals: res.matchedDeals || [],
        serviceName,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedData) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-14">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 sm:p-10 text-center">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
            Your request is live!
          </h1>
          <p className="text-slate-600 max-w-lg mx-auto mb-8">
            We've notified top-rated <strong>{submittedData.serviceName}</strong> professionals near{' '}
            <strong>{location}</strong>. Expect free custom quotes in your dashboard shortly.
          </p>

          {submittedData.matchedPros.length > 0 && (
            <div className="text-left mb-8">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Matched Pros Notified ({submittedData.matchedPros.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {submittedData.matchedPros.map((pro) => (
                  <div
                    key={pro.id}
                    className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/70"
                  >
                    <div
                      className="w-10 h-10 rounded-lg text-white font-bold text-sm flex items-center justify-center shrink-0"
                      style={{ backgroundColor: pro.avatar_color || '#2563eb' }}
                    >
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-slate-900 truncate flex items-center gap-1">
                        {pro.business_name}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-2">
                        <span className="inline-flex items-center gap-0.5 text-slate-700 font-medium">
                          <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                          {Number(pro.rating).toFixed(1)}
                        </span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-0.5">
                          <Clock className="w-3 h-3" /> {pro.response_time}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {submittedData.matchedDeals && submittedData.matchedDeals.length > 0 && (
            <div className="text-left mb-8 p-5 rounded-2xl bg-amber-50/70 border border-amber-200">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-800 mb-3">
                Matched Local Coupons Available Right Now ({submittedData.matchedDeals.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {submittedData.matchedDeals.map((d) => {
                  const claimed = claimedVouchers[d.id];
                  return (
                    <div
                      key={d.id}
                      className="p-4 rounded-xl bg-white border border-amber-200 flex flex-col justify-between gap-2.5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold uppercase">
                            {d.discount_badge}
                          </span>
                          <span className="text-xs font-extrabold text-emerald-700">
                            ${d.deal_price}{' '}
                            <span className="text-slate-400 line-through font-normal">
                              ${d.original_price}
                            </span>
                          </span>
                        </div>
                        <div className="font-bold text-sm text-slate-900">{d.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{d.location}</div>
                      </div>

                      {claimed ? (
                        <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs">
                          <div className="font-bold text-emerald-900">{claimed.business_name}</div>
                          <div className="font-mono font-extrabold text-emerald-700">
                            Voucher: {claimed.voucher_code}
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const r = await api<{ voucher_code: string; business_name: string }>(
                                `/api/deals/${d.id}/claim`,
                                {
                                  method: 'POST',
                                  body: JSON.stringify({ email: user?.email || guestEmail }),
                                }
                              );
                              setClaimedVouchers((prev) => ({ ...prev, [d.id]: r }));
                            } catch {
                              // ignore
                            }
                          }}
                          className="w-full py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                        >
                          Claim Free Voucher & Reveal Pro
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/dashboard"
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors"
            >
              View My Requests Dashboard
            </Link>
            <Link
              to="/"
              className="w-full sm:w-auto px-6 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-colors"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const totalSteps = user ? 3 : 4;
  const progressPct = Math.round((step / totalSteps) * 100);

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 sm:py-14">
      <div className="mb-6">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
          <span>
            Step {step} of {totalSteps}
          </span>
          <span>{progressPct}% complete</span>
        </div>
        <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {preferredPro && (
        <div className="mb-5 px-4 py-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-sm flex items-center gap-2">
          <Sparkles className="w-4 h-4 shrink-0" />
          Requesting a free quote with preference for <strong>{preferredPro}</strong>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-9">
        {/* Step 1: Select Service */}
        {step === 1 && (
          <div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900 mb-2">
              What service are you looking for?
            </h1>
            <p className="text-sm text-slate-600 mb-5">
              Choose a service below so we can match you with the right local specialists.
            </p>

            <div className="relative mb-5">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCustomServiceName(e.target.value);
                }}
                placeholder="Search services (e.g. Plumbing, Web Design, Catering)..."
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
              {filteredServices.map((svc) => (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => handleSelectService(svc)}
                  className="text-left p-3.5 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 transition-all cursor-pointer group"
                >
                  <div className="font-semibold text-sm text-slate-900 group-hover:text-blue-700">
                    {svc.name}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 flex items-center justify-between">
                    <span>{svc.category_name}</span>
                    <span className="font-medium text-slate-600">{svc.avg_price}</span>
                  </div>
                </button>
              ))}
            </div>

            {searchTerm.trim() && filteredServices.length === 0 && (
              <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div className="text-sm text-slate-700">
                  Continue with custom service: <strong>{searchTerm}</strong>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedService(null);
                    setCustomServiceName(searchTerm.trim());
                    setStep(2);
                  }}
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Continue →
                </button>
              </div>
            )}
          </div>
        )}

        {/* Step 2: Dynamic Service Questions */}
        {step === 2 && (
          <div>
            <div className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-1">
              {selectedService?.name || customServiceName}
            </div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900 mb-6">
              Tell pros a bit about your project
            </h1>

            <div className="space-y-6">
              {activeQuestions.map((q) => (
                <div key={q.key}>
                  <label className="block text-sm font-semibold text-slate-800 mb-2.5">
                    {q.label}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt) => {
                      const active = answers[q.key] === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.key]: opt }))}
                          className={`p-3.5 rounded-xl border text-left text-sm font-medium transition-all cursor-pointer ${
                            active
                              ? 'border-blue-600 bg-blue-50 text-blue-800 ring-1 ring-blue-600'
                              : 'border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-2.5">
                  When do you need this done?
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {['As soon as possible', 'Within a week', 'Within a month', 'Flexible / planning ahead'].map(
                    (t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          setTimeline(t);
                          setIsUrgent(false);
                        }}
                        className={`p-3 rounded-xl border text-left text-sm font-medium transition-all cursor-pointer ${
                          !isUrgent && timeline === t
                            ? 'border-blue-600 bg-blue-50 text-blue-800 ring-1 ring-blue-600'
                            : 'border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {t}
                      </button>
                    )
                  )}
                </div>

                <label className="mt-3 flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isUrgent}
                    onChange={(e) => setIsUrgent(e.target.checked)}
                    className="mt-0.5 rounded"
                  />
                  <span>
                    <strong className="text-red-800">🔥 Urgent — Need a pro TODAY (Emergency)</strong>
                    <span className="block text-red-700 mt-0.5">
                      Flags your request as high-priority emergency for rapid same-day response.
                    </span>
                  </span>
                </label>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 mt-4">
              By submitting, you agree to our{' '}
              <Link to="/terms" className="text-blue-600 hover:underline">
                Terms & Conditions
              </Link>{' '}
              and{' '}
              <Link to="/privacy" className="text-blue-600 hover:underline">
                Privacy Policy
              </Link>
              . Your contact details stay masked until a verified pro quotes.
            </p>

            <div className="mt-6 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1.5 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
              >
                Next <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Details, Location & Budget */}
        {step === 3 && (
          <form
            onSubmit={(e) => {
              if (user) {
                handleSubmit(e);
              } else {
                e.preventDefault();
                setStep(4);
              }
            }}
          >
            <div className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-1">
              {selectedService?.name || customServiceName}
            </div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900 mb-6">
              Project details & location
            </h1>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Where do you need the service? (Canada / USA) *
                </label>
                <LocationAutocomplete
                  required
                  value={location}
                  onChange={setLocation}
                  placeholder="Street address, city, ZIP or postal code"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Estimated budget
                </label>
                <select
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                >
                  <option>Under $250</option>
                  <option>$250 - $750</option>
                  <option>$750 - $2,000</option>
                  <option>$2,000 - $5,000</option>
                  <option>$5,000+</option>
                  <option>Not sure — need pro quotes</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Short project headline *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={`e.g. ${selectedService?.name || 'Service'} needed for my home`}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Company / Business Name (optional — for commercial jobs)
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Leave blank for personal/home projects (masked until a pro quotes)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              {/* Flexible Custom Details Builder */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-800">
                    Add Specific Details (optional)
                  </label>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Add anything pros should know — e.g. Carpet Cleaning, number of rooms, sq ft, or any custom requirement.
                  </p>
                </div>

                {/* Quick-add preset chips */}
                <div className="flex flex-wrap gap-1.5">
                  {quickDetailTemplates.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => handleAddCustomDetail(tpl.label, '')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:border-blue-400 hover:text-blue-700 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> {tpl.label}
                    </button>
                  ))}
                </div>

                {/* Added custom rows */}
                {customDetails.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {customDetails.map((item) => (
                      <div key={item.id} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={item.label}
                          onChange={(e) =>
                            handleUpdateCustomDetail(item.id, 'label', e.target.value)
                          }
                          placeholder="Detail (e.g. Rooms)"
                          className="w-2/5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                        />
                        <input
                          type="text"
                          value={item.value}
                          onChange={(e) =>
                            handleUpdateCustomDetail(item.id, 'value', e.target.value)
                          }
                          placeholder="Value (e.g. 3 rooms, 1,500 sq ft)"
                          className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomDetail(item.id)}
                          className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Remove detail"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add any custom field row */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={newDetailLabel}
                    onChange={(e) => setNewDetailLabel(e.target.value)}
                    placeholder="Custom field (e.g. Sq Ft, Rooms, Stain Type)"
                    className="sm:w-2/5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
                  />
                  <input
                    type="text"
                    value={newDetailValue}
                    onChange={(e) => setNewDetailValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomDetail();
                      }
                    }}
                    placeholder="Value (e.g. 1,800 sq ft)"
                    className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddCustomDetail()}
                    className="inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
              </div>

              {/* Project Photos Upload */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <label className="block text-sm font-semibold text-slate-800">
                      Upload Photos of What You Need Done (optional)
                    </label>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Add up to 6 photos (rooms, carpets, damage, yard, etc.) so pros can give accurate quotes.
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-slate-500 shrink-0">
                    {projectPhotos.length}/6
                  </span>
                </div>

                {projectPhotos.length > 0 && (
                  <div className="grid grid-cols-3 gap-2.5">
                    {projectPhotos.map((p) => (
                      <div
                        key={p.id}
                        className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-white"
                      >
                        <img
                          src={p.imageData}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveProjectPhoto(p.id)}
                          className="absolute top-1.5 right-1.5 p-1 rounded-full bg-slate-900/75 hover:bg-red-600 text-white cursor-pointer"
                          title="Remove photo"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {projectPhotos.length < 6 && (
                  <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-400 bg-white text-xs font-semibold text-slate-700 hover:text-blue-700 cursor-pointer transition-colors">
                    <Camera className="w-4 h-4" />
                    Add Project Photos (JPG, PNG, WEBP)
                    <input
                      type="file"
                      multiple
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleProjectPhotosChange}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Additional notes (helps pros give accurate quotes)
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Share measurements, preferences, parking/access notes, or specific goals..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            </div>

            <p className="text-[11px] text-slate-500 mt-4">
              By submitting, you agree to our{' '}
              <Link to="/terms" className="text-blue-600 hover:underline">
                Terms & Conditions
              </Link>{' '}
              and{' '}
              <Link to="/privacy" className="text-blue-600 hover:underline">
                Privacy Policy
              </Link>
              . Your contact details stay masked until a verified pro quotes.
            </p>

            <div className="mt-6 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
              >
                {user
                  ? submitting
                    ? 'Submitting...'
                    : 'Get Free Quotes'
                  : 'Continue'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {/* Step 4: Guest Account Creation */}
        {step === 4 && !user && (
          <form onSubmit={handleSubmit}>
            <h1 className="font-display text-2xl font-extrabold text-slate-900 mb-2">
              Where should we send your free quotes?
            </h1>
            <p className="text-sm text-slate-600 mb-6">
              We'll create your free ContiList account so you can compare quotes and message pros privately.
            </p>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Full name *
                </label>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Email address *
                </label>
                <input
                  type="email"
                  required
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Create a password (optional)
                </label>
                <input
                  type="password"
                  value={guestPassword}
                  onChange={(e) => setGuestPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            </div>

            <p className="text-[11px] text-slate-500 mt-4">
              By submitting, you agree to our{' '}
              <Link to="/terms" className="text-blue-600 hover:underline">
                Terms & Conditions
              </Link>{' '}
              and{' '}
              <Link to="/privacy" className="text-blue-600 hover:underline">
                Privacy Policy
              </Link>
              . Your contact details stay masked until a verified pro quotes.
            </p>

            <div className="mt-6 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
              >
                {submitting ? 'Matching Pros...' : 'Submit & Get Free Quotes'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
