import { Link } from 'react-router-dom';
import { ShieldCheck, Star, Lock } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <Link to="/" className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-display font-extrabold text-lg">
                C
              </div>
              <span className="font-display font-extrabold text-xl tracking-tight text-white">
                Conti<span className="text-blue-400">List</span>.com
              </span>
            </Link>
            <p className="text-sm text-slate-400 leading-relaxed mb-5">
              Connect with vetted local professionals for any project. Compare free quotes, read verified reviews, and hire with confidence.
            </p>
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                <ShieldCheck className="w-4 h-4" /> Verified Pros
              </span>
              <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                <Star className="w-4 h-4 fill-amber-400" /> Canada & USA
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              For Customers
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/request" className="hover:text-white transition-colors">Get Free Quotes</Link></li>
              <li><Link to="/instant-book" className="hover:text-white transition-colors">Instant Book (Fixed Price)</Link></li>
              <li><Link to="/care" className="hover:text-white transition-colors">ContiList Care ($19/mo)</Link></li>
              <li><Link to="/deals" className="hover:text-white transition-colors">Local Deals & Coupons</Link></li>
              <li><Link to="/homefax" className="hover:text-white transition-colors">HomeFax & AutoFax Reports</Link></li>
              <li><Link to="/calculator" className="hover:text-white transition-colors">Free Cost Calculator</Link></li>
              <li><Link to="/commercial" className="hover:text-white transition-colors">Commercial Facility Contracts</Link></li>
              <li><Link to="/partners" className="hover:text-white transition-colors">B2B & City Partners</Link></li>
              <li><Link to="/dashboard" className="hover:text-white transition-colors">Manage My Requests</Link></li>
              <li><Link to="/remediation" className="hover:text-white transition-colors">Customer Remediation Center</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              For Professionals
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/signup?role=pro" className="hover:text-white transition-colors">Join as a Pro</Link></li>
              <li><Link to="/pro" className="hover:text-white transition-colors">Pro Lead Marketplace</Link></li>
              <li><Link to="/enterprise" className="hover:text-white transition-colors">Pro OS & Business Suite</Link></li>
              <li><Link to="/global-suite" className="hover:text-white transition-colors">Trade Payroll & Partner Hub</Link></li>
              <li><Link to="/login" className="hover:text-white transition-colors">Pro Sign In</Link></li>
              <li><Link to="/messages" className="hover:text-white transition-colors">Client Messaging</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Popular Services
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/services/plumbing/toronto-on" className="hover:text-white transition-colors">Plumbing in Toronto, ON</Link></li>
              <li><Link to="/services/hvac-furnace/calgary-ab" className="hover:text-white transition-colors">HVAC & Furnace in Calgary, AB</Link></li>
              <li><Link to="/services/auto-detailing/vancouver-bc" className="hover:text-white transition-colors">Auto Detailing in Vancouver, BC</Link></li>
              <li><Link to="/services/carpet-cleaning/austin-tx" className="hover:text-white transition-colors">Carpet Cleaning in Austin, TX</Link></li>
              <li><Link to="/services/electrical-services/chicago-il" className="hover:text-white transition-colors">Electricians in Chicago, IL</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800/80 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>© {new Date().getFullYear()} ContiList.com. All rights reserved.</div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <span className="inline-flex items-center gap-1 text-slate-400">
              <Lock className="w-3.5 h-3.5" /> Secure Canada & USA Marketplace
            </span>
            <Link to="/terms" className="hover:text-white transition-colors">
              Terms & Conditions
            </Link>
            <Link to="/credit-terms" className="hover:text-white transition-colors">
              Credit Terms
            </Link>
            <Link to="/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link to="/cookies" className="hover:text-white transition-colors">
              Cookies
            </Link>
            <Link to="/pro-policy" className="hover:text-white transition-colors">
              Pro Code & Refunds
            </Link>
            <Link to="/safety" className="hover:text-white transition-colors">
              Trust & Safety
            </Link>
            <Link to="/admin" className="hover:text-white transition-colors">
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
