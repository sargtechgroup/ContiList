import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Tag, Trash2, Coins, Sparkles, Users } from 'lucide-react';
import { api } from '../lib/api';
import { LocationAutocomplete } from './LocationAutocomplete';
import type { DealItem } from '../types';

export function ProDealsTab({
  deals,
  defaultLocation,
  onChanged,
}: {
  deals: DealItem[];
  defaultLocation: string;
  onChanged: () => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [categorySlug, setCategorySlug] = useState('home-garden');
  const [description, setDescription] = useState('');
  const [originalPrice, setOriginalPrice] = useState('200');
  const [dealPrice, setDealPrice] = useState('140');
  const [location, setLocation] = useState(defaultLocation || '');
  const [expiresAt, setExpiresAt] = useState('');
  const [featured, setFeatured] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const creditCost = featured ? 5 : 2;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      await api('/api/deals', {
        method: 'POST',
        body: JSON.stringify({
          category_slug: categorySlug,
          title,
          description,
          original_price: Number(originalPrice),
          deal_price: Number(dealPrice),
          location,
          expires_at: expiresAt,
          featured,
        }),
      });
      setTitle('');
      setDescription('');
      setSuccess('Your local deal is now live on ContiList /deals!');
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish deal.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (dealId: number) => {
    try {
      await api(`/api/deals/${dealId}`, { method: 'DELETE' });
      await onChanged();
    } catch {
      // ignore
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <form
        onSubmit={handleCreate}
        className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 space-y-4 h-fit"
      >
        <div>
          <h2 className="font-display text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Tag className="w-5 h-5 text-emerald-600" />
            Promote a Local Deal / Coupon
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Advertise special offers on our Groupon-style{' '}
            <Link to="/deals" className="text-blue-600 font-semibold underline">
              Local Deals
            </Link>{' '}
            page to attract new customers.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
            {error}
          </div>
        )}
        {success && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
            {success}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Deal Title *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. $50 Off Full Mobile Auto Detail"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
          <select
            value={categorySlug}
            onChange={(e) => setCategorySlug(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value="home-garden">Home, Trades & Contractors</option>
            <option value="auto-services">Auto Services</option>
            <option value="business-marketing">Business & Marketing</option>
            <option value="health-wellness">Health & Wellness</option>
            <option value="events-entertainment">Events & Entertainment</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Regular Price ($) *
            </label>
            <input
              type="number"
              required
              min={1}
              value={originalPrice}
              onChange={(e) => setOriginalPrice(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Deal Price ($) *
            </label>
            <input
              type="number"
              required
              min={1}
              value={dealPrice}
              onChange={(e) => setDealPrice(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Area / Location</label>
          <LocationAutocomplete value={location} onChange={setLocation} />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            What's Included *
          </label>
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what customers receive with this coupon..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Expiration Date (optional)
          </label>
          <input
            type="date"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
            className="mt-0.5 rounded"
          />
          <span>
            <strong className="text-amber-900 inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> Pin as Featured Deal
            </strong>{' '}
            (5 credits / $12.50 instead of 2 credits / $5.00)
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Coins className="w-4 h-4" />
          {submitting
            ? 'Publishing...'
            : `Publish Deal (${creditCost} Credits · $${(creditCost * 2.5).toFixed(2)})`}
        </button>
      </form>

      <div className="lg:col-span-7 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Your Active Deals ({deals.length})
          </h2>
          <Link to="/deals" className="text-xs font-semibold text-emerald-700 hover:underline">
            View Public Deals Page →
          </Link>
        </div>

        {deals.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
            You haven't published any local deals yet. Post a coupon starting at just 2 credits ($5)!
          </div>
        ) : (
          deals.map((d) => (
            <div
              key={d.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex items-start justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-extrabold">
                    {d.discount_badge}
                  </span>
                  {d.featured && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold uppercase">
                      Featured
                    </span>
                  )}
                  <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> {d.claims_count} voucher claims
                  </span>
                </div>
                <h3 className="font-bold text-slate-900">{d.title}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  <span className="line-through mr-1.5">${d.original_price}</span>
                  <strong className="text-emerald-700">${d.deal_price}</strong> • {d.location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(d.id)}
                className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                title="Remove deal"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
