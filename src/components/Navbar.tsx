import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ChevronDown,
  MessageSquare,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
  Coins,
  ShieldCheck,
  Search,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import type { Category } from '../types';
import { CategoryIcon } from './CategoryIcon';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [categories, setCategories] = useState<Category[]>([]);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    api<Category[]>('/api/categories')
      .then(setCategories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    setExploreOpen(false);
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-display font-extrabold text-lg shadow-sm shadow-blue-600/20 group-hover:bg-blue-700 transition-colors">
              C
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-display font-extrabold text-xl tracking-tight text-slate-900">
                Conti<span className="text-blue-600">List</span>
              </span>
              <span className="text-[10px] font-medium text-slate-400 tracking-wide uppercase">
                Trusted Local Pros
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            <div className="relative">
              <button
                type="button"
                onClick={() => setExploreOpen((v) => !v)}
                className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 hover:text-blue-600 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Explore Services
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${exploreOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {exploreOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setExploreOpen(false)}
                  />
                  <div className="absolute left-0 top-full mt-2 w-[620px] bg-white rounded-2xl shadow-xl border border-slate-200 p-5 z-40 grid grid-cols-2 gap-3">
                    {categories.map((cat) => (
                      <Link
                        key={cat.id}
                        to={`/request?category=${cat.slug}`}
                        className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-blue-50/70 transition-colors group"
                      >
                        <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                          <CategoryIcon name={cat.icon} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 group-hover:text-blue-700">
                            {cat.name}
                          </div>
                          <div className="text-xs text-slate-500 line-clamp-1">
                            {cat.services.slice(0, 3).map((s) => s.name).join(', ')}
                          </div>
                        </div>
                      </Link>
                    ))}
                    <div className="col-span-2 pt-3 mt-1 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <Search className="w-3.5 h-3.5" />
                        Tell us what you need — pros come to you
                      </span>
                      <Link
                        to="/request"
                        className="text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg transition-colors"
                      >
                        Get Free Quotes →
                      </Link>
                    </div>
                  </div>
                </>
              )}
            </div>

            <Link
              to="/request"
              className="px-3 py-2 text-sm font-medium text-slate-700 hover:text-blue-600 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Get Free Quotes
            </Link>

            <Link
              to="/deals"
              className="px-3 py-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800 rounded-lg hover:bg-emerald-50 transition-colors"
            >
              Local Deals
            </Link>

            <Link
              to="/calculator"
              className="px-3 py-2 text-sm font-medium text-slate-700 hover:text-blue-600 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cost Calculator
            </Link>

            <Link
              to="/partners"
              className="px-3 py-2 text-sm font-medium text-slate-700 hover:text-blue-600 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Partners
            </Link>
          </nav>
        </div>

        {/* Right Side Actions */}
        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              {user.role === 'pro' && user.proProfile && (
                <Link
                  to="/pro"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200/80 text-amber-800 text-xs font-semibold hover:bg-amber-100 transition-colors"
                  title="Your ContiList Lead Credits"
                >
                  <Coins className="w-3.5 h-3.5 text-amber-600" />
                  {user.proProfile.credits} Credits
                </Link>
              )}

              <Link
                to="/messages"
                className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 hover:text-blue-600 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <MessageSquare className="w-4 h-4" />
                Inbox
              </Link>

              <Link
                to={user.role === 'admin' ? '/admin' : user.role === 'pro' ? '/pro' : '/dashboard'}
                className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
              >
                <LayoutDashboard className="w-4 h-4" />
                {user.role === 'admin'
                  ? 'Admin Panel'
                  : user.role === 'pro'
                  ? 'Pro Leads'
                  : 'My Requests'}
              </Link>

              <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                <div
                  className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0"
                  style={{ backgroundColor: user.avatar_color || '#2563eb' }}
                >
                  {user.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="text-left leading-tight">
                  <div className="text-xs font-semibold text-slate-900 max-w-[110px] truncate">
                    {user.name}
                  </div>
                  <div
                    className="text-[10px] text-slate-500 font-mono truncate max-w-[125px] cursor-pointer hover:text-blue-600"
                    title={`Account UUID: ${user.uuid} (click to copy)`}
                    onClick={() => user.uuid && navigator.clipboard?.writeText(user.uuid)}
                  >
                    ID: {user.uuid ? `${user.uuid.slice(0, 8)}…` : `#${user.id}`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                  title="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3.5 py-2 text-sm font-medium text-slate-700 hover:text-blue-600 transition-colors"
              >
                Log in
              </Link>
              <Link
                to="/signup?role=pro"
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-full shadow-sm shadow-blue-600/20 transition-all"
              >
                <ShieldCheck className="w-4 h-4" />
                Join as a Pro
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-lg">
          <Link to="/request" className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50">
            Get Free Quotes
          </Link>
          <Link to="/deals" className="block px-3 py-2 rounded-lg text-sm font-semibold text-emerald-700 hover:bg-emerald-50">
            Local Deals & Coupons
          </Link>
          {user ? (
            <>
              <Link
                to={user.role === 'pro' ? '/pro' : '/dashboard'}
                className="block px-3 py-2 rounded-lg text-sm font-semibold text-blue-700 bg-blue-50"
              >
                {user.role === 'pro' ? 'Pro Lead Dashboard' : 'My Requests'}
              </Link>
              <Link to="/messages" className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50">
                Messages
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50"
              >
                Sign out ({user.name})
              </button>
            </>
          ) : (
            <div className="pt-2 flex flex-col gap-2">
              <Link
                to="/login"
                className="w-full text-center px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700"
              >
                Log in
              </Link>
              <Link
                to="/signup?role=pro"
                className="w-full text-center px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
              >
                Join as a Pro
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
