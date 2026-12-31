import { useEffect, useRef, useState } from 'react';
import { Bot, Play, Power, Save, Copy, Check, Trash2, Sparkles, Terminal } from 'lucide-react';
import { api, getToken } from '../lib/api';

interface LiveLogEntry {
  id: number;
  timestamp: string;
  level: 'info' | 'ai' | 'publish' | 'success' | 'warn';
  step: string;
  message: string;
}

interface ContiBotConfig {
  enabled: boolean;
  brand_name: string;
  interval_hours: number;
  target_cities: string;
  target_goals: string;
  webhook_url: string;
  auto_publish_onsite: boolean;
  last_run_at: string;
  geminiConnected?: boolean;
  facebookConnected?: boolean;
}

interface ContiBotPost {
  id: number;
  brand_name: string;
  channel: string;
  city: string;
  service_name: string;
  goal: string;
  headline: string;
  post_body: string;
  cta_url: string;
  ai_engine: string;
  status: string;
  created_at: string;
}

export function AdminContiBotSection({ onPublished }: { onPublished?: () => void }) {
  const [cfg, setCfg] = useState<ContiBotConfig | null>(null);
  const [posts, setPosts] = useState<ContiBotPost[]>([]);
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [liveLogs, setLiveLogs] = useState<LiveLogEntry[]>([]);
  const [streamConnected, setStreamConnected] = useState(false);
  const consoleEndRef = useRef<HTMLDivElement | null>(null);

  const load = () => {
    api<{ config: ContiBotConfig; posts: ContiBotPost[] }>('/api/admin/contibot')
      .then((res) => {
        setCfg(res.config);
        setPosts(res.posts || []);
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
    const token = getToken();
    const url = `/api/admin/contibot/stream${token ? `?token=${encodeURIComponent(token)}` : ''}`;
    const es = new EventSource(url, { withCredentials: true });
    es.onopen = () => setStreamConnected(true);
    es.onmessage = (evt) => {
      try {
        const entry = JSON.parse(evt.data) as LiveLogEntry;
        setLiveLogs((prev) => {
          if (prev.some((x) => x.id === entry.id)) return prev;
          return [...prev.slice(-60), entry];
        });
      } catch {
        // ignore
      }
    };
    es.onerror = () => setStreamConnected(false);
    return () => {
      es.close();
    };
  }, []);

  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [liveLogs.length]);

  const handleSave = async (nextCfg?: ContiBotConfig) => {
    const target = nextCfg || cfg;
    if (!target) return;
    setSaving(true);
    setMsg('');
    try {
      await api('/api/admin/contibot/config', {
        method: 'PUT',
        body: JSON.stringify(target),
      });
      setMsg(
        target.enabled
          ? `ContiBot AI is ACTIVE — auto-posting under "${target.brand_name}" every ${target.interval_hours} hour(s).`
          : 'ContiBot settings saved (auto-scheduler paused).'
      );
      load();
    } finally {
      setSaving(false);
    }
  };

  const handleRunNow = async () => {
    setRunning(true);
    setMsg('');
    try {
      const res = await api<{ posts: ContiBotPost[] }>('/api/admin/contibot/run-now', {
        method: 'POST',
      });
      setMsg(
        `ContiBot generated & auto-published ${res.posts.length} ad post(s) under "${cfg?.brand_name || 'ContiList.com'}"!`
      );
      load();
      onPublished?.();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'ContiBot run failed.');
    } finally {
      setRunning(false);
    }
  };

  if (!cfg) return null;

  return (
    <div className="bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 text-white rounded-3xl p-6 sm:p-7 border border-blue-800/60 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-extrabold uppercase mb-2">
            <Bot className="w-3.5 h-3.5" /> ContiBot — Autonomous AI Advertising Bot
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold">
            Auto-Write &amp; Auto-Publish Ads Under {cfg.brand_name}
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            Automatically rotates cities, trades &amp; offers on schedule — publishing live into
            your Contitiser spotlight AND out to your official social accounts via Zapier/Make
            webhook or Meta Facebook Page API.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const updated = { ...cfg, enabled: !cfg.enabled };
              setCfg(updated);
              handleSave(updated);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer ${
              cfg.enabled
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
            }`}
          >
            <Power className="w-4 h-4" />
            {cfg.enabled ? 'Auto-Bot: ON' : 'Auto-Bot: OFF'}
          </button>

          <button
            type="button"
            disabled={running}
            onClick={handleRunNow}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 text-xs font-extrabold cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            {running ? 'Posting...' : 'Run ContiBot Now'}
          </button>
        </div>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-semibold flex items-center gap-2">
          <Sparkles className="w-4 h-4 shrink-0" /> {msg}
        </div>
      )}

      {/* Bot Config Form */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div>
          <label className="block text-slate-300 font-semibold mb-1">Company Name (Posted As)</label>
          <input
            value={cfg.brand_name}
            onChange={(e) => setCfg({ ...cfg, brand_name: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-white text-slate-900 font-semibold"
          />
        </div>
        <div>
          <label className="block text-slate-300 font-semibold mb-1">Auto-Post Interval</label>
          <select
            value={cfg.interval_hours}
            onChange={(e) => setCfg({ ...cfg, interval_hours: Number(e.target.value) })}
            className="w-full px-3 py-2 rounded-xl bg-white text-slate-900 font-semibold"
          >
            <option value={4}>Every 4 Hours</option>
            <option value={6}>Every 6 Hours</option>
            <option value={12}>Every 12 Hours (Recommended)</option>
            <option value={24}>Every 24 Hours (Daily)</option>
          </select>
        </div>
        <div>
          <label className="block text-slate-300 font-semibold mb-1">
            Official Social Auto-Post Webhook (Zapier / Make / Discord)
          </label>
          <input
            value={cfg.webhook_url || ''}
            onChange={(e) => setCfg({ ...cfg, webhook_url: e.target.value })}
            placeholder="https://hooks.zapier.com/... (optional)"
            className="w-full px-3 py-2 rounded-xl bg-white text-slate-900"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs items-end">
        <div className="md:col-span-2">
          <label className="block text-slate-300 font-semibold mb-1">
            Target Cities (separate with semicolons `;`)
          </label>
          <input
            value={cfg.target_cities}
            onChange={(e) => setCfg({ ...cfg, target_cities: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-white text-slate-900"
          />
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={() => handleSave()}
          className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Bot Settings'}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
        <span>
          AI Copy Engine:{' '}
          <strong className="text-emerald-300">
            {cfg.geminiConnected ? 'Google Gemini Connected' : 'ContiBot Built-In AI (Add GEMINI_API_KEY in .env for Gemini)'}
          </strong>
        </span>
        <span>•</span>
        <span>
          Facebook Page API:{' '}
          <strong className={cfg.facebookConnected ? 'text-emerald-300' : 'text-slate-400'}>
            {cfg.facebookConnected ? 'Connected' : 'Optional (Set FB_PAGE_ID + FB_PAGE_ACCESS_TOKEN)'}
          </strong>
        </span>
      </div>

      {/* Real-Time AI Activity Console (Live SSE Stream) */}
      <div className="rounded-2xl bg-black/70 border border-slate-800 overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
            <Terminal className="w-3.5 h-3.5 text-emerald-400" />
            Real-Time AI Advertising Console
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                streamConnected
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  streamConnected ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                }`}
              />
              {streamConnected ? 'LIVE STREAM' : 'CONNECTING...'}
            </span>
            {liveLogs.length > 0 && (
              <button
                type="button"
                onClick={() => setLiveLogs([])}
                className="text-[10px] text-slate-400 hover:text-white cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
        <div className="p-3.5 font-mono text-[11px] space-y-1.5 max-h-52 overflow-y-auto">
          {liveLogs.length === 0 ? (
            <div className="text-slate-500">
              Waiting for ContiBot or Contitiser activity... Click &ldquo;Run ContiBot Now&rdquo; or
              publish an ad below to watch the AI work in real time.
            </div>
          ) : (
            liveLogs.map((log) => {
              const badgeColor =
                log.level === 'success'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : log.level === 'ai'
                  ? 'bg-purple-500/20 text-purple-300'
                  : log.level === 'publish'
                  ? 'bg-amber-500/20 text-amber-300'
                  : log.level === 'warn'
                  ? 'bg-red-500/20 text-red-300'
                  : 'bg-blue-500/20 text-blue-300';
              return (
                <div key={log.id} className="flex items-start gap-2 leading-relaxed">
                  <span className="text-slate-500 shrink-0">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                  <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold shrink-0 ${badgeColor}`}>
                    {log.step}
                  </span>
                  <span className="text-slate-200 break-words">{log.message}</span>
                </div>
              );
            })
          )}
          <div ref={consoleEndRef} />
        </div>
      </div>

      {/* Recent ContiBot Auto-Published Posts */}
      {posts.length > 0 && (
        <div className="pt-3 border-t border-slate-800 space-y-2">
          <div className="text-xs font-bold uppercase text-slate-400">
            Recent ContiBot Auto-Published Posts ({posts.length})
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {posts.slice(0, 10).map((p) => (
              <div
                key={p.id}
                className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-start justify-between gap-3 text-xs"
              >
                <div className="space-y-1 flex-1 min-w-60">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold uppercase">
                      {p.channel} • {p.status}
                    </span>
                    <span className="font-bold text-amber-300">{p.brand_name}</span>
                    <span className="text-slate-400">
                      {p.city} • {p.service_name}
                    </span>
                  </div>
                  <div className="font-bold text-white">{p.headline}</div>
                  <div className="text-slate-300">{p.post_body}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(`${p.headline}\n\n${p.post_body}`);
                      setCopiedId(p.id);
                      setTimeout(() => setCopiedId(null), 1600);
                    }}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                    title="Copy post"
                  >
                    {copiedId === p.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/api/admin/contibot/posts/${p.id}`, { method: 'DELETE' });
                      load();
                    }}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-900 text-slate-400 hover:text-red-300 cursor-pointer"
                    title="Delete log"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
