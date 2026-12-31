import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Star,
  MapPin,
  Clock,
  ShieldCheck,
  Award,
  CheckCircle2,
  Briefcase,
  ArrowLeft,
  ArrowRight,
  Images,
  X,
  ChevronLeft,
  ChevronRight,
  Globe,
  ExternalLink,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { ProProfile } from '../types';

export function ProProfilePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [pro, setPro] = useState<ProProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  // Review form
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewMsg, setReviewMsg] = useState('');

  const loadPro = () => {
    setLoading(true);
    api<ProProfile>(`/api/pros/${id}`)
      .then(setPro)
      .catch(() => setPro(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPro();
  }, [id]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pro) return;
    setReviewSubmitting(true);
    setReviewMsg('');
    try {
      await api(`/api/pros/${pro.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({
          rating,
          title: reviewTitle,
          comment: reviewComment,
          service_name: pro.services[0] || '',
        }),
      });
      setReviewTitle('');
      setReviewComment('');
      setRating(5);
      setReviewMsg('Thank you! Your verified review has been published.');
      loadPro();
    } catch (err) {
      setReviewMsg(err instanceof Error ? err.message : 'Failed to post review.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="h-80 rounded-3xl bg-slate-200/70 animate-pulse" />
      </div>
    );
  }

  if (!pro) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900 mb-3">
          Professional not found
        </h1>
        <Link to="/pros" className="text-blue-600 font-semibold text-sm">
          ← Back to Professionals Directory
        </Link>
      </div>
    );
  }

  const initials = pro.business_name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/deals"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Local Deals
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-start gap-5">
              <div
                className="w-16 h-16 rounded-2xl text-white font-display font-extrabold text-xl flex items-center justify-center shrink-0 shadow-sm"
                style={{ backgroundColor: pro.avatar_color || '#2563eb' }}
              >
                {initials}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                    {pro.business_name}
                  </h1>
                  {pro.verified && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5" /> Verified
                    </span>
                  )}
                  {pro.top_pro && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                      <Award className="w-3.5 h-3.5" /> Top Pro
                    </span>
                  )}
                </div>

                <p className="text-slate-600 text-sm sm:text-base mb-4">{pro.tagline}</p>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                    <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                    {Number(pro.rating).toFixed(1)}
                    <span className="font-normal text-slate-500">
                      ({pro.reviews_count} reviews)
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    {pro.location}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-slate-400" />
                    Replies {pro.response_time}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4 text-slate-400" />
                    {pro.years_experience} yrs experience
                  </span>
                  {pro.website && (
                    <a
                      href={pro.website.startsWith('http') ? pro.website : `https://${pro.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-700"
                    >
                      <Globe className="w-4 h-4" />
                      Visit Website
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-100">
              <h2 className="font-display font-bold text-lg text-slate-900 mb-2">About</h2>
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed">{pro.bio}</p>
            </div>

            {pro.highlights.length > 0 && (
              <div className="mt-6 pt-6 border-t border-slate-100">
                <h2 className="font-display font-bold text-lg text-slate-900 mb-3">
                  Credentials & Highlights
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {pro.highlights.map((h) => (
                    <div
                      key={h}
                      className="flex items-center gap-2 text-sm text-slate-700 bg-slate-50 px-3.5 py-2.5 rounded-xl"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      {h}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Photo Book Section */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-display text-xl font-extrabold text-slate-900 flex items-center gap-2">
                  <Images className="w-5 h-5 text-blue-600" />
                  Photo Book ({pro.photos?.length || 0})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Browse past projects, before & after photos, and featured work.
                </p>
              </div>
            </div>

            {pro.photos && pro.photos.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {pro.photos.map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setLightboxIdx(idx)}
                    className="group relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 text-left aspect-[4/3] cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <img
                      src={photo.image_url}
                      alt={photo.title || pro.business_name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-transparent opacity-90 group-hover:opacity-100 transition-opacity" />
                    {photo.category_tag && (
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/90 backdrop-blur text-[10px] font-bold text-slate-800">
                        {photo.category_tag}
                      </span>
                    )}
                    <div className="absolute bottom-2.5 left-3 right-3 text-white">
                      <div className="text-xs font-bold line-clamp-1">
                        {photo.title || 'Project Photo'}
                      </div>
                      {photo.caption && (
                        <div className="text-[11px] text-slate-200 line-clamp-1 mt-0.5">
                          {photo.caption}
                        </div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
                This professional hasn't uploaded photos to their Photo Book yet.
              </div>
            )}
          </div>

          {/* Reviews Section */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                Customer Reviews ({pro.reviews?.length || 0})
              </h2>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-sm font-bold">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                {Number(pro.rating).toFixed(1)} / 5.0
              </div>
            </div>

            <div className="space-y-4">
              {pro.reviews && pro.reviews.length > 0 ? (
                pro.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center"
                          style={{ backgroundColor: rev.customer_color || '#0ea5e9' }}
                        >
                          {rev.customer_name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-sm font-bold text-slate-900">
                            {rev.customer_name}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {rev.service_name || 'Verified Hire'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star
                            key={i}
                            className="w-4 h-4 text-amber-400 fill-amber-400"
                          />
                        ))}
                      </div>
                    </div>
                    <h3 className="font-semibold text-sm text-slate-900 mb-1">
                      {rev.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{rev.comment}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">No reviews yet. Be the first to review!</p>
              )}
            </div>

            {/* Leave a review */}
            {user && user.role === 'customer' && (
              <form
                onSubmit={handleReviewSubmit}
                className="mt-8 pt-6 border-t border-slate-200 space-y-4"
              >
                <h3 className="font-display font-bold text-base text-slate-900">
                  Leave a Review
                </h3>
                {reviewMsg && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
                    {reviewMsg}
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-700 mr-1">Rating:</span>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className="cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          n <= rating
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  required
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Review headline (e.g. Fast, clean, and reasonably priced)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                />
                <textarea
                  rows={3}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share details about your experience..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer"
                >
                  {reviewSubmitting ? 'Publishing...' : 'Publish Review'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Sticky Sidebar CTA */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Typical Starting Price
              </div>
              <div className="font-display text-3xl font-extrabold text-slate-900 mt-1">
                {pro.starting_price}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50">
                <div className="font-display font-extrabold text-lg text-slate-900">
                  {pro.hires_count}
                </div>
                <div className="text-[11px] text-slate-500 font-medium">ContiList Hires</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50">
                <div className="font-display font-extrabold text-lg text-slate-900">
                  {pro.years_experience}+ yrs
                </div>
                <div className="text-[11px] text-slate-500 font-medium">Experience</div>
              </div>
            </div>

            <Link
              to={`/request?service=${pro.services[0] || ''}&pro=${encodeURIComponent(pro.business_name)}`}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-sm shadow-blue-600/20 transition-colors"
            >
              Request Free Quote <ArrowRight className="w-4 h-4" />
            </Link>

            <div className="text-xs text-slate-500 space-y-2 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                Free to request quotes — zero obligation
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600 shrink-0" />
                Usually responds {pro.response_time.toLowerCase()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Photo Book Lightbox */}
      {lightboxIdx !== null && pro.photos && pro.photos[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-slate-900 rounded-3xl overflow-hidden border border-slate-700 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              className="absolute top-4 right-4 z-10 p-2 rounded-full bg-slate-900/70 hover:bg-slate-800 text-white cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>

            {pro.photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIdx(
                      (lightboxIdx - 1 + pro.photos!.length) % pro.photos!.length
                    )
                  }
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-slate-900/70 hover:bg-slate-800 text-white cursor-pointer"
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIdx((lightboxIdx + 1) % pro.photos!.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-slate-900/70 hover:bg-slate-800 text-white cursor-pointer"
                  aria-label="Next photo"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            <div className="bg-black flex items-center justify-center max-h-[70vh]">
              <img
                src={pro.photos[lightboxIdx].image_url}
                alt={pro.photos[lightboxIdx].title || pro.business_name}
                className="max-h-[70vh] w-auto object-contain"
              />
            </div>

            <div className="p-5 flex items-start justify-between gap-4 text-white">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display font-bold text-lg">
                    {pro.photos[lightboxIdx].title || 'Project Photo'}
                  </h3>
                  {pro.photos[lightboxIdx].category_tag && (
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-600/30 border border-blue-400/30 text-blue-200 text-xs font-semibold">
                      {pro.photos[lightboxIdx].category_tag}
                    </span>
                  )}
                </div>
                {pro.photos[lightboxIdx].caption && (
                  <p className="text-sm text-slate-300 mt-1">
                    {pro.photos[lightboxIdx].caption}
                  </p>
                )}
              </div>
              <div className="text-xs text-slate-400 shrink-0 font-semibold">
                {lightboxIdx + 1} / {pro.photos.length}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
