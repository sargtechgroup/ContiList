import { Link, useLocation } from 'react-router-dom';
import {
  Home,
  Tag,
  PlusCircle,
  Briefcase,
  MessageSquare,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function MobileBottomNav() {
  const { user } = useAuth();
  const { pathname } = useLocation();

  const isPro = user?.role === 'pro';
  const accountPath = user ? (isPro ? '/pro' : '/dashboard') : '/login';

  const items = [
    { to: '/', label: 'Home', icon: Home, match: (p: string) => p === '/' },
    { to: '/deals', label: 'Deals', icon: Tag, match: (p: string) => p.startsWith('/deals') },
    isPro
      ? { to: '/pro', label: 'Leads', icon: Briefcase, primary: true, match: (p: string) => p === '/pro' }
      : { to: '/request', label: 'Quote', icon: PlusCircle, primary: true, match: (p: string) => p.startsWith('/request') },
    { to: '/messages', label: 'Inbox', icon: MessageSquare, match: (p: string) => p.startsWith('/messages') },
    {
      to: accountPath,
      label: user ? (isPro ? 'Pro' : 'Account') : 'Sign In',
      icon: UserIcon,
      match: (p: string) => p === '/dashboard' || p === '/login' || p === '/signup',
    },
  ];

  return (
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
      </div>
    </nav>
  );
}
