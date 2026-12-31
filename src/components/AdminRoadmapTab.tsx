import { useEffect, useState } from 'react';
import { ListChecks, Plus, Trash2, DollarSign, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { api } from '../lib/api';

interface RoadmapItem {
  id: number;
  phase: string;
  priority: string;
  title: string;
  description: string;
  monthly_income_est: number;
  status: 'planned' | 'in_progress' | 'done';
}

export function AdminRoadmapTab() {
  const [items, setItems] = useState<RoadmapItem[]>([]);
  const [phase, setPhase] = useState('Phase 1 — Launch');
  const [priority, setPriority] = useState('P1');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [monthlyEst, setMonthlyEst] = useState('5000');
  const [filterPhase, setFilterPhase] = useState('all');

  const load = () => {
    api<RoadmapItem[]>('/api/admin/roadmap')
      .then(setItems)
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await api('/api/admin/roadmap', {
      method: 'POST',
      body: JSON.stringify({
        phase,
        priority,
        title,
        description,
        monthly_income_est: Number(monthlyEst) || 0,
      }),
    });
    setTitle('');
    setDescription('');
    load();
  };

  const handleStatusChange = async (id: number, status: 'planned' | 'in_progress' | 'done') => {
    await api(`/api/admin/roadmap/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    load();
  };

  const handleDelete = async (id: number) => {
    await api(`/api/admin/roadmap/${id}`, { method: 'DELETE' });
    load();
  };

  const totalMonthlyPotential = items.reduce((s, i) => s + Number(i.monthly_income_est || 0), 0);
  const doneCount = items.filter((i) => i.status === 'done').length;
  const visible = items.filter((i) => (filterPhase === 'all' ? true : i.phase === filterPhase));

  return (
    <div className="space-y-6">
      {/* Revenue Potential Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 text-white rounded-2xl p-5">
          <div className="text-xs font-semibold text-slate-400 flex items-center justify-between">
            <span>Projected Monthly Potential</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="font-display text-2xl font-extrabold text-emerald-400 mt-1">
            ${totalMonthlyPotential.toLocaleString()}/mo
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Across all listed roadmap revenue levers
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs font-semibold text-slate-500 flex items-center justify-between">
            <span>Annualized Run Rate Target</span>
            <Sparkles className="w-4 h-4 text-blue-600" />
          </div>
          <div className="font-display text-2xl font-extrabold text-slate-900 mt-1">
            ${(totalMonthlyPotential * 12).toLocaleString()}/yr
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Goal: $100,000,000+/year</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs font-semibold text-slate-500 flex items-center justify-between">
            <span>Roadmap Progress</span>
            <ListChecks className="w-4 h-4 text-blue-600" />
          </div>
          <div className="font-display text-2xl font-extrabold text-slate-900 mt-1">
            {doneCount} / {items.length} Done
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Toggle item status as you ship
          </div>
        </div>
      </div>

      {/* Add New Dev Item */}
      <form
        onSubmit={handleAdd}
        className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4"
      >
        <h2 className="font-display text-base font-extrabold text-slate-900 flex items-center gap-2">
          <Plus className="w-4 h-4 text-blue-600" /> Add Development / Revenue Task
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select
            value={phase}
            onChange={(e) => setPhase(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
          >
            <option>Phase 1 — Launch</option>
            <option>Phase 2 — Growth</option>
            <option>Phase 3 — Scale</option>
            <option>Phase 4 — $5M Scale</option>
            <option>Phase 5 — $20M Scale</option>
            <option>Phase 6 — $100M+ Scale</option>
          </select>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
          >
            <option>P0</option>
            <option>P1</option>
            <option>P2</option>
            <option>P3</option>
          </select>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Feature title..."
            className="sm:col-span-2 px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description / notes..."
            className="sm:col-span-2 px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <input
            type="number"
            min={0}
            value={monthlyEst}
            onChange={(e) => setMonthlyEst(e.target.value)}
            placeholder="Est. $/mo impact"
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <button
            type="submit"
            className="py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
          >
            Add to List
          </button>
        </div>
      </form>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {['all', 'Phase 1 — Launch', 'Phase 2 — Growth', 'Phase 3 — Scale', 'Phase 4 — $5M Scale', 'Phase 5 — $20M Scale', 'Phase 6 — $100M+ Scale'].map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setFilterPhase(p)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
              filterPhase === p
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {p === 'all' ? 'All Phases' : p}
          </button>
        ))}
      </div>

      {/* Roadmap Items List */}
      <div className="space-y-3">
        {visible.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-extrabold uppercase">
                  {item.phase}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                    item.priority === 'P0'
                      ? 'bg-red-100 text-red-700'
                      : item.priority === 'P1'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-blue-50 text-blue-700'
                  }`}
                >
                  {item.priority}
                </span>
                {item.monthly_income_est > 0 && (
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                    +${Number(item.monthly_income_est).toLocaleString()}/mo ($
                    {(Number(item.monthly_income_est) * 12).toLocaleString()}/yr)
                  </span>
                )}
              </div>
              <div
                className={`font-bold text-sm ${
                  item.status === 'done' ? 'line-through text-slate-400' : 'text-slate-900'
                }`}
              >
                {item.title}
              </div>
              {item.description && <p className="text-xs text-slate-500">{item.description}</p>}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <select
                value={item.status}
                onChange={(e) =>
                  handleStatusChange(item.id, e.target.value as 'planned' | 'in_progress' | 'done')
                }
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                  item.status === 'done'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : item.status === 'in_progress'
                    ? 'bg-blue-50 border-blue-200 text-blue-700'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <option value="planned">Planned</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done / Live</option>
              </select>
              {item.status === 'done' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <Clock className="w-4 h-4 text-slate-300 shrink-0" />
              )}
              <button
                type="button"
                onClick={() => handleDelete(item.id)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                title="Delete item"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
