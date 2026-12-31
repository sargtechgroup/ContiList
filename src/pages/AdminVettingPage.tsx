import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Clock,
  XCircle,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  MapPin,
  Users,
  DollarSign,
  Tag,
  Trash2,
  Coins,
  LayoutDashboard,
  Lock,
  ZoomIn,
  X,
  Ban,
  RotateCcw,
  Database,
  ShieldAlert,
  ArrowLeft,
  Menu,
  Megaphone,
  Target,
  Power,
  ListChecks,
  LifeBuoy,
  FolderKanban,
} from 'lucide-react';
import { api, getToken } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { AdminContitiserTab } from '../components/AdminContitiserTab';
import { AdminCatalogTab } from '../components/AdminCatalogTab';
import { AdminSecurityTab } from '../components/AdminSecurityTab';
import { AdminRoadmapTab } from '../components/AdminRoadmapTab';
import { AdminOutboundCrmTab } from '../components/AdminOutboundCrmTab';
import { AdminFeatureFlagsTab } from '../components/AdminFeatureFlagsTab';
import { AdminRemediationTab } from '../components/AdminRemediationTab';
import { AdminOwnerFinancialsTab } from '../components/AdminOwnerFinancialsTab';
import type { DealItem, ProProfile } from '../types';

interface AdminOverview {
  usersCount: number;
  prosCount: number;
  pendingVetting: number;
  requestsCount: number;
  quotesCount: number;
  dealsCount: number;
  dealClaimsCount: number;
  creditRevenueUsd: number;
}

interface AdminUserRow {
  id: number;
  uuid: string;
  name: string;
  email: string;
  role: string;
  phone: string;
  location: string;
  pro_id: number | null;
  business_name: string | null;
  credits: number | null;
  verification_status: string | null;
  suspended?: boolean;
  suspension_reason?: string;
}

interface AdminRequestRow {
  id: number;
  title: string;
  service_name: string;
  location: string;
  budget: string;
  status: string;
  customer_name: string;
  customer_email: string;
  quotes_count: number;
  created_at: string;
}

interface AdminDealRow extends DealItem {
  pro_business_name?: string;
  pro_email?: string;
}

interface AdminAuditLogRow {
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

export function AdminVettingPage() {
  const { user, login } = useAuth();
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [tab, setTab] = useState<'overview' | 'owner_financials' | 'vetting' | 'users' | 'requests' | 'deals' | 'remediation' | 'catalog' | 'contitiser' | 'crm' | 'features' | 'roadmap' | 'security'>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [pros, setPros] = useState<ProProfile[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [requests, setRequests] = useState<AdminRequestRow[]>([]);
  const [deals, setDeals] = useState<AdminDealRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogRow[]>([]);
  const [backups, setBackups] = useState<EncryptedBackupRow[]>([]);
  const [runningBackup, setRunningBackup] = useState(false);
  const [inspectDeal, setInspectDeal] = useState<AdminDealRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [notesById, setNotesById] = useState<Record<number, string>>({});
  const [banner, setBanner] = useState('');

  const loadAll = () => {
    setLoading(true);
    Promise.all([
      api<AdminOverview>('/api/admin/overview'),
      api<ProProfile[]>('/api/admin/pros/vetting'),
      api<AdminUserRow[]>('/api/admin/users'),
      api<AdminRequestRow[]>('/api/admin/requests'),
      api<AdminDealRow[]>('/api/admin/deals'),
      api<AdminAuditLogRow[]>('/api/admin/audit-logs'),
      api<EncryptedBackupRow[]>('/api/admin/backups'),
    ])
      .then(([ov, pr, us, rq, dl, logs, bks]) => {
        setOverview(ov);
        setPros(pr);
        setUsers(us);
        setRequests(rq);
        setDeals(dl);
        setAuditLogs(logs);
        setBackups(bks);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAll();
    } else {
      setLoading(false);
    }
  }, [user?.role]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setSigningIn(true);
    try {
      const u = await login(adminEmail, adminPassword);
      if (u.role !== 'admin') {
        setAuthError('This account does not have Admin privileges.');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid admin credentials.');
    } finally {
      setSigningIn(false);
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
          <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 text-center">
            ContiList Admin Sign In
          </h1>
          <p className="text-xs text-slate-500 text-center mt-1 mb-6">
            Authorized ContiList administrators only.
          </p>

          {authError && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
              {authError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@contilist.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
            <button
              type="submit"
              disabled={signingIn}
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
            >
              {signingIn ? 'Verifying...' : 'Sign In to Admin Portal'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const privateDocHref = (url?: string) => {
    if (!url) return '#';
    if (url.startsWith('/api/admin/docs/')) {
      return `${url}?token=${encodeURIComponent(getToken() || '')}`;
    }
    return url;
  };

  const handleDecision = async (proId: number, status: 'verified' | 'rejected' | 'pending') => {
    setBanner('');
    try {
      const res = await api<{ ok: boolean; status: string; idPhotoPurged?: boolean }>(
        `/api/admin/pros/${proId}/vetting`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status, notes: notesById[proId] || '' }),
        }
      );
      setBanner(
        `Updated Pro #${proId} to "${status}".${
          res.idPhotoPurged ? ' Government ID photo was permanently deleted from disk & DB.' : ''
        }`
      );
      loadAll();
    } catch {
      setBanner('Failed to update vetting status.');
    }
  };

  const handleGrantCredits = async (proId: number, delta: number) => {
    setBanner('');
    try {
      await api(`/api/admin/pros/${proId}/credits`, {
        method: 'POST',
        body: JSON.stringify({
          delta,
          reason: delta > 0 ? 'Admin credit refund / bonus' : 'Admin credit adjustment',
        }),
      });
      setBanner(`Adjusted Pro #${proId} credits by ${delta > 0 ? `+${delta}` : delta}.`);
      loadAll();
    } catch {
      setBanner('Failed to adjust credits.');
    }
  };

  const handleToggleSuspend = async (proId: number, currentlySuspended: boolean) => {
    setBanner('');
    let reason = '';
    if (!currentlySuspended) {
      const input = window.prompt(
        'Enter reason for suspending this company (e.g. Contact info in deal image, fake reviews, unpaid chargeback):',
        'Policy violation — account suspended by ContiList Admin'
      );
      if (input === null) return;
      reason = input;
    }
    try {
      await api(`/api/admin/pros/${proId}/suspend`, {
        method: 'PATCH',
        body: JSON.stringify({ suspended: !currentlySuspended, reason }),
      });
      setBanner(
        !currentlySuspended
          ? `Company #${proId} has been SUSPENDED. All quoting, credit top-ups, and active Local Deals have been paused.`
          : `Company #${proId} has been REINSTATED.`
      );
      loadAll();
    } catch {
      setBanner('Failed to update suspension status.');
    }
  };

  const handleDeleteRequest = async (id: number) => {
    await api(`/api/admin/requests/${id}`, { method: 'DELETE' });
    setBanner(`Removed request #${id}.`);
    loadAll();
  };

  const handleRunBackup = async () => {
    setRunningBackup(true);
    setBanner('');
    try {
      const created = await api<EncryptedBackupRow>('/api/admin/backups/run', { method: 'POST' });
      setBanner(`Encrypted AES-256-GCM backup created: ${created.filename}`);
      loadAll();
    } catch {
      setBanner('Failed to create encrypted backup.');
    } finally {
      setRunningBackup(false);
    }
  };

  const handleDeleteDeal = async (id: number) => {
    await api(`/api/admin/deals/${id}`, { method: 'DELETE' });
    setBanner(`Removed deal #${id}.`);
    loadAll();
  };

  const navGroups: Array<{
    title: string;
    items: Array<{
      id: typeof tab;
      label: string;
      badge?: string | number;
      icon: React.ComponentType<{ className?: string }>;
    }>;
  }> = [
    {
      title: 'Executive',
      items: [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        ...(user?.isMainAdmin
          ? [{ id: 'owner_financials' as const, label: 'Owner Financials ($)', badge: 'OWNER', icon: DollarSign }]
          : []),
        { id: 'roadmap', label: 'Dev Roadmap ($)', icon: ListChecks },
      ],
    },
    {
      title: 'Operations & Trust',
      items: [
        { id: 'vetting', label: 'Pro Vetting', badge: overview?.pendingVetting ?? 0, icon: ShieldCheck },
        { id: 'users', label: 'Users & Credits', badge: users.length, icon: Users },
        { id: 'requests', label: 'Leads Moderation', badge: requests.length, icon: FileCheck2 },
        { id: 'deals', label: 'Local Deals', badge: deals.length, icon: Tag },
        { id: 'remediation', label: 'Remediation', icon: LifeBuoy },
      ],
    },
    {
      title: 'Growth & Controls',
      items: [
        { id: 'contitiser', label: 'Contitiser Ads', icon: Megaphone },
        { id: 'crm', label: 'Sales CRM', icon: Target },
        { id: 'catalog', label: 'Categories & Services', icon: FolderKanban },
        { id: 'features', label: 'Features (On/Off)', icon: Power },
        { id: 'security', label: 'Security & Backups', icon: ShieldAlert },
      ],
    },
  ];

  const activeLabel =
    navGroups.flatMap((g) => g.items).find((i) => i.id === tab)?.label || 'Overview';

  return (
    <div className="min-h-screen w-full flex bg-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Full-Height Left Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-68 shrink-0 bg-slate-950 text-slate-200 flex flex-col border-r border-slate-800 transition-transform lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-display font-extrabold text-lg">
              C
            </div>
            <div>
              <div className="font-display font-extrabold text-base text-white leading-tight">
                ContiList Admin
              </div>
              <div className="text-[10px] text-emerald-400 font-semibold truncate max-w-40">
                {user.email}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3.5 space-y-5">
          {navGroups.map((group) => (
            <div key={group.title} className="space-y-1">
              <div className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                {group.title}
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold shrink-0 ${
                          active
                            ? 'bg-white/20 text-white'
                            : item.badge === 'OWNER'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3.5 border-t border-slate-800 space-y-2">
          <Link
            to="/"
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-bold transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to ContiList.com
          </Link>
        </div>
      </aside>

      {/* Full-Width Main Admin Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-5 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                {activeLabel}
              </h1>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                ContiList.com Full-Screen Command Center
              </p>
            </div>
          </div>

          {overview && (
            <div className="flex items-center gap-3">
              <div className="px-3.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-extrabold text-amber-800">
                {overview.pendingVetting} Pending Vetting
              </div>
              <button
                type="button"
                onClick={loadAll}
                className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                Refresh
              </button>
            </div>
          )}
        </header>

        <div className="p-5 sm:p-8 flex-1 w-full">
          {banner && (
            <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
              {banner}
            </div>
          )}

          {loading ? (
            <div className="h-48 rounded-3xl bg-slate-200/70 animate-pulse" />
          ) : (
            <>
              {/* OVERVIEW */}
          {tab === 'overview' && overview && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Users', val: overview.usersCount, sub: `${overview.prosCount} Pros`, icon: Users },
                { label: 'Credit Pack Revenue', val: `$${overview.creditRevenueUsd.toFixed(2)}`, sub: '$2.50 / credit rate', icon: DollarSign },
                { label: 'Service Requests', val: overview.requestsCount, sub: `${overview.quotesCount} quotes sent`, icon: ShieldCheck },
                { label: 'Active Local Deals', val: overview.dealsCount, sub: `${overview.dealClaimsCount} vouchers claimed`, icon: Tag },
              ].map((k) => (
                <div key={k.label} className="bg-white rounded-2xl border border-slate-200 p-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
                    <span>{k.label}</span>
                    <k.icon className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="font-display text-2xl font-extrabold text-slate-900">{k.val}</div>
                  <div className="text-xs text-slate-500 mt-1">{k.sub}</div>
                </div>
              ))}
            </div>
          )}

          {/* MAIN OWNER ADMIN ONLY: EXECUTIVE FINANCIALS & PROJECTIONS */}
          {tab === 'owner_financials' && user?.isMainAdmin && <AdminOwnerFinancialsTab />}

          {/* PRO VETTING QUEUE */}
          {tab === 'vetting' && (
            <div className="space-y-4">
              {pros.map((pro) => {
                const st = pro.verification_status || (pro.verified ? 'verified' : 'pending');
                return (
                  <div
                    key={pro.id}
                    className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col lg:flex-row justify-between gap-6"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display font-bold text-lg text-slate-900">
                          {pro.business_name}
                        </h2>
                        {pro.suspended && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-600 text-white text-[11px] font-extrabold uppercase">
                            <Ban className="w-3 h-3" /> Suspended
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                            st === 'verified'
                              ? 'bg-emerald-50 text-emerald-700'
                              : st === 'rejected'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {st === 'verified' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : st === 'rejected' ? (
                            <XCircle className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          {st}
                        </span>
                      </div>

                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-4 gap-y-1">
                        <span>
                          Owner: <strong className="text-slate-800">{pro.owner_name}</strong> (
                          {pro.owner_email})
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> {pro.location}
                        </span>
                        {pro.user_uuid && (
                          <span className="font-mono text-[11px]">UUID: {pro.user_uuid}</span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 text-xs">
                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                          <div className="text-[10px] uppercase font-bold text-slate-400">
                            License #
                          </div>
                          <div className="font-semibold text-slate-800">
                            {pro.license_number || 'Not provided'}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                          <div className="text-[10px] uppercase font-bold text-slate-400">
                            Insurance
                          </div>
                          <div className="font-semibold text-slate-800">
                            {pro.insurance_provider
                              ? `${pro.insurance_provider} ${pro.insurance_policy || ''}`
                              : 'Not provided'}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                          <div className="text-[10px] uppercase font-bold text-slate-400">
                            BN / EIN
                          </div>
                          <div className="font-semibold text-slate-800">
                            {pro.business_registration || 'Not provided'}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                          <div className="text-[10px] uppercase font-bold text-slate-400">
                            Metrics
                          </div>
                          <div className="font-semibold text-slate-800">
                            {pro.years_experience} yrs • {pro.crew_size || 'Solo Pro'}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                        {pro.id_doc_url ? (
                          <a
                            href={privateDocHref(pro.id_doc_url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 font-semibold text-amber-800 hover:bg-amber-100"
                          >
                            <FileCheck2 className="w-3.5 h-3.5" /> Inspect Gov ID (Auto-deletes on
                            review)
                          </a>
                        ) : pro.id_verified_at ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Gov ID Verified & Purged
                          </span>
                        ) : null}
                        {pro.vetting_doc_url && (
                          <a
                            href={privateDocHref(pro.vetting_doc_url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
                          >
                            <FileCheck2 className="w-3.5 h-3.5" /> Trade License Doc
                          </a>
                        )}
                        {pro.insurance_doc_url && (
                          <a
                            href={privateDocHref(pro.insurance_doc_url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
                          >
                            <FileCheck2 className="w-3.5 h-3.5" /> Insurance COI Doc
                          </a>
                        )}
                        {pro.website && (
                          <a
                            href={
                              pro.website.startsWith('http')
                                ? pro.website
                                : `https://${pro.website}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-blue-600"
                          >
                            <ExternalLink className="w-3.5 h-3.5" /> {pro.website}
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="lg:w-64 shrink-0 flex flex-col justify-between gap-2 lg:border-l lg:border-slate-100 lg:pl-5">
                      <input
                        type="text"
                        value={notesById[pro.id] ?? pro.vetting_notes ?? ''}
                        onChange={(e) =>
                          setNotesById((prev) => ({ ...prev, [pro.id]: e.target.value }))
                        }
                        placeholder="Reviewer note (optional)..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDecision(pro.id, 'verified')}
                          className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                        >
                          Approve & Verify
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDecision(pro.id, 'rejected')}
                          className="flex-1 py-2 rounded-xl border border-red-200 hover:bg-red-50 text-red-700 text-xs font-bold cursor-pointer"
                        >
                          Request Docs
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleSuspend(pro.id, Boolean(pro.suspended))}
                        className={`w-full py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                          pro.suspended
                            ? 'bg-slate-900 hover:bg-slate-800 text-white'
                            : 'bg-red-50 hover:bg-red-100 border border-red-200 text-red-700'
                        }`}
                      >
                        {pro.suspended ? (
                          <>
                            <RotateCcw className="w-3.5 h-3.5" /> Reinstate Company
                          </>
                        ) : (
                          <>
                            <Ban className="w-3.5 h-3.5" /> Suspend Company
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* USERS & CREDITS */}
          {tab === 'users' && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase font-bold">
                  <tr>
                    <th className="px-5 py-3">User / UUID</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Credits</th>
                    <th className="px-5 py-3 text-right">Credit Refund / Grant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                          <span>
                            {u.name} {u.business_name ? `(${u.business_name})` : ''}
                          </span>
                          {u.suspended && (
                            <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold uppercase">
                              Suspended
                            </span>
                          )}
                        </div>
                        <div className="text-slate-500">{u.email}</div>
                        <div className="font-mono text-[10px] text-slate-400">{u.uuid}</div>
                      </td>
                      <td className="px-4 py-3 capitalize font-semibold">{u.role}</td>
                      <td className="px-4 py-3 text-slate-600">{u.location || '—'}</td>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {u.role === 'pro' ? `${u.credits ?? 0} cr` : '—'}
                      </td>
                      <td className="px-5 py-3 text-right">
                        {u.pro_id ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleGrantCredits(u.pro_id!, 10)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 font-bold cursor-pointer"
                            >
                              <Coins className="w-3.5 h-3.5" /> +10 Cr
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleSuspend(u.pro_id!, Boolean(u.suspended))}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-bold cursor-pointer ${
                                u.suspended
                                  ? 'bg-slate-900 hover:bg-slate-800 text-white'
                                  : 'bg-red-50 hover:bg-red-100 border border-red-200 text-red-700'
                              }`}
                            >
                              {u.suspended ? (
                                <>
                                  <RotateCcw className="w-3.5 h-3.5" /> Reinstate
                                </>
                              ) : (
                                <>
                                  <Ban className="w-3.5 h-3.5" /> Suspend
                                </>
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400">Customer</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* REQUESTS MODERATION */}
          {tab === 'requests' && (
            <div className="space-y-3">
              {requests.map((r) => (
                <div
                  key={r.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-xs font-bold text-blue-600">
                      {r.service_name} • {r.status.toUpperCase()} • {r.quotes_count} quotes
                    </div>
                    <div className="font-bold text-sm text-slate-900">{r.title}</div>
                    <div className="text-xs text-slate-500">
                      {r.customer_name} ({r.customer_email}) • {r.location} • {r.budget}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteRequest(r.id)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-red-200 hover:bg-red-50 text-red-700 text-xs font-semibold cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* DEALS MODERATION */}
          {tab === 'deals' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <strong>Contact-Leak Inspection:</strong> Click any deal image below to zoom in
                full-size and verify there is no phone number, website URL, email, or company
                contact info embedded in the photo.
              </div>

              {deals.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                  No local deals posted yet.
                </div>
              ) : (
                deals.map((d) => (
                  <div
                    key={d.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <button
                        type="button"
                        onClick={() => setInspectDeal(d)}
                        className="relative w-32 h-24 rounded-xl overflow-hidden border border-slate-200 hover:border-blue-500 shrink-0 group cursor-pointer bg-slate-100"
                        title="Click to inspect full-size deal image"
                      >
                        <img
                          src={d.image_url}
                          alt={d.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <div className="absolute inset-0 bg-slate-900/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                          <ZoomIn className="w-5 h-5" />
                        </div>
                      </button>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="text-xs font-bold text-emerald-700">
                            {d.discount_badge} • ${d.deal_price} (was ${d.original_price})
                          </span>
                          <span className="text-xs text-slate-400">•</span>
                          <span className="text-xs text-slate-500">{d.claims_count} claimed</span>
                        </div>
                        <div className="font-bold text-sm text-slate-900">{d.title}</div>
                        <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                          {d.description}
                        </p>
                        <div className="text-[11px] text-slate-500 mt-1.5">
                          Posted by:{' '}
                          <strong className="text-slate-800">
                            {d.pro_business_name || `Pro #${d.pro_id}`}
                          </strong>{' '}
                          {d.pro_email ? `(${d.pro_email})` : ''} • {d.location}
                        </div>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setInspectDeal(d)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        <ZoomIn className="w-3.5 h-3.5" /> Inspect Image
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDeal(d.id)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-red-200 hover:bg-red-50 text-red-700 text-xs font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove Deal
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* CUSTOMER REMEDIATION & DISPUTES TAB */}
          {tab === 'remediation' && <AdminRemediationTab />}

          {/* CATEGORIES & SERVICES MANAGER TAB */}
          {tab === 'catalog' && <AdminCatalogTab />}

          {/* CONTITISER AUTOMATED ADVERTISING TAB */}
          {tab === 'contitiser' && <AdminContitiserTab />}

          {/* 10-CITY OUTBOUND PRO-SALES CRM TAB */}
          {tab === 'crm' && <AdminOutboundCrmTab />}

          {/* FEATURE ACTIVATION (ON / OFF) CONTROL CENTER */}
          {tab === 'features' && <AdminFeatureFlagsTab />}

          {/* DEV ROADMAP & REVENUE LIST TAB */}
          {tab === 'roadmap' && <AdminRoadmapTab />}

          {/* SECURITY CHECKUP, ACCESS LOGS, AUDIT LOG & BACKUPS */}
          {tab === 'security' && <AdminSecurityTab />}

          {/* DEAL IMAGE FULL-SIZE INSPECTION MODAL */}
          {inspectDeal && (
            <div
              className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-4"
              onClick={() => setInspectDeal(null)}
            >
              <div
                className="bg-slate-900 border border-slate-700 rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between text-white">
                  <div className="text-sm font-bold truncate">
                    Inspecting Deal Image: {inspectDeal.title}
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectDeal(null)}
                    className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="bg-black flex items-center justify-center max-h-[72vh]">
                  <img
                    src={inspectDeal.image_url}
                    alt={inspectDeal.title}
                    className="max-h-[72vh] w-auto object-contain"
                  />
                </div>
                <div className="p-4 flex flex-wrap items-center justify-between gap-3 bg-slate-900 text-xs text-slate-300">
                  <div>
                    Pro:{' '}
                    <strong className="text-white">
                      {inspectDeal.pro_business_name || `Pro #${inspectDeal.pro_id}`}
                    </strong>{' '}
                    • Check carefully for phone numbers, URLs, emails, or logos.
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setInspectDeal(null)}
                      className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold cursor-pointer"
                    >
                      Looks Clean
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await handleDeleteDeal(inspectDeal.id);
                        setInspectDeal(null);
                      }}
                      className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove Deal
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
