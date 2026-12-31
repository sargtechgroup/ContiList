import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Home,
  Tag,
  PlusCircle,
  Briefcase,
  MessageSquare,
  LayoutGrid,
  X,
  Zap,
  ShieldCheck,
  FileCheck2,
  LifeBuoy,
  Building2,
  Car,
  Globe2,
  Cpu,
  Users,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function MobileBottomNav() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);

  const isPro = user?.role === 'pro';
  const isAdmin = user?.role === 'admin';
  const accountPath = user ? (isAdmin ? '/admin' : isPro ? '/pro' : '/dashboard') : '/login';

  const items = [
    { to: '/', label: 'Home', icon: Home, match: (p: string) => p === '/' },
    { to: '/deals', label: 'Deals', icon: Tag, match: (p: string) => p.startsWith('/deals') },
    isPro
      ? { to: '/pro', label: 'Leads', icon: Briefcase, primary: true, match: (p: string) => p === '/pro' }
      : { to: '/request', label: 'Quote', icon: PlusCircle, primary: true, match: (p: string) => p.startsWith('/request') },
    { to: '/messages', label: 'Inbox', icon: MessageSquare, match: (p: string) => p.startsWith('/messages') },
  ];

  const quickLinks = [
    { to: accountPath, label: user ? (isAdmin ? 'Admin Portal' : isPro ? 'Pro Dashboard' : 'My Requests') : 'Sign In', icon: UserIcon, accent: 'bg-blue-50 text-blue-600' },
    { to: '/instant-book', label: 'Instant Book', icon: Zap, accent: 'bg-amber-50 text-amber-600' },
    { to: '/care', label: 'ContiList Care', icon: ShieldCheck, accent: 'bg-emerald-50 text-emerald-600' },
    { to: '/homefax', label: 'HomeFax Ledger', icon: FileCheck2, accent: 'bg-indigo-50 text-indigo-600' },
    { to: '/remediation', label: 'Remediation', icon: LifeBuoy, accent: 'bg-rose-50 text-rose-600' },
    { to: '/property-portal', label: 'Property Portal', icon: Building2, accent: 'bg-blue-50 text-blue-700' },
    { to: '/fleet-portal', label: 'Auto Fleets', icon: Car, accent: 'bg-slate-100 text-slate-700' },
    { to: '/city-partner', label: 'City Partner 25%', icon: Globe2, accent: 'bg-teal-50 text-teal-700' },
    ...(isPro || isAdmin
      ? [
          { to: '/enterprise', label: 'Pro OS & Pay', icon: Cpu, accent: 'bg-slate-900 text-amber-400' },
          { to: '/global-suite', label: 'Trade Payroll', icon: Users, accent: 'bg-indigo-50 text-indigo-700' },
        ]
      : []),
  ];

  return (
    <>
      {/* Mobile Quick App Menu Sheet */}
      {moreOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full bg-white rounded-t-3xl p-5 pb-8 shadow-2xl space-y-4 max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="font-display font-extrabold text-base text-slate-900">
                ContiList App Menu
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {quickLinks.map((q) => {
                const Icon = q.icon;
                return (
                  <Link
                    key={q.to + q.label}
                    to={q.to}
                    onClick={() => setMoreOpen(false)}
                    className="p-3 rounded-2xl border border-slate-200 bg-white active:bg-slate-50 flex items-center gap-2.5"
                  >
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${q.accent}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold text-slate-800 leading-tight">
                      {q.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <nav
        aria-label="Mobile App Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1">
          {items.map((item) => {
            const Icon = item.icon;
            const active = item.match(pathname);
            if (item.primary) {
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  className="flex flex-col items-center justify-center -mt-4"
                >
                  <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/30 flex items-center justify-center active:scale-95 transition-transform">
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-[10px] font-bold text-blue-600 mt-0.5">{item.label}</span>
                </Link>
              );
            }
            return (
              <Link
                key={item.label}
                to={item.to}
                className={`flex flex-col items-center justify-center gap-0.5 py-1 transition-colors ${
                  active ? 'text-blue-600' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
                <span className={`text-[10px] ${active ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 transition-colors cursor-pointer ${
              moreOpen ? 'text-blue-600' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="w-5 h-5 stroke-[1.9]" />
            <span className="text-[10px] font-medium">More</span>
          </button>
        </div>
      </nav>
    </>
  );
}
