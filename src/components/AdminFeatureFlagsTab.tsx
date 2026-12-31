import { useEffect, useState } from 'react';
import { ToggleLeft, ToggleRight, Power, CheckCircle2 } from 'lucide-react';
import { api } from '../lib/api';

interface FeatureFlag {
  key: string;
  label: string;
  phase: string;
  description: string;
  enabled: boolean;
  updated_at: string;
}

export function AdminFeatureFlagsTab() {
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [toggling, setToggling] = useState<string | null>(null);
  const [msg, setMsg] = useState('');

  const load = () => {
    api<FeatureFlag[]>('/api/admin/features')
      .then(setFlags)
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleToggle = async (flag: FeatureFlag) => {
    setToggling(flag.key);
    setMsg('');
    try {
      const res = await api<{ enabled: boolean }>(`/api/admin/features/${flag.key}`, {
        method: 'PATCH',
        body: JSON.stringify({ enabled: !flag.enabled }),
      });
      setFlags((prev) =>
        prev.map((f) => (f.key === flag.key ? { ...f, enabled: res.enabled } : f))
      );
      setMsg(
        `${flag.label} is now ${res.enabled ? 'ACTIVE (Live on site)' : 'DEACTIVATED (Hidden/Disabled)'}.`
      );
    } finally {
      setToggling(null);
    }
  };

  const handleBulkPhase = async (phaseName: string, enable: boolean) => {
    const targets = flags.filter((f) => f.phase === phaseName && f.enabled !== enable);
    for (const f of targets) {
      await api(`/api/admin/features/${f.key}`, {
        method: 'PATCH',
        body: JSON.stringify({ enabled: enable }),
      });
    }
    setMsg(`${phaseName}: ${enable ? 'Activated' : 'Deactivated'} ${targets.length} module(s).`);
    load();
  };

  const phases = Array.from(new Set(flags.map((f) => f.phase)));
  const activeCount = flags.filter((f) => f.enabled).length;

  return (
    <div className="space-y-6">
      <div className="bg-slate-900 text-white rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-amber-400 mb-1">
            <Power className="w-4 h-4" /> Live Feature Activation Control Center
          </div>
          <h2 className="font-display text-2xl font-extrabold">
            Activate or Deactivate Any Platform Module in 1 Click
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            Phase 5 ($20M Scale) modules start deactivated by default so you can launch cleanly and
            turn each revenue stream ON whenever you are ready.
          </p>
        </div>
        <div className="text-right">
          <div className="font-display text-2xl font-extrabold text-emerald-400">
            {activeCount} / {flags.length}
          </div>
          <div className="text-[11px] text-slate-400">Modules Active</div>
        </div>
      </div>

      {msg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {msg}
        </div>
      )}

      {phases.map((phaseName) => {
        const group = flags.filter((f) => f.phase === phaseName);
        return (
          <div key={phaseName} className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <h3 className="font-display text-base font-extrabold text-slate-900">{phaseName}</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleBulkPhase(phaseName, true)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer"
                >
                  Activate All
                </button>
                <button
                  type="button"
                  onClick={() => handleBulkPhase(phaseName, false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold cursor-pointer"
                >
                  Deactivate All
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {group.map((f) => (
                <div
                  key={f.key}
                  className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-4 transition-colors ${
                    f.enabled
                      ? 'bg-emerald-50/40 border-emerald-200'
                      : 'bg-slate-50 border-slate-200 opacity-85'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          f.enabled
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {f.enabled ? 'Active' : 'Inactive'}
                      </span>
                      <span className="font-bold text-sm text-slate-900">{f.label}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{f.description}</p>
                  </div>

                  <button
                    type="button"
                    disabled={toggling === f.key}
                    onClick={() => handleToggle(f)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                      f.enabled
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                    }`}
                  >
                    {f.enabled ? (
                      <>
                        <ToggleRight className="w-4 h-4" /> Active (Click to Turn Off)
                      </>
                    ) : (
                      <>
                        <ToggleLeft className="w-4 h-4" /> Inactive (Click to Activate)
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
