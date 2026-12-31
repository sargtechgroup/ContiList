import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Megaphone, ArrowRight } from 'lucide-react';
import { api } from '../lib/api';

interface ContitiserAd {
  id: number | string;
  sponsor_id?: number;
  goal: string;
  badge: string;
  headline: string;
  ad_copy: string;
  cta_text: string;
  cta_url: string;
}

export function ContitiserBox() {
  const [ads, setAds] = useState<ContitiserAd[]>([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    api<ContitiserAd[]>('/api/contitiser/live')
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) setAds(list);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (ads.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % ads.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [ads.length]);

  if (ads.length === 0) return null;
  const active = ads[index % ads.length];

  const handleClick = () => {
    if (active.goal === 'sponsor' && active.sponsor_id) {
      api(`/api/contitiser/sponsor/${active.sponsor_id}/click`, { method: 'POST' }).catch(() => {});
    } else if (typeof active.id === 'number') {
      api(`/api/contitiser/${active.id}/click`, { method: 'POST' }).catch(() => {});
    }
  };

  const isSponsor = active.goal === 'sponsor';

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
      <div
        className={`relative overflow-hidden rounded-3xl text-white p-6 sm:p-8 shadow-lg border ${
          isSponsor
            ? 'bg-gradient-to-r from-slate-950 via-amber-950 to-slate-900 border-amber-500/40'
            : 'bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 border-slate-800'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold uppercase tracking-wider">
                <Megaphone className="w-3 h-3" /> {isSponsor ? 'Contitiser City Sponsor' : 'Contitiser'}
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-300">
                {active.badge}
              </span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold leading-snug">
              {active.headline}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{active.ad_copy}</p>
          </div>

          <div className="flex flex-col items-start md:items-end gap-3 shrink-0">
            <Link
              to={active.cta_url}
              onClick={handleClick}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm shadow-sm transition-colors"
            >
              {active.cta_text} <ArrowRight className="w-4 h-4" />
            </Link>

            {ads.length > 1 && (
              <div className="flex items-center gap-1.5">
                {ads.map((a, i) => (
                  <button
                    key={String(a.id)}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Show ad ${i + 1}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      i === index ? 'w-6 bg-amber-400' : 'w-2 bg-slate-600 hover:bg-slate-400'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
