import { useEffect, useState } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Database,
  Activity,
  ShieldAlert,
  Pencil,
  Check,
  X,
  Trash2,
  Search,
} from 'lucide-react';
import { api } from '../lib/api';

interface CheckItem {
  name?: string;
  endpoint?: string;
  status: 'pass' | 'warn' | 'fail';
  latencyMs?: number;
  detail: string;
}

interface SecurityCheckupResponse {
  checkedAt: string;
  scorePct: number;
  securityChecks: CheckItem[];
  apiChecks: CheckItem[];
}

interface AccessLogRow {
  id: number;
  user_email: string;
  user_role: string;
  ip_address: string;
  method: string;
  path: string;
  action_summary: string;
  status_code: number;
  duration_ms: number;
  admin_note: string;
  created_at: string;
}

interface AuditLogRow {
  id: number;
  admin_email: string;
  action: string;
  target: string;
  details: string;
  created_at: string;
}

interface EncryptedBackupRow {
  filename: string;
  sizeBytes: number;
  createdAt: string;
}

export function AdminSecurityTab() {
  const [checkup, setCheckup] = useState<SecurityCheckupResponse | null>(null);
  const [accessLogs, setAccessLogs] = useState<AccessLogRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [backups, setBackups] = useState<EncryptedBackupRow[]>([]);
  const [accessQuery, setAccessQuery] = useState('');
  const [runningCheckup, setRunningCheckup] = useState(false);
  const [runningBackup, setRunningBackup] = useState(false);
  const [banner, setBanner] = useState('');

  // Inline edit state for Access Logs
  const [editAccessId, setEditAccessId] = useState<number | null>(null);
  const [editAccessSummary, setEditAccessSummary] = useState('');
  const [editAccessNote, setEditAccessNote] = useState('');

  // Inline edit state for Audit Logs
  const [editAuditId, setEditAuditId] = useState<number | null>(null);
  const [editAuditDetails, setEditAuditDetails] = useState('');

  const loadAll = () => {
    setRunningCheckup(true);
    Promise.all([
      api<SecurityCheckupResponse>('/api/admin/security-checkup'),
      api<AccessLogRow[]>(`/api/admin/access-logs?q=${encodeURIComponent(accessQuery)}`),
      api<AuditLogRow[]>('/api/admin/audit-logs'),
      api<EncryptedBackupRow[]>('/api/admin/backups'),
    ])
      .then(([chk, acc, aud, bks]) => {
        setCheckup(chk);
        setAccessLogs(acc);
        setAuditLogs(aud);
        setBackups(bks);
      })
      .catch(() => {})
      .finally(() => setRunningCheckup(false));
  };

  useEffect(() => {
    loadAll();
  }, [accessQuery]);

  const handleRunBackup = async () => {
    setRunningBackup(true);
    setBanner('');
    try {
      const created = await api<EncryptedBackupRow>('/api/admin/backups/run', { method: 'POST' });
      setBanner(`Encrypted AES-256-GCM backup created: ${created.filename}`);
      loadAll();
    } catch {
      setBanner('Failed to create backup.');
    } finally {
      setRunningBackup(false);
    }
  };

  const handleSaveAccessEdit = async (id: number) => {
    await api(`/api/admin/access-logs/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        action_summary: editAccessSummary,
        admin_note: editAccessNote,
      }),
    });
    setEditAccessId(null);
    loadAll();
  };

  const handleDeleteAccess = async (id: number) => {
    await api(`/api/admin/access-logs/${id}`, { method: 'DELETE' });
    loadAll();
  };

  const handleSaveAuditEdit = async (id: number) => {
    await api(`/api/admin/audit-logs/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ details: editAuditDetails }),
    });
    setEditAuditId(null);
    loadAll();
  };

  const handleDeleteAudit = async (id: number) => {
    await api(`/api/admin/audit-logs/${id}`, { method: 'DELETE' });
    loadAll();
  };

  const StatusIcon = ({ status }: { status: 'pass' | 'warn' | 'fail' }) => {
    if (status === 'pass') return <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />;
    if (status === 'warn') return <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />;
    return <XCircle className="w-4 h-4 text-red-600 shrink-0" />;
  };

  return (
    <div className="space-y-6">
      {banner && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          {banner}
        </div>
      )}

      {/* Security & API Checkup Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              Live Security Checkup & API Health
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {checkup
                ? `Last checked: ${checkup.checkedAt.replace('T', ' ').slice(0, 19)} UTC`
                : 'Running diagnostics...'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {checkup && (
              <div
                className={`px-4 py-2 rounded-xl font-display font-extrabold text-sm ${
                  checkup.scorePct >= 90
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                Security Score: {checkup.scorePct}%
              </div>
            )}
            <button
              type="button"
              disabled={runningCheckup}
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${runningCheckup ? 'animate-spin' : ''}`} />
              Re-Run Checkup
            </button>
          </div>
        </div>

        {checkup && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Security Checks */}
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Security Controls ({checkup.securityChecks.length})
              </div>
              {checkup.securityChecks.map((c) => (
                <div
                  key={c.name}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5"
                >
                  <StatusIcon status={c.status} />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900">{c.name}</div>
                    <div className="text-[11px] text-slate-500">{c.detail}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* API Health Checks */}
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                API & Database Health ({checkup.apiChecks.length})
              </div>
              {checkup.apiChecks.map((c) => (
                <div
                  key={c.endpoint}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-2"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <StatusIcon status={c.status} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 font-mono">{c.endpoint}</div>
                      <div className="text-[11px] text-slate-500">{c.detail}</div>
                    </div>
                  </div>
                  {c.latencyMs !== undefined && (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 shrink-0">
                      {c.latencyMs}ms
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Site Access Logs (Who Visited & What They Did — Editable by Admin) */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600" />
              Site Access & Activity Logs ({accessLogs.length})
            </h2>
            <p className="text-xs text-slate-500">
              Live log of users, guests, IPs, endpoints, and actions — click the pencil icon to edit
              or annotate any log.
            </p>
          </div>
          <div className="relative sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={accessQuery}
              onChange={(e) => setAccessQuery(e.target.value)}
              placeholder="Filter by email, IP, action..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs"
            />
          </div>
        </div>

        <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase font-bold sticky top-0">
              <tr>
                <th className="px-5 py-3">Time / IP</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">What They Did</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Edit / Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {accessLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-2.5 whitespace-nowrap">
                    <div className="font-mono text-[11px] text-slate-600">{log.created_at}</div>
                    <div className="font-mono text-[10px] text-slate-400">{log.ip_address || 'local'}</div>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="font-semibold text-slate-900">{log.user_email}</div>
                    <div className="text-[10px] uppercase font-bold text-slate-400">
                      {log.user_role}
                    </div>
                  </td>
                  <td className="px-4 py-2.5">
                    {editAccessId === log.id ? (
                      <div className="space-y-1.5">
                        <input
                          type="text"
                          value={editAccessSummary}
                          onChange={(e) => setEditAccessSummary(e.target.value)}
                          className="w-full px-2.5 py-1 rounded-lg border border-blue-400 text-xs"
                          placeholder="Action summary"
                        />
                        <input
                          type="text"
                          value={editAccessNote}
                          onChange={(e) => setEditAccessNote(e.target.value)}
                          className="w-full px-2.5 py-1 rounded-lg border border-slate-300 text-xs"
                          placeholder="Admin note..."
                        />
                      </div>
                    ) : (
                      <>
                        <div className="font-semibold text-slate-800">{log.action_summary}</div>
                        <div className="font-mono text-[10px] text-slate-400">
                          {log.method} {log.path} ({log.duration_ms}ms)
                        </div>
                        {log.admin_note && (
                          <div className="text-[11px] text-blue-700 font-medium mt-0.5">
                            Admin Note: {log.admin_note}
                          </div>
                        )}
                      </>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`px-2 py-0.5 rounded-full font-mono text-[11px] font-bold ${
                        log.status_code >= 400
                          ? 'bg-red-50 text-red-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {log.status_code}
                    </span>
                  </td>
                  <td className="px-5 py-2.5 text-right whitespace-nowrap">
                    {editAccessId === log.id ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleSaveAccessEdit(log.id)}
                          className="p-1.5 rounded-lg bg-emerald-600 text-white cursor-pointer"
                          title="Save"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditAccessId(null)}
                          className="p-1.5 rounded-lg bg-slate-200 text-slate-600 cursor-pointer"
                          title="Cancel"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditAccessId(log.id);
                            setEditAccessSummary(log.action_summary);
                            setEditAccessNote(log.admin_note || '');
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 cursor-pointer"
                          title="Edit log / add admin note"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAccess(log.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Delete log entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Admin Audit Log (Editable) */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-blue-600" />
            Admin Audit Log ({auditLogs.length})
          </h2>
        </div>
        {auditLogs.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No admin actions recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-bold">
                <tr>
                  <th className="px-5 py-3">Timestamp</th>
                  <th className="px-4 py-3">Admin</th>
                  <th className="px-4 py-3">Action / Target</th>
                  <th className="px-4 py-3">Details</th>
                  <th className="px-5 py-3 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-2.5 font-mono text-[11px] text-slate-500">
                      {log.created_at}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">{log.admin_email}</td>
                    <td className="px-4 py-2.5">
                      <span className="font-bold text-blue-700">{log.action}</span>{' '}
                      <span className="font-mono text-slate-500">{log.target}</span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {editAuditId === log.id ? (
                        <input
                          type="text"
                          value={editAuditDetails}
                          onChange={(e) => setEditAuditDetails(e.target.value)}
                          className="w-full px-2.5 py-1 rounded-lg border border-blue-400 text-xs"
                        />
                      ) : (
                        log.details
                      )}
                    </td>
                    <td className="px-5 py-2.5 text-right whitespace-nowrap">
                      {editAuditId === log.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleSaveAuditEdit(log.id)}
                            className="p-1.5 rounded-lg bg-emerald-600 text-white cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditAuditId(null)}
                            className="p-1.5 rounded-lg bg-slate-200 text-slate-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditAuditId(log.id);
                              setEditAuditDetails(log.details);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAudit(log.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Encrypted Backups */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
              <Database className="w-4 h-4 text-blue-600" />
              AES-256-GCM Encrypted Database Backups ({backups.length})
            </h2>
            <p className="text-xs text-slate-500">
              Stored encrypted in server/backups/ (rolling 14-day retention).
            </p>
          </div>
          <button
            type="button"
            disabled={runningBackup}
            onClick={handleRunBackup}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer shrink-0"
          >
            {runningBackup ? 'Encrypting...' : 'Run Encrypted Backup Now'}
          </button>
        </div>

        {backups.length === 0 ? (
          <p className="text-xs text-slate-500">No backups created yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {backups.map((b) => (
              <div key={b.filename} className="py-2.5 flex items-center justify-between">
                <span className="font-mono font-semibold text-slate-800">{b.filename}</span>
                <span className="text-slate-500">
                  {(b.sizeBytes / 1024).toFixed(1)} KB •{' '}
                  {b.createdAt.slice(0, 19).replace('T', ' ')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
