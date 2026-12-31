import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Tag, Trash2, Coins, Sparkles, Users, Upload, Image as ImageIcon, Check, ExternalLink } from 'lucide-react';
import { api } from '../lib/api';
import { LocationAutocomplete } from './LocationAutocomplete';
import type { DealItem } from '../types';

const SITE_DEAL_IMAGES = [
  {
    label: 'Home & Carpet Cleaning',
    url: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80',
  },
  {
    label: 'HVAC & Furnace',
    url: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=800&q=80',
  },
  {
    label: 'Auto Detailing',
    url: 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?auto=format&fit=crop&w=800&q=80',
  },
  {
    label: 'Auto Repair & Mechanic',
    url: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=800&q=80',
  },
  {
    label: 'Plumbing & Trades',
    url: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80',
  },
  {
    label: 'Landscaping & Outdoor',
    url: 'https://images.unsplash.com/photo-1558904541-efa843a96f01?auto=format&fit=crop&w=800&q=80',
  },
  {
    label: 'Business & Digital',
    url: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80',
  },
  {
    label: 'Events & Catering',
    url: 'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=800&q=80',
  },
];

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

  const [imageMode, setImageMode] = useState<'site' | 'upload'>('site');
  const [selectedSiteImage, setSelectedSiteImage] = useState(SITE_DEAL_IMAGES[0].url);
  const [uploadedImageData, setUploadedImageData] = useState('');
  const [uploadedImageName, setUploadedImageName] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const creditCost = featured ? 5 : 2;

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setError('Please choose an image smaller than 6MB.');
      return;
    }
    setError('');
    setUploadedImageName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setUploadedImageData(reader.result);
    };
    reader.readAsDataURL(file);
  };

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
          image_url: imageMode === 'site' ? selectedSiteImage : undefined,
          imageData: imageMode === 'upload' ? uploadedImageData : undefined,
          featured,
        }),
      });
      setTitle('');
      setDescription('');
      setUploadedImageData('');
      setUploadedImageName('');
      setSuccess('Your local deal is now live on ContiList Local Deals!');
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
            Advertise special offers on the ContiList{' '}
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
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between gap-2">
            <span>{success}</span>
            <Link to="/deals" className="font-bold underline shrink-0">
              View Live →
            </Link>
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

        {/* Deal Image: Own Upload OR Site Image */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="text-xs font-semibold text-slate-700">Deal Cover Image</div>
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-200/70 rounded-xl">
            <button
              type="button"
              onClick={() => setImageMode('site')}
              className={`py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                imageMode === 'site' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" /> Use Site Image
            </button>
            <button
              type="button"
              onClick={() => setImageMode('upload')}
              className={`py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                imageMode === 'upload' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <Upload className="w-3.5 h-3.5" /> Upload Own Photo
            </button>
          </div>

          {imageMode === 'site' ? (
            <div className="grid grid-cols-4 gap-2">
              {SITE_DEAL_IMAGES.map((img) => {
                const active = selectedSiteImage === img.url;
                return (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => setSelectedSiteImage(img.url)}
                    title={img.label}
                    className={`relative aspect-square rounded-xl overflow-hidden border-2 cursor-pointer transition-all ${
                      active ? 'border-blue-600 ring-2 ring-blue-600/20' : 'border-transparent hover:border-slate-300'
                    }`}
                  >
                    <img src={img.url} alt={img.label} className="w-full h-full object-cover" />
                    {active && (
                      <div className="absolute inset-0 bg-blue-600/25 flex items-center justify-center">
                        <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center">
                          <Check className="w-3 h-3" />
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <label className="block border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-xl p-4 text-center bg-white cursor-pointer">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleImageFile}
                className="hidden"
              />
              {uploadedImageData ? (
                <img
                  src={uploadedImageData}
                  alt={uploadedImageName}
                  className="max-h-32 mx-auto rounded-lg object-cover"
                />
              ) : (
                <div className="text-xs text-slate-600 font-semibold flex flex-col items-center gap-1">
                  <Upload className="w-5 h-5 text-slate-400" />
                  <span>Click to upload your deal photo (JPG, PNG, WEBP)</span>
                </div>
              )}
            </label>
          )}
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
            (5 credits / $12.50, or <strong>FREE</strong> with Priority Membership)
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting || (imageMode === 'upload' && !uploadedImageData)}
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
              className="bg-white rounded-2xl border border-slate-200 p-4 flex items-start justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                {d.image_url && (
                  <img
                    src={d.image_url}
                    alt={d.title}
                    className="w-20 h-20 rounded-xl object-cover shrink-0 border border-slate-200"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-extrabold">
                      {d.discount_badge}
                    </span>
                    {d.featured && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold uppercase">
                        Featured
                      </span>
                    )}
                    <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> {d.claims_count} claimed
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 truncate">{d.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    <span className="line-through mr-1.5">${d.original_price}</span>
                    <strong className="text-emerald-700">${d.deal_price}</strong> • {d.location}
                  </p>
                  <Link
                    to="/deals"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline mt-1.5"
                  >
                    View Live on Local Deals <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(d.id)}
                className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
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
