import { Link } from 'react-router-dom';
import { Star, MapPin, Clock, ShieldCheck, Award, ArrowRight } from 'lucide-react';
import type { ProProfile } from '../types';

export function ProCard({ pro }: { pro: ProProfile }) {
  const initials = pro.business_name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-6 hover:shadow-lg hover:border-blue-200 transition-all flex flex-col justify-between group">
      <div>
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="w-12 h-12 rounded-xl text-white font-display font-bold text-base flex items-center justify-center shrink-0 shadow-sm"
              style={{ backgroundColor: pro.avatar_color || '#2563eb' }}
            >
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <Link
                  to={`/pros/${pro.id}`}
                  className="font-display font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate"
                >
                  {pro.business_name}
                </Link>
                {pro.verified && (
                  <span title="Verified Professional">
                    <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                  {Number(pro.rating).toFixed(1)}
                </span>
                <span>({pro.reviews_count} reviews)</span>
                <span>•</span>
                <span>{pro.hires_count} hires</span>
              </div>
            </div>
          </div>

          {pro.top_pro && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[11px] font-semibold shrink-0">
              <Award className="w-3 h-3" /> Top Pro
            </span>
          )}
        </div>

        <p className="text-sm text-slate-600 line-clamp-2 mb-4 leading-relaxed">
          {pro.tagline}
        </p>

        <div className="flex flex-wrap gap-1.5 mb-4">
          {pro.highlights.slice(0, 3).map((h) => (
            <span
              key={h}
              className="text-[11px] font-medium px-2.5 py-1 rounded-md bg-slate-100 text-slate-700"
            >
              {h}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 pb-4 border-b border-slate-100">
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            {pro.location}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            Replies {pro.response_time}
          </span>
        </div>
      </div>

      <div className="pt-4 flex items-center justify-between gap-3">
        <div>
          <div className="text-[11px] text-slate-400 uppercase font-semibold">Starting at</div>
          <div className="text-sm font-bold text-slate-900">{pro.starting_price}</div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to={`/pros/${pro.id}`}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
          >
            View Profile
          </Link>
          <Link
            to={`/request?service=${pro.services[0] || ''}&pro=${encodeURIComponent(pro.business_name)}`}
            className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors"
          >
            Get Quote <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
