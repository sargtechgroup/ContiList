import { Link } from 'react-router-dom';
import {
  FileText,
  Shield,
  Cookie,
  Award,
  HeartHandshake,
  Printer,
  ArrowLeft,
  Coins,
} from 'lucide-react';

export type LegalDocType = 'terms' | 'credit-terms' | 'privacy' | 'cookies' | 'pro-policy' | 'safety';

const NAV_ITEMS: Array<{ id: LegalDocType; path: string; label: string; icon: typeof FileText }> = [
  { id: 'terms', path: '/terms', label: 'Terms & Conditions', icon: FileText },
  { id: 'credit-terms', path: '/credit-terms', label: 'Credit Terms of Service', icon: Coins },
  { id: 'privacy', path: '/privacy', label: 'Privacy Policy', icon: Shield },
  { id: 'cookies', path: '/cookies', label: 'Cookie Policy', icon: Cookie },
  { id: 'pro-policy', path: '/pro-policy', label: 'Pro Code & Refunds', icon: Award },
  { id: 'safety', path: '/safety', label: 'Trust & Safety', icon: HeartHandshake },
];

export function LegalPage({ doc }: { doc: LegalDocType }) {
  const effectiveDate = 'December 30, 2026';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center justify-between gap-4 mb-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" /> Back to ContiList.com
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" /> Print / Save PDF
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3">
          <div className="sticky top-24 bg-white rounded-2xl border border-slate-200 p-3 space-y-1">
            <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Legal & Compliance
            </div>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = item.id === doc;
              return (
                <Link
                  key={item.id}
                  to={item.path}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </aside>

        {/* Main Document */}
        <article className="lg:col-span-9 bg-white rounded-3xl border border-slate-200 p-7 sm:p-10 space-y-6 text-sm text-slate-700 leading-relaxed">
          {doc === 'terms' && (
            <>
              <div className="border-b border-slate-100 pb-5">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
                  ContiList.com Legal
                </div>
                <h1 className="font-display text-3xl font-extrabold text-slate-900">
                  Terms & Conditions
                </h1>
                <p className="text-xs text-slate-500 mt-2">
                  Effective Date: {effectiveDate} • Applies to Canada & United States
                </p>
              </div>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  1. Marketplace Role & Acceptance
                </h2>
                <p>
                  Welcome to <strong>ContiList.com</strong> ("ContiList", "we", "us"). By creating an
                  account, submitting a service request, or purchasing lead credits, you agree to
                  these Terms & Conditions. ContiList operates an online lead-matching marketplace
                  connecting customers with independent local service professionals ("Pros") across
                  Canada and the United States.
                </p>
                <p>
                  <strong>Important:</strong> ContiList is not a contractor, employer, broker, or
                  agent of any Pro. All contracts, pricing, scheduling, warranties, and payments for
                  services performed are strictly between the Customer and the Pro.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  2. Customer Requests, Quotes & Freedom to Decline
                </h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    Posting a service request on ContiList is <strong>100% free</strong> for
                    customers with zero obligation to hire.
                  </li>
                  <li>
                    Customers agree to provide accurate project details, location, and contact
                    information, and to upload only photos they have the right to share.
                  </li>
                  <li>
                    Customers may accept any quote, decline or counter-offer quotes they disagree
                    with, cancel open requests, or repost requests at any time.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  3. Lead Credits, Pricing & Billing ($2.50/Credit)
                </h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    Browsing anonymized lead previews in the Pro Lead Marketplace is free.
                  </li>
                  <li>
                    Unlocking a customer's full contact details and submitting a quote requires
                    spending ContiList Lead Credits priced at <strong>$2.50 USD per credit</strong>{' '}
                    (available in prepaid packs of 20, 40, 100, or 200 credits).
                  </li>
                  <li>
                    Lead credit costs (typically 4–9 credits per lead) are displayed clearly before
                    unlocking. Purchased credits do not expire while your account remains active and
                    in good standing.
                  </li>
                  <li>
                    Credits are non-transferable and have no cash value. Credit refunds for invalid,
                    duplicate, or spam leads are governed by our{' '}
                    <Link to="/pro-policy" className="text-blue-600 font-semibold underline">
                      Pro Code & Credit Refund Policy
                    </Link>
                    .
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  4. Platform Integrity & Anti-Circumvention
                </h2>
                <p>
                  Users and Pros agree not to scrape, harvest, resell, or automate extraction of
                  lead data, user profiles, or Photo Book content, and not to attempt to circumvent
                  ContiList's lead-matching or credit system. Violation may result in immediate
                  account suspension without refund.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  5. Licensing, Insurance & User Content
                </h2>
                <p>
                  Pros are solely responsible for maintaining all required local, provincial, state,
                  and federal business licenses, permits, bonding, and liability insurance for the
                  services they advertise and perform. By uploading photos to a Pro Photo Book or
                  Customer Request, you grant ContiList a non-exclusive license to display those
                  images on the platform for matching and portfolio purposes.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  6. Reviews & Moderation
                </h2>
                <p>
                  Reviews must reflect genuine first-hand experiences. Fake reviews, extortion,
                  harassment, hate speech, or paid review manipulation are strictly prohibited and
                  will be removed.
                </p>
              </section>

              <section className="space-y-2 p-4 rounded-2xl bg-amber-50/70 border border-amber-200">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  7. Complete Disclaimer of Responsibility, Release & Indemnification
                </h2>
                <p>
                  <strong>ContiList.com holds NO responsibility or liability whatsoever</strong> for
                  any service, quote, contract, workmanship, delay, property damage, personal
                  injury, safety incident, licensing lapse, insurance lapse, payment dispute, or
                  conduct of any Customer or Pro.
                </p>
                <p>
                  Any "Verified Pro" badge or manual document check indicates only that documents
                  were submitted for visual inspection at a single point in time. ContiList does{' '}
                  <strong>not</strong> endorse, guarantee, supervise, bond, insure, or warrant any
                  Pro, nor does it continuously monitor license or insurance status. Customers are
                  100% responsible for independently verifying trade licenses, active liability
                  insurance, references, and written contracts before hiring.
                </p>
                <p>
                  To the maximum extent permitted by applicable Canadian and US law, you hereby
                  irrevocably <strong>release, waive, and agree to indemnify and hold harmless</strong>{' '}
                  ContiList.com, its owners, officers, employees, and operators from any and all
                  claims, lawsuits, damages, losses, or expenses arising out of or connected to any
                  project or interaction arranged through ContiList.com. In all events, ContiList's
                  maximum aggregate liability shall not exceed the fees you directly paid to
                  ContiList in the preceding 12 months (or $50 USD if none).
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  8. Optional Escrow Deposits, Instant Book, Memberships & Enterprise Programs
                </h2>
                <p>
                  Certain modules on ContiList.com may be activated or deactivated regionally by
                  ContiList Administration at any time:
                </p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>In-Platform Job Deposits / Escrow (2% Fee):</strong> Customers may
                    optionally hold a milestone deposit in ContiList Escrow for a 2% protection fee
                    (waived to 0% for active ContiList Care members). Funds are released only upon
                    customer authorization or documented dispute resolution. ContiList acts strictly
                    as a neutral payment facilitator and is not a guarantor of workmanship.
                  </li>
                  <li>
                    <strong>Instant &ldquo;Book Now&rdquo; Fixed-Price Services (16% Fee):</strong>{' '}
                    Standardized flat-rate home and auto bookings are dispatched to independent,
                    vetted local Pros. ContiList retains a 16% platform facilitation fee and remits
                    84% to the fulfilling Pro upon completion.
                  </li>
                  <li>
                    <strong>ContiList Care & Home/Auto Protection Plans:</strong> Consumer
                    memberships ($19/mo, $199/yr, or optional $59/mo protection tiers when active)
                    auto-renew unless cancelled prior to the renewal date. Any repair or warranty
                    work is performed by independent licensed contractors, not ContiList employees.
                  </li>
                  <li>
                    <strong>B2B Portals, Commercial RFPs, Insurance Claims & Enterprise SLAs:</strong>{' '}
                    Property managers, vehicle fleets, insurers, and commercial organizations using
                    ContiList portals are solely responsible for verifying contractor bonding,
                    WSIB/WCB/Workers&rsquo; Comp coverage, and written SLA agreements.
                  </li>
                  <li>
                    <strong>City Partners (25% Rev-Share):</strong> Regional City Partners operate as
                    independent contractors earning a 25% revenue share on net collected spend from
                    Pros attributed to their unique partner code, subject to fraud &amp; chargeback
                    adjustments.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  9. Contact Us
                </h2>
                <p>
                  Questions about these Terms? Contact{' '}
                  <a href="mailto:legal@contilist.com" className="text-blue-600 font-semibold">
                    legal@contilist.com
                  </a>
                  .
                </p>
              </section>
            </>
          )}

          {doc === 'credit-terms' && (
            <>
              <div className="border-b border-slate-100 pb-5">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
                  ContiList.com Billing & Credits Agreement
                </div>
                <h1 className="font-display text-3xl font-extrabold text-slate-900">
                  Credit & Billing Terms of Service
                </h1>
                <p className="text-xs text-slate-500 mt-2">
                  Effective Date: {effectiveDate} • Applies to All Professionals & Businesses in
                  Canada and the United States
                </p>
              </div>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  1. Nature of ContiList Credits
                </h2>
                <p>
                  ContiList Credits ("Credits") are prepaid, limited-license digital platform units
                  used solely by registered service professionals ("Pros") to unlock customer contact
                  details, submit project quotes, and advertise Local Deals on{' '}
                  <strong>ContiList.com</strong>. Credits are <strong>not</strong> legal tender,
                  fiat currency, stored-value gift cards, securities, or bank deposits. Credits hold
                  zero monetary or cash redemption value outside of ContiList.com, cannot be
                  exchanged for cash, and may not be resold, transferred, pooled, or assigned to any
                  other account, business entity, or third party.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  2. Credit Pricing, Prepaid Packs & Taxes
                </h2>
                <p>
                  ContiList Credits are priced at a transparent standard rate of{' '}
                  <strong>$2.50 USD per credit</strong> and are sold in prepaid credit packs:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li><strong>Starter Pack:</strong> 20 Credits — $50.00 USD</li>
                  <li><strong>Standard Pack:</strong> 40 Credits — $100.00 USD</li>
                  <li><strong>Growth Pack:</strong> 100 Credits — $250.00 USD</li>
                  <li><strong>Agency Pack:</strong> 200 Credits — $500.00 USD</li>
                </ul>
                <p>
                  Applicable Canadian federal/provincial taxes (GST, HST, PST, QST) or United States
                  state/local sales taxes may be added at checkout where required by law. ContiList
                  reserves the right to modify credit pack pricing, per-credit rates, or lead credit
                  tiers for future purchases upon posting updated pricing on the platform. Changes
                  will not reduce the credit count already sitting in your wallet.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  3. How Credits Are Consumed (Leads, 5-Pro Cap & Local Deals)
                </h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Free Lead Preview:</strong> Viewing anonymized customer service
                    requests, project photos, custom specs, location, and budget in your matched
                    Lead Feed costs <strong>0 credits</strong>.
                  </li>
                  <li>
                    <strong>Unlocking a Lead & Submitting a Quote:</strong> Depending on the service
                    category and typical project value, unlocking a lead to reveal the customer's
                    full name, phone number, email address, and company name (if commercial) and
                    submitting a quote consumes <strong>4 to 9 credits ($10.00 – $22.50 USD)</strong>
                    . The exact credit and dollar cost is always displayed prior to confirmation.
                  </li>
                  <li>
                    <strong>5-Pro Maximum Cap:</strong> To protect Pro win rates and prevent
                    customer spam, each lead is capped at a maximum of <strong>5 competing Pros</strong>.
                    Once 5 Pros have unlocked a lead, it is automatically closed to additional unlocks.
                  </li>
                  <li>
                    <strong>Local Deals & Coupon Advertising:</strong> Publishing a promotional
                    coupon on ContiList Local Deals (`/deals`) consumes <strong>2 credits ($5.00)</strong>{' '}
                    for a standard listing or <strong>5 credits ($12.50)</strong> for a pinned
                    Featured Deal (Priority Members receive 1 free Featured Deal slot per active cycle).
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  4. No Guarantee of Customer Response, Hire, or Revenue
                </h2>
                <p>
                  Credits purchase strictly the <strong>opportunity</strong> to access a customer's
                  verified contact details and submit a quote or advertise a Local Deal. ContiList
                  does <strong>not</strong> guarantee that any customer will reply to your quote,
                  accept your price, hire your business, or complete payment. Customers on
                  ContiList retain the unrestricted right to decline quotes, submit counter-offers,
                  cancel requests, or hire another Pro.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  5. Priority Pro Membership ($79/Month Recurring Billing)
                </h2>
                <p>
                  Pros may opt into the <strong>ContiList Priority Membership ($79.00 USD/month)</strong>,
                  which includes <strong>20 monthly credits</strong>, <strong>5-minute exclusive
                  early access</strong> to newly posted matching leads, and{' '}
                  <strong>1 free Featured Deal slot</strong>. Priority Membership renews
                  automatically every 30 days until cancelled from your Pro Dashboard. You may
                  cancel at any time prior to the next billing date to prevent future charges;
                  partial-month refunds or prorations are not issued. Monthly credits already
                  deposited remain in your wallet while your account stays in good standing.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  6. Final Sale Policy & 7-Day Bad-Lead Credit-Back Guarantee
                </h2>
                <p>
                  <strong>All credit pack and membership purchases are final and non-refundable in
                  cash.</strong> However, ContiList stands behind lead quality through our{' '}
                  <strong>7-Day Bad-Lead Credit-Back Guarantee</strong>. You may request a{' '}
                  <strong>credit refund back to your ContiList wallet</strong> within 7 calendar
                  days of unlocking a lead if, and only if, one of the following applies:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Both the customer's phone number and email address are disconnected, bouncing, or demonstrably fake.</li>
                  <li>The lead is clearly spam, a bot/test submission, or an exact duplicate of a lead you already unlocked.</li>
                  <li>The request is located outside Canada and the United States or asks for an unlawful service.</li>
                </ul>
                <p>
                  <strong>Non-Qualifying Reasons:</strong> Credits are not refunded because a
                  customer chose another Pro, disagreed with your price, changed their mind, failed
                  to answer a single call, or hired before you followed up. Submit credit-review
                  requests with the Quote ID and your Account UUID to{' '}
                  <a href="mailto:billing@contilist.com" className="text-blue-600 font-semibold">
                    billing@contilist.com
                  </a>
                  .
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  7. Expiration, Account Suspension & Credit Forfeiture
                </h2>
                <p>
                  Purchased Credits do <strong>not expire</strong> as long as your Pro account
                  remains active and in good standing. However, if ContiList suspends or terminates
                  your company account for violating our Terms — including embedding phone numbers,
                  emails, or website URLs in Local Deal images to bypass vouchers, scraping data,
                  submitting fraudulent verification documents, harassing customers, or posting fake
                  reviews — your credit balance will be immediately frozen, active deals paused, and
                  unused credits may be <strong>permanently forfeited without cash refund</strong>.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  8. Payment Disputes & Unauthorized Chargebacks
                </h2>
                <p>
                  Before initiating a bank or credit-card chargeback, you agree to contact{' '}
                  <a href="mailto:billing@contilist.com" className="text-blue-600 font-semibold">
                    billing@contilist.com
                  </a>{' '}
                  so we can investigate and resolve any billing error promptly. Filing an
                  unsubstantiated or fraudulent chargeback for consumed credits will result in
                  immediate company suspension, permanent revocation of credits, and submission of
                  full lead-unlock logs, Account UUIDs, and timestamps to the payment processor.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  9. Accounting Exports, Taxes & Independent Responsibility
                </h2>
                <p>
                  ContiList provides Financials & ROI dashboards and Excel/CSV exports solely as a
                  convenience for tracking lead spend and self-reported job revenue. ContiList does
                  not provide accounting, bookkeeping, or tax advice. Each Pro is solely responsible
                  for maintaining accurate business books, collecting applicable sales taxes from
                  customers, and reporting income to the CRA (Canada) or IRS (United States).
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  10. Pro Subscriptions, Contitiser Sponsorships, Fintech &amp; Scale Add-Ons
                </h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Tiered Pro Memberships ($79 Priority / $199 Growth / $399 Agency):</strong>{' '}
                    Billed monthly with included lead credits and early lead access windows. May be
                    cancelled anytime effective at the end of the current billing cycle.
                  </li>
                  <li>
                    <strong>Contitiser City Takeovers ($200/mo) &amp; Sponsored Search Auctions:</strong>{' '}
                    Exclusive trade+city spotlight slots and CPC bidding campaigns are billed in
                    advance and strictly subject to ContiList&rsquo;s Anti-Contact-Leak policy (no
                    phone numbers, emails, or external URLs inside ad copy).
                  </li>
                  <li>
                    <strong>Pro OS SaaS ($199/mo) &amp; AI Missed-Call Receptionist ($119/mo):</strong>{' '}
                    Optional software add-ons billed monthly; Pros remain solely responsible for
                    TCPA/CASL call &amp; SMS compliance with their own customers.
                  </li>
                  <li>
                    <strong>ContiList Pay, Pro Invoicing, BNPL Financing &amp; Working Capital:</strong>{' '}
                    Card processing (1%–1.2% net spread), instant payouts (1.5%), third-party
                    homeowner financing (BNPL), and working capital offers are facilitated via
                    licensed payment &amp; lending partners (e.g., Stripe Connect / Stripe Capital).
                    ContiList is not a bank, lender, or money transmitter.
                  </li>
                  <li>
                    <strong>Trade Supply Rebate Card:</strong> Wholesale discounts (up to 5%) are
                    provided by participating third-party suppliers and subject to supplier terms.
                  </li>
                </ul>
              </section>

              <section className="space-y-2 p-4 rounded-2xl bg-amber-50/70 border border-amber-200">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  11. Limitation of Liability & Platform Non-Responsibility
                </h2>
                <p>
                  ContiList.com operates exclusively as a neutral lead-matching and local
                  advertising venue and holds <strong>zero responsibility or liability</strong> for
                  business outcomes, lost profits, customer non-payment, or disputes between Pros
                  and Customers. In all circumstances, ContiList's total cumulative liability under
                  these Credit Terms shall not exceed the net dollar amount you paid to ContiList
                  for Credits in the 90 days immediately preceding the claim.
                </p>
              </section>
            </>
          )}

          {doc === 'privacy' && (
            <>
              <div className="border-b border-slate-100 pb-5">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
                  ContiList.com Privacy
                </div>
                <h1 className="font-display text-3xl font-extrabold text-slate-900">
                  Privacy Policy
                </h1>
                <p className="text-xs text-slate-500 mt-2">
                  Effective Date: {effectiveDate} • PIPEDA (Canada) & CCPA/CPRA (USA) Compliant
                </p>
              </div>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  1. Information We Collect
                </h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Account Information:</strong> Name, email address, phone number, city /
                    address / postal or ZIP code, and password (stored securely hashed).
                  </li>
                  <li>
                    <strong>Project & Portfolio Content:</strong> Service requests, custom details
                    (such as rooms, square footage, budget), uploaded project photos, Pro Photo Book
                    images, quotes, reviews, and in-platform messages.
                  </li>
                  <li>
                    <strong>Location Data:</strong> Address/city searches and optional browser
                    geolocation or IP-based city detection to personalize your local area across
                    Canada and the United States.
                  </li>
                  <li>
                    <strong>Financial & Credit Records:</strong> Credit pack purchases, lead unlock
                    history, and Pro-recorded job revenue figures.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  2. How We Protect & Share Contact Details
                </h2>
                <p>
                  We do <strong>not</strong> sell your personal information to third-party data
                  brokers. To protect customer privacy, your full name, phone number, and email
                  address remain <strong>masked</strong> in the Pro Lead Marketplace until a
                  verified Pro spends credits to unlock your request and send you a quote.
                </p>
                <p>
                  Similarly, public customer reviews on the homepage display only masked first-name
                  identifiers (e.g., "Sarah J.") and never expose private contact information.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  3. Your Privacy Rights (Canada PIPEDA & US CCPA/CPRA)
                </h2>
                <p>
                  Depending on where you live in Canada or the United States, you have the right to:
                </p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>Request access to a copy of the personal data we hold about you.</li>
                  <li>Request correction of inaccurate personal or business profile data.</li>
                  <li>
                    Request deletion of your account, uploaded photos, and personal data (subject to
                    legal/tax record-keeping obligations).
                  </li>
                  <li>Withdraw consent for optional location detection at any time.</li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  4. Data Security, Retention & Zero-Retention Government ID Policy
                </h2>
                <p>
                  We use industry-standard password hashing, token-based authentication, and access
                  controls to safeguard your account. <strong>Government ID photos</strong>{' '}
                  submitted by Pros for manual verification are{' '}
                  <strong>permanently deleted immediately</strong> from our servers and database
                  upon completion of manual review (whether approved or rejected). We never store
                  Government ID photos after verification.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  5. Privacy Contact
                </h2>
                <p>
                  To exercise your privacy rights or request data deletion, email{' '}
                  <a href="mailto:privacy@contilist.com" className="text-blue-600 font-semibold">
                    privacy@contilist.com
                  </a>
                  .
                </p>
              </section>
            </>
          )}

          {doc === 'cookies' && (
            <>
              <div className="border-b border-slate-100 pb-5">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
                  ContiList.com Cookies
                </div>
                <h1 className="font-display text-3xl font-extrabold text-slate-900">
                  Cookie & Local Storage Policy
                </h1>
                <p className="text-xs text-slate-500 mt-2">Effective Date: {effectiveDate}</p>
              </div>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  1. Essential Browser Storage We Use
                </h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Authentication Session (`contilist_token`):</strong> Keeps you securely
                    signed into your Customer or Pro account.
                  </li>
                  <li>
                    <strong>Area Preference (`contilist_user_area`):</strong> Remembers your chosen
                    Canadian or US city/area so your homepage and quote wizard stay personalized.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  2. Managing Cookies & Storage
                </h2>
                <p>
                  You can clear or block cookies and local storage anytime through your browser
                  settings. Disabling essential storage may require you to sign in again and
                  re-enter your city on each visit.
                </p>
              </section>
            </>
          )}

          {doc === 'pro-policy' && (
            <>
              <div className="border-b border-slate-100 pb-5">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
                  For Professionals
                </div>
                <h1 className="font-display text-3xl font-extrabold text-slate-900">
                  Pro Code of Conduct & Credit Refund Policy
                </h1>
                <p className="text-xs text-slate-500 mt-2">Effective Date: {effectiveDate}</p>
              </div>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  1. Professional Standards
                </h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    Provide honest, transparent quotes and honor agreed timelines and scope.
                  </li>
                  <li>
                    Only upload authentic photos of your own work or team to your Photo Book.
                  </li>
                  <li>
                    Maintain active licenses and insurance where legally required in your province
                    or state.
                  </li>
                  <li>
                    Respect customer decisions when a quote is declined or countered — never spam or
                    harass customers.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  2. Bad-Lead Credit Refund Guarantee
                </h2>
                <p>
                  We want every credit ($2.50/credit) to connect you with a real customer. You may
                  request a full credit refund within <strong>7 days</strong> of unlocking a lead if:
                </p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>The customer's phone number and email are both disconnected or invalid.</li>
                  <li>The request is clearly spam, a test post, or a duplicate of another lead you already unlocked.</li>
                  <li>The request is outside Canada/USA or requests an illegal/prohibited service.</li>
                </ul>
                <p>
                  Note: Credits are not refunded simply because a customer chooses another Pro or
                  declines your price. Submit refund requests to{' '}
                  <a href="mailto:support@contilist.com" className="text-blue-600 font-semibold">
                    support@contilist.com
                  </a>{' '}
                  with the Quote ID.
                </p>
              </section>
            </>
          )}

          {doc === 'safety' && (
            <>
              <div className="border-b border-slate-100 pb-5">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
                  Community Protection
                </div>
                <h1 className="font-display text-3xl font-extrabold text-slate-900">
                  Trust, Safety & Community Guidelines
                </h1>
                <p className="text-xs text-slate-500 mt-2">Effective Date: {effectiveDate}</p>
              </div>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  1. Hiring Safely on ContiList
                </h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    Review each quoting Pro's verified reviews, Photo Book, and response history
                    before hiring.
                  </li>
                  <li>
                    For large home renovations or licensed trades (plumbing, electrical, roofing),
                    always confirm license numbers and proof of insurance and get a written
                    agreement before work starts.
                  </li>
                  <li>
                    Keep initial discussions and quote revisions inside ContiList Messages so you
                    have a clear record of agreed scope and pricing.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  2. Reporting Abuse or Safety Issues
                </h2>
                <p>
                  If you encounter fraud, unsafe conduct, fake listings, or harassment, report it
                  immediately to{' '}
                  <a href="mailto:safety@contilist.com" className="text-blue-600 font-semibold">
                    safety@contilist.com
                  </a>
                  . We investigate all reports promptly and permanently ban bad actors.
                </p>
              </section>
            </>
          )}
        </article>
      </div>
    </div>
  );
}
