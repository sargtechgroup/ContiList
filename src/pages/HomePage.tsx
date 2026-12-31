import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ShieldCheck,
  Star,
  CheckCircle2,
  ArrowRight,
  Zap,
  MessageSquareText,
  Sparkles,
  Users,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { Category, Review, ServiceItem } from '../types';
import { CategoryIcon } from '../components/CategoryIcon';
import { LocationAutocomplete } from '../components/LocationAutocomplete';
import { ContitiserBox } from '../components/ContitiserBox';
import { HomeFeatureSpotlight } from '../components/HomeFeatureSpotlight';

const AREA_STORAGE_KEY = 'contilist_user_area';

function extractAreaName(locationStr: string): string {
  const raw = String(locationStr || '').trim();
  if (!raw) return 'local';
  const parts = raw
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return 'local';
  // If first part looks like a street address (starts with digits), use the second part (city)
  if (/^\d+\s+/.test(parts[0]) && parts.length >= 2) {
    return parts[1].replace(/\b[A-Z]{2}\b.*$/, '').trim() || 'local';
  }
  // Strip trailing postal/ZIP if someone typed "Toronto M5V" or "Austin 78701"
  const city = parts[0].replace(/\s+\d{5}(-\d{4})?$/, '').replace(/\s+[A-Z]\d[A-Z](\s?\d[A-Z]\d)?$/i, '').trim();
  return city || 'local';
}

export function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [serviceQuery, setServiceQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState(
    () => localStorage.getItem(AREA_STORAGE_KEY) || ''
  );
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);

  // Auto-detect visitor area (from signed-in profile, saved choice, or IP lookup)
  useEffect(() => {
    if (locationQuery) return;
    if (user?.location) {
      setLocationQuery(user.location);
      return;
    }
    api<{ city?: string; label?: string } | null>('/api/locations/detect')
      .then((loc) => {
        if (loc?.label) {
          setLocationQuery(loc.label);
        }
      })
      .catch(() => {});
  }, [user?.location]);

  const handleLocationChange = (val: string) => {
    setLocationQuery(val);
    if (val.trim()) {
      localStorage.setItem(AREA_STORAGE_KEY, val.trim());
    } else {
      localStorage.removeItem(AREA_STORAGE_KEY);
    }
  };

  const areaName = extractAreaName(locationQuery);

  useEffect(() => {
    Promise.all([
      api<Category[]>('/api/categories'),
      api<ServiceItem[]>('/api/services'),
      api<Review[]>('/api/reviews/recent'),
    ])
      .then(([cats, svcs, revs]) => {
        setCategories(cats);
        setServices(svcs);
        setReviews(revs.slice(0, 6));
      })
      .catch(() => {});
  }, []);

  const filteredServices = services
    .filter((s) => {
      if (!serviceQuery.trim()) return s.popular;
      const q = serviceQuery.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        (s.category_name || '').toLowerCase().includes(q)
      );
    })
    .slice(0, 6);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const matched = services.find(
      (s) => s.name.toLowerCase() === serviceQuery.trim().toLowerCase()
    );
    const params = new URLSearchParams();
    if (matched) {
      params.set('service', matched.slug);
    } else if (serviceQuery.trim()) {
      params.set('q', serviceQuery.trim());
    }
    if (locationQuery.trim()) {
      params.set('location', locationQuery.trim());
    }
    navigate(`/request?${params.toString()}`);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="hero-mesh border-b border-slate-200/80 pt-14 pb-16 lg:pt-20 lg:pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200/70 text-blue-700 text-xs font-semibold mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              Free quotes from vetted local professionals in minutes
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.08] mb-5">
              Find the perfect{' '}
              <span className="text-blue-600">{areaName}</span> pro for any project
            </h1>

            <p className="text-base sm:text-lg text-slate-600 mb-9 max-w-2xl mx-auto leading-relaxed">
              Tell ContiList what you need, compare transparent quotes from top-rated{' '}
              {areaName === 'local' ? 'local' : areaName} pros, and hire with total confidence.
            </p>

            {/* Dual Search Box */}
            <form
              onSubmit={handleHeroSearch}
              className="relative bg-white p-2 rounded-2xl shadow-xl shadow-slate-900/5 border border-slate-200 flex flex-col sm:flex-row items-stretch gap-2 text-left"
            >
              <div className="relative flex-1">
                <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={serviceQuery}
                  onChange={(e) => {
                    setServiceQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                  placeholder="What service do you need? (e.g. House Cleaning, Web Design)"
                  className="w-full pl-11 pr-4 py-3.5 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 rounded-xl focus:outline-none focus:bg-slate-50 transition-colors"
                />

                {showSuggestions && filteredServices.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-xl shadow-2xl border border-slate-200 py-2 z-30">
                    <div className="px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {serviceQuery.trim() ? 'Matching Services' : 'Popular Services'}
                    </div>
                    {filteredServices.map((svc) => (
                      <button
                        key={svc.id}
                        type="button"
                        onMouseDown={() => {
                          setServiceQuery(svc.name);
                          setShowSuggestions(false);
                          navigate(
                            `/request?service=${svc.slug}&location=${encodeURIComponent(locationQuery)}`
                          );
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-blue-50 flex items-center justify-between text-sm cursor-pointer"
                      >
                        <div>
                          <span className="font-medium text-slate-900">{svc.name}</span>
                          <span className="text-xs text-slate-400 ml-2">
                            in {svc.category_name}
                          </span>
                        </div>
                        <span className="text-xs font-medium text-blue-600">
                          {svc.avg_price}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="hidden sm:block w-px bg-slate-200 my-2" />

              <div className="sm:w-64">
                <LocationAutocomplete
                  value={locationQuery}
                  onChange={handleLocationChange}
                  variant="hero"
                  placeholder="Address, city, ZIP / postal"
                />
              </div>

              <button
                type="submit"
                className="px-7 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm sm:text-base shadow-sm shadow-blue-600/20 transition-all cursor-pointer shrink-0"
              >
                Search
              </button>
            </form>

            {/* Popular Tags */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="text-slate-500 font-medium">Popular:</span>
              {[
                { label: 'House Cleaning', slug: 'house-cleaning' },
                { label: 'Web Design', slug: 'web-design' },
                { label: 'Landscaping', slug: 'landscaping' },
                { label: 'Plumbing', slug: 'plumbing' },
                { label: 'Personal Training', slug: 'personal-training' },
                { label: 'Accounting', slug: 'accounting' },
              ].map((tag) => (
                <Link
                  key={tag.slug}
                  to={`/request?service=${tag.slug}&location=${encodeURIComponent(locationQuery)}`}
                  className="px-3 py-1 rounded-full bg-white border border-slate-200 text-slate-700 hover:border-blue-300 hover:text-blue-700 hover:bg-blue-50/50 transition-colors font-medium"
                >
                  {tag.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Trust Bar */}
          <div className="mt-14 pt-8 border-t border-slate-200/70 grid grid-cols-2 lg:grid-cols-4 gap-6 max-w-4xl mx-auto">
            {[
              { icon: ShieldCheck, label: 'Manually Vetted Pros', sub: 'License & ID checked' },
              { icon: Zap, label: 'Fast Free Quotes', sub: 'No obligation to hire' },
              { icon: Star, label: 'Verified Reviews', sub: 'Real customer feedback' },
              { icon: MessageSquareText, label: 'Direct Messaging', sub: 'Chat & compare easily' },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <item.icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">{item.label}</div>
                  <div className="text-xs text-slate-500">{item.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contitiser Automatic Advertising Box */}
      <ContitiserBox />

      {/* Feature-Flag-Aware New Features Spotlight */}
      <HomeFeatureSpotlight />

      {/* Browse Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              Explore service categories
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-1">
              Discover trusted specialists across home, business, wellness, events, and more.
            </p>
          </div>
          <Link
            to={`/request${locationQuery ? `?location=${encodeURIComponent(locationQuery)}` : ''}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            Request a free quote <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/request?category=${cat.slug}${locationQuery ? `&location=${encodeURIComponent(locationQuery)}` : ''}`}
              className="group bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg hover:border-blue-200 transition-all flex flex-col"
            >
              <div className="relative h-36 overflow-hidden bg-slate-100">
                <img
                  src={cat.image_url}
                  alt={cat.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/65 via-slate-900/10 to-transparent" />
                <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-white">
                  <span className="inline-flex items-center gap-1.5 font-display font-bold text-base">
                    <CategoryIcon name={cat.icon} className="w-4 h-4" />
                    {cat.name}
                  </span>
                </div>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between">
                <p className="text-xs text-slate-600 line-clamp-2 mb-3 leading-relaxed">
                  {cat.description}
                </p>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-500">{cat.services.length} services</span>
                  <span className="text-blue-600 group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1">
                    Explore <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* How ContiList Works */}
      <section className="bg-white border-y border-slate-200/80 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              How ContiList works
            </h2>
            <p className="text-slate-600 mt-2">
              Skip endless phone calls. Get matched with available, vetted professionals in three simple steps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Tell us what you need',
                desc: 'Answer a few quick questions about your project, location, and timeline. It takes less than 60 seconds and is 100% free.',
              },
              {
                step: '02',
                title: 'Receive tailored quotes',
                desc: 'Matched professionals review your details and send custom price estimates directly to your ContiList inbox.',
              },
              {
                step: '03',
                title: 'Compare & hire with confidence',
                desc: 'Check verified reviews, message pros directly, and hire the best fit for your budget and schedule.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="relative bg-slate-50 rounded-2xl p-7 border border-slate-200/70"
              >
                <div className="w-11 h-11 rounded-xl bg-blue-600 text-white font-display font-extrabold text-sm flex items-center justify-center mb-5 shadow-sm shadow-blue-600/20">
                  {item.step}
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900 mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link
              to="/request"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-sm shadow-blue-600/20 transition-all"
            >
              Start Your Free Quote Request <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Popular Services Grid (Pure Request-First Funnel) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              Popular services {areaName === 'local' ? 'near you' : `in ${areaName}`}
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-1">
              Select a service to answer a few quick questions and receive free quotes from vetted pros.
            </p>
          </div>
          <Link
            to={`/request${locationQuery ? `?location=${encodeURIComponent(locationQuery)}` : ''}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            See all services <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {services
            .filter((s) => s.popular)
            .slice(0, 9)
            .map((svc) => (
              <Link
                key={svc.id}
                to={`/request?service=${svc.slug}${locationQuery ? `&location=${encodeURIComponent(locationQuery)}` : ''}`}
                className="group bg-white rounded-2xl border border-slate-200 p-5 hover:shadow-lg hover:border-blue-300 transition-all flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600 mb-1">
                    {svc.category_name}
                  </div>
                  <div className="font-display font-bold text-slate-900 group-hover:text-blue-700 truncate">
                    {svc.name}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Typical range: <span className="font-semibold text-slate-700">{svc.avg_price}</span>
                  </div>
                </div>
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                  <ArrowRight className="w-4 h-4" />
                </div>
              </Link>
            ))}
        </div>
      </section>

      {/* Recent Verified Reviews (No company names exposed) */}
      {reviews.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="bg-slate-900 rounded-3xl p-8 sm:p-12 text-white">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <div className="inline-flex items-center gap-1.5 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-2">
                  <CheckCircle2 className="w-4 h-4" /> Verified Customer Reviews
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
                  Trusted by homeowners & businesses
                </h2>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <div className="flex">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className="w-4 h-4 text-amber-400 fill-amber-400" />
                  ))}
                </div>
                <span className="font-semibold text-white">4.9 / 5</span> average rating
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {reviews.slice(0, 6).map((rev) => (
                <div
                  key={rev.id}
                  className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-1 mb-3">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="w-4 h-4 text-amber-400 fill-amber-400" />
                      ))}
                    </div>
                    <h3 className="font-semibold text-white text-sm mb-2">
                      "{rev.title}"
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed mb-4">
                      {rev.comment}
                    </p>
                  </div>
                  <div className="pt-4 border-t border-slate-700/70 flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">{rev.customer_name}</span>
                    <span className="text-emerald-400 font-medium truncate max-w-[160px]">
                      {rev.service_name || 'Verified Hire'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Pro Recruitment CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-3xl p-8 sm:p-12 text-white flex flex-col lg:flex-row items-center justify-between gap-8 shadow-xl shadow-blue-900/10">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-4">
              <Users className="w-3.5 h-3.5" /> For Local Businesses & Freelancers
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold mb-3">
              Grow your business with ContiList Pro
            </h2>
            <p className="text-blue-100 text-sm sm:text-base leading-relaxed">
              Get matched with high-intent local customers actively requesting quotes in your area. Start with 50 free lead credits — pay only for the leads you choose to respond to.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0 w-full lg:w-auto">
            <Link
              to="/signup?role=pro"
              className="w-full sm:w-auto text-center px-6 py-3.5 rounded-xl bg-white text-blue-700 hover:bg-blue-50 font-bold text-sm shadow-sm transition-colors"
            >
              Join as a Pro — Free
            </Link>
            <Link
              to="/login"
              className="w-full sm:w-auto text-center px-6 py-3.5 rounded-xl bg-blue-500/40 hover:bg-blue-500/60 border border-white/25 text-white font-semibold text-sm transition-colors"
            >
              Pro Sign In
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
