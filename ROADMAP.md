# ContiList.com — Development Roadmap & $1M+/Year Revenue Plan

A prioritized build & launch checklist linking every technical milestone directly to monthly and annual revenue.

---

## Phase 1: Launch Blockers (Enable Real Money & Go Live)
*Target: Ready to accept real credit cards and launch in City #1*

| Priority | Feature | Purpose | Status |
| :---: | :--- | :--- | :---: |
| **P0** | **Stripe Checkout + Signed Webhooks** | Real credit card payments for Credit Packs ($50/$100/$250/$500), 3-Tier Memberships ($79/$199/$399/mo), Annual Verified Badge ($99/yr), and Auto-Refill. | Planned |
| **P0** | **Transactional Email & SMS (Resend + Twilio)** | Real email verification codes, password resets, voucher receipts, and **instant SMS lead alerts** to pros' phones (3x–5x higher unlock rate). | Planned |
| **P0** | **Production Cloud Deploy (`Dockerfile` + `render.yaml`)** | Deploy `https://contilist.com` with HTTPS, persistent disk for SQLite + `/uploads` + `/private_docs` + `/backups`, and connect custom domain. | Planned |
| **P1** | **Admin Partner Applications Tab** | View, approve, and track Property Managers, Auto Fleets, Realtors, and City Partners applying via `/partners` right inside `/admin`. | Planned |
| **P1** | **Cloudflare WAF + Turnstile Bot Protection** | Free DDoS protection, Web Application Firewall, and invisible bot check on signup & quote submission. | Planned |

---

## Phase 2: Conversion & Retention Boosters (Months 2–4)
*Target: Double revenue per lead and maximize Pro retention*

| Priority | Feature | Why It Makes Money |
| :---: | :--- | :--- |
| **P1** | **In-Platform Job Deposits / Escrow (Stripe Connect, 2% fee)** | Customers pay deposits safely on big jobs ($1K–$20K); ContiList earns 1.5%–3% transaction fee. |
| **P1** | **Push Notifications on Android & iOS Apps** | Firebase Cloud Messaging (FCM) + Apple APNs alerts for instant 1-tap lead unlocks on mobile. |
| **P2** | **Automated Review Request Reminders** | Emails/texts customers 3 days after hiring to leave a verified review → boosts trust & pro renewals. |
| **P2** | **Contitiser Sponsored City/Trade Takeovers** | Sell 1 exclusive *"Featured Sponsor"* slot per trade per city ($149–$299/mo recurring). |
| **P2** | **Multi-City Expansion & Dynamic Sitemap (`sitemap.xml`)** | Auto-generate XML sitemaps for all 49 services × 100+ Canada/USA cities for free Google SEO leads. |

---

## Phase 3: Scale & B2B Whales (Months 5–12)
*Target: Scale to 8–10 Canadian & US metro areas*

| Priority | Feature | Why It Makes Money |
| :---: | :--- | :--- |
| **P2** | **Property Manager Multi-Unit Dashboard** | Dedicated portal for landlords/condo managers to manage 20–500 units and dispatch recurring maintenance jobs. |
| **P2** | **Auto Fleet & Dealership Bulk Request Tool** | Batch-post detailing, oil, brake, and glass requests for 5–50 fleet vehicles at once. |
| **P2** | **City Partner / Franchise Dashboard (25% Rev-Share)** | Regional sales partners track pros they onboarded in their city and see real-time 25% commission payouts. |
| **P3** | **PostgreSQL + S3/R2 Cloud Storage Migration** | Upgrade from single-server SQLite + local disk to managed Postgres + S3/Cloudflare R2 when scaling past 50,000+ monthly users. |
| **P3** | **App Store & Google Play Production Release** | Publish signed ContiList `.aab` (Google Play) and `.ipa` (Apple App Store) connected to `https://contilist.com`. |

---

## Projected Income Breakdown (Path to $1,000,000+/Year)

### Monthly Revenue Milestones

| Stage | Timeline | Active Paying Pros | Leads / Day | Monthly Revenue | Annualized Run Rate |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **City #1 Launch** | Months 1–3 | 40–60 pros | 8–12 / day | **$10,000 – $15,000** | **$120K – $180K / yr** |
| **City #1–3 Growth** | Months 4–6 | 180–250 pros | 25–35 / day | **$35,000 – $50,000** | **$420K – $600K / yr** |
| **8–10 Cities Scale** | Months 7–12 | 500–650 pros | 60–80 / day | **$85,000 – $115,000** | **$1.02M – $1.38M / yr** |

---

### Revenue Stream Mix at $1,200,000/Year ($100,000/Month)

| Revenue Stream | Pricing Model | Target Volume | Monthly Income | Annual Income |
| :--- | :--- | :--- | :---: | :---: |
| **1. Standard Lead Credits** | $2.50/cr (avg 6 cr = $15/unlock, ~3 pros/lead) | 1,100 leads/mo (~36/day) | **$49,500** | **$594,000** |
| **2. Emergency (2x) & Exclusive (3x) Leads** | $30–$52.50 per unlock | 250 unlocks/mo | **$10,000** | **$120,000** |
| **3. Pro Tiered Memberships** | $79 Priority / $199 Growth / $399 Agency | 120 Priority + 60 Growth + 15 Agency | **$27,405** | **$328,860** |
| **4. Local Deals & Contitiser Sponsors** | $5–$12.50/deal + $200/mo City Takeovers | 40 City Sponsors + 200 deals/mo | **$9,500** | **$114,000** |
| **5. Annual Verified + Insured Badge** | $99/year per Pro | 450 pros/yr | **$3,712** | **$44,550** |
| **6. Optional Job Escrow / Deposit (2%)** | 2% on $100K/mo in big-job deposits | Phase 2+ upside | **+$2,000 – $8,000** | **+$24K – $96K** |
| **TOTAL PROJECTED** | | | **~$100,117 / mo** | **~$1,201,410 / yr** |

> **Key Unit Economics:** When Google Ads + SEO cost an average of **$10–$14 per customer request** and ContiList earns **$45 average per request** (3 pros × $15), gross margin before overhead is **65%–75%+**.
