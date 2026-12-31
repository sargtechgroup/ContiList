import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, 'contilist.db');

// Load local .env if present (gitignored)
for (const envPath of [path.join(__dirname, '..', '.env'), path.join(__dirname, '.env')]) {
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      if (k && !(k in process.env)) process.env[k] = v;
    }
  }
}

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uuid TEXT UNIQUE,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('customer', 'pro', 'admin')),
      phone TEXT DEFAULT '',
      location TEXT DEFAULT '',
      avatar_color TEXT DEFAULT '#2563eb',
      email_verified INTEGER DEFAULT 0,
      verification_code TEXT DEFAULT '',
      reset_token TEXT DEFAULT '',
      reset_expires TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      icon TEXT NOT NULL,
      description TEXT NOT NULL,
      image_url TEXT NOT NULL,
      featured INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      popular INTEGER DEFAULT 0,
      avg_price TEXT NOT NULL,
      credit_cost INTEGER NOT NULL DEFAULT 5,
      questions_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pro_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      business_name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      bio TEXT NOT NULL,
      website TEXT DEFAULT '',
      location TEXT NOT NULL,
      service_radius_miles INTEGER DEFAULT 25,
      categories_json TEXT NOT NULL,
      services_json TEXT NOT NULL,
      starting_price TEXT DEFAULT '$85/hr',
      years_experience INTEGER DEFAULT 5,
      crew_size TEXT DEFAULT 'Solo Pro',
      emergency_service INTEGER DEFAULT 0,
      free_estimates INTEGER DEFAULT 1,
      license_number TEXT DEFAULT '',
      insurance_provider TEXT DEFAULT '',
      insurance_policy TEXT DEFAULT '',
      business_registration TEXT DEFAULT '',
      vetting_doc_url TEXT DEFAULT '',
      id_doc_url TEXT DEFAULT '',
      insurance_doc_url TEXT DEFAULT '',
      id_verified_at TEXT DEFAULT '',
      verification_status TEXT DEFAULT 'pending',
      vetting_notes TEXT DEFAULT '',
      response_time TEXT DEFAULT 'Under 1 hour',
      verified INTEGER DEFAULT 0,
      top_pro INTEGER DEFAULT 0,
      priority_plan INTEGER DEFAULT 0,
      priority_since TEXT DEFAULT '',
      membership_tier TEXT DEFAULT 'free',
      auto_refill_enabled INTEGER DEFAULT 0,
      auto_refill_threshold INTEGER DEFAULT 10,
      auto_refill_pack TEXT DEFAULT 'popular',
      annual_badge_expires TEXT DEFAULT '',
      suspended INTEGER DEFAULT 0,
      suspension_reason TEXT DEFAULT '',
      referred_by_uuid TEXT DEFAULT '',
      referral_rewarded INTEGER DEFAULT 0,
      credits INTEGER DEFAULT 50,
      hires_count INTEGER DEFAULT 0,
      rating REAL DEFAULT 5.0,
      reviews_count INTEGER DEFAULT 0,
      highlights_json TEXT DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      service_slug TEXT NOT NULL,
      service_name TEXT NOT NULL,
      category_slug TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      company_name TEXT DEFAULT '',
      location TEXT NOT NULL,
      budget TEXT NOT NULL,
      timeline TEXT NOT NULL,
      answers_json TEXT NOT NULL DEFAULT '{}',
      credit_cost INTEGER NOT NULL DEFAULT 5,
      is_urgent INTEGER DEFAULT 0,
      exclusive_pro_id INTEGER REFERENCES pro_profiles(id),
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'quoted', 'hired', 'completed', 'cancelled')),
      hired_pro_id INTEGER REFERENCES pro_profiles(id),
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS request_photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_id INTEGER NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
      image_url TEXT NOT NULL,
      caption TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS quotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_id INTEGER NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
      pro_id INTEGER NOT NULL REFERENCES pro_profiles(id) ON DELETE CASCADE,
      price_estimate TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'sent' CHECK(status IN ('sent', 'accepted', 'declined')),
      decline_reason TEXT DEFAULT '',
      counter_price TEXT DEFAULT '',
      final_amount REAL,
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(request_id, pro_id)
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quote_id INTEGER NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
      sender_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pro_id INTEGER NOT NULL REFERENCES pro_profiles(id) ON DELETE CASCADE,
      customer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      request_id INTEGER REFERENCES requests(id),
      rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
      title TEXT NOT NULL,
      comment TEXT NOT NULL,
      service_name TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS credit_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pro_id INTEGER NOT NULL REFERENCES pro_profiles(id) ON DELETE CASCADE,
      credits_delta INTEGER NOT NULL,
      amount_usd REAL NOT NULL DEFAULT 0,
      description TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS pro_photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pro_id INTEGER NOT NULL REFERENCES pro_profiles(id) ON DELETE CASCADE,
      image_url TEXT NOT NULL,
      title TEXT DEFAULT '',
      caption TEXT DEFAULT '',
      category_tag TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS deals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pro_id INTEGER NOT NULL REFERENCES pro_profiles(id) ON DELETE CASCADE,
      category_slug TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      discount_badge TEXT NOT NULL,
      original_price REAL NOT NULL,
      deal_price REAL NOT NULL,
      location TEXT NOT NULL,
      expires_at TEXT DEFAULT '',
      image_url TEXT DEFAULT '',
      featured INTEGER DEFAULT 0,
      claims_count INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS deal_claims (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      deal_id INTEGER NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
      customer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      customer_email TEXT DEFAULT '',
      voucher_code TEXT NOT NULL UNIQUE,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      action TEXT NOT NULL,
      target TEXT DEFAULT '',
      details TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_access_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      user_email TEXT DEFAULT 'guest',
      user_role TEXT DEFAULT 'guest',
      ip_address TEXT DEFAULT '',
      method TEXT NOT NULL,
      path TEXT NOT NULL,
      action_summary TEXT DEFAULT '',
      status_code INTEGER DEFAULT 200,
      duration_ms INTEGER DEFAULT 0,
      admin_note TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contitiser_campaigns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      goal TEXT NOT NULL,
      service_slug TEXT NOT NULL,
      service_name TEXT NOT NULL,
      city TEXT NOT NULL,
      headline TEXT NOT NULL,
      ad_copy TEXT NOT NULL,
      cta_text TEXT NOT NULL,
      cta_url TEXT NOT NULL,
      google_ads_json TEXT DEFAULT '{}',
      social_copy TEXT DEFAULT '',
      outreach_script TEXT DEFAULT '',
      active INTEGER DEFAULT 1,
      impressions INTEGER DEFAULT 0,
      clicks INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS partner_inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      partner_type TEXT NOT NULL,
      name TEXT NOT NULL,
      company_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT DEFAULT '',
      city TEXT NOT NULL,
      monthly_volume TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      status TEXT DEFAULT 'new',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS dev_roadmap_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phase TEXT NOT NULL DEFAULT 'Phase 1',
      priority TEXT NOT NULL DEFAULT 'P1',
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      monthly_income_est REAL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'planned' CHECK(status IN ('planned', 'in_progress', 'done')),
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contitiser_sponsorships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pro_id INTEGER NOT NULL REFERENCES pro_profiles(id) ON DELETE CASCADE,
      service_slug TEXT NOT NULL,
      service_name TEXT NOT NULL,
      city TEXT NOT NULL,
      headline TEXT NOT NULL,
      tagline TEXT DEFAULT '',
      monthly_price_usd REAL NOT NULL DEFAULT 200,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'paused', 'expired')),
      clicks INTEGER DEFAULT 0,
      starts_at TEXT DEFAULT (datetime('now')),
      expires_at TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS job_deposits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quote_id INTEGER NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
      request_id INTEGER NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
      customer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      pro_id INTEGER NOT NULL REFERENCES pro_profiles(id) ON DELETE CASCADE,
      deposit_amount_usd REAL NOT NULL,
      platform_fee_usd REAL NOT NULL,
      pro_payout_usd REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'held_in_escrow' CHECK(status IN ('held_in_escrow', 'released', 'refunded')),
      payment_ref TEXT NOT NULL UNIQUE,
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      released_at TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS review_reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_id INTEGER NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
      pro_id INTEGER NOT NULL REFERENCES pro_profiles(id) ON DELETE CASCADE,
      customer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      channel TEXT NOT NULL DEFAULT 'in_app',
      sent_at TEXT DEFAULT (datetime('now')),
      completed INTEGER DEFAULT 0,
      UNIQUE(request_id, customer_id)
    );

    CREATE TABLE IF NOT EXISTS push_device_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      platform TEXT NOT NULL DEFAULT 'android' CHECK(platform IN ('android', 'ios', 'web')),
      device_token TEXT NOT NULL UNIQUE,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS push_notifications_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      data_json TEXT DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'queued',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS managed_properties (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      property_name TEXT NOT NULL,
      address TEXT NOT NULL,
      units_count INTEGER NOT NULL DEFAULT 1,
      property_type TEXT DEFAULT 'Apartment Building',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS fleet_batches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      fleet_name TEXT NOT NULL,
      vehicle_count INTEGER NOT NULL DEFAULT 5,
      service_slug TEXT NOT NULL,
      service_name TEXT NOT NULL,
      location TEXT NOT NULL,
      notes TEXT DEFAULT '',
      request_id INTEGER REFERENCES requests(id) ON DELETE SET NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS city_partners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      partner_code TEXT NOT NULL UNIQUE,
      city TEXT NOT NULL,
      commission_rate REAL NOT NULL DEFAULT 0.25,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'paused')),
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS care_memberships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      plan TEXT NOT NULL DEFAULT 'annual' CHECK(plan IN ('monthly', 'annual')),
      price_usd REAL NOT NULL DEFAULT 199,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'cancelled')),
      expires_at TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS instant_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      service_slug TEXT NOT NULL,
      service_name TEXT NOT NULL,
      package_name TEXT NOT NULL,
      fixed_price_usd REAL NOT NULL,
      platform_fee_usd REAL NOT NULL,
      pro_payout_usd REAL NOT NULL,
      location TEXT NOT NULL,
      preferred_date TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      booking_ref TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed', 'dispatched', 'completed', 'cancelled')),
      request_id INTEGER REFERENCES requests(id) ON DELETE SET NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS commercial_contracts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      contract_type TEXT NOT NULL DEFAULT 'commercial_b2b' CHECK(contract_type IN ('commercial_b2b', 'insurance_claim')),
      organization_name TEXT NOT NULL,
      service_slug TEXT NOT NULL,
      service_name TEXT NOT NULL,
      location TEXT NOT NULL,
      estimated_value_usd REAL NOT NULL DEFAULT 10000,
      claim_or_rfp_ref TEXT DEFAULT '',
      scope TEXT NOT NULL,
      credit_cost INTEGER NOT NULL DEFAULT 30,
      request_id INTEGER REFERENCES requests(id) ON DELETE SET NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS pro_invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pro_id INTEGER NOT NULL REFERENCES pro_profiles(id) ON DELETE CASCADE,
      customer_email TEXT NOT NULL,
      job_title TEXT NOT NULL,
      amount_usd REAL NOT NULL,
      financing_requested INTEGER DEFAULT 0,
      platform_spread_usd REAL NOT NULL DEFAULT 0,
      invoice_ref TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'sent' CHECK(status IN ('sent', 'paid')),
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS outbound_pro_leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_name TEXT NOT NULL,
      trade TEXT NOT NULL,
      city TEXT NOT NULL,
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      google_reviews_count INTEGER DEFAULT 15,
      status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new', 'contacted', 'demo_sent', 'signed_up')),
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS feature_flags (
      key TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      phase TEXT NOT NULL,
      description TEXT DEFAULT '',
      enabled INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS phase5_enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      module_key TEXT NOT NULL,
      organization_name TEXT DEFAULT '',
      details_json TEXT DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS pro_os_jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pro_id INTEGER NOT NULL REFERENCES pro_profiles(id) ON DELETE CASCADE,
      customer_name TEXT NOT NULL,
      address TEXT NOT NULL,
      service_name TEXT NOT NULL,
      assigned_tech TEXT DEFAULT 'Lead Tech',
      scheduled_for TEXT NOT NULL,
      amount_usd REAL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled', 'en_route', 'on_site', 'completed')),
      eta_minutes INTEGER DEFAULT 15,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contilist_pay_txns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pro_id INTEGER NOT NULL REFERENCES pro_profiles(id) ON DELETE CASCADE,
      customer_name TEXT NOT NULL,
      description TEXT NOT NULL,
      gross_amount_usd REAL NOT NULL,
      spread_fee_usd REAL NOT NULL,
      instant_payout INTEGER DEFAULT 0,
      instant_fee_usd REAL DEFAULT 0,
      net_payout_usd REAL NOT NULL,
      txn_ref TEXT NOT NULL UNIQUE,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS oem_api_keys (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      brand_name TEXT NOT NULL,
      api_key TEXT NOT NULL UNIQUE,
      dispatches_count INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sponsored_auctions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pro_id INTEGER NOT NULL REFERENCES pro_profiles(id) ON DELETE CASCADE,
      service_slug TEXT NOT NULL,
      service_name TEXT NOT NULL,
      city TEXT NOT NULL,
      cpc_bid_usd REAL NOT NULL,
      daily_budget_usd REAL NOT NULL,
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS enterprise_sla_contracts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      brand_name TEXT NOT NULL,
      locations_count INTEGER NOT NULL DEFAULT 10,
      trades_summary TEXT NOT NULL,
      sla_tier TEXT NOT NULL DEFAULT '4-Hour Response',
      monthly_fee_usd REAL NOT NULL DEFAULT 3500,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS warranty_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      plan_type TEXT NOT NULL DEFAULT 'home_auto_combo',
      monthly_price_usd REAL NOT NULL DEFAULT 59,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS warranty_claims (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      system_type TEXT NOT NULL,
      issue_summary TEXT NOT NULL,
      location TEXT NOT NULL,
      claim_ref TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'dispatched',
      request_id INTEGER REFERENCES requests(id) ON DELETE SET NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS capital_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pro_id INTEGER NOT NULL REFERENCES pro_profiles(id) ON DELETE CASCADE,
      requested_amount_usd REAL NOT NULL,
      origination_fee_usd REAL NOT NULL,
      purpose TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pre_approved',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS intl_region_launches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      country_code TEXT NOT NULL,
      city TEXT NOT NULL,
      currency TEXT NOT NULL DEFAULT 'GBP',
      tax_label TEXT NOT NULL DEFAULT 'VAT',
      partner_org TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS payroll_crew (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pro_id INTEGER NOT NULL REFERENCES pro_profiles(id) ON DELETE CASCADE,
      full_name TEXT NOT NULL,
      email TEXT DEFAULT '',
      worker_type TEXT NOT NULL DEFAULT 'subcontractor' CHECK(worker_type IN ('employee', 'subcontractor')),
      tax_form TEXT NOT NULL DEFAULT 'T4A' CHECK(tax_form IN ('T4A', '1099-NEC', 'T4', 'W-2')),
      hourly_rate_usd REAL NOT NULL DEFAULT 35,
      ytd_paid_usd REAL NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS payroll_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pro_id INTEGER NOT NULL REFERENCES pro_profiles(id) ON DELETE CASCADE,
      crew_count INTEGER NOT NULL DEFAULT 1,
      gross_payroll_usd REAL NOT NULL,
      platform_fee_usd REAL NOT NULL,
      period_label TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS service_history_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      asset_type TEXT NOT NULL DEFAULT 'home' CHECK(asset_type IN ('home', 'vehicle')),
      asset_identifier TEXT NOT NULL,
      service_name TEXT NOT NULL,
      summary TEXT NOT NULL,
      performed_by TEXT DEFAULT 'Verified ContiList Pro',
      verified_cost_usd REAL DEFAULT 0,
      service_date TEXT NOT NULL,
      created_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS homefax_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      asset_type TEXT NOT NULL DEFAULT 'home',
      asset_identifier TEXT NOT NULL,
      price_usd REAL NOT NULL DEFAULT 29,
      report_ref TEXT NOT NULL UNIQUE,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS remediation_cases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      case_ref TEXT NOT NULL UNIQUE,
      customer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      pro_id INTEGER REFERENCES pro_profiles(id) ON DELETE SET NULL,
      request_id INTEGER REFERENCES requests(id) ON DELETE SET NULL,
      business_name TEXT DEFAULT '',
      issue_category TEXT NOT NULL,
      desired_outcome TEXT NOT NULL,
      description TEXT NOT NULL,
      evidence_photo_url TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'pro_notified', 'in_review', 'resolved', 'closed')),
      resolution_notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contibot_config (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      enabled INTEGER NOT NULL DEFAULT 0,
      brand_name TEXT NOT NULL DEFAULT 'ContiList.com',
      interval_hours INTEGER NOT NULL DEFAULT 12,
      target_cities TEXT NOT NULL DEFAULT 'Edmonton, AB; Calgary, AB; Toronto, ON; Vancouver, BC; Austin, TX',
      target_goals TEXT NOT NULL DEFAULT 'get_customers,recruit_pros,promote_deals,instant_book',
      webhook_url TEXT DEFAULT '',
      auto_publish_onsite INTEGER NOT NULL DEFAULT 1,
      last_run_at TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS contibot_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      brand_name TEXT NOT NULL DEFAULT 'ContiList.com',
      channel TEXT NOT NULL DEFAULT 'contitiser_onsite',
      city TEXT NOT NULL,
      service_name TEXT NOT NULL,
      goal TEXT NOT NULL,
      headline TEXT NOT NULL,
      post_body TEXT NOT NULL,
      cta_url TEXT NOT NULL,
      ai_engine TEXT NOT NULL DEFAULT 'contibot-local',
      status TEXT NOT NULL DEFAULT 'published',
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);

  db.prepare('INSERT OR IGNORE INTO contibot_config (id) VALUES (1)').run();

  // Ensure all real trade services & auto services exist
  seedCatalog();
  seedDefaultRoadmap();
  seedDefaultFeatureFlags();

  // Backfill UUIDs for any existing users if missing
  const missingUuids = db.prepare("SELECT id FROM users WHERE uuid IS NULL OR uuid = ''").all();
  const setUuid = db.prepare('UPDATE users SET uuid = ? WHERE id = ?');
  for (const row of missingUuids) {
    setUuid.run(crypto.randomUUID(), row.id);
  }

  // Ensure Priority Plan columns exist on existing DBs
  const proCols = db.prepare('PRAGMA table_info(pro_profiles)').all().map((c) => c.name);
  if (!proCols.includes('priority_plan')) {
    db.exec('ALTER TABLE pro_profiles ADD COLUMN priority_plan INTEGER DEFAULT 0');
  }
  if (!proCols.includes('priority_since')) {
    db.exec("ALTER TABLE pro_profiles ADD COLUMN priority_since TEXT DEFAULT ''");
  }
  if (!proCols.includes('suspended')) {
    db.exec('ALTER TABLE pro_profiles ADD COLUMN suspended INTEGER DEFAULT 0');
  }
  if (!proCols.includes('suspension_reason')) {
    db.exec("ALTER TABLE pro_profiles ADD COLUMN suspension_reason TEXT DEFAULT ''");
  }
  if (!proCols.includes('partner_code')) {
    db.exec("ALTER TABLE pro_profiles ADD COLUMN partner_code TEXT DEFAULT ''");
  }
  if (!proCols.includes('ai_receptionist_active')) {
    db.exec('ALTER TABLE pro_profiles ADD COLUMN ai_receptionist_active INTEGER DEFAULT 0');
  }
  if (!proCols.includes('trade_card_number')) {
    db.exec("ALTER TABLE pro_profiles ADD COLUMN trade_card_number TEXT DEFAULT ''");
  }
  if (!proCols.includes('referred_by_uuid')) {
    db.exec("ALTER TABLE pro_profiles ADD COLUMN referred_by_uuid TEXT DEFAULT ''");
  }
  if (!proCols.includes('referral_rewarded')) {
    db.exec('ALTER TABLE pro_profiles ADD COLUMN referral_rewarded INTEGER DEFAULT 0');
  }
  if (!proCols.includes('membership_tier')) {
    db.exec("ALTER TABLE pro_profiles ADD COLUMN membership_tier TEXT DEFAULT 'free'");
  }
  if (!proCols.includes('auto_refill_enabled')) {
    db.exec('ALTER TABLE pro_profiles ADD COLUMN auto_refill_enabled INTEGER DEFAULT 0');
  }
  if (!proCols.includes('auto_refill_threshold')) {
    db.exec('ALTER TABLE pro_profiles ADD COLUMN auto_refill_threshold INTEGER DEFAULT 10');
  }
  if (!proCols.includes('auto_refill_pack')) {
    db.exec("ALTER TABLE pro_profiles ADD COLUMN auto_refill_pack TEXT DEFAULT 'popular'");
  }
  if (!proCols.includes('annual_badge_expires')) {
    db.exec("ALTER TABLE pro_profiles ADD COLUMN annual_badge_expires TEXT DEFAULT ''");
  }

  const reqCols = db.prepare('PRAGMA table_info(requests)').all().map((c) => c.name);
  if (!reqCols.includes('is_urgent')) {
    db.exec('ALTER TABLE requests ADD COLUMN is_urgent INTEGER DEFAULT 0');
  }
  if (!reqCols.includes('exclusive_pro_id')) {
    db.exec('ALTER TABLE requests ADD COLUMN exclusive_pro_id INTEGER');
  }

  // Upgrade users table CHECK constraint on existing DBs to allow 'admin' role
  const usersSql = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'")
    .get()?.sql;
  if (usersSql && !usersSql.includes("'admin'")) {
    db.exec('PRAGMA foreign_keys = OFF;');
    db.exec(`
      BEGIN TRANSACTION;
      CREATE TABLE users_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        uuid TEXT UNIQUE,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('customer', 'pro', 'admin')),
        phone TEXT DEFAULT '',
        location TEXT DEFAULT '',
        avatar_color TEXT DEFAULT '#2563eb',
        created_at TEXT DEFAULT (datetime('now'))
      );
      INSERT INTO users_new (id, uuid, name, email, password_hash, role, phone, location, avatar_color, created_at)
      SELECT id, uuid, name, email, password_hash, role, phone, location, avatar_color, created_at FROM users;
      DROP TABLE users;
      ALTER TABLE users_new RENAME TO users;
      COMMIT;
    `);
    db.exec('PRAGMA foreign_keys = ON;');
  }

  // Ensure email verification & password reset columns exist on existing DBs
  const uCols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
  if (!uCols.includes('email_verified')) {
    db.exec('ALTER TABLE users ADD COLUMN email_verified INTEGER DEFAULT 0');
  }
  if (!uCols.includes('verification_code')) {
    db.exec("ALTER TABLE users ADD COLUMN verification_code TEXT DEFAULT ''");
  }
  if (!uCols.includes('reset_token')) {
    db.exec("ALTER TABLE users ADD COLUMN reset_token TEXT DEFAULT ''");
  }
  if (!uCols.includes('reset_expires')) {
    db.exec("ALTER TABLE users ADD COLUMN reset_expires TEXT DEFAULT ''");
  }

  // Ensure configured Admin account exists (credentials from .env / environment variables)
  const adminEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPass = String(process.env.ADMIN_PASSWORD || '');
  if (adminEmail && adminPass) {
    const existingAdmin = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
    const hash = bcrypt.hashSync(adminPass, 10);
    if (existingAdmin) {
      db.prepare("UPDATE users SET role = 'admin', password_hash = ? WHERE id = ?").run(
        hash,
        existingAdmin.id
      );
    } else {
      db.prepare(
        "INSERT INTO users (uuid, name, email, password_hash, role, location, avatar_color) VALUES (?, 'ContiList Admin', ?, ?, 'admin', 'Canada & USA', '#0f172a')"
      ).run(crypto.randomUUID(), adminEmail, hash);
    }
  }
}

function seedCatalog() {
  const categories = [
    {
      slug: 'home-garden',
      name: 'Home, Trades & Contractors',
      icon: 'Home',
      description: 'Plumbers, electricians, HVAC & furnace, general contractors, cleaners, landscapers, and handymen.',
      image_url: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80',
      featured: 1,
    },
    {
      slug: 'auto-services',
      name: 'Auto Services',
      icon: 'Car',
      description: 'Mobile mechanics, auto detailing, brakes & tires, body repair, auto glass, and towing.',
      image_url: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=800&q=80',
      featured: 1,
    },
    {
      slug: 'business-marketing',
      name: 'Business & Marketing',
      icon: 'Briefcase',
      description: 'Web design, SEO, branding, social media, copywriting, and virtual assistants.',
      image_url: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80',
      featured: 1,
    },
    {
      slug: 'health-wellness',
      name: 'Health & Wellness',
      icon: 'HeartPulse',
      description: 'Personal trainers, nutritionists, massage therapists, and life coaches.',
      image_url: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=800&q=80',
      featured: 1,
    },
    {
      slug: 'events-entertainment',
      name: 'Events & Entertainment',
      icon: 'Sparkles',
      description: 'Wedding planners, caterers, DJs, florists, and live bands.',
      image_url: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=800&q=80',
      featured: 1,
    },
    {
      slug: 'lessons-training',
      name: 'Lessons & Training',
      icon: 'GraduationCap',
      description: 'Academic tutoring, piano & guitar lessons, language coaches, and test prep.',
      image_url: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80',
      featured: 1,
    },
    {
      slug: 'photography-video',
      name: 'Photography & Video',
      icon: 'Camera',
      description: 'Wedding photographers, commercial videographers, drone pilots, and portraits.',
      image_url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80',
      featured: 1,
    },
    {
      slug: 'tech-it',
      name: 'Tech & IT Support',
      icon: 'Laptop',
      description: 'App development, cybersecurity, smart home setup, and IT support.',
      image_url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80',
      featured: 0,
    },
    {
      slug: 'legal-financial',
      name: 'Legal & Financial',
      icon: 'Scale',
      description: 'Tax advisors, accountants, bookkeepers, and business contract lawyers.',
      image_url: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=800&q=80',
      featured: 0,
    },
  ];

  const insertCat = db.prepare(
    'INSERT OR IGNORE INTO categories (slug, name, icon, description, image_url, featured) VALUES (?, ?, ?, ?, ?, ?)'
  );
  for (const c of categories) {
    insertCat.run(c.slug, c.name, c.icon, c.description, c.image_url, c.featured);
  }

  const catIds = {};
  for (const row of db.prepare('SELECT id, slug FROM categories').all()) {
    catIds[row.slug] = row.id;
  }

  const homeQs = [
    {
      key: 'propertyType',
      label: 'What type of property is this for?',
      options: ['Single-family home', 'Apartment / Condo', 'Townhouse', 'Commercial / Industrial'],
    },
    {
      key: 'scope',
      label: 'What best describes the job?',
      options: ['Repair / Troubleshooting', 'New Installation / Replacement', 'Inspection / Maintenance', 'Full Renovation / Ongoing'],
    },
  ];

  const carpetQs = [
    {
      key: 'rooms',
      label: 'How many rooms / areas need cleaning?',
      options: ['1 - 2 rooms', '3 - 4 rooms', '5+ rooms / whole home', 'Stairs / rugs only'],
    },
    {
      key: 'sqft',
      label: 'Approximate square footage?',
      options: ['Under 500 sq ft', '500 - 1,200 sq ft', '1,200 - 2,500 sq ft', '2,500+ sq ft'],
    },
  ];

  const autoQs = [
    {
      key: 'vehicleType',
      label: 'What type of vehicle?',
      options: ['Sedan / Coupe', 'SUV / Crossover', 'Pickup Truck / Van', 'Luxury / EV / Commercial'],
    },
    {
      key: 'serviceLocation',
      label: 'Where should the service be done?',
      options: ['Mobile (at my home/work)', 'Drop off at shop', 'Roadside / Emergency', 'Flexible'],
    },
  ];

  const businessQs = [
    {
      key: 'businessSize',
      label: 'What is your business size?',
      options: ['Solo / Freelancer', 'Small business (2-10)', 'Growing company (11-50)', 'Enterprise (50+)'],
    },
    {
      key: 'goal',
      label: 'What is your primary goal?',
      options: ['Launch something new', 'Improve existing results', 'Ongoing monthly support', 'One-time audit / consultation'],
    },
  ];

  const eventQs = [
    {
      key: 'guestCount',
      label: 'Estimated number of guests?',
      options: ['Under 30', '30 - 75', '75 - 150', '150+'],
    },
    {
      key: 'eventType',
      label: 'What type of event is this?',
      options: ['Wedding', 'Corporate event', 'Birthday / Private party', 'Community / Charity'],
    },
  ];

  const personalQs = [
    {
      key: 'format',
      label: 'Preferred format?',
      options: ['In-person (at my location)', 'In-person (at pro studio)', 'Online / Remote', 'Flexible'],
    },
    {
      key: 'frequency',
      label: 'How often would you like sessions?',
      options: ['Once a week', '2-3 times a week', 'One-off session', 'Not sure yet'],
    },
  ];

  const services = [
    // Home, Trades & Contractors
    ['home-garden', 'plumbing', 'Plumbing & Repairs', 1, '$150 - $600', 5, homeQs],
    ['home-garden', 'electrical-services', 'Electrical Services', 1, '$180 - $750', 5, homeQs],
    ['home-garden', 'hvac-furnace', 'HVAC, Furnace & Heating', 1, '$150 - $4,500', 7, homeQs],
    ['home-garden', 'general-contractor', 'General Contracting & Renovations', 1, '$1,500 - $25,000', 9, homeQs],
    ['home-garden', 'house-cleaning', 'House Cleaning', 1, '$120 - $260', 4, homeQs],
    ['home-garden', 'carpet-cleaning', 'Carpet Cleaning', 1, '$110 - $320', 4, carpetQs],
    ['home-garden', 'landscaping', 'Landscaping & Gardening', 1, '$300 - $1,500', 6, homeQs],
    ['home-garden', 'handyman', 'Handyman & General Repairs', 1, '$95 - $400', 4, homeQs],
    ['home-garden', 'interior-painting', 'Interior & Exterior Painting', 0, '$450 - $2,200', 6, homeQs],
    ['home-garden', 'roofing', 'Roofing & Gutters', 0, '$600 - $4,500', 8, homeQs],
    ['home-garden', 'carpentry-framing', 'Carpentry, Decks & Framing', 0, '$400 - $5,000', 6, homeQs],
    ['home-garden', 'flooring-tile', 'Flooring, Tile & Hardwood', 0, '$800 - $6,000', 7, homeQs],
    ['home-garden', 'drywall-plaster', 'Drywall & Plaster Repair', 0, '$250 - $1,800', 5, homeQs],
    ['home-garden', 'concrete-masonry', 'Concrete, Driveways & Masonry', 0, '$900 - $8,000', 8, homeQs],
    ['home-garden', 'appliance-repair', 'Appliance Repair', 0, '$110 - $350', 4, homeQs],
    ['home-garden', 'moving-junk', 'Moving & Junk Removal', 0, '$180 - $1,200', 5, homeQs],
    ['home-garden', 'pest-control', 'Pest Control & Wildlife', 0, '$140 - $450', 5, homeQs],
    ['home-garden', 'locksmith', 'Locksmith & Door Security', 0, '$95 - $280', 4, homeQs],

    // Auto Services
    ['auto-services', 'auto-repair', 'Mobile Mechanic & Auto Repair', 1, '$120 - $850', 5, autoQs],
    ['auto-services', 'auto-detailing', 'Auto Detailing & Ceramic Coating', 1, '$150 - $650', 4, autoQs],
    ['auto-services', 'brakes-tires-oil', 'Brakes, Tires & Oil Change', 1, '$95 - $550', 4, autoQs],
    ['auto-services', 'auto-body-paint', 'Auto Body, Dent & Paint Repair', 0, '$350 - $3,500', 7, autoQs],
    ['auto-services', 'auto-glass', 'Windshield & Auto Glass Repair', 0, '$180 - $600', 5, autoQs],
    ['auto-services', 'towing-roadside', 'Towing & Roadside Assistance', 0, '$85 - $280', 4, autoQs],
    ['auto-services', 'auto-tint-audio', 'Window Tint, Audio & Remote Start', 0, '$200 - $1,200', 5, autoQs],

    // Business & Marketing
    ['business-marketing', 'web-design', 'Web Design & Development', 1, '$1,200 - $5,000', 8, businessQs],
    ['business-marketing', 'seo-marketing', 'SEO & Digital Marketing', 0, '$600 - $2,500/mo', 7, businessQs],
    ['business-marketing', 'social-media-management', 'Social Media Management', 0, '$500 - $1,800/mo', 6, businessQs],
    ['business-marketing', 'graphic-design', 'Logo & Brand Design', 0, '$350 - $1,500', 5, businessQs],

    // Health & Wellness
    ['health-wellness', 'personal-training', 'Personal Training', 0, '$60 - $110/session', 5, personalQs],
    ['health-wellness', 'nutrition-coaching', 'Nutrition Coaching', 0, '$150 - $400/mo', 5, personalQs],
    ['health-wellness', 'massage-therapy', 'Massage Therapy', 0, '$90 - $160', 4, personalQs],
    ['health-wellness', 'life-coaching', 'Life & Career Coaching', 0, '$100 - $220/hr', 5, personalQs],

    // Events & Entertainment
    ['events-entertainment', 'event-catering', 'Event Catering', 0, '$800 - $4,500', 7, eventQs],
    ['events-entertainment', 'dj-services', 'DJ & Live Music', 0, '$450 - $1,600', 5, eventQs],
    ['events-entertainment', 'wedding-planning', 'Wedding & Event Planning', 0, '$1,500 - $5,000', 8, eventQs],
    ['events-entertainment', 'event-florist', 'Event Floristry', 0, '$400 - $2,000', 5, eventQs],

    // Lessons & Training
    ['lessons-training', 'math-tutoring', 'Math & Science Tutoring', 0, '$45 - $85/hr', 4, personalQs],
    ['lessons-training', 'music-lessons', 'Piano & Guitar Lessons', 0, '$50 - $90/hr', 4, personalQs],
    ['lessons-training', 'language-tutoring', 'Language Lessons', 0, '$40 - $75/hr', 4, personalQs],

    // Photography & Video
    ['photography-video', 'wedding-photography', 'Wedding Photography', 0, '$1,800 - $4,200', 8, eventQs],
    ['photography-video', 'commercial-video', 'Commercial Videography', 0, '$1,000 - $3,800', 7, businessQs],
    ['photography-video', 'portrait-photography', 'Headshots & Portraits', 0, '$200 - $550', 4, personalQs],

    // Tech & IT
    ['tech-it', 'app-development', 'Mobile & Web App Dev', 0, '$2,500 - $12,000', 9, businessQs],
    ['tech-it', 'it-support', 'Home & Office IT Support', 0, '$95 - $250', 4, businessQs],
    ['tech-it', 'smart-home-install', 'Smart Home & Security', 0, '$250 - $900', 5, homeQs],

    // Legal & Financial
    ['legal-financial', 'accounting', 'Accounting & Tax Prep', 0, '$300 - $1,200', 6, businessQs],
    ['legal-financial', 'bookkeeping', 'Bookkeeping Services', 0, '$250 - $700/mo', 5, businessQs],
    ['legal-financial', 'business-legal', 'Business & Contract Law', 0, '$500 - $2,500', 8, businessQs],
  ];

  const insertSvc = db.prepare(
    'INSERT OR IGNORE INTO services (category_id, slug, name, popular, avg_price, credit_cost, questions_json) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  for (const [catSlug, slug, name, popular, avgPrice, creditCost, qs] of services) {
    if (catIds[catSlug]) {
      insertSvc.run(catIds[catSlug], slug, name, popular, avgPrice, creditCost, JSON.stringify(qs));
    }
  }
}

function seedDefaultRoadmap() {
  const items = [
    ['Phase 1 — Launch', 'P0', 'Stripe Checkout + Signed Webhooks', 'Real credit card billing for $50–$500 Credit Packs, $79/$199/$399 Memberships, $99 Annual Badge & Auto-Refill.', 49500, 'planned'],
    ['Phase 1 — Launch', 'P0', 'Transactional Email & SMS (Resend + Twilio)', 'Real email verification, password reset emails, voucher receipts & instant SMS lead alerts to pros.', 15000, 'planned'],
    ['Phase 1 — Launch', 'P0', 'Production Cloud Deploy (Dockerfile + render.yaml)', 'Deploy https://contilist.com with HTTPS, persistent SQLite/uploads disk & connect Android/iOS apps.', 0, 'planned'],
    ['Phase 1 — Launch', 'P1', 'Cloudflare WAF + Turnstile Bot Protection', 'Free DDoS protection, Web Application Firewall & invisible bot protection on signup and quote forms.', 0, 'planned'],
    ['Phase 2 — Growth', 'P1', 'In-Platform Job Deposits / Escrow (2% Fee)', 'Stripe Connect optional deposit escrow on big jobs ($1K–$20K) earning 2% transaction fee.', 6000, 'done'],
    ['Phase 2 — Growth', 'P1', 'Mobile Push Notifications (Android FCM + iOS APNs)', 'Instant 1-tap lead unlock push notifications inside the native Android & iOS ContiList apps.', 8000, 'planned'],
    ['Phase 2 — Growth', 'P2', 'Contitiser Sponsored City Takeovers ($200/mo)', 'Sell 1 exclusive Featured Sponsor slot per trade per city inside the Contitiser spotlight box.', 9500, 'done'],
    ['Phase 2 — Growth', 'P2', 'Dynamic SEO XML Sitemap (49 Services × 100 Cities)', 'Auto-generated sitemap.xml so Google indexes all Canada & USA city+service landing pages.', 10000, 'done'],
    ['Phase 2 — Growth', 'P2', 'Automated Customer Review Reminders', 'Auto-email/SMS customers 3 days after hiring to collect verified reviews and boost conversions.', 2500, 'done'],
    ['Phase 3 — Scale', 'P2', 'Property Manager Multi-Unit Portal', 'Dedicated dashboard for landlords & condo managers (20–500 units) dispatching repeat trade leads.', 12000, 'planned'],
    ['Phase 3 — Scale', 'P2', 'Auto Fleet & Dealership Bulk Requests', 'Batch detailing, oil, brake & glass requests for dealerships and commercial vehicle fleets.', 6000, 'planned'],
    ['Phase 3 — Scale', 'P2', 'City Partner / Franchise Dashboard (25% Rev-Share)', 'Track pros onboarded by regional city partners and automate 25% commission statements.', 15000, 'planned'],
    ['Phase 3 — Scale', 'P3', 'App Store & Google Play Production Release', 'Publish signed .aab (Google Play) and .ipa (Apple App Store) pointing to https://contilist.com.', 5000, 'planned'],
    ['Phase 3 — Scale', 'P3', 'PostgreSQL + S3/R2 Cloud Storage Migration', 'Scale database & media storage beyond 50,000+ monthly active users.', 0, 'planned'],
    // Phase 4 — $5M Scale
    ['Phase 4 — $5M Scale', 'P1', '"ContiList Care" Home & Auto Membership ($19/mo or $199/yr)', 'Consumer membership: $0 escrow fees, priority emergency dispatch, seasonal furnace/AC & auto vouchers (5,000 members = $995K/yr).', 83000, 'planned'],
    ['Phase 4 — $5M Scale', 'P1', 'Commercial & Facility Maintenance Contracts (B2B Bidding)', 'Plazas, restaurants, offices, warehouses & HOAs posting $10K–$250K annual trade/snow/janitorial contracts (50–100 cr/bid or 3% fee).', 75000, 'planned'],
    ['Phase 4 — $5M Scale', 'P1', 'AI Missed-Call & SMS Receptionist for Pros ($99–$149/mo)', '24/7 ContiList AI phone number for tradespeople that answers missed calls on job sites, qualifies leads & texts the pro.', 59500, 'planned'],
    ['Phase 4 — $5M Scale', 'P1', 'Insurance & Storm/Collision Claim Dispatch', 'Water/fire restoration, hail roofing, auto body & windshield claims priced at 25–40 credits or 5% referral fee.', 50000, 'planned'],
    ['Phase 4 — $5M Scale', 'P2', 'Instant "Book Now" Fixed-Price Services (15%–18% Take Rate)', 'Standardized jobs paid upfront (carpet clean, furnace tune-up, mobile oil change, brakes, lockout) auto-dispatched to nearest verified pro.', 44000, 'planned'],
    ['Phase 4 — $5M Scale', 'P2', 'Pro Invoicing, Card Payments & Job Financing (BNPL)', 'Branded ContiList invoices + homeowner monthly financing (Affirm/Klarna/Financeit) earning 1% card spread + 1.5% financing referral fee.', 37500, 'planned'],
    ['Phase 4 — $5M Scale', 'P2', 'ContiList Trade Supply & Parts Rebate Card (2% Kickback)', 'Partner with plumbing, HVAC, lumber & auto-parts wholesalers: pros get 5% off, ContiList earns a 2% volume rebate.', 25000, 'planned'],
    ['Phase 4 — $5M Scale', 'P1', 'Admin Outbound Pro-Sales CRM (10-City Expansion Engine)', 'Built-in /admin pipeline to import Google Maps pros (5–45 reviews), track calls/SMS/50-credit promos & scale across 10 CA/US metros.', 0, 'done'],
    // Phase 5 — $20M Scale (Toggleable in /admin -> Features On/Off)
    ['Phase 5 — $20M Scale', 'P1', 'ContiList Pro OS (Field Service SaaS — $199/mo)', 'Crew dispatch calendar, live GPS pro tracking, digital estimates to work orders & QuickBooks/Xero sync.', 597000, 'done'],
    ['Phase 5 — $20M Scale', 'P1', 'ContiList Pay (Tap-to-Pay + Instant Payouts)', 'Embedded card processing for all offline & online pro jobs (1.2% net spread + 1.5% instant payout fee).', 300000, 'done'],
    ['Phase 5 — $20M Scale', 'P1', 'National Retail & OEM Installation API', 'White-label "Add Pro Installation at Checkout" API for EV chargers, appliances, tires & smart-home brands.', 250000, 'done'],
    ['Phase 5 — $20M Scale', 'P2', 'Sponsored Search Bidding Auctions (50 Metros)', 'Live CPC / Bid-for-#1-Spot auctions across 50 North American cities for high-intent trades.', 200000, 'done'],
    ['Phase 5 — $20M Scale', 'P2', 'National Enterprise & Franchise SLAs', 'Multi-region maintenance contracts for national REITs, hotel chains, restaurants & delivery fleets.', 166000, 'done'],
    ['Phase 5 — $20M Scale', 'P2', 'ContiList Home & Auto Warranty Plans ($59/mo)', 'Full furnace/AC/plumbing/auto protection plans fulfilled at wholesale rates by vetted ContiList pros.', 120000, 'done'],
    ['Phase 5 — $20M Scale', 'P2', 'Pro Working Capital & Van/Tool Financing', '1-click $5K–$100K working capital via Stripe Capital / lending partners (4% origination rev-share).', 83000, 'done'],
    // Phase 6 — $100M+ Scale (Category-King / IPO Roadmap)
    ['Phase 6 — $100M+ Scale', 'P1', 'ContiList Supply Marketplace (Wholesale Materials & Auto Parts)', 'In-app ordering of HVAC units, plumbing supplies, lumber, brakes & oil with same-day delivery (6%–8% take rate).', 1333000, 'planned'],
    ['Phase 6 — $100M+ Scale', 'P1', 'International Expansion (UK, Australia & EU)', 'Roll out localized ContiList marketplace, Pro OS & City Partner network across UK, Australia & Europe.', 1666000, 'planned'],
    ['Phase 6 — $100M+ Scale', 'P1', 'AI Photo/Video-to-Quote Autonomous Estimating ($299/mo)', 'AI measures rooms, roofs & auto damage from customer photos/video to draft line-item quotes in 10 seconds.', 1196000, 'planned'],
    ['Phase 6 — $100M+ Scale', 'P1', 'ContiList Embedded Insurance MGA (CGL + Per-Job Coverage)', 'Instant annual contractor liability policies & 1-click per-job bonding/insurance earning 15%–20% MGA commission.', 1000000, 'planned'],
    ['Phase 6 — $100M+ Scale', 'P2', 'ContiList Pro Business Credit & Fuel Card (Interchange)', 'Branded Visa/Mastercard corporate cards for crew fuel & parts with auto-bookkeeping (1.75%–2.2% interchange).', 833000, 'planned'],
    ['Phase 6 — $100M+ Scale', 'P2', 'Contractor Payroll, Crew Benefits & 1099/T4A Automation', 'Built-in trade payroll, instant crew pay & automated CRA T4A / IRS 1099 filing ($49/mo + $8/tech).', 800000, 'planned'],
    ['Phase 6 — $100M+ Scale', 'P2', 'Government & Utility Rebate Fulfillment Network', 'Official install partner for heat-pump, EV-charger, solar & weatherization government rebate programs (5% fee).', 667000, 'planned'],
    ['Phase 6 — $100M+ Scale', 'P3', 'Verified Home & Vehicle Service History Reports ("HomeFax")', 'Verified repair & maintenance history ledger sold to homebuyers, realtors, insurers & lenders ($29–$49/report).', 500000, 'planned'],
  ];

  const exists = db.prepare('SELECT id FROM dev_roadmap_items WHERE title = ?');
  const ins = db.prepare(
    'INSERT INTO dev_roadmap_items (phase, priority, title, description, monthly_income_est, status) VALUES (?, ?, ?, ?, ?, ?)'
  );
  for (const row of items) {
    if (!exists.get(row[2])) {
      ins.run(...row);
    }
  }
}

function seedDefaultFeatureFlags() {
  const flags = [
    // Phase 2 & 3 (Active by default)
    ['job_escrow', 'In-Platform Job Deposits / Escrow (2% Fee)', 'Phase 2 — Growth', 'Protected milestone escrow deposits on hired quotes.', 1],
    ['city_takeovers', 'Contitiser Sponsored City Takeovers ($200/mo)', 'Phase 2 — Growth', 'Exclusive 1-per-trade-per-city spotlight slots.', 1],
    ['property_portal', 'Property Manager Multi-Unit Portal', 'Phase 3 — Scale', 'Landlord & condo board multi-building dispatch portal (/property-portal).', 1],
    ['fleet_portal', 'Auto Fleet & Dealership Bulk Portal', 'Phase 3 — Scale', 'Batch auto service requests for 2–500 vehicles (/fleet-portal).', 1],
    ['city_partner', 'City Partner / Franchise 25% Rev-Share', 'Phase 3 — Scale', 'Regional partner onboarding links & 25% commission ledger (/city-partner).', 1],
    // Phase 4 ($5M Scale — Active by default, toggleable)
    ['contilist_care', 'ContiList Care Membership ($19/mo · $199/yr)', 'Phase 4 — $5M Scale', 'Home & auto consumer membership with $0 escrow fees (/care).', 1],
    ['instant_book', 'Instant "Book Now" Fixed-Price Services (16%)', 'Phase 4 — $5M Scale', 'Flat-rate upfront home & auto packages (/instant-book).', 1],
    ['commercial_insurance', 'Commercial Contracts & Insurance Claims', 'Phase 4 — $5M Scale', 'High-ticket B2B RFPs & storm/collision claim dispatch (/commercial).', 1],
    ['pro_scale_tools', 'Pro Invoicing, BNPL, AI Receptionist & Trade Card', 'Phase 4 — $5M Scale', 'Pro Dashboard growth add-ons ($119/mo AI, invoices, 5% trade card).', 1],
    // Phase 5 ($20M Scale — OFF by default until Admin activates them!)
    ['pro_os_saas', 'ContiList Pro OS — Field Service SaaS ($199/mo)', 'Phase 5 — $20M Scale', 'Crew scheduling, GPS tracking, estimates & QuickBooks sync (/enterprise).', 0],
    ['contilist_pay', 'ContiList Pay — Tap-to-Pay & Instant Payouts', 'Phase 5 — $20M Scale', 'Embedded card processing & instant payouts for all pro jobs (/enterprise).', 0],
    ['oem_install_api', 'National Retail & OEM Installation API', 'Phase 5 — $20M Scale', 'White-label checkout install dispatch API for national brands (/enterprise).', 0],
    ['sponsored_auctions', 'Sponsored Search Bidding Auctions (50 Metros)', 'Phase 5 — $20M Scale', 'Live CPC / bid-for-#1-spot trade auctions (/enterprise).', 0],
    ['enterprise_slas', 'National Enterprise & Franchise SLAs', 'Phase 5 — $20M Scale', 'Multi-region REIT, hotel & franchise maintenance contracts (/enterprise).', 0],
    ['home_auto_warranty', 'Home & Auto Warranty Protection Plans ($59/mo)', 'Phase 5 — $20M Scale', 'Full home systems & powertrain protection plans (/enterprise).', 0],
    ['pro_working_capital', 'Pro Working Capital & Van/Tool Financing', 'Phase 5 — $20M Scale', '1-click $5K–$100K working capital offers for verified pros (/enterprise).', 0],
    // Phase 6 ($100M+ Scale — Active by default for the 3 built modules, toggleable in /admin)
    ['intl_expansion', 'International Expansion (UK, Australia & EU)', 'Phase 6 — $100M+ Scale', 'Multi-currency (GBP/AUD/EUR), VAT/GST & UK/AU/EU launch hub (/global-suite).', 1],
    ['contractor_payroll', 'Contractor Payroll & 1099/T4A Automation ($49/mo + $8/tech)', 'Phase 6 — $100M+ Scale', 'Trade crew payroll runs & CRA T4A / IRS 1099-NEC tax exports (/global-suite).', 1],
    ['homefax_reports', 'Verified Home & Vehicle History Reports ("HomeFax")', 'Phase 6 — $100M+ Scale', 'Verified property & VIN service history ledger ($29–$49/report) (/homefax).', 1],
  ];

  const ins = db.prepare(
    'INSERT OR IGNORE INTO feature_flags (key, label, phase, description, enabled) VALUES (?, ?, ?, ?, ?)'
  );
  for (const row of flags) {
    ins.run(...row);
  }
}
