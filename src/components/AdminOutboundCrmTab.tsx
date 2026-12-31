import { useEffect, useState } from 'react';
import { Target, Plus, Trash2, Copy, Check } from 'lucide-react';
import { api } from '../lib/api';

interface OutboundLead {
  id: number;
  business_name: string;
  trade: string;
  city: string;
  phone: string;
  email: string;
  google_reviews_count: number;
  status: 'new' | 'contacted' | 'demo_sent' | 'signed_up';
  notes: string;
}

export function AdminOutboundCrmTab() {
  const [leads, setLeads] = useState<OutboundLead[]>([]);
  const [bizName, setBizName] = useState('');
  const [trade, setTrade] = useState('Plumbing');
  const [city, setCity] = useState('Edmonton, AB');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [reviews, setReviews] = useState('22');
  const [notes, setNotes] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const load = () => {
    api<OutboundLead[]>('/api/admin/outbound-crm').then(setLeads).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bizName.trim()) return;
    await api('/api/admin/outbound-crm', {
      method: 'POST',
      body: JSON.stringify({
        business_name: bizName,
        trade,
        city,
        phone,
        email,
        google_reviews_count: Number(reviews) || 0,
        notes,
      }),
    });
    setBizName('');
    setPhone('');
    setEmail('');
    setNotes('');
    load();
  };

  const handleStatus = async (id: number, status: OutboundLead['status']) => {
    await api(`/api/admin/outbound-crm/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    load();
  };

  const handleDelete = async (id: number) => {
    await api(`/api/admin/outbound-crm/${id}`, { method: 'DELETE' });
    load();
  };

  const copyOutreach = (l: OutboundLead) => {
    const script = `Hey ${l.business_name} team! I run ContiList.com in ${l.city}. We cap every ${l.trade} lead at 5 pros max with real project photos attached, and I'd love to drop 50 free credits ($125 value) on your account so you can test it free: ${window.location.origin}/signup?role=pro`;
    navigator.clipboard?.writeText(script);
    setCopiedId(l.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const signedUpCount = leads.filter((l) => l.status === 'signed_up').length;

  return (
    <div className="space-y-6">
      <div className="bg-slate-900 text-white rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-amber-400 mb-1">
            <Target className="w-4 h-4" /> 10-City Outbound Pro-Sales CRM
          </div>
          <h2 className="font-display text-2xl font-extrabold">
            Track Local Google Maps Outreach (5–45 Review Pros)
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            Add hungry local contractors & auto shops across Canada & USA, copy 1-click SMS/email
            pitches offering 50 free credits, and track conversions.
          </p>
        </div>
        <div className="text-right">
          <div className="font-display text-2xl font-extrabold text-emerald-400">
            {signedUpCount} / {leads.length}
          </div>
          <div className="text-[11px] text-slate-400">Pros Signed Up</div>
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="bg-white rounded-3xl border border-slate-200 p-6 space-y-3"
      >
        <h3 className="font-display text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-blue-600" /> Add Pro Prospect from Google Maps
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={bizName}
            onChange={(e) => setBizName(e.target.value)}
            placeholder="Business Name *"
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <input
            type="text"
            required
            value={trade}
            onChange={(e) => setTrade(e.target.value)}
            placeholder="Trade (e.g. Furnace / Plumbing)"
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <input
            type="text"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City (e.g. Calgary, AB)"
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone"
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <input
            type="number"
            min={0}
            value={reviews}
            onChange={(e) => setReviews(e.target.value)}
            placeholder="Google Reviews"
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <button
            type="submit"
            className="py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
          >
            Add Prospect
          </button>
        </div>
      </form>

      <div className="space-y-2.5">
        {leads.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
            No outbound pro prospects logged yet. Add 20 local businesses/day from Google Maps to
            build supply in your launch cities!
          </div>
        ) : (
          leads.map((l) => (
            <div
              key={l.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div>
                <div className="font-bold text-slate-900">
                  {l.business_name}{' '}
                  <span className="text-blue-600 font-semibold">• {l.trade}</span>{' '}
                  <span className="text-slate-500">({l.city})</span>
                </div>
                <div className="text-slate-500 mt-0.5">
                  {l.google_reviews_count} Google reviews
                  {l.phone ? ` • ${l.phone}` : ''}
                  {l.email ? ` • ${l.email}` : ''}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyOutreach(l)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                >
                  {copiedId === l.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedId === l.id ? 'Copied' : 'Copy Pitch'}
                </button>
                <select
                  value={l.status}
                  onChange={(e) => handleStatus(l.id, e.target.value as OutboundLead['status'])}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-bold"
                >
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="demo_sent">50cr Pitch Sent</option>
                  <option value="signed_up">Signed Up ✓</option>
                </select>
                <button
                  type="button"
                  onClick={() => handleDelete(l.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
