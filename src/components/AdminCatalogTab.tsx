import { useEffect, useState } from 'react';
import { FolderPlus, Plus, Trash2, Coins } from 'lucide-react';
import { api } from '../lib/api';
import { CategoryIcon } from './CategoryIcon';
import type { Category } from '../types';

const ICON_OPTIONS = [
  'Shirt',
  'Home',
  'Car',
  'Wrench',
  'Briefcase',
  'HeartPulse',
  'Sparkles',
  'GraduationCap',
  'Camera',
  'Laptop',
  'Scale',
  'Scissors',
  'PawPrint',
  'Truck',
  'Building2',
];

const STOCK_COVERS = [
  { label: 'Dry Cleaning & Laundry', url: 'https://images.unsplash.com/photo-1545173168-9f1947eebb7f?auto=format&fit=crop&w=800&q=80' },
  { label: 'Home & Trades', url: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80' },
  { label: 'Auto Services', url: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=800&q=80' },
  { label: 'Pet Services', url: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=800&q=80' },
  { label: 'Commercial / Office', url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80' },
];

export function AdminCatalogTab() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState('Shirt');
  const [catDesc, setCatDesc] = useState('');
  const [catImg, setCatImg] = useState(STOCK_COVERS[0].url);

  const [svcCatId, setSvcCatId] = useState('');
  const [svcName, setSvcName] = useState('');
  const [svcPrice, setSvcPrice] = useState('$25 - $120');
  const [svcCredits, setSvcCredits] = useState(4);
  const [svcPopular, setSvcPopular] = useState(true);

  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = () => {
    api<Category[]>('/api/categories')
      .then((list) => {
        setCategories(list);
        if (!svcCatId && list.length > 0) setSvcCatId(String(list[0].id));
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const created = await api<{ id: number; name: string }>('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({
          name: catName,
          icon: catIcon,
          description: catDesc,
          image_url: catImg,
          featured: true,
        }),
      });
      setCatName('');
      setCatDesc('');
      setSvcCatId(String(created.id));
      setMsg(`Category "${created.name}" added! You can now add services under it.`);
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Failed to create category.');
    }
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await api('/api/admin/services', {
        method: 'POST',
        body: JSON.stringify({
          category_id: Number(svcCatId),
          name: svcName,
          avg_price: svcPrice,
          credit_cost: Number(svcCredits),
          popular: svcPopular,
        }),
      });
      setSvcName('');
      setMsg(`Service "${svcName}" added and live across Quote Wizard, Pro Signup & SEO pages!`);
      load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Failed to create service.');
    }
  };

  const handleDeleteCategory = async (id: number, name: string) => {
    if (!window.confirm(`Delete category "${name}" and all its services?`)) return;
    await api(`/api/admin/categories/${id}`, { method: 'DELETE' });
    load();
  };

  const handleDeleteService = async (id: number) => {
    await api(`/api/admin/services/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-8">
      {msg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          {msg}
        </div>
      )}
      {err && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
          {err}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Create New Category */}
        <form
          onSubmit={handleAddCategory}
          className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <FolderPlus className="w-5 h-5 text-blue-600" />
            Add New Category
          </h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Category Name *
            </label>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="e.g. Laundry, Dry Cleaning & Tailoring"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Icon</label>
              <select
                value={catIcon}
                onChange={(e) => setCatIcon(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {ICON_OPTIONS.map((ic) => (
                  <option key={ic} value={ic}>
                    {ic}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cover Preset
              </label>
              <select
                value={catImg}
                onChange={(e) => setCatImg(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {STOCK_COVERS.map((c) => (
                  <option key={c.label} value={c.url}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Short Description
            </label>
            <input
              type="text"
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Dry cleaners, wash & fold pickup, alterations, shoe & upholstery care."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold cursor-pointer"
          >
            Create Category
          </button>
        </form>

        {/* Add Service to Category */}
        <form
          onSubmit={handleAddService}
          className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Plus className="w-5 h-5 text-emerald-600" />
            Add Service to Category
          </h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
            <select
              value={svcCatId}
              onChange={(e) => setSvcCatId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Service Name *
            </label>
            <input
              type="text"
              required
              value={svcName}
              onChange={(e) => setSvcName(e.target.value)}
              placeholder="e.g. Dry Cleaning & Pickup, Alterations & Tailoring"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Typical Price Range
              </label>
              <input
                type="text"
                value={svcPrice}
                onChange={(e) => setSvcPrice(e.target.value)}
                placeholder="$25 - $120"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Lead Credit Cost ($2.50/cr)
              </label>
              <input
                type="number"
                min={1}
                max={25}
                value={svcCredits}
                onChange={(e) => setSvcCredits(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={svcPopular}
              onChange={(e) => setSvcPopular(e.target.checked)}
              className="rounded"
            />
            Show in Popular Services on Homepage
          </label>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
          >
            Add Service ({svcCredits} Credits · ${(svcCredits * 2.5).toFixed(2)}/lead)
          </button>
        </form>
      </div>

      {/* Existing Categories & Services */}
      <div className="space-y-4">
        <h3 className="font-display text-lg font-extrabold text-slate-900">
          All Categories ({categories.length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {categories.map((cat) => (
            <div key={cat.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <CategoryIcon name={cat.icon} className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-sm text-slate-900">{cat.name}</div>
                    <div className="text-[11px] text-slate-500">
                      /{cat.slug} • {cat.services.length} services
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(cat.id, cat.name)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                  title="Delete category"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {cat.services.map((s) => (
                  <span
                    key={s.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-medium text-slate-700"
                  >
                    {s.name}
                    <span className="text-amber-700 font-bold inline-flex items-center gap-0.5">
                      <Coins className="w-3 h-3" /> {s.credit_cost}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteService(s.id)}
                      className="text-slate-400 hover:text-red-600 cursor-pointer ml-0.5"
                      title="Remove service"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
