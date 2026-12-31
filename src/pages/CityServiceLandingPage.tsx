import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  MapPin,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Clock,
  DollarSign,
  HelpCircle,
} from 'lucide-react';
import { api } from '../lib/api';
import type { ServiceItem } from '../types';

const SEO_CITIES = [
  { slug: 'toronto-on', label: 'Toronto, ON', country: 'Canada' },
  { slug: 'vancouver-bc', label: 'Vancouver, BC', country: 'Canada' },
  { slug: 'calgary-ab', label: 'Calgary, AB', country: 'Canada' },
  { slug: 'montreal-qc', label: 'Montreal, QC', country: 'Canada' },
  { slug: 'ottawa-on', label: 'Ottawa, ON', country: 'Canada' },
  { slug: 'edmonton-ab', label: 'Edmonton, AB', country: 'Canada' },
  { slug: 'austin-tx', label: 'Austin, TX', country: 'USA' },
  { slug: 'new-york-ny', label: 'New York, NY', country: 'USA' },
  { slug: 'chicago-il', label: 'Chicago, IL', country: 'USA' },
  { slug: 'seattle-wa', label: 'Seattle, WA', country: 'USA' },
  { slug: 'dallas-tx', label: 'Dallas, TX', country: 'USA' },
  { slug: 'miami-fl', label: 'Miami, FL', country: 'USA' },
];

function formatCitySlug(slug?: string): string {
  if (!slug) return 'Your Area';
  const found = SEO_CITIES.find((c) => c.slug === slug.toLowerCase());
  if (found) return found.label;
  const parts = slug.split('-').filter(Boolean);
  if (parts.length >= 2 && parts[parts.length - 1].length === 2) {
    const region = parts.pop()!.toUpperCase();
    const city = parts.map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
    return `${city}, ${region}`;
  }
  return parts.map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
}

export function CityServiceLandingPage() {
  const { serviceSlug = '', citySlug = '' } = useParams();
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<ServiceItem[]>('/api/services')
      .then(setServices)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const service = services.find((s) => s.slug === serviceSlug);
  const serviceName =
    service?.name ||
    serviceSlug
      .split('-')
      .filter(Boolean)
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(' ') ||
    'Local Services';
  const cityLabel = formatCitySlug(citySlug);
  const avgPrice = service?.avg_price || '$120 - $850';

  // Dynamic SEO title & meta description
  useEffect(() => {
    document.title = `Best ${serviceName} in ${cityLabel} — Free Quotes | ContiList.com`;
    const metaDesc = document.querySelector('meta[name="description"]');
    const content = `Compare up to 5 free quotes from manually vetted ${serviceName.toLowerCase()} professionals in ${cityLabel}. Post your project details and photos free on ContiList.com.`;
    if (metaDesc) {
      metaDesc.setAttribute('content', content);
    } else {
      const m = document.createElement('meta');
      m.name = 'description';
      m.content = content;
      document.head.appendChild(m);
    }
  }, [serviceName, cityLabel]);

  const relatedServices = services
    .filter((s) => s.slug !== serviceSlug && (!service || s.category_slug === service.category_slug))
    .slice(0, 6);

  const quoteUrl = `/request?service=${encodeURIComponent(serviceSlug)}&location=${encodeURIComponent(
    cityLabel === 'Your Area' ? '' : cityLabel
  )}`;

  return (
    <div>
      {/* Localized SEO Hero */}
      <section className="hero-mesh border-b border-slate-200 py-14 sm:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold mb-5">
            <MapPin className="w-3.5 h-3.5" /> Serving {cityLabel}
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight mb-4">
            Find trusted <span className="text-blue-600">{serviceName}</span> pros in{' '}
            <span>{cityLabel}</span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto mb-8 leading-relaxed">
            Tell ContiList what you need done, upload optional project photos, and compare up to{' '}
            <strong>5 free quotes</strong> from vetted local pros in {cityLabel} — with zero
            obligation to hire.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to={quoteUrl}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm sm:text-base shadow-lg shadow-blue-600/20 transition-colors"
            >
              Get Free {serviceName} Quotes <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/deals"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-4 rounded-xl bg-white border border-slate-200 hover:border-emerald-400 text-slate-800 font-semibold text-sm transition-colors"
            >
              Browse Local Deals & Coupons
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto text-left">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3">
              <DollarSign className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <div className="text-xs font-bold text-slate-900">Typical {cityLabel} Cost</div>
                <div className="text-xs text-slate-500">{loading ? '...' : avgPrice}</div>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0" />
              <div>
                <div className="text-xs font-bold text-slate-900">Capped at 5 Pros Max</div>
                <div className="text-xs text-slate-500">No spam calls — quality quotes only</div>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3">
              <Clock className="w-5 h-5 text-indigo-600 shrink-0" />
              <div>
                <div className="text-xs font-bold text-slate-900">Fast Local Matching</div>
                <div className="text-xs text-slate-500">Compare, counter, or decline freely</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Local FAQ for SEO */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <h2 className="font-display text-2xl font-extrabold text-slate-900 mb-6 flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-blue-600" />
          Frequently Asked Questions — {serviceName} in {cityLabel}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[
            {
              q: `How much does ${serviceName.toLowerCase()} cost in ${cityLabel}?`,
              a: `Typical ${serviceName.toLowerCase()} projects in ${cityLabel} range from ${avgPrice}, depending on job size, materials, and urgency. Requesting free quotes on ContiList lets you compare up to 5 local estimates side by side.`,
            },
            {
              q: `How does ContiList protect my contact details?`,
              a: `Your name, phone, and email stay completely hidden until a vetted local pro unlocks your request to send a tailored quote. We cap every request at 5 competing pros so you never get spammed.`,
            },
            {
              q: `Can I upload photos or specific measurements?`,
              a: `Yes! You can attach up to 6 project photos and add custom details (rooms, square footage, vehicle type, or special requirements) right in the quote form.`,
            },
            {
              q: `What if I don't agree with a quote price?`,
              a: `There is zero obligation to hire. You can decline any quote, send a target counter-price, cancel your request, or repost it anytime from your dashboard.`,
            },
          ].map((faq) => (
            <div key={faq.q} className="bg-white rounded-2xl border border-slate-200 p-5">
              <h3 className="font-bold text-sm text-slate-900 mb-2 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                {faq.q}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Internal SEO Links: Related Services & Other Cities */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-8">
        {relatedServices.length > 0 && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8">
            <h2 className="font-display text-lg font-bold text-slate-900 mb-4">
              More Services in {cityLabel}
            </h2>
            <div className="flex flex-wrap gap-2">
              {relatedServices.map((s) => (
                <Link
                  key={s.slug}
                  to={`/services/${s.slug}/${citySlug || 'toronto-on'}`}
                  className="px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-xs font-semibold text-slate-700 hover:text-blue-700 transition-colors"
                >
                  {s.name} in {cityLabel}
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8">
          <h2 className="font-display text-lg font-bold text-slate-900 mb-4">
            {serviceName} Across Canada & the USA
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {SEO_CITIES.map((c) => (
              <Link
                key={c.slug}
                to={`/services/${serviceSlug}/${c.slug}`}
                className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                  c.slug === citySlug
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300 hover:text-blue-700'
                }`}
              >
                {c.label}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
