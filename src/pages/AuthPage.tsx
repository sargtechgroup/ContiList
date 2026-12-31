import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, User as UserIcon, Briefcase, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LocationAutocomplete } from '../components/LocationAutocomplete';

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, register, demoLogin } = useAuth();

  const initialRole = searchParams.get('role') === 'pro' ? 'pro' : 'customer';
  const [role, setRole] = useState<'customer' | 'pro'>(initialRole);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [location, setLocation] = useState('Austin, TX');
  const [businessName, setBusinessName] = useState('');
  const [website, setWebsite] = useState('');
  const [tagline, setTagline] = useState('');
  const [category, setCategory] = useState('home-garden');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const u = await login(email, password);
        navigate(u.role === 'pro' ? '/pro' : '/dashboard');
      } else {
        const u = await register({
          name,
          email,
          password,
          role,
          location,
          business_name: businessName,
          website,
          tagline,
          category,
        });
        navigate(u.role === 'pro' ? '/pro' : '/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async (demoRole: 'customer' | 'pro') => {
    setError('');
    setLoading(true);
    try {
      const u = await demoLogin(demoRole);
      navigate(u.role === 'pro' ? '/pro' : '/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-7 sm:p-9">
        <div className="text-center mb-7">
          <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white font-display font-extrabold text-xl flex items-center justify-center mx-auto mb-3 shadow-sm shadow-blue-600/20">
            C
          </div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            {mode === 'login' ? 'Welcome back to ContiList' : 'Create your ContiList account'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {mode === 'login'
              ? 'Sign in to manage requests, quotes, and messages.'
              : role === 'pro'
              ? 'Join as a Pro and receive 50 free lead credits.'
              : 'Get free quotes from top-rated local pros.'}
          </p>
        </div>

        {/* Instant Demo Buttons */}
        <div className="mb-6 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" /> One-Click Demo Access
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => handleDemo('customer')}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-blue-400 hover:text-blue-700 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
            >
              <UserIcon className="w-3.5 h-3.5" /> Demo Customer
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleDemo('pro')}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-blue-400 hover:text-blue-700 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
            >
              <Briefcase className="w-3.5 h-3.5" /> Demo Pro
            </button>
          </div>
        </div>

        {mode === 'signup' && (
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl mb-5">
            <button
              type="button"
              onClick={() => setRole('customer')}
              className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                role === 'customer'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              I need a service
            </button>
            <button
              type="button"
              onClick={() => setRole('pro')}
              className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                role === 'pro'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              I'm a Professional
            </button>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Taylor"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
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
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>

          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Address, City, ZIP / Postal Code (Canada & USA)
              </label>
              <LocationAutocomplete
                value={location}
                onChange={setLocation}
                placeholder="e.g. Toronto, ON or Austin, TX"
              />
            </div>
          )}

          {mode === 'signup' && role === 'pro' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business Name
                </label>
                <input
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Summit Home Solutions"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Primary Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-blue-500"
                >
                  <option value="home-garden">Home & Garden</option>
                  <option value="business-marketing">Business & Marketing</option>
                  <option value="health-wellness">Health & Wellness</option>
                  <option value="events-entertainment">Events & Entertainment</option>
                  <option value="lessons-training">Lessons & Training</option>
                  <option value="photography-video">Photography & Video</option>
                  <option value="tech-it">Tech & IT Support</option>
                  <option value="legal-financial">Legal & Financial</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business Website (optional)
                </label>
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://www.yourbusiness.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Short Tagline
                </label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Licensed, insured, and trusted by local homeowners"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
            </>
          )}

          {mode === 'signup' && (
            <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer pt-1">
              <input type="checkbox" required className="mt-0.5 rounded border-slate-300" />
              <span>
                I agree to ContiList's{' '}
                <Link to="/terms" className="text-blue-600 font-semibold hover:underline">
                  Terms & Conditions
                </Link>
                ,{' '}
                <Link to="/privacy" className="text-blue-600 font-semibold hover:underline">
                  Privacy Policy
                </Link>
                {role === 'pro' && (
                  <>
                    , and{' '}
                    <Link to="/pro-policy" className="text-blue-600 font-semibold hover:underline">
                      Pro Code & Credit Refund Policy
                    </Link>
                  </>
                )}
                .
              </span>
            </label>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold text-sm shadow-sm shadow-blue-600/20 transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            {mode === 'signup' && role === 'pro' && <ShieldCheck className="w-4 h-4" />}
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : role === 'pro'
              ? 'Create Pro Account (+50 Free Credits)'
              : 'Create Free Account'}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-slate-500">
          {mode === 'login' ? (
            <>
              New to ContiList?{' '}
              <Link to="/signup" className="font-semibold text-blue-600 hover:text-blue-700">
                Create an account
              </Link>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-blue-600 hover:text-blue-700">
                Log in
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
