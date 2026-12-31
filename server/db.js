import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, 'contilist.db');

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
      role TEXT NOT NULL CHECK(role IN ('customer', 'pro')),
      phone TEXT DEFAULT '',
      location TEXT DEFAULT '',
      avatar_color TEXT DEFAULT '#2563eb',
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
      verification_status TEXT DEFAULT 'verified',
      vetting_notes TEXT DEFAULT '',
      response_time TEXT DEFAULT 'Under 1 hour',
      verified INTEGER DEFAULT 1,
      top_pro INTEGER DEFAULT 0,
      credits INTEGER DEFAULT 50,
      hires_count INTEGER DEFAULT 0,
      rating REAL DEFAULT 4.9,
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
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'quoted', 'hired', 'completed', 'cancelled')),
      hired_pro_id INTEGER REFERENCES pro_profiles(id),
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

    CREATE TABLE IF NOT EXISTS request_photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_id INTEGER NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
      image_url TEXT NOT NULL,
      caption TEXT DEFAULT '',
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
  `);

  const count = db.prepare('SELECT COUNT(*) as c FROM categories').get().c;
  if (count === 0) {
    seedDatabase();
  }

  const photoCount = db.prepare('SELECT COUNT(*) as c FROM pro_photos').get().c;
  if (photoCount === 0) {
    seedProPhotos();
  }

  // Ensure existing DBs have decline_reason & counter_price on quotes
  const quoteCols = db.prepare('PRAGMA table_info(quotes)').all().map((c) => c.name);
  if (!quoteCols.includes('decline_reason')) {
    db.exec("ALTER TABLE quotes ADD COLUMN decline_reason TEXT DEFAULT ''");
  }
  if (!quoteCols.includes('counter_price')) {
    db.exec("ALTER TABLE quotes ADD COLUMN counter_price TEXT DEFAULT ''");
  }
  if (!quoteCols.includes('final_amount')) {
    db.exec('ALTER TABLE quotes ADD COLUMN final_amount REAL');
  }

  // Ensure existing DBs have uuid on users, website on pro_profiles, company_name on requests
  const userCols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
  if (!userCols.includes('uuid')) {
    db.exec('ALTER TABLE users ADD COLUMN uuid TEXT');
  }
  const missingUuids = db.prepare("SELECT id FROM users WHERE uuid IS NULL OR uuid = ''").all();
  const setUuid = db.prepare('UPDATE users SET uuid = ? WHERE id = ?');
  for (const row of missingUuids) {
    setUuid.run(crypto.randomUUID(), row.id);
  }

  const proCols = db.prepare('PRAGMA table_info(pro_profiles)').all().map((c) => c.name);
  if (!proCols.includes('website')) {
    db.exec("ALTER TABLE pro_profiles ADD COLUMN website TEXT DEFAULT ''");
  }
  if (!proCols.includes('crew_size')) {
    db.exec("ALTER TABLE pro_profiles ADD COLUMN crew_size TEXT DEFAULT 'Solo Pro'");
  }
  if (!proCols.includes('emergency_service')) {
    db.exec('ALTER TABLE pro_profiles ADD COLUMN emergency_service INTEGER DEFAULT 0');
  }
  if (!proCols.includes('free_estimates')) {
    db.exec('ALTER TABLE pro_profiles ADD COLUMN free_estimates INTEGER DEFAULT 1');
  }
  if (!proCols.includes('license_number')) {
    db.exec("ALTER TABLE pro_profiles ADD COLUMN license_number TEXT DEFAULT ''");
  }
  if (!proCols.includes('insurance_provider')) {
    db.exec("ALTER TABLE pro_profiles ADD COLUMN insurance_provider TEXT DEFAULT ''");
  }
  if (!proCols.includes('insurance_policy')) {
    db.exec("ALTER TABLE pro_profiles ADD COLUMN insurance_policy TEXT DEFAULT ''");
  }
  if (!proCols.includes('business_registration')) {
    db.exec("ALTER TABLE pro_profiles ADD COLUMN business_registration TEXT DEFAULT ''");
  }
  if (!proCols.includes('vetting_doc_url')) {
    db.exec("ALTER TABLE pro_profiles ADD COLUMN vetting_doc_url TEXT DEFAULT ''");
  }
  if (!proCols.includes('id_doc_url')) {
    db.exec("ALTER TABLE pro_profiles ADD COLUMN id_doc_url TEXT DEFAULT ''");
  }
  if (!proCols.includes('insurance_doc_url')) {
    db.exec("ALTER TABLE pro_profiles ADD COLUMN insurance_doc_url TEXT DEFAULT ''");
  }
  if (!proCols.includes('id_verified_at')) {
    db.exec("ALTER TABLE pro_profiles ADD COLUMN id_verified_at TEXT DEFAULT ''");
  }
  if (!proCols.includes('verification_status')) {
    db.exec("ALTER TABLE pro_profiles ADD COLUMN verification_status TEXT DEFAULT 'verified'");
  }
  if (!proCols.includes('vetting_notes')) {
    db.exec("ALTER TABLE pro_profiles ADD COLUMN vetting_notes TEXT DEFAULT ''");
  }

  // Ensure all core trade services & auto services exist even on already-seeded DBs
  ensureTradeServices();
  ensureAutoServices();
  ensureSampleDeals();

  const reqCols = db.prepare('PRAGMA table_info(requests)').all().map((c) => c.name);
  if (!reqCols.includes('company_name')) {
    db.exec("ALTER TABLE requests ADD COLUMN company_name TEXT DEFAULT ''");
  }
}

function ensureTradeServices() {
  const homeCat = db.prepare("SELECT id FROM categories WHERE slug = 'home-garden'").get();
  if (!homeCat) return;

  const tradeQuestions = [
    {
      key: 'propertyType',
      label: 'What type of property is this for?',
      options: ['Single-family home', 'Apartment / Condo', 'Townhouse', 'Commercial / Industrial'],
    },
    {
      key: 'scope',
      label: 'What best describes the job?',
      options: ['Repair / Troubleshooting', 'New Installation / Replacement', 'Inspection / Maintenance', 'Full Renovation / Remodel'],
    },
  ];

  const extraTrades = [
    ['hvac-furnace', 'HVAC, Furnace & Heating', 1, '$150 - $4,500', 7],
    ['general-contractor', 'General Contracting & Renovations', 1, '$1,500 - $25,000', 9],
    ['handyman', 'Handyman & General Repairs', 1, '$95 - $400', 4],
    ['carpentry-framing', 'Carpentry, Decks & Framing', 0, '$400 - $5,000', 6],
    ['flooring-tile', 'Flooring, Tile & Hardwood', 0, '$800 - $6,000', 7],
    ['drywall-plaster', 'Drywall & Plaster Repair', 0, '$250 - $1,800', 5],
    ['concrete-masonry', 'Concrete, Driveways & Masonry', 0, '$900 - $8,000', 8],
    ['appliance-repair', 'Appliance Repair', 0, '$110 - $350', 4],
    ['moving-junk', 'Moving & Junk Removal', 0, '$180 - $1,200', 5],
    ['pest-control', 'Pest Control & Wildlife', 0, '$140 - $450', 5],
    ['locksmith', 'Locksmith & Door Security', 0, '$95 - $280', 4],
    ['carpet-cleaning', 'Carpet Cleaning', 1, '$110 - $320', 4],
  ];

  const insertIgnore = db.prepare(
    'INSERT OR IGNORE INTO services (category_id, slug, name, popular, avg_price, credit_cost, questions_json) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  for (const [slug, name, popular, avgPrice, creditCost] of extraTrades) {
    insertIgnore.run(homeCat.id, slug, name, popular, avgPrice, creditCost, JSON.stringify(tradeQuestions));
  }
}

function ensureAutoServices() {
  db.prepare(`
    INSERT OR IGNORE INTO categories (slug, name, icon, description, image_url, featured)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    'auto-services',
    'Auto Services',
    'Car',
    'Mobile mechanics, auto detailing, brakes & tires, body repair, glass, and towing.',
    'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=800&q=80',
    1
  );

  const autoCat = db.prepare("SELECT id FROM categories WHERE slug = 'auto-services'").get();
  if (!autoCat) return;

  const autoQuestions = [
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

  const autoServices = [
    ['auto-repair', 'Mobile Mechanic & Auto Repair', 1, '$120 - $850', 5],
    ['auto-detailing', 'Auto Detailing & Ceramic Coating', 1, '$150 - $650', 4],
    ['brakes-tires-oil', 'Brakes, Tires & Oil Change', 1, '$95 - $550', 4],
    ['auto-body-paint', 'Auto Body, Dent & Paint Repair', 0, '$350 - $3,500', 7],
    ['auto-glass', 'Windshield & Auto Glass Repair', 0, '$180 - $600', 5],
    ['towing-roadside', 'Towing & Roadside Assistance', 0, '$85 - $280', 4],
    ['auto-tint-audio', 'Window Tint, Audio & Remote Start', 0, '$200 - $1,200', 5],
  ];

  const insertIgnore = db.prepare(
    'INSERT OR IGNORE INTO services (category_id, slug, name, popular, avg_price, credit_cost, questions_json) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  for (const [slug, name, popular, avgPrice, creditCost] of autoServices) {
    insertIgnore.run(autoCat.id, slug, name, popular, avgPrice, creditCost, JSON.stringify(autoQuestions));
  }
}

function ensureSampleDeals() {
  const count = db.prepare('SELECT COUNT(*) as c FROM deals').get().c;
  if (count > 0) return;

  const pros = db.prepare('SELECT id, location FROM pro_profiles ORDER BY id ASC LIMIT 6').all();
  if (pros.length === 0) return;

  const p = (idx) => pros[idx % pros.length];

  const seedDeals = [
    {
      pro_id: p(0).id,
      category_slug: 'home-garden',
      title: '3-Room Carpet & Hallway Deep Steam Clean',
      description: 'Eco-friendly hot water extraction + pet-safe deodorizer for up to 3 standard rooms and 1 hallway.',
      discount_badge: '35% OFF',
      original_price: 220,
      deal_price: 143,
      location: 'Austin, TX / Canada & US',
      expires_at: '2027-03-31',
      image_url: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80',
      featured: 1,
    },
    {
      pro_id: p(7).id,
      category_slug: 'home-garden',
      title: 'Seasonal Furnace & HVAC 21-Point Tune-Up',
      description: 'Full heating & safety inspection, filter check, thermostat calibration, and efficiency report.',
      discount_badge: '$70 OFF',
      original_price: 159,
      deal_price: 89,
      location: 'Austin, TX',
      expires_at: '2027-03-15',
      image_url: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=800&q=80',
      featured: 1,
    },
    {
      pro_id: p(2).id,
      category_slug: 'auto-services',
      title: 'Full Interior & Exterior Mobile Auto Detail',
      description: 'Hand wash, clay bar wax, deep carpet & seat shampoo, leather conditioning, and wheel shine at your driveway.',
      discount_badge: '30% OFF',
      original_price: 250,
      deal_price: 175,
      location: 'Toronto, ON / Local Area',
      expires_at: '2027-04-30',
      image_url: 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?auto=format&fit=crop&w=800&q=80',
      featured: 1,
    },
    {
      pro_id: p(1).id,
      category_slug: 'business-marketing',
      title: 'Small Business Website + Local SEO Launch Pack',
      description: 'Custom 5-page mobile-ready website with Google Business Profile optimization and contact forms.',
      discount_badge: '$400 OFF',
      original_price: 1600,
      deal_price: 1200,
      location: 'Remote (Canada & USA)',
      expires_at: '2027-05-01',
      image_url: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80',
      featured: 0,
    },
    {
      pro_id: p(4).id,
      category_slug: 'auto-services',
      title: 'Synthetic Oil Change + 40-Point Brake & Tire Check',
      description: 'Full synthetic oil & filter replacement plus tire rotation, brake pad measurement, and battery test.',
      discount_badge: '$45 OFF',
      original_price: 125,
      deal_price: 80,
      location: 'Chicago, IL',
      expires_at: '2027-04-15',
      image_url: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=800&q=80',
      featured: 0,
    },
  ];

  const ins = db.prepare(`
    INSERT INTO deals (
      pro_id, category_slug, title, description, discount_badge,
      original_price, deal_price, location, expires_at, image_url, featured
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const d of seedDeals) {
    ins.run(
      d.pro_id,
      d.category_slug,
      d.title,
      d.description,
      d.discount_badge,
      d.original_price,
      d.deal_price,
      d.location,
      d.expires_at,
      d.image_url,
      d.featured
    );
  }
}

function seedProPhotos() {
  const pros = db.prepare('SELECT id, business_name, categories_json FROM pro_profiles ORDER BY id ASC').all();
  if (pros.length === 0) return;

  const samplesByCategory = {
    'home-garden': [
      {
        url: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=900&q=80',
        title: 'Sparkling Kitchen & Tile Detail',
        caption: 'Full move-in deep clean with eco-safe surface polish.',
        tag: 'Completed Project',
      },
      {
        url: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=900&q=80',
        title: 'Modern Living & Dining Refresh',
        caption: 'Bi-weekly maintenance for a 3-bedroom family home.',
        tag: 'Before & After',
      },
      {
        url: 'https://images.unsplash.com/photo-1558904541-efa843a96f01?auto=format&fit=crop&w=900&q=80',
        title: 'Custom Stone Patio & Garden',
        caption: 'Drought-tolerant landscaping and evening accent lighting.',
        tag: 'Outdoor',
      },
    ],
    'business-marketing': [
      {
        url: 'https://images.unsplash.com/photo-1547658719-da2b51169166?auto=format&fit=crop&w=900&q=80',
        title: 'High-Converting SaaS & Local Web Redesign',
        caption: 'Mobile-first responsive design with 2.4x conversion lift.',
        tag: 'Web Design',
      },
      {
        url: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80',
        title: 'Local SEO & Analytics Growth',
        caption: 'First-page rankings across 18 local service keywords.',
        tag: 'SEO Results',
      },
    ],
    'photography-video': [
      {
        url: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=80',
        title: 'Golden Hour Wedding Portraits',
        caption: 'Natural light editorial coverage with 7-day gallery delivery.',
        tag: 'Wedding',
      },
      {
        url: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=900&q=80',
        title: 'Candid Reception Storytelling',
        caption: 'Full-day coverage with second shooter and drone shots.',
        tag: 'Events',
      },
    ],
    'events-entertainment': [
      {
        url: 'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=900&q=80',
        title: 'Seasonal Farm-to-Table Buffet',
        caption: '120-guest corporate reception with full waitstaff.',
        tag: 'Catering',
      },
      {
        url: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=900&q=80',
        title: 'Private Celebration Setup',
        caption: 'Custom menu, bar service, and seamless cleanup.',
        tag: 'Private Event',
      },
    ],
    'health-wellness': [
      {
        url: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=80',
        title: 'Private Strength & Conditioning Studio',
        caption: '1-on-1 custom programming for strength and mobility.',
        tag: 'Studio',
      },
    ],
    'legal-financial': [
      {
        url: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=900&q=80',
        title: 'Small Business Tax & Advisory',
        caption: 'Clean monthly books and proactive quarterly tax planning.',
        tag: 'Advisory',
      },
    ],
    'lessons-training': [
      {
        url: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=900&q=80',
        title: '1-on-1 Interactive Coaching',
        caption: 'Structured lesson plans with weekly parent/student progress notes.',
        tag: 'Tutoring',
      },
    ],
  };

  const insertPhoto = db.prepare(
    'INSERT INTO pro_photos (pro_id, image_url, title, caption, category_tag) VALUES (?, ?, ?, ?, ?)'
  );

  for (const pro of pros) {
    let cats = [];
    try {
      cats = JSON.parse(pro.categories_json || '[]');
    } catch {
      cats = [];
    }
    const primaryCat = cats[0] || 'home-garden';
    const photos = samplesByCategory[primaryCat] || samplesByCategory['home-garden'];
    for (const ph of photos) {
      insertPhoto.run(pro.id, ph.url, ph.title, ph.caption, ph.tag);
    }
  }
}

function seedDatabase() {
  const categories = [
    {
      slug: 'home-garden',
      name: 'Home & Garden',
      icon: 'Home',
      description: 'Cleaners, plumbers, electricians, landscapers, painters, and handymen.',
      image_url: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80',
      featured: 1,
    },
    {
      slug: 'business-marketing',
      name: 'Business & Marketing',
      icon: 'Briefcase',
      description: 'Web design, SEO, accounting, branding, copywriting, and virtual assistants.',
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
      description: 'Academic tutoring, guitar & piano lessons, language coaches, and driving.',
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
      description: 'Tax advisors, bookkeepers, immigration lawyers, and mortgage brokers.',
      image_url: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=800&q=80',
      featured: 0,
    },
  ];

  const insertCat = db.prepare(
    'INSERT INTO categories (slug, name, icon, description, image_url, featured) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const catIds = {};
  for (const c of categories) {
    const res = insertCat.run(c.slug, c.name, c.icon, c.description, c.image_url, c.featured);
    catIds[c.slug] = Number(res.lastInsertRowid);
  }

  const defaultHomeQuestions = [
    {
      key: 'propertyType',
      label: 'What type of property is this for?',
      options: ['Single-family home', 'Apartment / Condo', 'Townhouse', 'Commercial space'],
    },
    {
      key: 'scope',
      label: 'How big is the job?',
      options: ['Small task (1-2 hours)', 'Medium project (half/full day)', 'Large renovation / multi-day', 'Ongoing / recurring'],
    },
  ];

  const defaultBusinessQuestions = [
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

  const defaultEventQuestions = [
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

  const defaultPersonalQuestions = [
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
    ['home-garden', 'house-cleaning', 'House Cleaning', 1, '$120 - $260', 4, defaultHomeQuestions],
    [
      'home-garden',
      'carpet-cleaning',
      'Carpet Cleaning',
      1,
      '$110 - $320',
      4,
      [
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
      ],
    ],
    ['home-garden', 'landscaping', 'Landscaping & Gardening', 1, '$300 - $1,500', 6, defaultHomeQuestions],
    ['home-garden', 'plumbing', 'Plumbing & Repairs', 1, '$150 - $600', 5, defaultHomeQuestions],
    ['home-garden', 'interior-painting', 'Interior Painting', 1, '$450 - $2,200', 6, defaultHomeQuestions],
    ['home-garden', 'electrical-services', 'Electrical Services', 0, '$180 - $750', 5, defaultHomeQuestions],
    ['home-garden', 'roofing', 'Roofing & Gutters', 0, '$600 - $4,500', 8, defaultHomeQuestions],

    ['business-marketing', 'web-design', 'Web Design & Development', 1, '$1,200 - $5,000', 8, defaultBusinessQuestions],
    ['business-marketing', 'seo-marketing', 'SEO & Digital Marketing', 1, '$600 - $2,500/mo', 7, defaultBusinessQuestions],
    ['business-marketing', 'social-media-management', 'Social Media Management', 0, '$500 - $1,800/mo', 6, defaultBusinessQuestions],
    ['business-marketing', 'graphic-design', 'Logo & Brand Design', 0, '$350 - $1,500', 5, defaultBusinessQuestions],

    ['health-wellness', 'personal-training', 'Personal Training', 1, '$60 - $110/session', 5, defaultPersonalQuestions],
    ['health-wellness', 'nutrition-coaching', 'Nutrition Coaching', 0, '$150 - $400/mo', 5, defaultPersonalQuestions],
    ['health-wellness', 'massage-therapy', 'Massage Therapy', 0, '$90 - $160', 4, defaultPersonalQuestions],
    ['health-wellness', 'life-coaching', 'Life & Career Coaching', 0, '$100 - $220/hr', 5, defaultPersonalQuestions],

    ['events-entertainment', 'event-catering', 'Event Catering', 1, '$800 - $4,500', 7, defaultEventQuestions],
    ['events-entertainment', 'dj-services', 'DJ & Live Music', 0, '$450 - $1,600', 5, defaultEventQuestions],
    ['events-entertainment', 'wedding-planning', 'Wedding & Event Planning', 0, '$1,500 - $5,000', 8, defaultEventQuestions],
    ['events-entertainment', 'event-florist', 'Event Floristry', 0, '$400 - $2,000', 5, defaultEventQuestions],

    ['lessons-training', 'math-tutoring', 'Math & Science Tutoring', 1, '$45 - $85/hr', 4, defaultPersonalQuestions],
    ['lessons-training', 'music-lessons', 'Piano & Guitar Lessons', 0, '$50 - $90/hr', 4, defaultPersonalQuestions],
    ['lessons-training', 'language-tutoring', 'Language Lessons', 0, '$40 - $75/hr', 4, defaultPersonalQuestions],

    ['photography-video', 'wedding-photography', 'Wedding Photography', 1, '$1,800 - $4,200', 8, defaultEventQuestions],
    ['photography-video', 'commercial-video', 'Commercial Videography', 0, '$1,000 - $3,800', 7, defaultBusinessQuestions],
    ['photography-video', 'portrait-photography', 'Headshots & Portraits', 0, '$200 - $550', 4, defaultPersonalQuestions],

    ['tech-it', 'app-development', 'Mobile & Web App Dev', 0, '$2,500 - $12,000', 9, defaultBusinessQuestions],
    ['tech-it', 'it-support', 'Home & Office IT Support', 0, '$95 - $250', 4, defaultBusinessQuestions],
    ['tech-it', 'smart-home-install', 'Smart Home & Security', 0, '$250 - $900', 5, defaultHomeQuestions],

    ['legal-financial', 'accounting', 'Accounting & Tax Prep', 1, '$300 - $1,200', 6, defaultBusinessQuestions],
    ['legal-financial', 'bookkeeping', 'Bookkeeping Services', 0, '$250 - $700/mo', 5, defaultBusinessQuestions],
    ['legal-financial', 'business-legal', 'Business & Contract Law', 0, '$500 - $2,500', 8, defaultBusinessQuestions],
  ];

  const insertSvc = db.prepare(
    'INSERT INTO services (category_id, slug, name, popular, avg_price, credit_cost, questions_json) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  for (const [catSlug, slug, name, popular, avgPrice, creditCost, qs] of services) {
    insertSvc.run(catIds[catSlug], slug, name, popular, avgPrice, creditCost, JSON.stringify(qs));
  }

  const hash = bcrypt.hashSync('password123', 8);
  const insertUser = db.prepare(
    'INSERT INTO users (name, email, password_hash, role, phone, location, avatar_color) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );

  // Demo Customer
  const demoCustomerId = Number(
    insertUser.run('Sarah Jenkins', 'customer@contilist.com', hash, 'customer', '(512) 555-0148', 'Austin, TX 78701', '#0ea5e9').lastInsertRowid
  );
  const secondCustomerId = Number(
    insertUser.run('Marcus Vance', 'marcus@example.com', hash, 'customer', '(312) 555-0192', 'Chicago, IL 60611', '#8b5cf6').lastInsertRowid
  );
  const thirdCustomerId = Number(
    insertUser.run('Elena Rostova', 'elena@example.com', hash, 'customer', '(206) 555-0174', 'Seattle, WA 98101', '#10b981').lastInsertRowid
  );

  // Pros
  const prosData = [
    {
      name: 'David Morales',
      email: 'pro@contilist.com',
      phone: '(512) 555-0188',
      location: 'Austin, TX 78704',
      color: '#2563eb',
      business_name: 'Sparkle & Shine Eco Cleaning',
      tagline: 'Bonded, eco-friendly residential & move-out cleaning specialists',
      bio: 'With over 9 years serving Austin homeowners, Sparkle & Shine brings hospital-grade cleanliness using 100% plant-derived, pet-safe solutions. Every team member is background-checked and insured.',
      categories: ['home-garden'],
      services: ['house-cleaning'],
      starting_price: '$135/visit',
      years_experience: 9,
      response_time: 'Under 15 mins',
      verified: 1,
      top_pro: 1,
      credits: 65,
      hires_count: 142,
      rating: 4.9,
      highlights: ['Background Checked', 'Eco-Friendly Supplies', 'Satisfaction Guarantee', 'Fully Insured'],
    },
    {
      name: 'Claire Bennett',
      email: 'claire@northstarweb.io',
      phone: '(512) 555-0211',
      location: 'Austin, TX 78701',
      color: '#4f46e5',
      business_name: 'NorthStar Digital Studio',
      tagline: 'High-converting websites, SEO & brand identities for growing businesses',
      bio: 'We partner with founders and local service brands to design fast, modern websites that turn visitors into booked clients. Transparent fixed-price packages with dedicated post-launch support.',
      categories: ['business-marketing', 'tech-it'],
      services: ['web-design', 'seo-marketing', 'graphic-design', 'app-development'],
      starting_price: '$1,450/project',
      years_experience: 8,
      response_time: 'Under 30 mins',
      verified: 1,
      top_pro: 1,
      credits: 48,
      hires_count: 89,
      rating: 5.0,
      highlights: ['Fixed-Price Quotes', 'SEO Included', '100% Custom Design', 'Free Discovery Call'],
    },
    {
      name: 'Carlos Mendoza',
      email: 'carlos@verdelandscapes.com',
      phone: '(512) 555-0244',
      location: 'Round Rock, TX 78664',
      color: '#059669',
      business_name: 'Verde Outdoor & Landscaping',
      tagline: 'Custom patios, drought-tolerant gardens, and full lawn care',
      bio: 'Licensed landscape designers and crews crafting outdoor living spaces built for the local climate. From weekly turf care to full backyard transformations with stone pavers and lighting.',
      categories: ['home-garden'],
      services: ['landscaping', 'interior-painting'],
      starting_price: '$280/project',
      years_experience: 12,
      response_time: 'Under 1 hour',
      verified: 1,
      top_pro: 1,
      credits: 50,
      hires_count: 116,
      rating: 4.8,
      highlights: ['Licensed & Insured', '3D Design Previews', 'Free On-Site Estimate'],
    },
    {
      name: 'Hannah Lindqvist',
      email: 'hannah@luminaframes.com',
      phone: '(206) 555-0312',
      location: 'Seattle, WA 98109',
      color: '#db2777',
      business_name: 'Lumina Frames Photography',
      tagline: 'Editorial wedding, portrait & commercial storytelling',
      bio: 'Award-winning natural light photographer capturing authentic moments for weddings, brands, and families. Fast 7-day gallery turnaround with full print rights.',
      categories: ['photography-video', 'events-entertainment'],
      services: ['wedding-photography', 'portrait-photography', 'commercial-video'],
      starting_price: '$350/session',
      years_experience: 7,
      response_time: 'Under 2 hours',
      verified: 1,
      top_pro: 1,
      credits: 40,
      hires_count: 74,
      rating: 4.9,
      highlights: ['7-Day Delivery', 'Drone Certified', 'Second Shooter Available'],
    },
    {
      name: 'Devon Brooks',
      email: 'devon@ironpeakfitness.com',
      phone: '(312) 555-0398',
      location: 'Chicago, IL 60614',
      color: '#ea580c',
      business_name: 'IronPeak Personal Training',
      tagline: 'NASM-certified strength, mobility & nutrition coaching',
      bio: 'Science-backed 1-on-1 training tailored to busy professionals. Train in-home, at our private studio, or live online with custom weekly nutrition check-ins.',
      categories: ['health-wellness'],
      services: ['personal-training', 'nutrition-coaching'],
      starting_price: '$75/session',
      years_experience: 6,
      response_time: 'Under 30 mins',
      verified: 1,
      top_pro: 0,
      credits: 55,
      hires_count: 63,
      rating: 4.9,
      highlights: ['NASM Certified', 'In-Home & Online', 'Free Fitness Assessment'],
    },
    {
      name: 'Priya Patel, CPA',
      email: 'priya@claritycpa.com',
      phone: '(312) 555-0411',
      location: 'Chicago, IL 60606',
      color: '#0f766e',
      business_name: 'Clarity Ledger CPA & Advisory',
      tagline: 'Small business accounting, tax strategy & monthly bookkeeping',
      bio: 'Helping freelancers, LLCs, and S-Corps save thousands in taxes while keeping books spotless year-round. QuickBooks ProAdvisor & Xero certified.',
      categories: ['legal-financial', 'business-marketing'],
      services: ['accounting', 'bookkeeping'],
      starting_price: '$325/month',
      years_experience: 11,
      response_time: 'Under 1 hour',
      verified: 1,
      top_pro: 1,
      credits: 60,
      hires_count: 98,
      rating: 5.0,
      highlights: ['Licensed CPA', 'QuickBooks ProAdvisor', 'Audit Protection'],
    },
    {
      name: 'Tommaso Ricci',
      email: 'tommaso@saffroncatering.com',
      phone: '(512) 555-0488',
      location: 'Austin, TX 78702',
      color: '#d97706',
      business_name: 'Saffron & Olive Catering',
      tagline: 'Chef-driven seasonal menus for weddings & corporate gatherings',
      bio: 'From intimate plated dinners to 250-guest corporate summits, we craft vibrant farm-to-table menus with full staffing, bar service, and seamless cleanup.',
      categories: ['events-entertainment'],
      services: ['event-catering', 'wedding-planning'],
      starting_price: '$38/guest',
      years_experience: 10,
      response_time: 'Under 1 hour',
      verified: 1,
      top_pro: 1,
      credits: 45,
      hires_count: 81,
      rating: 4.9,
      highlights: ['Complimentary Tasting', 'Dietary-Friendly Menus', 'Full Waitstaff'],
    },
    {
      name: 'Ray Kowalski',
      email: 'ray@apexflowplumbing.com',
      phone: '(512) 555-0519',
      location: 'Austin, TX 78745',
      color: '#0284c7',
      business_name: 'ApexFlow Plumbing & Electrical',
      tagline: 'Same-day master plumbers & licensed electricians — upfront pricing',
      bio: 'No hidden trip fees or surprise invoices. We handle leak repairs, water heaters, panel upgrades, EV chargers, and kitchen remodels with a 2-year workmanship warranty.',
      categories: ['home-garden', 'tech-it'],
      services: ['plumbing', 'electrical-services', 'smart-home-install'],
      starting_price: '$125/service',
      years_experience: 14,
      response_time: 'Under 20 mins',
      verified: 1,
      top_pro: 1,
      credits: 70,
      hires_count: 205,
      rating: 4.8,
      highlights: ['Master Licensed', 'Same-Day Service', '2-Year Warranty', 'Upfront Pricing'],
    },
    {
      name: 'Dr. Maya Lin',
      email: 'maya@brightmindtutors.com',
      phone: '(206) 555-0577',
      location: 'Seattle, WA 98105',
      color: '#7c3aed',
      business_name: 'BrightMind Academic & Music Studio',
      tagline: 'PhD-led STEM tutoring, SAT prep & classical piano instruction',
      bio: 'Patient, structured 1-on-1 lessons that build genuine confidence and measurable grade improvements. Available in-person or via interactive online whiteboard.',
      categories: ['lessons-training'],
      services: ['math-tutoring', 'music-lessons', 'language-tutoring'],
      starting_price: '$65/hr',
      years_experience: 9,
      response_time: 'Under 1 hour',
      verified: 1,
      top_pro: 0,
      credits: 50,
      hires_count: 57,
      rating: 5.0,
      highlights: ['PhD Instructor', 'Progress Reports', 'First Trial 50% Off'],
    },
  ];

  const insertPro = db.prepare(`
    INSERT INTO pro_profiles (
      user_id, business_name, tagline, bio, location, categories_json, services_json,
      starting_price, years_experience, response_time, verified, top_pro, credits,
      hires_count, rating, reviews_count, highlights_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const proIds = [];
  for (const p of prosData) {
    const uRes = insertUser.run(p.name, p.email, hash, 'pro', p.phone, p.location, p.color);
    const uid = Number(uRes.lastInsertRowid);
    const pRes = insertPro.run(
      uid,
      p.business_name,
      p.tagline,
      p.bio,
      p.location,
      JSON.stringify(p.categories),
      JSON.stringify(p.services),
      p.starting_price,
      p.years_experience,
      p.response_time,
      p.verified,
      p.top_pro,
      p.credits,
      p.hires_count,
      p.rating,
      0,
      JSON.stringify(p.highlights)
    );
    proIds.push({ proId: Number(pRes.lastInsertRowid), userId: uid, name: p.business_name });
  }

  // Seed Reviews
  const insertReview = db.prepare(
    'INSERT INTO reviews (pro_id, customer_id, rating, title, comment, service_name) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const seedReviews = [
    [proIds[0].proId, demoCustomerId, 5, 'Spotless deep clean before our move-in', 'David and his crew arrived right on time and made our entire 3-bedroom house look brand new. Eco-friendly products left zero harsh chemical smell.', 'House Cleaning'],
    [proIds[0].proId, secondCustomerId, 5, 'Reliable bi-weekly service', 'Been using Sparkle & Shine for 6 months now. Always consistent, communicative, and detail-oriented.', 'House Cleaning'],
    [proIds[1].proId, thirdCustomerId, 5, 'Doubled our inbound leads in 60 days', 'Claire redesigned our outdated site and fixed our local SEO. Best ROI we have had on marketing this year.', 'Web Design & Development'],
    [proIds[2].proId, demoCustomerId, 5, 'Transformed our backyard patio', 'Carlos listened to our budget and built a gorgeous flagstone patio with native plants. Finished two days ahead of schedule.', 'Landscaping & Gardening'],
    [proIds[3].proId, secondCustomerId, 5, 'Unbelievable wedding photos', 'Hannah captured every candid emotion without ever feeling intrusive. We got our gallery back in 5 days!', 'Wedding Photography'],
    [proIds[4].proId, secondCustomerId, 5, 'Down 18 lbs and feeling stronger', 'Devon builds workouts around my busy travel schedule and keeps me accountable every single week.', 'Personal Training'],
    [proIds[5].proId, thirdCustomerId, 5, 'Saved us $4,200 on S-Corp taxes', 'Priya cleaned up two years of messy bookkeeping and set up a crystal-clear quarterly tax plan.', 'Accounting & Tax Prep'],
    [proIds[6].proId, demoCustomerId, 5, 'Guests are still raving about the food', 'Saffron & Olive catered our 90-person company anniversary. Seamless setup and incredible seasonal dishes.', 'Event Catering'],
    [proIds[7].proId, demoCustomerId, 5, 'Fixed our tankless heater same day', 'Ray diagnosed the issue in 15 minutes, quoted a fair flat price, and had hot water running before dinner.', 'Plumbing & Repairs'],
    [proIds[8].proId, thirdCustomerId, 5, 'Brought AP Calculus from a C to an A', 'Dr. Lin explains complex topics so clearly. My daughter actually looks forward to her weekly sessions now.', 'Math & Science Tutoring'],
  ];

  for (const r of seedReviews) {
    insertReview.run(...r);
  }
  // Sync review counts
  db.exec(`
    UPDATE pro_profiles
    SET reviews_count = (SELECT COUNT(*) FROM reviews WHERE reviews.pro_id = pro_profiles.id),
        rating = COALESCE((SELECT ROUND(AVG(rating), 1) FROM reviews WHERE reviews.pro_id = pro_profiles.id), rating)
  `);

  // Seed Requests (Leads)
  const insertReq = db.prepare(`
    INSERT INTO requests (
      customer_id, service_slug, service_name, category_slug, title, description,
      location, budget, timeline, answers_json, credit_cost, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const req1 = Number(
    insertReq.run(
      demoCustomerId,
      'house-cleaning',
      'House Cleaning',
      'home-garden',
      'Bi-weekly deep clean for 3BR home',
      'Looking for a reliable, pet-friendly cleaner for a 2,100 sq ft home (3 bed, 2.5 bath). Would love an initial deep clean followed by bi-weekly maintenance.',
      'Austin, TX 78701',
      '$150 - $250',
      'Within a week',
      JSON.stringify({ propertyType: 'Single-family home', scope: 'Ongoing / recurring' }),
      4,
      'quoted'
    ).lastInsertRowid
  );

  const req2 = Number(
    insertReq.run(
      demoCustomerId,
      'web-design',
      'Web Design & Development',
      'business-marketing',
      'Modern website redesign for boutique bakery',
      'We need a fresh 6-page website with online custom cake inquiry forms, Instagram gallery integration, and strong local SEO.',
      'Austin, TX 78701',
      '$1,500 - $3,000',
      'Within a month',
      JSON.stringify({ businessSize: 'Small business (2-10)', goal: 'Improve existing results' }),
      8,
      'quoted'
    ).lastInsertRowid
  );

  insertReq.run(
    secondCustomerId,
    'plumbing',
    'Plumbing & Repairs',
    'home-garden',
    'Kitchen sink disposal & shutoff valve replacement',
    'Under-sink cold water valve is dripping slowly and garbage disposal stopped humming. Looking for a licensed plumber this week.',
    'Austin, TX 78704',
    '$200 - $450',
    'As soon as possible',
    JSON.stringify({ propertyType: 'Single-family home', scope: 'Small task (1-2 hours)' }),
    5,
    'open'
  );

  insertReq.run(
    thirdCustomerId,
    'landscaping',
    'Landscaping & Gardening',
    'home-garden',
    'Front yard xeriscaping & stone border',
    'Want to replace 600 sq ft of patchy front grass with native perennials, river rock, and drip irrigation.',
    'Austin, TX 78731',
    '$1,500 - $3,500',
    'Within a month',
    JSON.stringify({ propertyType: 'Single-family home', scope: 'Medium project (half/full day)' }),
    6,
    'open'
  );

  insertReq.run(
    secondCustomerId,
    'event-catering',
    'Event Catering',
    'events-entertainment',
    'Corporate lunch & cocktail reception for 65 guests',
    'Hosting a product launch downtown. Need passed appetizers, Mediterranean buffet stations, and 2 bartenders.',
    'Austin, TX 78701',
    '$2,500 - $4,000',
    'Specific date (next month)',
    JSON.stringify({ guestCount: '30 - 75', eventType: 'Corporate event' }),
    7,
    'open'
  );

  insertReq.run(
    thirdCustomerId,
    'accounting',
    'Accounting & Tax Prep',
    'legal-financial',
    'Small LLC tax filing & quarterly bookkeeping setup',
    'First full year operating as a 2-person design LLC. Looking for a CPA to review expenses, file taxes, and advise on S-Corp election.',
    'Chicago, IL 60611',
    '$500 - $1,200',
    'Within 2 weeks',
    JSON.stringify({ businessSize: 'Small business (2-10)', goal: 'Ongoing monthly support' }),
    6,
    'open'
  );

  // Seed initial quotes + messages so dashboards & inbox feel alive immediately
  const insertQuote = db.prepare(
    'INSERT INTO quotes (request_id, pro_id, price_estimate, message, status) VALUES (?, ?, ?, ?, ?)'
  );
  const q1 = Number(
    insertQuote.run(
      req1,
      proIds[0].proId,
      '$185 initial deep clean / $140 bi-weekly',
      'Hi Sarah! We specialize in pet-safe eco cleaning right in 78701. We have openings this Thursday or Friday morning and bring all supplies.',
      'sent'
    ).lastInsertRowid
  );

  const q2 = Number(
    insertQuote.run(
      req2,
      proIds[1].proId,
      '$2,200 fixed price',
      'Hi Sarah! Love working with local food & hospitality brands. Our $2,200 package includes custom mobile-first design, cake order inquiry forms, and full local SEO setup in 3 weeks.',
      'sent'
    ).lastInsertRowid
  );

  const insertMsg = db.prepare(
    'INSERT INTO messages (quote_id, sender_user_id, body) VALUES (?, ?, ?)'
  );
  insertMsg.run(q1, proIds[0].userId, 'Hi Sarah! Thanks for posting your request. We can do an initial eco deep clean for $185 and $140 for bi-weekly visits. Would Thursday at 9:30 AM work?');
  insertMsg.run(q1, demoCustomerId, 'Hi David! Thursday at 9:30 AM sounds great. Do you also clean inside the oven and fridge?');
  insertMsg.run(q1, proIds[0].userId, 'Yes! Inside fridge and oven are included in our initial deep clean at no extra charge.');

  insertMsg.run(q2, proIds[1].userId, 'Hi Sarah! I sent over a fixed-price quote of $2,200 for your bakery redesign. Happy to share 3 recent hospitality examples if you would like!');
}
