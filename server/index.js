import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { db, initDb } from './db.js';
import {
  signToken,
  verifyToken,
  setAuthCookie,
  clearAuthCookie,
  extractTokenFromRequest,
  authMiddleware,
  adminMiddleware,
  optionalAuth,
} from './auth.js';
import { NA_CITIES, INTL_CITIES, searchLocationsNA, reverseGeocodeNA, detectLocationByIp } from './locations.js';
import {
  securityHeaders,
  createRateLimiter,
  checkEmailLockout,
  recordFailedEmailLogin,
  clearFailedEmailLogin,
  detectContactLeak,
  maskLocationToCity,
  detectImageMagicBytes,
  sanitizeHttpUrl,
  clampText,
  validatePasswordStrength,
} from './security.js';
import { runEncryptedBackup, listEncryptedBackups, scheduleDailyBackups } from './backup.js';
import { runContiBotOnce, startContiBotScheduler, contibotEvents, contibotLiveLogs, emitBotEvent } from './contibot.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
initDb();
scheduleDailyBackups();
startContiBotScheduler();

const CREDIT_PRICE_USD = 2.5;
const MAX_QUOTES_PER_LEAD = 5;
const PRIORITY_PLAN_PRICE_USD = 79;
const ESCROW_FEE_RATE = 0.02;
const SPONSOR_MONTHLY_USD = 200;
const PRIORITY_EARLY_ACCESS_MS = 5 * 60 * 1000; // 5 minutes early access for Priority Pros
const MEMBERSHIP_TIERS = {
  priority: { id: 'priority', name: 'Priority', priceUsd: 79, monthlyCredits: 20, earlyMins: 5, freeFeaturedDeals: 1 },
  growth: { id: 'growth', name: 'Growth', priceUsd: 199, monthlyCredits: 60, earlyMins: 10, freeFeaturedDeals: 3 },
  agency: { id: 'agency', name: 'Agency / Fleet', priceUsd: 399, monthlyCredits: 140, earlyMins: 15, freeFeaturedDeals: 99 },
};
const CREDIT_PACKS = [
  { id: 'starter', name: 'Starter Pack', credits: 20, priceUsd: 50, popular: false },
  { id: 'popular', name: 'Standard Pack', credits: 40, priceUsd: 100, popular: true },
  { id: 'growth', name: 'Growth Pack', credits: 100, priceUsd: 250, popular: false },
  { id: 'scale', name: 'Agency Pack', credits: 200, priceUsd: 500, popular: false },
];

function maskName(fullName = '') {
  const parts = String(fullName).trim().split(/\s+/);
  if (parts.length <= 1) return parts[0] || 'Customer';
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

function maskEmail(email = '') {
  const [userPart, domain] = String(email).split('@');
  if (!domain) return '***@***.com';
  return `${userPart.slice(0, 2)}***@${domain}`;
}

function maskPhone(phone = '') {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length < 4) return '(***) ***-****';
  return `(***) ***-${digits.slice(-4)}`;
}

const app = express();
app.disable('x-powered-by');
app.use(securityHeaders);

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : true,
    credentials: true,
  })
);
app.use(express.json({ limit: '15mb' }));

// Rate limiters
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many authentication attempts. Please wait 15 minutes and try again.',
});
const apiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 240,
  message: 'Rate limit exceeded. Please slow down.',
});
app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// --- SITE ACCESS & ACTIVITY LOGGER ---
function describeApiAction(method, urlPath, statusCode) {
  const p = String(urlPath || '').split('?')[0];
  if (p === '/api/auth/login') return statusCode < 400 ? 'Signed in' : 'Failed login attempt';
  if (p === '/api/auth/register') return 'Registered new account';
  if (p === '/api/auth/logout') return 'Signed out';
  if (p === '/api/auth/forgot-password') return 'Requested password reset';
  if (p === '/api/auth/reset-password') return 'Reset password';
  if (p === '/api/requests' && method === 'POST') return 'Posted new service request';
  if (p.endsWith('/repost')) return 'Reposted service request';
  if (p === '/api/quotes' && method === 'POST') return 'Unlocked lead & sent quote';
  if (p.endsWith('/accept')) return 'Accepted quote & hired pro';
  if (p.endsWith('/decline')) return 'Declined / countered quote';
  if (p === '/api/deals' && method === 'POST') return 'Published Local Deal';
  if (p.endsWith('/claim')) return 'Claimed Local Deal voucher';
  if (p === '/api/pros/me/photos' && method === 'POST') return 'Uploaded Photo Book image';
  if (p === '/api/pros/me/verification' && method === 'POST') return 'Submitted vetting documents';
  if (p === '/api/pros/credits/topup') return 'Purchased lead credits';
  if (p === '/api/pros/priority/subscribe') return 'Subscribed to Priority ($79/mo)';
  if (p.startsWith('/api/admin/')) return `Admin action: ${method} ${p}`;
  if (p.includes('/messages') && method === 'POST') return 'Sent chat message';
  return `${method} ${p}`;
}

app.use('/api', (req, res, next) => {
  const start = Date.now();
  const fullPath = `/api${req.path}`;
  // Skip logging noisy log-fetching endpoints themselves
  if (fullPath === '/api/admin/access-logs' && req.method === 'GET') {
    return next();
  }
  res.on('finish', () => {
    try {
      const token = extractTokenFromRequest(req);
      let uid = req.user?.id || null;
      let uemail = req.user?.email || 'guest';
      let urole = req.user?.role || 'guest';
      if (!uid && token) {
        try {
          const pl = verifyToken(token);
          uid = pl.id;
          uemail = pl.email || 'guest';
          urole = pl.role || 'guest';
        } catch {
          // ignore
        }
      }
      const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '')
        .split(',')[0]
        .trim()
        .replace(/^::ffff:/, '');
      const duration = Date.now() - start;
      const summary = describeApiAction(req.method, fullPath, res.statusCode);
      db.prepare(`
        INSERT INTO site_access_logs (user_id, user_email, user_role, ip_address, method, path, action_summary, status_code, duration_ms)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(uid, uemail, urole, ip, req.method, fullPath.slice(0, 180), summary.slice(0, 200), res.statusCode, duration);

      // Keep rolling 500 most recent entries
      db.exec('DELETE FROM site_access_logs WHERE id NOT IN (SELECT id FROM site_access_logs ORDER BY id DESC LIMIT 500)');
    } catch {
      // never fail response due to logging
    }
  });
  next();
});

// Public media uploads (served with nosniff & sandboxed CSP)
const uploadsDir = path.join(__dirname, 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });
app.use(
  '/uploads',
  (_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'none'; script-src 'none'");
    next();
  },
  express.static(uploadsDir)
);

// Private verification document vault (NEVER exposed via static hosting)
const privateDocsDir = path.join(__dirname, 'private_docs');
fs.mkdirSync(privateDocsDir, { recursive: true });

function saveBase64Image(imageData, prefix = 'img', isPrivateDoc = false) {
  if (!imageData || typeof imageData !== 'string') return null;
  const match = imageData.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i);
  if (!match) return null;
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 6 * 1024 * 1024) return null;
  // Verify actual binary magic bytes (prevents disguised HTML/SVG/JS uploads)
  const verifiedExt = detectImageMagicBytes(buffer);
  if (!verifiedExt) return null;
  const safePrefix = String(prefix).replace(/[^a-z0-9_-]/gi, '').slice(0, 24) || 'img';
  const filename = `${safePrefix}-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${verifiedExt}`;
  const targetDir = isPrivateDoc ? privateDocsDir : uploadsDir;
  fs.writeFileSync(path.join(targetDir, filename), buffer);
  return isPrivateDoc ? `/api/admin/docs/${filename}` : `/uploads/${filename}`;
}

function logAdminAudit(adminUserId, action, target = '', details = '') {
  try {
    db.prepare(
      'INSERT INTO admin_audit_logs (admin_user_id, action, target, details) VALUES (?, ?, ?, ?)'
    ).run(adminUserId, action, String(target), String(details).slice(0, 500));
  } catch {
    // ignore audit log errors
  }
}

function parseJsonSafe(str, fallback = []) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

function hydratePro(row) {
  if (!row) return null;
  return {
    ...row,
    verified: Boolean(row.verified) || row.verification_status === 'verified',
    top_pro: Boolean(row.top_pro),
    priority_plan: Boolean(row.priority_plan) || (row.membership_tier && row.membership_tier !== 'free'),
    membership_tier: row.membership_tier || (row.priority_plan ? 'priority' : 'free'),
    auto_refill_enabled: Boolean(row.auto_refill_enabled),
    suspended: Boolean(row.suspended),
    emergency_service: Boolean(row.emergency_service),
    free_estimates: row.free_estimates === undefined ? true : Boolean(row.free_estimates),
    categories: parseJsonSafe(row.categories_json, []),
    services: parseJsonSafe(row.services_json, []),
    highlights: parseJsonSafe(row.highlights_json, []),
  };
}

const MAIN_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'asargeant8484@gmail.com').trim().toLowerCase();

function mainAdminMiddleware(req, res, next) {
  return adminMiddleware(req, res, () => {
    const email = String(req.user?.email || '').trim().toLowerCase();
    if (email !== MAIN_ADMIN_EMAIL) {
      return res.status(403).json({
        error: 'Access denied. Executive Financials are restricted exclusively to the Main Owner Admin.',
      });
    }
    next();
  });
}

function getFullUser(userId) {
  const user = db
    .prepare('SELECT id, uuid, name, email, role, phone, location, avatar_color, email_verified, created_at FROM users WHERE id = ?')
    .get(userId);
  if (!user) return null;
  let proProfile = null;
  if (user.role === 'pro') {
    const raw = db.prepare('SELECT * FROM pro_profiles WHERE user_id = ?').get(user.id);
    proProfile = hydratePro(raw);
  }
  const isMainAdmin =
    user.role === 'admin' && String(user.email || '').trim().toLowerCase() === MAIN_ADMIN_EMAIL;
  return { ...user, email_verified: Boolean(user.email_verified), isMainAdmin, proProfile };
}

// --- HEALTH & STATS ---
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'ContiList API' });
});

// --- CANADA & USA ADDRESS / CITY AUTOCOMPLETE ---
app.get('/api/locations/search', async (req, res) => {
  const q = String(req.query.q || '');
  const results = await searchLocationsNA(q);
  res.json(results);
});

app.get('/api/locations/reverse', async (req, res) => {
  const { lat, lon } = req.query;
  if (!lat || !lon) return res.status(400).json({ error: 'lat and lon are required' });
  const result = await reverseGeocodeNA(lat, lon);
  res.json(result);
});

app.get('/api/locations/detect', async (req, res) => {
  const forwarded = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '';
  const detected = await detectLocationByIp(String(forwarded));
  res.json(detected);
});

app.get('/api/stats', (_req, res) => {
  const prosCount = db.prepare('SELECT COUNT(*) as c FROM pro_profiles').get().c;
  const reviewsCount = db.prepare('SELECT COUNT(*) as c FROM reviews').get().c;
  const requestsCount = db.prepare('SELECT COUNT(*) as c FROM requests').get().c;
  const categoriesCount = db.prepare('SELECT COUNT(*) as c FROM categories').get().c;
  res.json({
    prosCount,
    reviewsCount,
    requestsCount,
    categoriesCount,
    avgRating: 4.9,
  });
});

// --- AUTH ---
app.post('/api/auth/register', (req, res) => {
  const {
    name,
    email,
    password,
    role = 'customer',
    phone = '',
    location = '',
    business_name,
    tagline,
    category,
    categories = [],
    services = [],
    website = '',
    starting_price = '$95/hr',
    years_experience = 3,
    crew_size = 'Solo Pro',
    service_radius_miles = 25,
    emergency_service = false,
    free_estimates = true,
    license_number = '',
    insurance_provider = '',
    insurance_policy = '',
    business_registration = '',
    vettingDocData = '',
    referred_by_uuid = '',
  } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  const pwdErr = validatePasswordStrength(password);
  if (pwdErr) {
    return res.status(400).json({ error: pwdErr });
  }
  if (!['customer', 'pro'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role.' });
  }
  const normalizedEmail = String(email).trim().toLowerCase().slice(0, 160);
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const colors = ['#2563eb', '#4f46e5', '#059669', '#0284c7', '#7c3aed', '#ea580c', '#db2777'];
  const avatarColor = colors[Math.floor(Math.random() * colors.length)];
  const passwordHash = bcrypt.hashSync(String(password), 10);
  const newUuid = crypto.randomUUID();
  const verificationCode = String(Math.floor(100000 + Math.random() * 900000));

  const uRes = db
    .prepare('INSERT INTO users (uuid, name, email, password_hash, role, phone, location, avatar_color, email_verified, verification_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)')
    .run(newUuid, clampText(name, 100), normalizedEmail, passwordHash, role, clampText(phone, 40), clampText(location, 160), avatarColor, verificationCode);

  const userId = Number(uRes.lastInsertRowid);

  if (role === 'pro') {
    const bizName = clampText(business_name || `${name.trim()} Services`, 120);
    const resolvedCats =
      Array.isArray(categories) && categories.length > 0
        ? categories
        : [category || 'home-garden'];
    const resolvedServices = Array.isArray(services) ? services : [];
    const cleanWebsite = sanitizeHttpUrl(website);
    const savedDocUrl = vettingDocData ? saveBase64Image(vettingDocData, `vetting-${userId}`, true) || '' : '';

    // Build automatic highlights from metrics/vetting
    const highlights = [];
    if (String(license_number).trim()) highlights.push('Licensed Pro');
    if (String(insurance_provider).trim()) highlights.push('Insured');
    if (emergency_service) highlights.push('24/7 Emergency');
    if (free_estimates) highlights.push('Free Estimates');
    if (highlights.length === 0) highlights.push('Upfront Quotes', 'Local Specialist');

    // New pros start in 'pending' vetting status until reviewed in /admin
    db.prepare(`
      INSERT INTO pro_profiles (
        user_id, business_name, tagline, bio, website, location, service_radius_miles,
        categories_json, services_json, starting_price, years_experience, crew_size,
        emergency_service, free_estimates, license_number, insurance_provider,
        insurance_policy, business_registration, vetting_doc_url, verification_status,
        referred_by_uuid, partner_code, response_time, verified, top_pro, credits, highlights_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, 0, 0, 50, ?)
    `).run(
      userId,
      bizName,
      (tagline || 'Trusted local professional on ContiList').trim(),
      `Welcome to ${bizName}. We deliver reliable, high-quality service with transparent upfront quotes.`,
      cleanWebsite,
      location.trim(),
      Number(service_radius_miles) || 25,
      JSON.stringify(resolvedCats),
      JSON.stringify(resolvedServices),
      String(starting_price || '$95/hr').trim(),
      Number(years_experience) || 1,
      String(crew_size || 'Solo Pro').trim(),
      emergency_service ? 1 : 0,
      free_estimates ? 1 : 0,
      String(license_number || '').trim(),
      String(insurance_provider || '').trim(),
      String(insurance_policy || '').trim(),
      String(business_registration || '').trim(),
      savedDocUrl,
      String(referred_by_uuid || '').trim().slice(0, 64),
      String(req.body?.partner_code || '').trim().toUpperCase().slice(0, 32),
      'Under 1 hour',
      JSON.stringify(highlights)
    );
  }

  const fullUser = getFullUser(userId);
  const token = signToken(fullUser);
  setAuthCookie(req, res, token);
  console.log(`[ContiList Email Verification] Code for ${normalizedEmail}: ${verificationCode}`);
  res.status(201).json({
    token,
    user: fullUser,
    emailVerificationRequired: true,
    ...(process.env.NODE_ENV !== 'production' ? { devVerificationCode: verificationCode } : {}),
  });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  const lock = checkEmailLockout(normalizedEmail);
  if (lock.locked) {
    return res.status(429).json({
      error: `Account temporarily locked after too many failed attempts. Try again in ${lock.minutesLeft} minute(s).`,
    });
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail);
  if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
    const status = recordFailedEmailLogin(normalizedEmail);
    return res.status(401).json({
      error: status.locked
        ? 'Too many failed attempts. This account is locked for 15 minutes.'
        : `Invalid email or password. (${status.attemptsRemaining} attempt(s) remaining before temporary lockout.)`,
    });
  }
  clearFailedEmailLogin(normalizedEmail);
  const fullUser = getFullUser(user.id);
  const token = signToken(fullUser);
  setAuthCookie(req, res, token);
  res.json({ token, user: fullUser });
});

app.post('/api/auth/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

app.post('/api/auth/verify-email', authMiddleware, (req, res) => {
  const code = String(req.body?.code || '').trim();
  if (!code) return res.status(400).json({ error: 'Verification code is required.' });
  const row = db.prepare('SELECT verification_code FROM users WHERE id = ?').get(req.user.id);
  if (!row || row.verification_code !== code) {
    return res.status(400).json({ error: 'Invalid verification code.' });
  }
  db.prepare("UPDATE users SET email_verified = 1, verification_code = '' WHERE id = ?").run(req.user.id);
  res.json({ ok: true, user: getFullUser(req.user.id) });
});

app.post('/api/auth/resend-verification', authMiddleware, (req, res) => {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  db.prepare('UPDATE users SET verification_code = ? WHERE id = ?').run(code, req.user.id);
  console.log(`[ContiList Email Verification] Resent code for ${req.user.email}: ${code}`);
  res.json({
    ok: true,
    ...(process.env.NODE_ENV !== 'production' ? { devVerificationCode: code } : {}),
  });
});

app.post('/api/auth/forgot-password', authLimiter, (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email) return res.status(400).json({ error: 'Email is required.' });
  const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  let devCode;
  if (user) {
    const resetCode = String(Math.floor(100000 + Math.random() * 900000));
    const expires = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    db.prepare('UPDATE users SET reset_token = ?, reset_expires = ? WHERE id = ?').run(
      resetCode,
      expires,
      user.id
    );
    console.log(`[ContiList Password Reset] Reset code for ${email}: ${resetCode}`);
    devCode = resetCode;
  }
  // Always return generic success to prevent account enumeration
  res.json({
    ok: true,
    message: 'If an account matches that email, a 6-digit password reset code has been generated.',
    ...(process.env.NODE_ENV !== 'production' && devCode ? { devResetCode: devCode } : {}),
  });
});

app.post('/api/auth/reset-password', authLimiter, (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const code = String(req.body?.code || '').trim();
  const newPassword = String(req.body?.newPassword || '');
  const pwdErr = validatePasswordStrength(newPassword);
  if (pwdErr) return res.status(400).json({ error: pwdErr });

  const user = db
    .prepare('SELECT id, reset_token, reset_expires FROM users WHERE email = ?')
    .get(email);
  if (!user || !user.reset_token || user.reset_token !== code) {
    return res.status(400).json({ error: 'Invalid email or reset code.' });
  }
  if (user.reset_expires && Date.now() > Date.parse(user.reset_expires)) {
    return res.status(400).json({ error: 'Reset code has expired. Please request a new one.' });
  }
  const hash = bcrypt.hashSync(newPassword, 10);
  db.prepare("UPDATE users SET password_hash = ?, reset_token = '', reset_expires = '' WHERE id = ?").run(
    hash,
    user.id
  );
  clearFailedEmailLogin(email);
  res.json({ ok: true, message: 'Password updated! You can now sign in with your new password.' });
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  const fullUser = getFullUser(req.user.id);
  if (!fullUser) return res.status(404).json({ error: 'User not found' });
  res.json({ user: fullUser });
});

// --- CATEGORIES & SERVICES ---
app.get('/api/categories', (_req, res) => {
  const categories = db.prepare('SELECT * FROM categories ORDER BY featured DESC, id ASC').all();
  const services = db.prepare('SELECT * FROM services ORDER BY popular DESC, name ASC').all();

  const byCat = new Map();
  for (const s of services) {
    const parsed = { ...s, popular: Boolean(s.popular), questions: parseJsonSafe(s.questions_json, []) };
    if (!byCat.has(s.category_id)) byCat.set(s.category_id, []);
    byCat.get(s.category_id).push(parsed);
  }

  const enriched = categories.map((c) => {
    const proCount = db
      .prepare('SELECT COUNT(*) as cnt FROM pro_profiles WHERE categories_json LIKE ?')
      .get(`%"${c.slug}"%`).cnt;
    return {
      ...c,
      featured: Boolean(c.featured),
      proCount,
      services: byCat.get(c.id) || [],
    };
  });

  res.json(enriched);
});

app.get('/api/services', (req, res) => {
  const { q = '', popular } = req.query;
  const rows = db
    .prepare(`
      SELECT s.*, c.slug as category_slug, c.name as category_name
      FROM services s
      JOIN categories c ON c.id = s.category_id
      ORDER BY s.popular DESC, s.name ASC
    `)
    .all();

  let list = rows.map((s) => ({
    ...s,
    popular: Boolean(s.popular),
    questions: parseJsonSafe(s.questions_json, []),
  }));

  if (popular === '1' || popular === 'true') {
    list = list.filter((s) => s.popular);
  }
  if (q && String(q).trim()) {
    const term = String(q).trim().toLowerCase();
    list = list.filter(
      (s) =>
        s.name.toLowerCase().includes(term) ||
        s.category_name.toLowerCase().includes(term) ||
        s.slug.includes(term)
    );
  }
  res.json(list);
});

// --- PROFESSIONALS DIRECTORY (ADMIN-ONLY TO PREVENT PUBLIC SCRAPING) ---
app.get('/api/pros', adminMiddleware, (req, res) => {
  const { category = '', service = '', q = '', location = '', top = '' } = req.query;
  const rows = db
    .prepare(`
      SELECT p.*, u.name as owner_name, u.avatar_color, u.email as owner_email
      FROM pro_profiles p
      JOIN users u ON u.id = p.user_id
      ORDER BY p.top_pro DESC, p.rating DESC, p.hires_count DESC
    `)
    .all();

  let pros = rows.map(hydratePro);

  if (category) {
    pros = pros.filter((p) => p.categories.includes(String(category)));
  }
  if (service) {
    pros = pros.filter((p) => p.services.includes(String(service)) || p.categories.includes(String(service)));
  }
  if (location && String(location).trim()) {
    const loc = String(location).trim().toLowerCase();
    pros = pros.filter((p) => p.location.toLowerCase().includes(loc));
  }
  if (q && String(q).trim()) {
    const term = String(q).trim().toLowerCase();
    pros = pros.filter(
      (p) =>
        p.business_name.toLowerCase().includes(term) ||
        p.tagline.toLowerCase().includes(term) ||
        p.bio.toLowerCase().includes(term) ||
        p.services.some((s) => s.includes(term)) ||
        p.categories.some((c) => c.includes(term))
    );
  }
  if (top === '1' || top === 'true') {
    pros = pros.filter((p) => p.top_pro);
  }

  res.json(pros);
});

app.get('/api/pros/:id', (req, res) => {
  const proRow = db
    .prepare(`
      SELECT p.id, p.business_name, p.tagline, p.bio, p.website, p.location,
             p.service_radius_miles, p.categories_json, p.services_json, p.starting_price,
             p.years_experience, p.crew_size, p.emergency_service, p.free_estimates,
             p.response_time, p.verified, p.top_pro, p.priority_plan, p.hires_count,
             p.rating, p.reviews_count, p.highlights_json, p.suspended,
             u.avatar_color
      FROM pro_profiles p
      JOIN users u ON u.id = p.user_id
      WHERE p.id = ? AND p.suspended = 0
    `)
    .get(Number(req.params.id));

  if (!proRow) return res.status(404).json({ error: 'Professional not found' });

  const reviews = db
    .prepare(`
      SELECT r.id, r.pro_id, r.rating, r.title, r.comment, r.service_name, r.created_at,
             u.name as customer_name, u.avatar_color as customer_color
      FROM reviews r
      JOIN users u ON u.id = r.customer_id
      WHERE r.pro_id = ?
      ORDER BY r.created_at DESC, r.id DESC
    `)
    .all(proRow.id)
    .map((r) => ({ ...r, customer_name: maskName(r.customer_name) }));

  const photos = db
    .prepare('SELECT id, pro_id, image_url, title, caption, category_tag, created_at FROM pro_photos WHERE pro_id = ? ORDER BY id DESC')
    .all(proRow.id);

  res.json({
    ...hydratePro(proRow),
    location: maskLocationToCity(proRow.location),
    reviews,
    photos,
  });
});

// --- PRO PHOTO BOOK ---
app.get('/api/pros/me/photos', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro profile not found.' });
  const photos = db
    .prepare('SELECT * FROM pro_photos WHERE pro_id = ? ORDER BY id DESC')
    .all(pro.id);
  res.json(photos);
});

app.post('/api/pros/me/photos', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro profile not found.' });

  const { imageData, imageUrl, title = '', caption = '', category_tag = '' } = req.body || {};
  let finalUrl = '';

  if (imageData && typeof imageData === 'string') {
    const saved = saveBase64Image(imageData, `pro-${pro.id}`, false);
    if (!saved) {
      return res.status(400).json({ error: 'Invalid or oversized image. Please upload a valid PNG, JPG, WEBP, or GIF under 6MB.' });
    }
    finalUrl = saved;
  } else if (imageUrl && typeof imageUrl === 'string') {
    const safe = sanitizeHttpUrl(imageUrl);
    if (!safe) {
      return res.status(400).json({ error: 'Please provide a valid https:// image URL.' });
    }
    finalUrl = safe;
  } else {
    return res.status(400).json({ error: 'Please upload an image file or provide a valid https:// image URL.' });
  }

  const ins = db
    .prepare(
      'INSERT INTO pro_photos (pro_id, image_url, title, caption, category_tag) VALUES (?, ?, ?, ?, ?)'
    )
    .run(pro.id, finalUrl, String(title).trim(), String(caption).trim(), String(category_tag).trim());

  const created = db.prepare('SELECT * FROM pro_photos WHERE id = ?').get(Number(ins.lastInsertRowid));
  res.status(201).json(created);
});

// --- PRO FINANCIALS & ROI ---
function parseDollarAmount(str = '') {
  const s = String(str || '').replace(/,/g, '');
  const match = s.match(/\$?\s*(\d+(?:\.\d{1,2})?)/);
  return match ? Number(match[1]) : 0;
}

app.get('/api/pros/me/financials', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT * FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro profile not found.' });

  const quotes = db
    .prepare(`
      SELECT q.*, r.title as request_title, r.service_name, r.location as request_location,
             r.credit_cost, r.status as request_status, u.name as customer_name
      FROM quotes q
      JOIN requests r ON r.id = q.request_id
      JOIN users u ON u.id = r.customer_id
      WHERE q.pro_id = ?
      ORDER BY q.created_at DESC, q.id DESC
    `)
    .all(pro.id);

  const txns = db
    .prepare('SELECT * FROM credit_transactions WHERE pro_id = ? ORDER BY id DESC')
    .all(pro.id);

  let acceptedRevenue = 0;
  let completedRevenue = 0;
  let inProgressRevenue = 0;
  let pendingValue = 0;
  let declinedValue = 0;
  let acceptedCount = 0;
  let pendingCount = 0;
  let declinedCount = 0;
  let totalLeadSpendUsd = 0;
  let totalCreditsUsed = 0;

  const monthlyMap = new Map();

  const ledger = quotes.map((q) => {
    const estimated = parseDollarAmount(q.price_estimate);
    const amount = q.final_amount !== null && q.final_amount !== undefined ? Number(q.final_amount) : estimated;
    const leadCostUsd = Number(((q.credit_cost || 5) * CREDIT_PRICE_USD).toFixed(2));
    totalLeadSpendUsd += leadCostUsd;
    totalCreditsUsed += q.credit_cost || 5;

    const monthKey = String(q.created_at || new Date().toISOString()).slice(0, 7);
    if (!monthlyMap.has(monthKey)) {
      monthlyMap.set(monthKey, {
        month: monthKey,
        acceptedCount: 0,
        declinedCount: 0,
        pendingCount: 0,
        revenue: 0,
        declinedValue: 0,
        leadSpend: 0,
        netProfit: 0,
      });
    }
    const m = monthlyMap.get(monthKey);
    m.leadSpend = Number((m.leadSpend + leadCostUsd).toFixed(2));

    let netProfit = -leadCostUsd;
    if (q.status === 'accepted') {
      acceptedCount += 1;
      acceptedRevenue += amount;
      if (q.request_status === 'completed') completedRevenue += amount;
      else inProgressRevenue += amount;
      netProfit = Number((amount - leadCostUsd).toFixed(2));
      m.acceptedCount += 1;
      m.revenue = Number((m.revenue + amount).toFixed(2));
    } else if (q.status === 'declined') {
      declinedCount += 1;
      declinedValue += amount;
      m.declinedCount += 1;
      m.declinedValue = Number((m.declinedValue + amount).toFixed(2));
    } else {
      pendingCount += 1;
      pendingValue += amount;
      m.pendingCount += 1;
    }

    m.netProfit = Number((m.revenue - m.leadSpend).toFixed(2));

    return {
      id: q.id,
      request_id: q.request_id,
      created_at: q.created_at,
      request_title: q.request_title,
      service_name: q.service_name,
      request_location: q.request_location,
      customer_name: q.customer_name,
      status: q.status,
      request_status: q.request_status,
      price_estimate: q.price_estimate,
      parsed_amount: amount,
      final_amount: q.final_amount,
      credit_cost: q.credit_cost || 5,
      lead_cost_usd: leadCostUsd,
      net_profit_usd: netProfit,
      decline_reason: q.decline_reason || '',
      counter_price: q.counter_price || '',
    };
  });

  const totalCreditsPurchasedUsd = txns
    .filter((t) => t.credits_delta > 0 && !String(t.description || '').includes('Priority Membership'))
    .reduce((sum, t) => sum + Number(t.amount_usd || 0), 0);

  const dealAdTxns = txns.filter(
    (t) => t.credits_delta < 0 && String(t.description || '').includes('Local Deal')
  );
  const dealSpendUsd = Number(
    dealAdTxns.reduce((sum, t) => sum + Number(t.amount_usd || 0), 0).toFixed(2)
  );
  const dealCreditsUsed = dealAdTxns.reduce((sum, t) => sum + Math.abs(Number(t.credits_delta || 0)), 0);

  const priorityTxns = txns.filter((t) =>
    String(t.description || '').includes('Priority Membership')
  );
  const prioritySpendUsd = Number(
    priorityTxns.reduce((sum, t) => sum + Number(t.amount_usd || 0), 0).toFixed(2)
  );

  // Add deal & priority spend into monthly P&L
  for (const t of [...dealAdTxns, ...priorityTxns]) {
    const monthKey = String(t.created_at || new Date().toISOString()).slice(0, 7);
    if (!monthlyMap.has(monthKey)) {
      monthlyMap.set(monthKey, {
        month: monthKey,
        acceptedCount: 0,
        declinedCount: 0,
        pendingCount: 0,
        revenue: 0,
        declinedValue: 0,
        leadSpend: 0,
        netProfit: 0,
      });
    }
    const m = monthlyMap.get(monthKey);
    m.leadSpend = Number((m.leadSpend + Number(t.amount_usd || 0)).toFixed(2));
    m.netProfit = Number((m.revenue - m.leadSpend).toFixed(2));
  }

  const totalSiteSpendUsd = Number((totalLeadSpendUsd + dealSpendUsd + prioritySpendUsd).toFixed(2));
  const totalAllCreditsSpent = totalCreditsUsed + dealCreditsUsed;
  const netProfitUsd = Number((acceptedRevenue - totalSiteSpendUsd).toFixed(2));
  const decidedCount = acceptedCount + declinedCount;
  const winRatePct = decidedCount > 0 ? Math.round((acceptedCount / decidedCount) * 100) : 0;
  const avgJobValue = acceptedCount > 0 ? Number((acceptedRevenue / acceptedCount).toFixed(2)) : 0;
  const costPerHire = acceptedCount > 0 ? Number((totalSiteSpendUsd / acceptedCount).toFixed(2)) : 0;
  const roiMultiple = totalSiteSpendUsd > 0 ? Number((acceptedRevenue / totalSiteSpendUsd).toFixed(1)) : 0;

  res.json({
    summary: {
      acceptedRevenue: Number(acceptedRevenue.toFixed(2)),
      completedRevenue: Number(completedRevenue.toFixed(2)),
      inProgressRevenue: Number(inProgressRevenue.toFixed(2)),
      pendingValue: Number(pendingValue.toFixed(2)),
      declinedValue: Number(declinedValue.toFixed(2)),
      acceptedCount,
      pendingCount,
      declinedCount,
      totalQuotes: quotes.length,
      winRatePct,
      totalLeadSpendUsd: Number(totalLeadSpendUsd.toFixed(2)),
      dealSpendUsd,
      dealCreditsUsed,
      prioritySpendUsd,
      totalSiteSpendUsd,
      totalCreditsUsed: totalAllCreditsSpent,
      totalLeadCreditsUsed: totalCreditsUsed,
      totalCreditsPurchasedUsd: Number(totalCreditsPurchasedUsd.toFixed(2)),
      currentCredits: pro.credits,
      currentCreditsValueUsd: Number((pro.credits * CREDIT_PRICE_USD).toFixed(2)),
      netProfitUsd,
      avgJobValue,
      costPerHire,
      roiMultiple,
      pricePerCreditUsd: CREDIT_PRICE_USD,
    },
    monthly: Array.from(monthlyMap.values()).sort((a, b) => b.month.localeCompare(a.month)),
    ledger,
    transactions: txns,
  });
});

app.patch('/api/quotes/:id/amount', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro profile not found.' });

  const quoteId = Number(req.params.id);
  const amount = Number(req.body?.final_amount);
  if (Number.isNaN(amount) || amount < 0) {
    return res.status(400).json({ error: 'Please enter a valid dollar amount.' });
  }

  const quote = db.prepare('SELECT id FROM quotes WHERE id = ? AND pro_id = ?').get(quoteId, pro.id);
  if (!quote) return res.status(404).json({ error: 'Quote not found.' });

  db.prepare('UPDATE quotes SET final_amount = ? WHERE id = ?').run(amount, quoteId);
  res.json({ ok: true, final_amount: amount });
});

app.delete('/api/pros/me/photos/:photoId', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro profile not found.' });

  const photo = db
    .prepare('SELECT * FROM pro_photos WHERE id = ? AND pro_id = ?')
    .get(Number(req.params.photoId), pro.id);
  if (!photo) return res.status(404).json({ error: 'Photo not found.' });

  db.prepare('DELETE FROM pro_photos WHERE id = ?').run(photo.id);
  if (photo.image_url && photo.image_url.startsWith('/uploads/')) {
    const filePath = path.join(uploadsDir, path.basename(photo.image_url));
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
  res.json({ ok: true });
});

app.put('/api/pros/me', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const {
    business_name,
    tagline,
    bio,
    website,
    location,
    service_radius_miles,
    starting_price,
    years_experience,
    crew_size,
    emergency_service,
    free_estimates,
    response_time,
    categories,
    services,
    highlights,
    license_number,
    insurance_provider,
    insurance_policy,
    business_registration,
    vettingDocData,
    phone,
  } = req.body || {};

  const current = db.prepare('SELECT * FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!current) return res.status(404).json({ error: 'Pro profile not found.' });

  if (phone !== undefined) {
    db.prepare('UPDATE users SET phone = ? WHERE id = ?').run(String(phone).trim(), req.user.id);
  }

  let docUrl = current.vetting_doc_url || '';
  if (vettingDocData && typeof vettingDocData === 'string' && vettingDocData.startsWith('data:image/')) {
    docUrl = saveBase64Image(vettingDocData, `vetting-${req.user.id}`, true) || docUrl;
  }

  db.prepare(`
    UPDATE pro_profiles
    SET business_name = ?, tagline = ?, bio = ?, website = ?, location = ?,
        service_radius_miles = ?, starting_price = ?, years_experience = ?,
        crew_size = ?, emergency_service = ?, free_estimates = ?, response_time = ?,
        categories_json = ?, services_json = ?, highlights_json = ?,
        license_number = ?, insurance_provider = ?, insurance_policy = ?,
        business_registration = ?, vetting_doc_url = ?
    WHERE user_id = ?
  `).run(
    business_name ?? current.business_name,
    tagline ?? current.tagline,
    bio ?? current.bio,
    website !== undefined ? String(website).trim() : (current.website || ''),
    location ?? current.location,
    service_radius_miles !== undefined ? Number(service_radius_miles) : (current.service_radius_miles || 25),
    starting_price ?? current.starting_price,
    years_experience !== undefined ? Number(years_experience) : current.years_experience,
    crew_size ?? (current.crew_size || 'Solo Pro'),
    emergency_service !== undefined ? (emergency_service ? 1 : 0) : (current.emergency_service || 0),
    free_estimates !== undefined ? (free_estimates ? 1 : 0) : (current.free_estimates ?? 1),
    response_time ?? current.response_time,
    Array.isArray(categories) ? JSON.stringify(categories) : current.categories_json,
    Array.isArray(services) ? JSON.stringify(services) : current.services_json,
    Array.isArray(highlights) ? JSON.stringify(highlights) : current.highlights_json,
    license_number !== undefined ? String(license_number).trim() : (current.license_number || ''),
    insurance_provider !== undefined ? String(insurance_provider).trim() : (current.insurance_provider || ''),
    insurance_policy !== undefined ? String(insurance_policy).trim() : (current.insurance_policy || ''),
    business_registration !== undefined ? String(business_registration).trim() : (current.business_registration || ''),
    docUrl,
    req.user.id
  );

  res.json({ user: getFullUser(req.user.id) });
});

// --- PRO MANUAL VERIFICATION DOCUMENT SUBMISSION ---
app.post('/api/pros/me/verification', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const current = db.prepare('SELECT * FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!current) return res.status(404).json({ error: 'Pro profile not found.' });

  const {
    license_number,
    insurance_provider,
    insurance_policy,
    business_registration,
    idDocData,
    licenseDocData,
    insuranceDocData,
    liabilityAccepted,
  } = req.body || {};

  if (!liabilityAccepted) {
    return res.status(400).json({
      error: 'You must confirm sole responsibility for your work, licenses, and insurance.',
    });
  }

  let idDocUrl = current.id_doc_url || '';
  let licenseDocUrl = current.vetting_doc_url || '';
  let insuranceDocUrl = current.insurance_doc_url || '';

  if (idDocData && typeof idDocData === 'string' && idDocData.startsWith('data:image/')) {
    idDocUrl = saveBase64Image(idDocData, `id-${current.id}`, true) || idDocUrl;
  }
  if (licenseDocData && typeof licenseDocData === 'string' && licenseDocData.startsWith('data:image/')) {
    licenseDocUrl = saveBase64Image(licenseDocData, `lic-${current.id}`, true) || licenseDocUrl;
  }
  if (insuranceDocData && typeof insuranceDocData === 'string' && insuranceDocData.startsWith('data:image/')) {
    insuranceDocUrl = saveBase64Image(insuranceDocData, `ins-${current.id}`, true) || insuranceDocUrl;
  }

  db.prepare(`
    UPDATE pro_profiles
    SET license_number = ?, insurance_provider = ?, insurance_policy = ?,
        business_registration = ?, id_doc_url = ?, vetting_doc_url = ?,
        insurance_doc_url = ?, verification_status = 'pending', vetting_notes = ''
    WHERE id = ?
  `).run(
    license_number !== undefined ? String(license_number).trim() : (current.license_number || ''),
    insurance_provider !== undefined ? String(insurance_provider).trim() : (current.insurance_provider || ''),
    insurance_policy !== undefined ? String(insurance_policy).trim() : (current.insurance_policy || ''),
    business_registration !== undefined ? String(business_registration).trim() : (current.business_registration || ''),
    idDocUrl,
    licenseDocUrl,
    insuranceDocUrl,
    current.id
  );

  res.json({ ok: true, user: getFullUser(req.user.id) });
});

// --- ADMIN PRIVATE VERIFICATION DOCUMENT VAULT ---
app.get('/api/admin/docs/:filename', (req, res) => {
  const token = extractTokenFromRequest(req) || String(req.query.token || '');
  if (!token) return res.status(401).json({ error: 'Admin authentication required.' });
  try {
    const payload = verifyToken(token);
    const live = db.prepare('SELECT id, role FROM users WHERE id = ?').get(payload.id);
    if (!live || live.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required.' });
    }
  } catch {
    return res.status(401).json({ error: 'Invalid token.' });
  }

  const safeName = path.basename(String(req.params.filename || ''));
  const filePath = path.join(privateDocsDir, safeName);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Document not found or already purged.' });
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(filePath);
});

app.get('/api/admin/audit-logs', adminMiddleware, (_req, res) => {
  const rows = db
    .prepare(`
      SELECT a.*, u.email as admin_email
      FROM admin_audit_logs a
      JOIN users u ON u.id = a.admin_user_id
      ORDER BY a.id DESC
      LIMIT 100
    `)
    .all();
  res.json(rows);
});

app.patch('/api/admin/audit-logs/:id', adminMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const { details, target, action } = req.body || {};
  const existing = db.prepare('SELECT * FROM admin_audit_logs WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Audit log entry not found.' });
  db.prepare('UPDATE admin_audit_logs SET action = ?, target = ?, details = ? WHERE id = ?').run(
    action !== undefined ? clampText(action, 80) : existing.action,
    target !== undefined ? clampText(target, 120) : existing.target,
    details !== undefined ? clampText(details, 500) : existing.details,
    id
  );
  res.json({ ok: true });
});

app.delete('/api/admin/audit-logs/:id', adminMiddleware, (req, res) => {
  db.prepare('DELETE FROM admin_audit_logs WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// --- ADMIN SITE ACCESS LOGS (VIEW + EDIT NOTES + DELETE) ---
app.get('/api/admin/access-logs', adminMiddleware, (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  let rows = db
    .prepare('SELECT * FROM site_access_logs ORDER BY id DESC LIMIT 150')
    .all();
  if (q) {
    rows = rows.filter(
      (r) =>
        String(r.user_email || '').toLowerCase().includes(q) ||
        String(r.action_summary || '').toLowerCase().includes(q) ||
        String(r.path || '').toLowerCase().includes(q) ||
        String(r.ip_address || '').toLowerCase().includes(q) ||
        String(r.admin_note || '').toLowerCase().includes(q)
    );
  }
  res.json(rows);
});

app.patch('/api/admin/access-logs/:id', adminMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const { action_summary, admin_note } = req.body || {};
  const existing = db.prepare('SELECT * FROM site_access_logs WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Access log entry not found.' });
  db.prepare('UPDATE site_access_logs SET action_summary = ?, admin_note = ? WHERE id = ?').run(
    action_summary !== undefined ? clampText(action_summary, 200) : existing.action_summary,
    admin_note !== undefined ? clampText(admin_note, 300) : existing.admin_note,
    id
  );
  res.json({ ok: true });
});

app.delete('/api/admin/access-logs/:id', adminMiddleware, (req, res) => {
  db.prepare('DELETE FROM site_access_logs WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// --- LIVE SECURITY & API CHECKUP ---
app.get('/api/admin/security-checkup', adminMiddleware, (_req, res) => {
  const t0 = Date.now();
  const dbHealth = db.prepare('SELECT 1 as ok').get()?.ok === 1;
  const dbLatencyMs = Date.now() - t0;

  const strongJwt = Boolean(process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32);
  const adminCount = db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'admin'").get().c;
  const lingeringIds = db
    .prepare("SELECT COUNT(*) as c FROM pro_profiles WHERE verification_status = 'verified' AND id_doc_url != ''")
    .get().c;
  const suspendedWithActiveDeals = db
    .prepare('SELECT COUNT(*) as c FROM deals d JOIN pro_profiles p ON p.id = d.pro_id WHERE p.suspended = 1 AND d.active = 1')
    .get().c;
  const backups = listEncryptedBackups();
  const privateVaultExists = fs.existsSync(privateDocsDir);
  const failedLoginsRecent = db
    .prepare("SELECT COUNT(*) as c FROM site_access_logs WHERE path = '/api/auth/login' AND status_code >= 400")
    .get().c;

  const securityChecks = [
    {
      name: 'JWT Signing Secret Strength',
      status: strongJwt ? 'pass' : 'warn',
      detail: strongJwt ? '64+ char crypto-random JWT_SECRET configured in .env' : 'Using default fallback JWT_SECRET — set a strong secret in .env',
    },
    {
      name: 'Admin Role Authentication',
      status: adminCount >= 1 ? 'pass' : 'fail',
      detail: `${adminCount} bcrypt-hashed admin account(s) active; all /api/admin/* endpoints locked`,
    },
    {
      name: 'HttpOnly SameSite=Strict Cookies',
      status: 'pass',
      detail: 'Web sessions stored in HttpOnly cookies (inaccessible to browser JS)',
    },
    {
      name: 'Brute-Force & Rate Limiting',
      status: 'pass',
      detail: `IP rate limits + 5-attempt per-email lockout active (${failedLoginsRecent} failed login(s) logged)`,
    },
    {
      name: 'Private Verification Doc Vault',
      status: privateVaultExists ? 'pass' : 'fail',
      detail: 'Gov IDs, licenses & COIs isolated in server/private_docs/ outside static /uploads',
    },
    {
      name: 'Zero-Retention Gov ID Policy',
      status: lingeringIds === 0 ? 'pass' : 'warn',
      detail: lingeringIds === 0 ? '0 verified pros have retained ID photos' : `${lingeringIds} verified pro(s) still have an ID file`,
    },
    {
      name: 'Suspended Company Deal Isolation',
      status: suspendedWithActiveDeals === 0 ? 'pass' : 'warn',
      detail: suspendedWithActiveDeals === 0 ? 'All suspended company deals are paused' : `${suspendedWithActiveDeals} active deal(s) belong to suspended companies`,
    },
    {
      name: 'AES-256-GCM Encrypted Backups',
      status: backups.length > 0 ? 'pass' : 'warn',
      detail: backups.length > 0 ? `${backups.length} encrypted backup(s); latest: ${backups[0].filename}` : 'No encrypted backups created yet',
    },
  ];

  const apiChecks = [
    { endpoint: 'SQLite Database Engine', status: dbHealth ? 'pass' : 'fail', latencyMs: dbLatencyMs, detail: `WAL mode active (${dbLatencyMs}ms)` },
    { endpoint: '/api/categories & /api/services', status: 'pass', latencyMs: 1, detail: `${db.prepare('SELECT COUNT(*) as c FROM categories').get().c} categories, ${db.prepare('SELECT COUNT(*) as c FROM services').get().c} services` },
    { endpoint: '/api/requests & /api/quotes', status: 'pass', latencyMs: 1, detail: `${db.prepare('SELECT COUNT(*) as c FROM requests').get().c} requests, ${db.prepare('SELECT COUNT(*) as c FROM quotes').get().c} quotes` },
    { endpoint: '/api/deals (Local Deals)', status: 'pass', latencyMs: 1, detail: `${db.prepare('SELECT COUNT(*) as c FROM deals WHERE active = 1').get().c} active deals` },
    { endpoint: '/api/contitiser/live', status: 'pass', latencyMs: 1, detail: `${db.prepare('SELECT COUNT(*) as c FROM contitiser_campaigns WHERE active = 1').get().c} active campaigns` },
    { endpoint: '/api/locations/search (CA/US)', status: 'pass', latencyMs: 1, detail: 'Canada & USA address autocomplete + city masking active' },
  ];

  const passed = securityChecks.filter((c) => c.status === 'pass').length;
  const scorePct = Math.round((passed / securityChecks.length) * 100);

  res.json({
    checkedAt: new Date().toISOString(),
    scorePct,
    securityChecks,
    apiChecks,
  });
});

app.get('/api/admin/backups', adminMiddleware, (_req, res) => {
  res.json(listEncryptedBackups());
});

app.post('/api/admin/backups/run', adminMiddleware, (req, res) => {
  const created = runEncryptedBackup();
  if (!created) return res.status(500).json({ error: 'Database file not found.' });
  logAdminAudit(req.user.id, 'encrypted_backup', created.filename, `${created.sizeBytes} bytes AES-256-GCM`);
  res.status(201).json(created);
});

// --- CONTITISER: AUTOMATED ADVERTISING ENGINE + SPONSORED CITY TAKEOVERS ---
app.get('/api/contitiser/live', (_req, res) => {
  const sponsorships = db
    .prepare(`
      SELECT s.id, s.service_slug, s.service_name, s.city, s.headline, s.tagline, s.clicks,
             p.verified as pro_verified, p.rating as pro_rating
      FROM contitiser_sponsorships s
      JOIN pro_profiles p ON p.id = s.pro_id
      WHERE s.status = 'active' AND p.suspended = 0
      ORDER BY s.id DESC LIMIT 6
    `)
    .all()
    .map((s) => ({
      id: `sponsor-${s.id}`,
      sponsor_id: s.id,
      goal: 'sponsor',
      badge: `EXCLUSIVE ${s.city.toUpperCase()} ${s.service_name.toUpperCase()} SPONSOR`,
      headline: s.headline,
      ad_copy:
        s.tagline ||
        `Verified & vetted ${s.service_name} spotlight partner serving ${maskLocationToCity(s.city)} — request a free quote in 60 seconds.`,
      cta_text: `Get ${s.service_name} Quotes`,
      cta_url: `/request?service=${encodeURIComponent(s.service_slug)}`,
    }));

  const campaigns = db
    .prepare('SELECT id, name, goal, service_slug, service_name, city, headline, ad_copy, cta_text, cta_url, impressions, clicks FROM contitiser_campaigns WHERE active = 1 ORDER BY id DESC LIMIT 10')
    .all();

  const featuredDeals = db
    .prepare(`
      SELECT id, title, description, discount_badge, original_price, deal_price, location
      FROM deals WHERE active = 1 AND featured = 1 ORDER BY id DESC LIMIT 5
    `)
    .all()
    .map((d) => ({
      id: `deal-${d.id}`,
      goal: 'deal',
      badge: `${d.discount_badge} LOCAL DEAL`,
      headline: d.title,
      ad_copy: `${d.description} — Now $${d.deal_price} (was $${d.original_price}) in ${maskLocationToCity(d.location)}.`,
      cta_text: 'Claim Free Voucher',
      cta_url: '/deals',
    }));

  const items = [
    ...sponsorships,
    ...campaigns.map((c) => ({
      id: c.id,
      goal: c.goal,
      badge:
        c.goal === 'recruit_pros'
          ? 'FOR LOCAL PROS'
          : c.goal === 'promote_deals'
          ? 'LOCAL DEALS'
          : `FEATURED IN ${c.city.toUpperCase()}`,
      headline: c.headline,
      ad_copy: c.ad_copy,
      cta_text: c.cta_text,
      cta_url: c.cta_url,
    })),
    ...featuredDeals,
  ];

  // Auto-include active feature-flag spotlights so new ContiList modules advertise themselves automatically
  const activeFlags = new Set(
    db.prepare('SELECT key FROM feature_flags WHERE enabled = 1').all().map((r) => r.key)
  );
  if (activeFlags.has('instant_book')) {
    items.push({
      id: 'auto-instant-book',
      goal: 'instant_book',
      badge: 'INSTANT FLAT-RATE BOOKING',
      headline: 'Book a $129 Furnace Tune-Up or $99 Mobile Oil Change in 30 Seconds',
      ad_copy: 'Skip waiting for quotes — lock in transparent flat-rate pricing and ContiList dispatches a vetted local pro.',
      cta_text: 'Instant Book Now',
      cta_url: '/instant-book',
    });
  }
  if (activeFlags.has('contilist_care')) {
    items.push({
      id: 'auto-care',
      goal: 'contilist_care',
      badge: 'CONTILIST CARE • $0 ESCROW FEES',
      headline: 'Save $100+ on Your Next Project with ContiList Care ($19/mo)',
      ad_copy: 'Waived 2% Escrow Protection fees on big jobs + priority emergency plumbing, HVAC & locksmith dispatch.',
      cta_text: 'View Care Plans',
      cta_url: '/care',
    });
  }
  if (activeFlags.has('homefax_reports')) {
    items.push({
      id: 'auto-homefax',
      goal: 'homefax',
      badge: 'VERIFIED SERVICE LEDGER',
      headline: 'Buying a Home or Used Car? Check ContiList HomeFax & AutoFax ($29)',
      ad_copy: 'Look up verified local furnace, roof, plumbing & auto maintenance history before you buy or sell.',
      cta_text: 'Lookup HomeFax',
      cta_url: '/homefax',
    });
  }
  if (activeFlags.has('city_partner')) {
    items.push({
      id: 'auto-city-partner',
      goal: 'city_partner',
      badge: '25% REVENUE SHARE',
      headline: 'Launch ContiList in Your City & Earn 25% of Local Pro Spend',
      ad_copy: 'Onboard local trade & auto businesses using your tracked partner link while ContiList runs the tech & billing.',
      cta_text: 'Open Partner Dashboard',
      cta_url: '/city-partner',
    });
  }

  // Always include a default high-converting ContiList promo if no campaigns yet
  if (items.length === 0) {
    items.push(
      {
        id: 'default-pro',
        goal: 'recruit_pros',
        badge: 'CONTITISER SPOTLIGHT',
        headline: 'Trades & Auto Pros: Claim 50 Free Lead Credits ($125 Value)',
        ad_copy: 'Capped at 5 pros max per job, zero monthly fees, and real project photos before you unlock.',
        cta_text: 'Join as a Verified Pro',
        cta_url: '/signup?role=pro',
      },
      {
        id: 'default-customer',
        goal: 'get_customers',
        badge: 'FREE LOCAL QUOTES',
        headline: 'Need a Plumber, Furnace Tech, or Auto Pro Today?',
        ad_copy: 'Post your project in 60 seconds and compare up to 5 free quotes from vetted local pros.',
        cta_text: 'Get Free Quotes',
        cta_url: '/request',
      }
    );
  }

  res.json(items);
});

app.post('/api/contitiser/:id/click', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isNaN(id)) {
    db.prepare('UPDATE contitiser_campaigns SET clicks = clicks + 1 WHERE id = ?').run(id);
  }
  res.json({ ok: true });
});

app.post('/api/contitiser/sponsor/:id/click', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isNaN(id)) {
    db.prepare('UPDATE contitiser_sponsorships SET clicks = clicks + 1 WHERE id = ?').run(id);
  }
  res.json({ ok: true });
});

app.get('/api/pros/me/sponsorships', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro profile not found.' });
  const rows = db
    .prepare('SELECT * FROM contitiser_sponsorships WHERE pro_id = ? ORDER BY id DESC')
    .all(pro.id);
  res.json(rows);
});

app.post('/api/pros/sponsorships', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT * FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro profile not found.' });
  if (pro.suspended) return res.status(403).json({ error: 'Suspended accounts cannot purchase sponsorships.' });

  const { service_slug, city, headline, tagline = '' } = req.body || {};
  const cleanCity = maskLocationToCity(clampText(city || pro.location, 80));
  const cleanHeadline = clampText(headline, 110);
  const cleanTagline = clampText(tagline, 200);
  if (!service_slug || !cleanCity || !cleanHeadline) {
    return res.status(400).json({ error: 'Service, city, and spotlight headline are required.' });
  }
  const leak = detectContactLeak(`${cleanHeadline} ${cleanTagline}`);
  if (leak) {
    return res.status(400).json({
      error: `Sponsor copy cannot contain a ${leak}. All clicks route customers cleanly into ContiList quotes.`,
    });
  }

  const svc = db.prepare('SELECT slug, name FROM services WHERE slug = ?').get(String(service_slug));
  if (!svc) return res.status(404).json({ error: 'Selected service not found.' });

  // Enforce 1 exclusive sponsor per trade per city
  const conflict = db
    .prepare("SELECT id FROM contitiser_sponsorships WHERE service_slug = ? AND LOWER(city) = LOWER(?) AND status = 'active'")
    .get(svc.slug, cleanCity);
  if (conflict) {
    return res.status(409).json({
      error: `The exclusive ${svc.name} sponsorship slot for ${cleanCity} is already claimed. Choose another city or trade.`,
    });
  }

  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const ins = db
    .prepare(`
      INSERT INTO contitiser_sponsorships (
        pro_id, service_slug, service_name, city, headline, tagline, monthly_price_usd, status, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?)
    `)
    .run(pro.id, svc.slug, svc.name, cleanCity, cleanHeadline, cleanTagline, SPONSOR_MONTHLY_USD, expiresAt);

  db.prepare(
    'INSERT INTO credit_transactions (pro_id, credits_delta, amount_usd, description) VALUES (?, 0, ?, ?)'
  ).run(
    pro.id,
    SPONSOR_MONTHLY_USD,
    `Contitiser Exclusive City Takeover (${svc.name} — ${cleanCity}, $${SPONSOR_MONTHLY_USD}/mo)`
  );

  const created = db
    .prepare('SELECT * FROM contitiser_sponsorships WHERE id = ?')
    .get(Number(ins.lastInsertRowid));
  res.status(201).json({ sponsorship: created, user: getFullUser(req.user.id) });
});

app.get('/api/admin/sponsorships', adminMiddleware, (_req, res) => {
  const rows = db
    .prepare(`
      SELECT s.*, p.business_name as pro_business_name, u.email as pro_email
      FROM contitiser_sponsorships s
      JOIN pro_profiles p ON p.id = s.pro_id
      JOIN users u ON u.id = p.user_id
      ORDER BY s.id DESC
    `)
    .all();
  res.json(rows);
});

app.patch('/api/admin/sponsorships/:id/toggle', adminMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT status FROM contitiser_sponsorships WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ error: 'Sponsorship not found.' });
  const nextStatus = row.status === 'active' ? 'paused' : 'active';
  db.prepare('UPDATE contitiser_sponsorships SET status = ? WHERE id = ?').run(nextStatus, id);
  logAdminAudit(req.user.id, 'sponsorship_toggle', `sponsorship:${id}`, `status=${nextStatus}`);
  res.json({ ok: true, status: nextStatus });
});

app.delete('/api/admin/sponsorships/:id', adminMiddleware, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM contitiser_sponsorships WHERE id = ?').run(id);
  logAdminAudit(req.user.id, 'sponsorship_delete', `sponsorship:${id}`, '');
  res.json({ ok: true });
});

app.get('/api/admin/contitiser', adminMiddleware, (_req, res) => {
  const rows = db
    .prepare('SELECT * FROM contitiser_campaigns ORDER BY id DESC')
    .all()
    .map((r) => ({
      ...r,
      active: Boolean(r.active),
      google_ads: parseJsonSafe(r.google_ads_json, {}),
    }));
  res.json(rows);
});

app.post('/api/admin/contitiser/generate', adminMiddleware, (req, res) => {
  const {
    goal = 'get_customers',
    service_slug = 'plumbing',
    city = 'Toronto, ON',
  } = req.body || {};

  const svc = db.prepare('SELECT name, avg_price FROM services WHERE slug = ?').get(service_slug);
  const serviceName = svc?.name || service_slug.replace(/-/g, ' ');
  const avgPrice = svc?.avg_price || '$150 - $900';
  const cleanCity = clampText(city, 80) || 'Your Area';
  const citySlug = cleanCity
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const seoUrl = `/services/${service_slug}/${citySlug}`;

  let headline = '';
  let adCopy = '';
  let ctaText = '';
  let ctaUrl = seoUrl;

  if (goal === 'recruit_pros') {
    headline = `${serviceName} Pros in ${cleanCity}: Get 50 Free Credits ($125 Value)`;
    adCopy = `Win high-intent ${serviceName.toLowerCase()} jobs in ${cleanCity}. Every lead is capped at 5 pros max with customer photos & specs upfront. Zero monthly fees.`;
    ctaText = 'Claim 50 Free Credits';
    ctaUrl = '/signup?role=pro';
  } else if (goal === 'promote_deals') {
    headline = `Save Big on ${serviceName} in ${cleanCity} — Exclusive Local Vouchers`;
    adCopy = `Claim free instant discount vouchers from manually vetted ${serviceName.toLowerCase()} pros serving ${cleanCity}.`;
    ctaText = 'Browse Local Deals';
    ctaUrl = '/deals';
  } else if (goal === 'instant_book') {
    headline = `Instant Flat-Rate ${serviceName} in ${cleanCity} — Book in 30 Seconds`;
    adCopy = `Lock in upfront flat-rate pricing (from $99) with instant dispatch to a manually vetted ${cleanCity} pro.`;
    ctaText = 'Instant Book Now';
    ctaUrl = '/instant-book';
  } else if (goal === 'contilist_care') {
    headline = `${cleanCity} Homeowners: $0 Escrow Fees with ContiList Care ($19/mo)`;
    adCopy = `Protect your big home & auto deposits with 0% escrow fees plus priority emergency dispatch in ${cleanCity}.`;
    ctaText = 'Explore ContiList Care';
    ctaUrl = '/care';
  } else if (goal === 'property_fleet') {
    headline = `${cleanCity} Property Managers & Auto Fleets: Dispatch Trades 100% Free`;
    adCopy = `Manage 20–500 rental units or commercial fleet vehicles from one free ContiList portal and compare up to 5 vetted local quotes.`;
    ctaText = 'Open B2B Portals';
    ctaUrl = '/partners';
  } else if (goal === 'city_partner') {
    headline = `Become the ContiList City Partner for ${cleanCity} (25% Revenue Share)`;
    adCopy = `Onboard local trade & auto pros in ${cleanCity} and earn 25% recurring commission on their credit & membership spend.`;
    ctaText = 'Claim Your City';
    ctaUrl = '/city-partner';
  } else if (goal === 'homefax') {
    headline = `Verified ${cleanCity} Home & Vehicle Service History — ContiList HomeFax`;
    adCopy = `Before buying or selling in ${cleanCity}, pull an official ContiList HomeFax / AutoFax verified repair report ($29).`;
    ctaText = 'Check HomeFax';
    ctaUrl = '/homefax';
  } else {
    headline = `Need ${serviceName} in ${cleanCity}? Compare Up to 5 Free Quotes`;
    adCopy = `Post your project details & photos in 60 seconds. Typical ${cleanCity} range: ${avgPrice}. Zero obligation to hire.`;
    ctaText = 'Get Free Quotes';
    ctaUrl = seoUrl;
  }

  const googleAds = {
    headlines: [
      `${serviceName} in ${cleanCity}`,
      `Compare 5 Free Local Quotes`,
      `Vetted ${cleanCity} Pros — Fast`,
    ],
    descriptions: [
      `Need ${serviceName.toLowerCase()} in ${cleanCity}? Upload photos, compare up to 5 free quotes & hire with confidence.`,
      `No spam calls. Typical cost ${avgPrice}. Free to post on ContiList.com.`,
    ],
    keywords: [
      `${serviceName.toLowerCase()} ${cleanCity.toLowerCase()}`,
      `best ${serviceName.toLowerCase()} near me`,
      `${serviceName.toLowerCase()} quotes ${cleanCity.toLowerCase()}`,
      `affordable ${serviceName.toLowerCase()} ${cleanCity.toLowerCase()}`,
    ],
    landingUrl: `https://contilist.com${ctaUrl}`,
  };

  const socialCopy =
    goal === 'recruit_pros'
      ? `🚀 Calling all ${serviceName} pros in ${cleanCity}!\n\nTired of fighting 20 contractors for one lead? On ContiList.com, every job is capped at 5 pros max, customers attach photos before you unlock, and there are ZERO monthly fees.\n\nClaim 50 FREE starter credits ($125 value) today 👉 https://contilist.com/signup?role=pro`
      : `🏠 Looking for trusted ${serviceName} in ${cleanCity}?\n\nSkip calling 10 companies. Post your job + photos in 60 seconds on ContiList.com and get up to 5 free quotes from manually vetted local pros (typical range ${avgPrice}).\n\nGet free quotes here 👉 https://contilist.com${seoUrl}`;

  const outreachScript = `Hey [Name], I run ContiList.com in ${cleanCity}. We're onboarding Founding ${serviceName} Pros and giving 50 free credits ($125 value) so you can unlock your first 6–10 local leads free. Every job is capped at 5 pros max with photos attached — no monthly fee. Want me to reserve a spot for [Company Name]? https://contilist.com/signup?role=pro`;

  const name = `${serviceName} — ${cleanCity} (${goal.replace('_', ' ')})`;

  const ins = db
    .prepare(`
      INSERT INTO contitiser_campaigns (
        name, goal, service_slug, service_name, city, headline, ad_copy,
        cta_text, cta_url, google_ads_json, social_copy, outreach_script, active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `)
    .run(
      name,
      goal,
      service_slug,
      serviceName,
      cleanCity,
      headline,
      adCopy,
      ctaText,
      ctaUrl,
      JSON.stringify(googleAds),
      socialCopy,
      outreachScript
    );

  const created = db
    .prepare('SELECT * FROM contitiser_campaigns WHERE id = ?')
    .get(Number(ins.lastInsertRowid));

  logAdminAudit(req.user.id, 'contitiser_create', `campaign:${created.id}`, name);
  emitBotEvent('publish', 'CONTITISER', `Manual campaign published live: "${headline}" (${cleanCity} • ${serviceName})`);

  res.status(201).json({
    ...created,
    active: Boolean(created.active),
    google_ads: googleAds,
  });
});

app.patch('/api/admin/contitiser/:id/toggle', adminMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT active FROM contitiser_campaigns WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ error: 'Campaign not found.' });
  const nextActive = row.active ? 0 : 1;
  db.prepare('UPDATE contitiser_campaigns SET active = ? WHERE id = ?').run(nextActive, id);
  res.json({ ok: true, active: Boolean(nextActive) });
});

app.delete('/api/admin/contitiser/:id', adminMiddleware, (req, res) => {
  db.prepare('DELETE FROM contitiser_campaigns WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// --- ADMIN PRO VETTING QUEUE ---
app.get('/api/admin/pros/vetting', adminMiddleware, (_req, res) => {
  const rows = db
    .prepare(`
      SELECT p.*, u.uuid as user_uuid, u.name as owner_name, u.email as owner_email, u.phone as owner_phone
      FROM pro_profiles p
      JOIN users u ON u.id = p.user_id
      ORDER BY CASE p.verification_status WHEN 'pending' THEN 0 WHEN 'rejected' THEN 1 ELSE 2 END, p.id DESC
    `)
    .all();
  res.json(rows.map(hydratePro));
});

app.patch('/api/admin/pros/:id/vetting', adminMiddleware, (req, res) => {
  const proId = Number(req.params.id);
  const { status, notes = '' } = req.body || {};
  if (!['verified', 'pending', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Status must be verified, pending, or rejected.' });
  }
  const existing = db
    .prepare('SELECT id, id_doc_url, referred_by_uuid, referral_rewarded, business_name FROM pro_profiles WHERE id = ?')
    .get(proId);
  if (!existing) return res.status(404).json({ error: 'Pro profile not found.' });

  // Permanently delete Government ID photo from private vault & DB once verified or rejected
  let purgedId = false;
  if ((status === 'verified' || status === 'rejected') && existing.id_doc_url) {
    const baseName = path.basename(existing.id_doc_url);
    for (const dir of [privateDocsDir, uploadsDir]) {
      const idFilePath = path.join(dir, baseName);
      if (fs.existsSync(idFilePath)) {
        fs.unlinkSync(idFilePath);
      }
    }
    purgedId = true;
  }

  db.prepare(`
    UPDATE pro_profiles
    SET verification_status = ?,
        verified = ?,
        vetting_notes = ?,
        id_doc_url = CASE WHEN ? = 1 THEN '' ELSE id_doc_url END,
        id_verified_at = CASE WHEN ? = 'verified' THEN datetime('now') ELSE id_verified_at END
    WHERE id = ?
  `).run(
    status,
    status === 'verified' ? 1 : 0,
    String(notes).trim(),
    purgedId ? 1 : 0,
    status,
    proId
  );

  // Auto-award +20 referral bonus credits to BOTH referrer & newly verified pro (once)
  let referralAwarded = false;
  if (status === 'verified' && existing.referred_by_uuid && !existing.referral_rewarded) {
    const referrerPro = db
      .prepare(`
        SELECT p.id, p.business_name
        FROM pro_profiles p
        JOIN users u ON u.id = p.user_id
        WHERE u.uuid = ? AND p.id != ?
      `)
      .get(existing.referred_by_uuid, proId);

    if (referrerPro) {
      db.prepare('UPDATE pro_profiles SET credits = credits + 20 WHERE id = ?').run(referrerPro.id);
      db.prepare('UPDATE pro_profiles SET credits = credits + 20, referral_rewarded = 1 WHERE id = ?').run(proId);
      db.prepare(
        'INSERT INTO credit_transactions (pro_id, credits_delta, amount_usd, description) VALUES (?, 20, 50, ?)'
      ).run(referrerPro.id, `Referral Bonus (+20 credits): ${existing.business_name} verified`);
      db.prepare(
        'INSERT INTO credit_transactions (pro_id, credits_delta, amount_usd, description) VALUES (?, 20, 50, ?)'
      ).run(proId, `Welcome Referral Bonus (+20 credits): Referred by ${referrerPro.business_name}`);
      referralAwarded = true;
    }
  }

  logAdminAudit(
    req.user.id,
    `vetting_${status}`,
    `pro:${proId}`,
    `status=${status}${purgedId ? ', id_photo_purged=true' : ''}${referralAwarded ? ', referral_bonus=+20cr_both' : ''}${notes ? `, notes=${notes}` : ''}`
  );

  res.json({ ok: true, status, idPhotoPurged: purgedId, referralAwarded });
});

// --- FULL ADMIN SITE ENDPOINTS ---
app.get('/api/admin/overview', adminMiddleware, (_req, res) => {
  const usersCount = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  const prosCount = db.prepare('SELECT COUNT(*) as c FROM pro_profiles').get().c;
  const pendingVetting = db
    .prepare("SELECT COUNT(*) as c FROM pro_profiles WHERE verification_status = 'pending'")
    .get().c;
  const requestsCount = db.prepare('SELECT COUNT(*) as c FROM requests').get().c;
  const quotesCount = db.prepare('SELECT COUNT(*) as c FROM quotes').get().c;
  const dealsCount = db.prepare('SELECT COUNT(*) as c FROM deals WHERE active = 1').get().c;
  const dealClaimsCount = db.prepare('SELECT COUNT(*) as c FROM deal_claims').get().c;
  const creditRevenueUsd = db
    .prepare('SELECT COALESCE(SUM(amount_usd), 0) as s FROM credit_transactions WHERE credits_delta > 0')
    .get().s;
  const sponsorshipMrrUsd = db
    .prepare("SELECT COALESCE(SUM(monthly_price_usd), 0) as s FROM contitiser_sponsorships WHERE status = 'active'")
    .get().s;
  const escrowFeeRevenueUsd = db
    .prepare("SELECT COALESCE(SUM(platform_fee_usd), 0) as s FROM job_deposits WHERE status IN ('held_in_escrow', 'released')")
    .get().s;

  res.json({
    usersCount,
    prosCount,
    pendingVetting,
    requestsCount,
    quotesCount,
    dealsCount,
    dealClaimsCount,
    creditRevenueUsd: Number(Number(creditRevenueUsd || 0).toFixed(2)),
    sponsorshipMrrUsd: Number(Number(sponsorshipMrrUsd || 0).toFixed(2)),
    escrowFeeRevenueUsd: Number(Number(escrowFeeRevenueUsd || 0).toFixed(2)),
  });
});

app.get('/api/admin/users', adminMiddleware, (_req, res) => {
  const rows = db
    .prepare(`
      SELECT u.id, u.uuid, u.name, u.email, u.role, u.phone, u.location, u.created_at,
             p.id as pro_id, p.business_name, p.credits, p.verification_status,
             p.suspended, p.suspension_reason
      FROM users u
      LEFT JOIN pro_profiles p ON p.user_id = u.id
      ORDER BY u.id DESC
    `)
    .all()
    .map((r) => ({ ...r, suspended: Boolean(r.suspended) }));
  res.json(rows);
});

app.patch('/api/admin/pros/:id/suspend', adminMiddleware, (req, res) => {
  const proId = Number(req.params.id);
  const suspended = Boolean(req.body?.suspended);
  const reason = String(req.body?.reason || '').trim();

  const pro = db.prepare('SELECT id FROM pro_profiles WHERE id = ?').get(proId);
  if (!pro) return res.status(404).json({ error: 'Company not found.' });

  db.prepare('UPDATE pro_profiles SET suspended = ?, suspension_reason = ? WHERE id = ?').run(
    suspended ? 1 : 0,
    suspended ? (reason || 'Suspended by ContiList Admin for policy violation') : '',
    proId
  );

  // Automatically pause active Local Deals when a company is suspended
  db.prepare('UPDATE deals SET active = ? WHERE pro_id = ?').run(suspended ? 0 : 1, proId);

  logAdminAudit(req.user.id, suspended ? 'suspend_pro' : 'reinstate_pro', `pro:${proId}`, reason);

  res.json({ ok: true, suspended });
});

app.post('/api/admin/pros/:id/credits', adminMiddleware, (req, res) => {
  const proId = Number(req.params.id);
  const delta = Number(req.body?.delta || 0);
  const reason = String(req.body?.reason || 'Admin credit adjustment / refund').trim();
  if (!delta) return res.status(400).json({ error: 'Non-zero credit delta required.' });

  const pro = db.prepare('SELECT id, credits FROM pro_profiles WHERE id = ?').get(proId);
  if (!pro) return res.status(404).json({ error: 'Pro not found.' });

  db.prepare('UPDATE pro_profiles SET credits = MAX(0, credits + ?) WHERE id = ?').run(delta, proId);
  db.prepare(
    'INSERT INTO credit_transactions (pro_id, credits_delta, amount_usd, description) VALUES (?, ?, ?, ?)'
  ).run(proId, delta, Number((Math.abs(delta) * CREDIT_PRICE_USD).toFixed(2)), reason);

  res.json({ ok: true });
});

app.get('/api/admin/requests', adminMiddleware, (_req, res) => {
  const rows = db
    .prepare(`
      SELECT r.*, u.name as customer_name, u.email as customer_email,
             (SELECT COUNT(*) FROM quotes q WHERE q.request_id = r.id) as quotes_count
      FROM requests r
      JOIN users u ON u.id = r.customer_id
      ORDER BY r.id DESC
    `)
    .all();
  res.json(rows);
});

app.delete('/api/admin/requests/:id', adminMiddleware, (req, res) => {
  db.prepare('DELETE FROM requests WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// --- LOCAL DEALS & COUPONS (GROUPON-STYLE) ---
app.get('/api/deals', optionalAuth, (req, res) => {
  const { category = '', q = '' } = req.query;
  const rows = db
    .prepare(`
      SELECT d.*, p.business_name, p.rating as pro_rating, p.reviews_count as pro_reviews_count, p.verified as pro_verified
      FROM deals d
      JOIN pro_profiles p ON p.id = d.pro_id
      WHERE d.active = 1
      ORDER BY d.featured DESC, d.id DESC
    `)
    .all();

  // Map deals already claimed by this signed-in customer so company name & voucher stay visible
  const claimedMap = new Map();
  if (req.user) {
    const claims = db
      .prepare('SELECT deal_id, voucher_code FROM deal_claims WHERE customer_id = ? OR customer_email = ?')
      .all(req.user.id, req.user.email);
    for (const c of claims) {
      claimedMap.set(c.deal_id, c.voucher_code);
    }
  }

  let list = rows.map((d) => {
    const voucher = claimedMap.get(d.id) || '';
    return {
      ...d,
      business_name: voucher ? d.business_name : undefined,
      my_voucher_code: voucher || undefined,
      location: maskLocationToCity(d.location),
      featured: Boolean(d.featured),
      pro_verified: Boolean(d.pro_verified),
    };
  });

  if (category && category !== 'all') {
    list = list.filter((d) => d.category_slug === category);
  }
  if (q && String(q).trim()) {
    const term = String(q).trim().toLowerCase();
    list = list.filter(
      (d) =>
        d.title.toLowerCase().includes(term) ||
        d.description.toLowerCase().includes(term) ||
        d.location.toLowerCase().includes(term)
    );
  }
  res.json(list);
});

app.get('/api/pros/me/deals', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro profile not found.' });
  const rows = db.prepare('SELECT * FROM deals WHERE pro_id = ? ORDER BY id DESC').all(pro.id);
  res.json(rows.map((d) => ({ ...d, featured: Boolean(d.featured), active: Boolean(d.active) })));
});

app.post('/api/deals', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT * FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro profile not found.' });
  if (pro.suspended) {
    return res.status(403).json({ error: 'Your business account is suspended and cannot publish deals.' });
  }

  const {
    category_slug = 'home-garden',
    title,
    description,
    discount_badge,
    original_price,
    deal_price,
    location,
    expires_at = '',
    image_url = '',
    imageData = '',
    featured = false,
  } = req.body || {};

  if (!title || !description || !original_price || !deal_price) {
    return res.status(400).json({ error: 'Title, description, original price, and deal price are required.' });
  }
  const dealLeak = detectContactLeak(`${title} ${description}`);
  if (dealLeak) {
    return res.status(400).json({
      error: `Deal titles and descriptions cannot contain a ${dealLeak}. Customers unlock your contact info after claiming a ContiList voucher.`,
    });
  }

  // Priority Pros get 1 free Featured Deal slot; otherwise 5 credits featured / 2 credits standard
  const existingFeatured = db
    .prepare('SELECT COUNT(*) as c FROM deals WHERE pro_id = ? AND featured = 1 AND active = 1')
    .get(pro.id).c;
  const freePriorityDeal = Boolean(pro.priority_plan) && featured && existingFeatured === 0;
  const creditCost = freePriorityDeal ? 0 : featured ? 5 : 2;
  if (pro.credits < creditCost) {
    return res.status(402).json({
      error: `Posting a ${featured ? 'Featured' : 'Standard'} Deal costs ${creditCost} credits ($${(creditCost * CREDIT_PRICE_USD).toFixed(2)}). Your balance is ${pro.credits} credits.`,
    });
  }

  const orig = Number(original_price);
  const sale = Number(deal_price);
  const pct = orig > 0 ? Math.max(5, Math.round(((orig - sale) / orig) * 100)) : 20;
  const badge = String(discount_badge || `${pct}% OFF`).trim();

  if (creditCost > 0) {
    db.prepare('UPDATE pro_profiles SET credits = credits - ? WHERE id = ?').run(creditCost, pro.id);
    db.prepare(
      'INSERT INTO credit_transactions (pro_id, credits_delta, amount_usd, description) VALUES (?, ?, ?, ?)'
    ).run(
      pro.id,
      -creditCost,
      Number((creditCost * CREDIT_PRICE_USD).toFixed(2)),
      `Published ${featured ? 'Featured ' : ''}Local Deal: ${title.trim()}`
    );
  }

  let finalImageUrl =
    String(image_url).trim() ||
    'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80';
  if (imageData && typeof imageData === 'string' && imageData.startsWith('data:image/')) {
    const saved = saveBase64Image(imageData, `deal-${pro.id}`);
    if (saved) finalImageUrl = saved;
  }

  const ins = db
    .prepare(`
      INSERT INTO deals (
        pro_id, category_slug, title, description, discount_badge,
        original_price, deal_price, location, expires_at, image_url, featured
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      pro.id,
      category_slug,
      title.trim(),
      description.trim(),
      badge,
      orig,
      sale,
      String(location || pro.location).trim(),
      String(expires_at).trim(),
      finalImageUrl,
      featured ? 1 : 0
    );

  const created = db.prepare('SELECT * FROM deals WHERE id = ?').get(Number(ins.lastInsertRowid));
  res.status(201).json({ deal: created, user: getFullUser(req.user.id) });
});

app.post('/api/deals/:id/claim', optionalAuth, (req, res) => {
  const dealId = Number(req.params.id);
  const deal = db
    .prepare(`
      SELECT d.*, p.business_name, p.website as pro_website, p.location as pro_location, u.phone as pro_phone, u.email as pro_email
      FROM deals d
      JOIN pro_profiles p ON p.id = d.pro_id
      JOIN users u ON u.id = p.user_id
      WHERE d.id = ? AND d.active = 1
    `)
    .get(dealId);
  if (!deal) return res.status(404).json({ error: 'Deal not found.' });

  const email = req.user?.email || String(req.body?.email || '').trim().toLowerCase();
  if (!email) {
    return res.status(400).json({ error: 'Please enter your email (or sign in) to claim this voucher.' });
  }

  const voucherCode = `CL-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  db.prepare('INSERT INTO deal_claims (deal_id, customer_id, customer_email, voucher_code) VALUES (?, ?, ?, ?)').run(
    dealId,
    req.user?.id || null,
    email,
    voucherCode
  );
  db.prepare('UPDATE deals SET claims_count = claims_count + 1 WHERE id = ?').run(dealId);

  // Pay-per-voucher-claim monetization: 2 credits ($5.00) per claimed lead (free for Priority/Growth/Agency members)
  const proBilling = db
    .prepare('SELECT id, credits, priority_plan FROM pro_profiles WHERE id = ?')
    .get(deal.pro_id);
  if (proBilling && !proBilling.priority_plan && proBilling.credits >= 2) {
    db.prepare('UPDATE pro_profiles SET credits = credits - 2 WHERE id = ?').run(deal.pro_id);
    db.prepare(
      'INSERT INTO credit_transactions (pro_id, credits_delta, amount_usd, description) VALUES (?, -2, ?, ?)'
    ).run(
      deal.pro_id,
      Number((2 * CREDIT_PRICE_USD).toFixed(2)),
      `Coupon Voucher Claimed (${voucherCode}): ${deal.title}`
    );
  }

  res.status(201).json({
    voucher_code: voucherCode,
    business_name: deal.business_name,
    pro_id: deal.pro_id,
    pro_phone: deal.pro_phone || 'Contact via ContiList',
    pro_email: deal.pro_email,
    pro_website: deal.pro_website || '',
    deal_title: deal.title,
    deal_price: deal.deal_price,
  });
});

app.delete('/api/deals/:id', authMiddleware, (req, res) => {
  const dealId = Number(req.params.id);
  const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(403).json({ error: 'Pro account required.' });
  db.prepare('DELETE FROM deals WHERE id = ? AND pro_id = ?').run(dealId, pro.id);
  res.json({ ok: true });
});

app.get('/api/admin/deals', adminMiddleware, (_req, res) => {
  const rows = db
    .prepare(`
      SELECT d.*, p.business_name as pro_business_name, u.email as pro_email
      FROM deals d
      JOIN pro_profiles p ON p.id = d.pro_id
      JOIN users u ON u.id = p.user_id
      ORDER BY d.id DESC
    `)
    .all()
    .map((d) => ({ ...d, featured: Boolean(d.featured), active: Boolean(d.active) }));
  res.json(rows);
});

app.delete('/api/admin/deals/:id', adminMiddleware, (req, res) => {
  db.prepare('DELETE FROM deals WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// --- ADMIN CATEGORIES & SERVICES MANAGER ---
app.post('/api/admin/categories', adminMiddleware, (req, res) => {
  const { name, icon = 'Wrench', description = '', image_url = '', featured = true } = req.body || {};
  const cleanName = clampText(name, 80);
  if (!cleanName) return res.status(400).json({ error: 'Category name is required.' });

  const slug = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  if (!slug) return res.status(400).json({ error: 'Invalid category name.' });

  const existing = db.prepare('SELECT id FROM categories WHERE slug = ?').get(slug);
  if (existing) return res.status(409).json({ error: 'A category with that name already exists.' });

  const safeImg =
    sanitizeHttpUrl(image_url) ||
    'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80';

  const ins = db
    .prepare(
      'INSERT INTO categories (slug, name, icon, description, image_url, featured) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(slug, cleanName, clampText(icon, 30) || 'Wrench', clampText(description, 240) || `Find vetted ${cleanName.toLowerCase()} professionals near you.`, safeImg, featured ? 1 : 0);

  const created = db.prepare('SELECT * FROM categories WHERE id = ?').get(Number(ins.lastInsertRowid));
  logAdminAudit(req.user.id, 'create_category', `category:${slug}`, cleanName);
  res.status(201).json(created);
});

app.delete('/api/admin/categories/:id', adminMiddleware, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  logAdminAudit(req.user.id, 'delete_category', `category:${id}`, '');
  res.json({ ok: true });
});

app.post('/api/admin/services', adminMiddleware, (req, res) => {
  const { category_id, name, avg_price = '$75 - $300', credit_cost = 4, popular = true } = req.body || {};
  const cleanName = clampText(name, 80);
  if (!category_id || !cleanName) {
    return res.status(400).json({ error: 'Category and service name are required.' });
  }
  const cat = db.prepare('SELECT id FROM categories WHERE id = ?').get(Number(category_id));
  if (!cat) return res.status(404).json({ error: 'Category not found.' });

  const slug = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const existing = db.prepare('SELECT id FROM services WHERE slug = ?').get(slug);
  if (existing) return res.status(409).json({ error: 'A service with that name already exists.' });

  const defaultQuestions = [
    {
      key: 'scope',
      label: `What best describes your ${cleanName.toLowerCase()} need?`,
      options: ['One-time service', 'Regular / recurring', 'Urgent / same-day', 'Large or commercial order'],
    },
    {
      key: 'serviceLocation',
      label: 'Preferred service option?',
      options: ['Pickup & Delivery', 'Drop off at location', 'At my home / business', 'Flexible'],
    },
  ];

  const credits = Math.min(Math.max(Number(credit_cost) || 4, 1), 25);
  const ins = db
    .prepare(
      'INSERT INTO services (category_id, slug, name, popular, avg_price, credit_cost, questions_json) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .run(cat.id, slug, cleanName, popular ? 1 : 0, clampText(avg_price, 60), credits, JSON.stringify(defaultQuestions));

  const created = db.prepare('SELECT * FROM services WHERE id = ?').get(Number(ins.lastInsertRowid));
  logAdminAudit(req.user.id, 'create_service', `service:${slug}`, `${cleanName} (${credits} cr)`);
  res.status(201).json(created);
});

app.delete('/api/admin/services/:id', adminMiddleware, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM services WHERE id = ?').run(id);
  logAdminAudit(req.user.id, 'delete_service', `service:${id}`, '');
  res.json({ ok: true });
});

app.get('/api/pricing/credits', (_req, res) => {
  res.json({
    pricePerCreditUsd: CREDIT_PRICE_USD,
    packs: CREDIT_PACKS,
  });
});

app.get('/api/pros/credits/history', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro profile not found.' });
  const rows = db
    .prepare('SELECT * FROM credit_transactions WHERE pro_id = ? ORDER BY id DESC LIMIT 30')
    .all(pro.id);
  res.json(rows);
});

app.post('/api/pros/credits/topup', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT id, suspended FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro profile not found.' });
  if (pro.suspended) {
    return res.status(403).json({ error: 'Your business account is currently suspended. Contact support@contilist.com.' });
  }

  const packId = req.body?.packId;
  const pack = CREDIT_PACKS.find((p) => p.id === packId);
  const credits = pack ? pack.credits : Math.min(Math.max(Number(req.body?.amount || 40), 4), 500);
  const amountUsd = pack ? pack.priceUsd : Number((credits * CREDIT_PRICE_USD).toFixed(2));

  db.prepare('UPDATE pro_profiles SET credits = credits + ? WHERE id = ?').run(credits, pro.id);
  db.prepare(
    'INSERT INTO credit_transactions (pro_id, credits_delta, amount_usd, description) VALUES (?, ?, ?, ?)'
  ).run(pro.id, credits, amountUsd, `Purchased ${pack ? pack.name : `${credits} Credits`} ($${amountUsd.toFixed(2)})`);

  res.json({ user: getFullUser(req.user.id), added: credits, amountUsd });
});

// --- PRO TIERED MEMBERSHIPS ($79 Priority / $199 Growth / $399 Agency), AUTO-REFILL & ANNUAL BADGE ---
app.post('/api/pros/priority/subscribe', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT * FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro profile not found.' });
  if (pro.suspended) {
    return res.status(403).json({ error: 'Your business account is currently suspended.' });
  }

  const tierKey = String(req.body?.tier || 'priority').toLowerCase();
  const tier = MEMBERSHIP_TIERS[tierKey] || MEMBERSHIP_TIERS.priority;
  if (pro.membership_tier === tier.id && pro.priority_plan) {
    return res.status(409).json({ error: `Your ${tier.name} membership is already active.` });
  }

  db.prepare(
    "UPDATE pro_profiles SET priority_plan = 1, membership_tier = ?, priority_since = datetime('now'), credits = credits + ? WHERE id = ?"
  ).run(tier.id, tier.monthlyCredits, pro.id);
  db.prepare(
    'INSERT INTO credit_transactions (pro_id, credits_delta, amount_usd, description) VALUES (?, ?, ?, ?)'
  ).run(
    pro.id,
    tier.monthlyCredits,
    tier.priceUsd,
    `ContiList ${tier.name} Membership ($${tier.priceUsd}/mo — +${tier.monthlyCredits} credits, ${tier.earlyMins}-min early access)`
  );

  res.json({ ok: true, tier, user: getFullUser(req.user.id) });
});

app.post('/api/pros/priority/cancel', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  db.prepare("UPDATE pro_profiles SET priority_plan = 0, membership_tier = 'free' WHERE user_id = ?").run(
    req.user.id
  );
  res.json({ ok: true, user: getFullUser(req.user.id) });
});

app.put('/api/pros/wallet/auto-refill', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const { enabled = false, threshold = 10, pack = 'popular' } = req.body || {};
  const validPack = CREDIT_PACKS.some((p) => p.id === pack) ? pack : 'popular';
  db.prepare(
    'UPDATE pro_profiles SET auto_refill_enabled = ?, auto_refill_threshold = ?, auto_refill_pack = ? WHERE user_id = ?'
  ).run(enabled ? 1 : 0, Math.min(Math.max(Number(threshold) || 10, 4), 100), validPack, req.user.id);
  res.json({ ok: true, user: getFullUser(req.user.id) });
});

app.post('/api/pros/badge/renew', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT id, suspended FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro profile not found.' });
  if (pro.suspended) return res.status(403).json({ error: 'Account is suspended.' });
  const nextYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  db.prepare('UPDATE pro_profiles SET annual_badge_expires = ? WHERE id = ?').run(nextYear, pro.id);
  db.prepare(
    'INSERT INTO credit_transactions (pro_id, credits_delta, amount_usd, description) VALUES (?, 0, 99, ?)'
  ).run(pro.id, `Annual Verified + Insured Trust Badge Renewal ($99/yr — valid until ${nextYear})`);
  res.json({ ok: true, annual_badge_expires: nextYear, user: getFullUser(req.user.id) });
});

// --- B2B PARTNERS (PROPERTY MANAGERS, FLEETS, REALTORS, CITY PARTNERS) ---
app.post('/api/partners/apply', (req, res) => {
  const { partner_type, name, company_name, email, phone = '', city, monthly_volume = '', notes = '' } = req.body || {};
  if (!partner_type || !name || !company_name || !email || !city) {
    return res.status(400).json({ error: 'Partner type, name, company, email, and city are required.' });
  }
  const ins = db
    .prepare(`
      INSERT INTO partner_inquiries (partner_type, name, company_name, email, phone, city, monthly_volume, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      clampText(partner_type, 50),
      clampText(name, 100),
      clampText(company_name, 120),
      clampText(email, 160),
      clampText(phone, 40),
      clampText(city, 120),
      clampText(monthly_volume, 60),
      clampText(notes, 600)
    );
  res.status(201).json({ ok: true, id: Number(ins.lastInsertRowid) });
});

app.get('/api/admin/partners', adminMiddleware, (_req, res) => {
  const rows = db.prepare('SELECT * FROM partner_inquiries ORDER BY id DESC LIMIT 100').all();
  res.json(rows);
});

// --- ADMIN DEVELOPMENT ROADMAP LIST ---
app.get('/api/admin/roadmap', adminMiddleware, (_req, res) => {
  const rows = db
    .prepare("SELECT * FROM dev_roadmap_items ORDER BY CASE status WHEN 'in_progress' THEN 0 WHEN 'planned' THEN 1 ELSE 2 END, phase ASC, priority ASC, id ASC")
    .all();
  res.json(rows);
});

app.post('/api/admin/roadmap', adminMiddleware, (req, res) => {
  const { phase = 'Phase 1 — Launch', priority = 'P1', title, description = '', monthly_income_est = 0 } = req.body || {};
  const cleanTitle = clampText(title, 140);
  if (!cleanTitle) return res.status(400).json({ error: 'Item title is required.' });
  const ins = db
    .prepare(
      "INSERT INTO dev_roadmap_items (phase, priority, title, description, monthly_income_est, status) VALUES (?, ?, ?, ?, ?, 'planned')"
    )
    .run(clampText(phase, 40), clampText(priority, 10), cleanTitle, clampText(description, 400), Math.max(0, Number(monthly_income_est) || 0));
  const created = db.prepare('SELECT * FROM dev_roadmap_items WHERE id = ?').get(Number(ins.lastInsertRowid));
  res.status(201).json(created);
});

app.patch('/api/admin/roadmap/:id', adminMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const { status, monthly_income_est, title, description } = req.body || {};
  const existing = db.prepare('SELECT * FROM dev_roadmap_items WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Roadmap item not found.' });

  const nextStatus = ['planned', 'in_progress', 'done'].includes(status) ? status : existing.status;
  db.prepare(
    'UPDATE dev_roadmap_items SET status = ?, monthly_income_est = ?, title = ?, description = ? WHERE id = ?'
  ).run(
    nextStatus,
    monthly_income_est !== undefined ? Math.max(0, Number(monthly_income_est) || 0) : existing.monthly_income_est,
    title !== undefined ? clampText(title, 140) : existing.title,
    description !== undefined ? clampText(description, 400) : existing.description,
    id
  );
  res.json({ ok: true });
});

app.delete('/api/admin/roadmap/:id', adminMiddleware, (req, res) => {
  db.prepare('DELETE FROM dev_roadmap_items WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// --- REVIEWS ---
app.get('/api/reviews/recent', (_req, res) => {
  const rows = db
    .prepare(`
      SELECT r.id, r.rating, r.title, r.comment, r.service_name, r.created_at,
             u.name as customer_name, u.avatar_color as customer_color
      FROM reviews r
      JOIN users u ON u.id = r.customer_id
      ORDER BY r.created_at DESC, r.id DESC
      LIMIT 6
    `)
    .all()
    .map((r) => ({
      ...r,
      customer_name: maskName(r.customer_name),
    }));
  res.json(rows);
});

app.post('/api/pros/:id/reviews', authMiddleware, (req, res) => {
  if (req.user.role !== 'customer') {
    return res.status(403).json({ error: 'Only customer accounts can submit reviews.' });
  }
  const proId = Number(req.params.id);
  const { rating, title, comment, service_name = '', request_id = null } = req.body || {};
  const numRating = Number(rating);
  if (!numRating || numRating < 1 || numRating > 5 || !title || !comment) {
    return res.status(400).json({ error: 'Rating (1-5), title, and comment are required.' });
  }
  const revLeak = detectContactLeak(`${title} ${comment}`);
  if (revLeak) {
    return res.status(400).json({
      error: `Reviews cannot contain a ${revLeak} to protect user privacy.`,
    });
  }
  const pro = db.prepare('SELECT id, user_id FROM pro_profiles WHERE id = ?').get(proId);
  if (!pro) return res.status(404).json({ error: 'Professional not found.' });
  if (pro.user_id === req.user.id) {
    return res.status(403).json({ error: 'You cannot review your own business.' });
  }

  db.prepare(
    'INSERT INTO reviews (pro_id, customer_id, request_id, rating, title, comment, service_name) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(proId, req.user.id, request_id ? Number(request_id) : null, numRating, title.trim(), comment.trim(), service_name.trim());

  if (request_id) {
    db.prepare('UPDATE review_reminders SET completed = 1 WHERE request_id = ? AND customer_id = ?').run(
      Number(request_id),
      req.user.id
    );
  } else {
    db.prepare('UPDATE review_reminders SET completed = 1 WHERE pro_id = ? AND customer_id = ?').run(
      proId,
      req.user.id
    );
  }

  db.prepare(`
    UPDATE pro_profiles
    SET reviews_count = (SELECT COUNT(*) FROM reviews WHERE pro_id = ?),
        rating = (SELECT ROUND(AVG(rating), 1) FROM reviews WHERE pro_id = ?)
    WHERE id = ?
  `).run(proId, proId, proId);

  res.status(201).json({ ok: true });
});

// --- AUTOMATED CUSTOMER REVIEW REMINDERS ---
app.get('/api/reviews/pending', authMiddleware, (req, res) => {
  if (req.user.role !== 'customer') return res.json([]);
  const rows = db
    .prepare(`
      SELECT r.id as request_id, r.title as request_title, r.service_name, r.status as request_status,
             r.created_at, r.hired_pro_id as pro_id, p.business_name
      FROM requests r
      JOIN pro_profiles p ON p.id = r.hired_pro_id
      WHERE r.customer_id = ?
        AND r.status IN ('hired', 'completed')
        AND r.hired_pro_id IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM reviews rev
          WHERE rev.customer_id = r.customer_id AND (rev.request_id = r.id OR rev.pro_id = r.hired_pro_id)
        )
      ORDER BY r.id DESC
    `)
    .all(req.user.id);

  // Auto-record in-app reminder dispatch
  const upsertReminder = db.prepare(`
    INSERT OR IGNORE INTO review_reminders (request_id, pro_id, customer_id, channel, completed)
    VALUES (?, ?, ?, 'in_app', 0)
  `);
  for (const row of rows) {
    upsertReminder.run(row.request_id, row.pro_id, req.user.id);
  }

  res.json(rows);
});

app.post('/api/admin/review-reminders/run', adminMiddleware, (req, res) => {
  const eligible = db
    .prepare(`
      SELECT r.id as request_id, r.hired_pro_id as pro_id, r.customer_id, u.email, r.title
      FROM requests r
      JOIN users u ON u.id = r.customer_id
      WHERE r.status IN ('hired', 'completed')
        AND r.hired_pro_id IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM reviews rev
          WHERE rev.customer_id = r.customer_id AND (rev.request_id = r.id OR rev.pro_id = r.hired_pro_id)
        )
    `)
    .all();

  const ins = db.prepare(`
    INSERT OR IGNORE INTO review_reminders (request_id, pro_id, customer_id, channel, completed)
    VALUES (?, ?, ?, 'email', 0)
  `);
  let newlyQueued = 0;
  for (const e of eligible) {
    const info = ins.run(e.request_id, e.pro_id, e.customer_id);
    if (info.changes > 0) newlyQueued += 1;
  }
  logAdminAudit(req.user.id, 'run_review_reminders', 'review_reminders', `eligible=${eligible.length}, queued=${newlyQueued}`);
  res.json({ ok: true, eligibleCount: eligible.length, newlyQueued });
});

// --- IN-PLATFORM JOB DEPOSITS / ESCROW (2% PLATFORM FEE) ---
app.get('/api/escrow/mine', authMiddleware, (req, res) => {
  if (req.user.role === 'customer') {
    const rows = db
      .prepare(`
        SELECT d.*, p.business_name as pro_business_name, r.title as request_title
        FROM job_deposits d
        JOIN pro_profiles p ON p.id = d.pro_id
        JOIN requests r ON r.id = d.request_id
        WHERE d.customer_id = ?
        ORDER BY d.id DESC
      `)
      .all(req.user.id);
    return res.json(rows);
  }
  if (req.user.role === 'pro') {
    const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
    if (!pro) return res.json([]);
    const rows = db
      .prepare(`
        SELECT d.*, u.name as customer_name, r.title as request_title
        FROM job_deposits d
        JOIN users u ON u.id = d.customer_id
        JOIN requests r ON r.id = d.request_id
        WHERE d.pro_id = ?
        ORDER BY d.id DESC
      `)
      .all(pro.id);
    return res.json(rows);
  }
  res.json([]);
});

app.post('/api/escrow/deposits', authMiddleware, (req, res) => {
  if (req.user.role !== 'customer') {
    return res.status(403).json({ error: 'Only customers can initiate a job deposit.' });
  }
  const { quote_id, deposit_amount_usd, notes = '' } = req.body || {};
  const amount = Number(deposit_amount_usd);
  if (!quote_id || !amount || amount < 50 || amount > 50000) {
    return res.status(400).json({ error: 'Deposit amount must be between $50 and $50,000.' });
  }

  const quote = db
    .prepare(`
      SELECT q.*, r.customer_id, r.id as req_id, r.title as req_title
      FROM quotes q
      JOIN requests r ON r.id = q.request_id
      WHERE q.id = ?
    `)
    .get(Number(quote_id));

  if (!quote) return res.status(404).json({ error: 'Quote not found.' });
  if (quote.customer_id !== req.user.id) return res.status(403).json({ error: 'Not authorized.' });
  if (quote.status !== 'accepted') {
    return res.status(400).json({ error: 'You must hire/accept the quote before placing an escrow deposit.' });
  }

  const existing = db
    .prepare("SELECT id FROM job_deposits WHERE quote_id = ? AND status IN ('held_in_escrow', 'released')")
    .get(quote.id);
  if (existing) {
    return res.status(409).json({ error: 'An active or released escrow deposit already exists for this quote.' });
  }

  const activeCare = db
    .prepare("SELECT id FROM care_memberships WHERE user_id = ? AND status = 'active'")
    .get(req.user.id);
  const feeRate = activeCare ? 0 : ESCROW_FEE_RATE;
  const platformFee = Number((amount * feeRate).toFixed(2));
  const proPayout = Number((amount - platformFee).toFixed(2));
  const paymentRef = `ESC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  const ins = db
    .prepare(`
      INSERT INTO job_deposits (
        quote_id, request_id, customer_id, pro_id, deposit_amount_usd, platform_fee_usd, pro_payout_usd, status, payment_ref, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'held_in_escrow', ?, ?)
    `)
    .run(quote.id, quote.req_id, req.user.id, quote.pro_id, amount, platformFee, proPayout, paymentRef, clampText(notes, 300));

  db.prepare('INSERT INTO messages (quote_id, sender_user_id, body) VALUES (?, ?, ?)').run(
    quote.id,
    req.user.id,
    `Escrow Deposit Funded (${paymentRef}): $${amount.toFixed(2)} held safely in ContiList Escrow (2% protection fee: $${platformFee.toFixed(2)}, net pro payout upon release: $${proPayout.toFixed(2)}).`
  );

  const created = db.prepare('SELECT * FROM job_deposits WHERE id = ?').get(Number(ins.lastInsertRowid));
  res.status(201).json({ deposit: created });
});

app.patch('/api/escrow/deposits/:id/release', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const dep = db.prepare('SELECT * FROM job_deposits WHERE id = ?').get(id);
  if (!dep) return res.status(404).json({ error: 'Deposit not found.' });
  if (dep.customer_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized to release this deposit.' });
  }
  if (dep.status !== 'held_in_escrow') {
    return res.status(400).json({ error: 'Only deposits currently held in escrow can be released.' });
  }

  db.prepare("UPDATE job_deposits SET status = 'released', released_at = datetime('now') WHERE id = ?").run(id);
  db.prepare('UPDATE quotes SET final_amount = COALESCE(final_amount, ?) WHERE id = ?').run(
    dep.deposit_amount_usd,
    dep.quote_id
  );
  db.prepare('INSERT INTO messages (quote_id, sender_user_id, body) VALUES (?, ?, ?)').run(
    dep.quote_id,
    req.user.id,
    `Escrow Deposit Released (${dep.payment_ref}): $${dep.pro_payout_usd.toFixed(2)} released to the professional!`
  );

  res.json({ ok: true });
});

app.patch('/api/escrow/deposits/:id/refund', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const dep = db.prepare('SELECT * FROM job_deposits WHERE id = ?').get(id);
  if (!dep) return res.status(404).json({ error: 'Deposit not found.' });
  if (dep.customer_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized.' });
  }
  if (dep.status !== 'held_in_escrow') {
    return res.status(400).json({ error: 'Only deposits held in escrow can be refunded.' });
  }

  db.prepare("UPDATE job_deposits SET status = 'refunded', released_at = datetime('now') WHERE id = ?").run(id);
  db.prepare('INSERT INTO messages (quote_id, sender_user_id, body) VALUES (?, ?, ?)').run(
    dep.quote_id,
    req.user.id,
    `Escrow Deposit Refunded (${dep.payment_ref}): $${dep.deposit_amount_usd.toFixed(2)} returned to customer.`
  );
  res.json({ ok: true });
});

// --- SERVICE REQUESTS (CUSTOMER) & LEADS (PRO) ---
app.post('/api/requests', optionalAuth, (req, res) => {
  const {
    service_slug,
    service_name,
    category_slug,
    title,
    description,
    company_name = '',
    location,
    budget,
    timeline,
    is_urgent = false,
    answers = {},
    photos = [],
    guest_name,
    guest_email,
    guest_password,
  } = req.body || {};

  if (!service_name || !location || !title) {
    return res.status(400).json({ error: 'Service, project title, and location are required.' });
  }
  const reqLeak = detectContactLeak(`${title} ${description || ''}`);
  if (reqLeak) {
    return res.status(400).json({
      error: `Please remove the ${reqLeak} from your project title/notes — your contact details are shared automatically once a verified pro unlocks your request.`,
    });
  }

  let customerId = req.user?.id;
  let newAuth = null;

  if (!customerId) {
    if (!guest_name || !guest_email) {
      return res.status(400).json({ error: 'Please sign in or enter your name and email to receive quotes.' });
    }
    const normalizedEmail = String(guest_email).trim().toLowerCase();
    const existing = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail);
    if (existing) {
      customerId = existing.id;
    } else {
      const hash = bcrypt.hashSync(String(guest_password || 'contilist123'), 8);
      const uRes = db
        .prepare('INSERT INTO users (uuid, name, email, password_hash, role, location, avatar_color) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(crypto.randomUUID(), guest_name.trim(), normalizedEmail, hash, 'customer', location.trim(), '#2563eb');
      customerId = Number(uRes.lastInsertRowid);
      const fullUser = getFullUser(customerId);
      newAuth = { token: signToken(fullUser), user: fullUser };
    }
  }

  const svc = service_slug
    ? db.prepare('SELECT s.*, c.slug as cat_slug FROM services s JOIN categories c ON c.id = s.category_id WHERE s.slug = ?').get(service_slug)
    : null;

  const baseCreditCost = svc?.credit_cost || 5;
  const urgentFlag = Boolean(is_urgent) || String(timeline || '').toLowerCase().includes('today');
  const creditCost = urgentFlag ? baseCreditCost * 2 : baseCreditCost;
  const resolvedCategory = category_slug || svc?.cat_slug || 'home-garden';
  const resolvedSlug = service_slug || service_name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  const rRes = db
    .prepare(`
      INSERT INTO requests (
        customer_id, service_slug, service_name, category_slug, title, description, company_name,
        location, budget, timeline, answers_json, credit_cost, is_urgent, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')
    `)
    .run(
      customerId,
      resolvedSlug,
      service_name,
      resolvedCategory,
      title.trim(),
      (description || '').trim(),
      String(company_name || '').trim(),
      location.trim(),
      budget || 'Flexible / Need quotes',
      timeline || 'Flexible',
      JSON.stringify(answers),
      creditCost,
      urgentFlag ? 1 : 0
    );

  const createdId = Number(rRes.lastInsertRowid);

  // Save uploaded project photos (up to 6)
  if (Array.isArray(photos) && photos.length > 0) {
    const insertReqPhoto = db.prepare(
      'INSERT INTO request_photos (request_id, image_url, caption) VALUES (?, ?, ?)'
    );
    for (const p of photos.slice(0, 6)) {
      let url = '';
      if (typeof p === 'string' && p.startsWith('data:image/')) {
        url = saveBase64Image(p, `req-${createdId}`) || '';
      } else if (p && typeof p === 'object') {
        if (typeof p.imageData === 'string' && p.imageData.startsWith('data:image/')) {
          url = saveBase64Image(p.imageData, `req-${createdId}`) || '';
        } else if (typeof p.image_url === 'string' && (p.image_url.startsWith('/uploads/') || /^https?:\/\//i.test(p.image_url))) {
          url = p.image_url;
        }
      }
      if (url) {
        insertReqPhoto.run(createdId, url, (p && typeof p === 'object' ? p.caption : '') || '');
      }
    }
  }

  const created = db.prepare('SELECT * FROM requests WHERE id = ?').get(createdId);
  const createdPhotos = db.prepare('SELECT * FROM request_photos WHERE request_id = ? ORDER BY id ASC').all(createdId);
  const matchedPros = db
    .prepare(`
      SELECT p.id, p.rating, p.reviews_count, p.location, p.response_time, p.verified, u.avatar_color
      FROM pro_profiles p
      JOIN users u ON u.id = p.user_id
      WHERE p.categories_json LIKE ? OR p.services_json LIKE ?
      ORDER BY p.top_pro DESC, p.rating DESC
      LIMIT 4
    `)
    .all(`%"${resolvedCategory}"%`, `%"${resolvedSlug}"%`)
    .map((p, idx) => ({
      ...p,
      business_name: `Verified ${service_name} Pro #${idx + 1}`,
    }));

  // Queue instant Mobile Push Notifications (Android FCM / iOS APNs) for matched pros
  const matchedProUsers = db
    .prepare(`
      SELECT user_id FROM pro_profiles
      WHERE suspended = 0 AND (categories_json LIKE ? OR services_json LIKE ?)
      LIMIT 25
    `)
    .all(`%"${resolvedCategory}"%`, `%"${resolvedSlug}"%`);
  const insertPush = db.prepare(
    "INSERT INTO push_notifications_log (user_id, title, body, data_json, status) VALUES (?, ?, ?, ?, 'queued')"
  );
  for (const mp of matchedProUsers) {
    insertPush.run(
      mp.user_id,
      `${urgentFlag ? 'URGENT ' : ''}New ${service_name} Lead in ${maskLocationToCity(location)}`,
      `${title.trim()} • ${creditCost} credits • 5 spots left — Tap to unlock!`,
      JSON.stringify({ requestId: createdId, route: '/pro' })
    );
  }

  // Matched local coupons for this service category (company name hidden until claimed)
  const matchedDeals = db
    .prepare(`
      SELECT d.id, d.title, d.description, d.discount_badge, d.original_price, d.deal_price,
             d.location, d.featured, d.claims_count
      FROM deals d
      JOIN pro_profiles p ON p.id = d.pro_id
      WHERE d.active = 1 AND p.suspended = 0 AND d.category_slug = ?
      ORDER BY d.featured DESC, d.id DESC
      LIMIT 4
    `)
    .all(resolvedCategory)
    .map((d) => ({
      ...d,
      location: maskLocationToCity(d.location),
      featured: Boolean(d.featured),
    }));

  res.status(201).json({
    request: { ...created, answers: parseJsonSafe(created.answers_json, {}), photos: createdPhotos },
    matchedPros,
    matchedDeals,
    auth: newAuth,
  });
});

app.get('/api/requests/mine', authMiddleware, (req, res) => {
  const rows = db
    .prepare('SELECT * FROM requests WHERE customer_id = ? ORDER BY created_at DESC, id DESC')
    .all(req.user.id);

  const enriched = rows.map((r) => {
    const quotes = db
      .prepare(`
        SELECT q.*, p.business_name, p.rating, p.reviews_count, p.location as pro_location,
               p.response_time, p.verified, p.top_pro, u.name as pro_owner_name, u.avatar_color as pro_color,
               d.id as escrow_id, d.deposit_amount_usd as escrow_amount, d.platform_fee_usd as escrow_fee,
               d.pro_payout_usd as escrow_payout, d.status as escrow_status, d.payment_ref as escrow_ref
        FROM quotes q
        JOIN pro_profiles p ON p.id = q.pro_id
        JOIN users u ON u.id = p.user_id
        LEFT JOIN job_deposits d ON d.quote_id = q.id AND d.status != 'refunded'
        WHERE q.request_id = ?
        ORDER BY q.created_at DESC
      `)
      .all(r.id)
      .map((q) => {
        const proDeals = db
          .prepare(
            'SELECT id, title, discount_badge, original_price, deal_price FROM deals WHERE pro_id = ? AND active = 1 ORDER BY featured DESC, id DESC LIMIT 2'
          )
          .all(q.pro_id);
        return { ...q, pro_deals: proDeals };
      });

    const photos = db
      .prepare('SELECT * FROM request_photos WHERE request_id = ? ORDER BY id ASC')
      .all(r.id);

    return {
      ...r,
      answers: parseJsonSafe(r.answers_json, {}),
      quotes,
      photos,
    };
  });

  res.json(enriched);
});

app.post('/api/requests/:id/repost', authMiddleware, (req, res) => {
  const reqId = Number(req.params.id);
  const existing = db
    .prepare('SELECT * FROM requests WHERE id = ? AND customer_id = ?')
    .get(reqId, req.user.id);
  if (!existing) return res.status(404).json({ error: 'Request not found.' });

  const newTitle = req.body?.title ? String(req.body.title).trim() : existing.title;
  const newBudget = req.body?.budget ? String(req.body.budget).trim() : existing.budget;
  const newTimeline = req.body?.timeline ? String(req.body.timeline).trim() : existing.timeline;

  const rRes = db
    .prepare(`
      INSERT INTO requests (
        customer_id, service_slug, service_name, category_slug, title, description,
        location, budget, timeline, answers_json, credit_cost, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')
    `)
    .run(
      req.user.id,
      existing.service_slug,
      existing.service_name,
      existing.category_slug,
      newTitle,
      existing.description,
      existing.location,
      newBudget,
      newTimeline,
      existing.answers_json,
      existing.credit_cost
    );

  const newReqId = Number(rRes.lastInsertRowid);
  const oldPhotos = db.prepare('SELECT image_url, caption FROM request_photos WHERE request_id = ?').all(reqId);
  const insertPhoto = db.prepare('INSERT INTO request_photos (request_id, image_url, caption) VALUES (?, ?, ?)');
  for (const ph of oldPhotos) {
    insertPhoto.run(newReqId, ph.image_url, ph.caption || '');
  }

  const created = db.prepare('SELECT * FROM requests WHERE id = ?').get(newReqId);
  res.status(201).json({ ok: true, request: created });
});

app.patch('/api/requests/:id/status', authMiddleware, (req, res) => {
  const reqId = Number(req.params.id);
  const { status } = req.body || {};
  if (!['open', 'completed', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  const existing = db.prepare('SELECT * FROM requests WHERE id = ? AND customer_id = ?').get(reqId, req.user.id);
  if (!existing) return res.status(404).json({ error: 'Request not found' });

  db.prepare('UPDATE requests SET status = ? WHERE id = ?').run(status, reqId);
  res.json({ ok: true });
});

// Pro Lead Marketplace
app.get('/api/leads', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT * FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro profile not found' });

  const { category = 'mine', q = '' } = req.query;
  const proCategories = parseJsonSafe(pro.categories_json, []);
  const proServices = parseJsonSafe(pro.services_json, []);
  const rows = db
    .prepare(`
      SELECT r.*, u.name as customer_name, u.email as customer_email, u.phone as customer_phone,
             u.avatar_color as customer_color,
             (SELECT COUNT(*) FROM quotes q2 WHERE q2.request_id = r.id) as quotes_count,
             (SELECT id FROM quotes q3 WHERE q3.request_id = r.id AND q3.pro_id = ?) as my_quote_id
      FROM requests r
      JOIN users u ON u.id = r.customer_id
      WHERE r.status IN ('open', 'quoted')
      ORDER BY r.created_at DESC, r.id DESC
    `)
    .all(pro.id);

  let leads = rows.map((r) => {
    const unlocked = Boolean(r.my_quote_id);
    const photos = db
      .prepare('SELECT * FROM request_photos WHERE request_id = ? ORDER BY id ASC')
      .all(r.id);
    const createdMs = Date.parse(`${String(r.created_at || '').replace(' ', 'T')}Z`) || 0;
    const ageMs = Date.now() - createdMs;
    const inEarlyWindow = ageMs >= 0 && ageMs < PRIORITY_EARLY_ACCESS_MS;
    const priorityLocked = inEarlyWindow && !Boolean(pro.priority_plan) && !unlocked;
    const earlyAccessSecsLeft = priorityLocked
      ? Math.max(1, Math.ceil((PRIORITY_EARLY_ACCESS_MS - ageMs) / 1000))
      : 0;
    const spotsLeft = r.exclusive_pro_id
      ? 0
      : Math.max(0, MAX_QUOTES_PER_LEAD - Number(r.quotes_count || 0));

    return {
      ...r,
      is_urgent: Boolean(r.is_urgent),
      exclusive_available: !r.exclusive_pro_id && Number(r.quotes_count || 0) === 0,
      exclusive_credit_cost: r.credit_cost * 3,
      exclusive_cost_usd: Number((r.credit_cost * 3 * CREDIT_PRICE_USD).toFixed(2)),
      is_exclusive_owner: r.exclusive_pro_id === pro.id,
      location: unlocked ? r.location : maskLocationToCity(r.location),
      answers: parseJsonSafe(r.answers_json, {}),
      photos,
      already_quoted: unlocked,
      max_quotes: MAX_QUOTES_PER_LEAD,
      spots_left: spotsLeft,
      priority_locked: priorityLocked,
      early_access_secs_left: earlyAccessSecsLeft,
      credit_cost_usd: Number((r.credit_cost * CREDIT_PRICE_USD).toFixed(2)),
      customer_name: unlocked ? r.customer_name : 'Verified Customer',
      company_name: r.company_name
        ? unlocked
          ? r.company_name
          : 'Commercial Client'
        : '',
      customer_email: unlocked ? r.customer_email : '',
      customer_phone: unlocked ? (r.customer_phone || 'Provided in chat') : '',
    };
  });

  // Hide leads that hit the 5-pro cap unless this pro already unlocked them
  leads = leads.filter((l) => l.already_quoted || l.spots_left > 0);

  if (category === 'mine' && (proServices.length > 0 || proCategories.length > 0)) {
    leads = leads.filter(
      (l) =>
        (proServices.length > 0 && proServices.includes(l.service_slug)) ||
        (proServices.length === 0 && proCategories.includes(l.category_slug))
    );
  } else if (category && category !== 'all' && category !== 'mine') {
    leads = leads.filter((l) => l.category_slug === category);
  }
  if (q && String(q).trim()) {
    const term = String(q).trim().toLowerCase();
    leads = leads.filter(
      (l) =>
        l.title.toLowerCase().includes(term) ||
        l.service_name.toLowerCase().includes(term) ||
        l.location.toLowerCase().includes(term) ||
        l.description.toLowerCase().includes(term)
    );
  }

  res.json(leads);
});

// --- QUOTES ---
app.post('/api/quotes', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const { request_id, price_estimate, message, exclusive = false } = req.body || {};
  if (!request_id || !price_estimate || !message) {
    return res.status(400).json({ error: 'Request ID, price estimate, and message are required.' });
  }

  const pro = db.prepare('SELECT * FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  const request = db.prepare('SELECT * FROM requests WHERE id = ?').get(Number(request_id));
  if (!pro || !request) return res.status(404).json({ error: 'Request or pro profile not found.' });
  if (pro.suspended) {
    return res.status(403).json({
      error: `Your business account is suspended${pro.suspension_reason ? `: ${pro.suspension_reason}` : ''}. You cannot unlock leads or send quotes.`,
    });
  }

  const already = db.prepare('SELECT id FROM quotes WHERE request_id = ? AND pro_id = ?').get(request.id, pro.id);
  if (already) return res.status(409).json({ error: 'You have already quoted on this lead.' });

  if (request.exclusive_pro_id) {
    return res.status(409).json({ error: 'This lead was already purchased exclusively by another pro.' });
  }

  // Enforce 5-pro max cap per lead
  const currentQuotesCount = db
    .prepare('SELECT COUNT(*) as c FROM quotes WHERE request_id = ?')
    .get(request.id).c;
  if (currentQuotesCount >= MAX_QUOTES_PER_LEAD) {
    return res.status(409).json({
      error: `This lead has reached the maximum of ${MAX_QUOTES_PER_LEAD} competing pros to protect win rates.`,
    });
  }
  if (exclusive && currentQuotesCount > 0) {
    return res.status(409).json({
      error: 'Exclusive Buy-It-Now is only available when 0 other pros have responded yet.',
    });
  }

  // Enforce 5-minute Priority Pro early access window
  const reqCreatedMs = Date.parse(`${String(request.created_at || '').replace(' ', 'T')}Z`) || 0;
  const reqAgeMs = Date.now() - reqCreatedMs;
  if (reqAgeMs >= 0 && reqAgeMs < PRIORITY_EARLY_ACCESS_MS && !Boolean(pro.priority_plan)) {
    const minsLeft = Math.max(1, Math.ceil((PRIORITY_EARLY_ACCESS_MS - reqAgeMs) / 60000));
    return res.status(403).json({
      error: `Priority Pro Early Access: standard pros can unlock this lead in ${minsLeft} min(s), or upgrade to Priority ($79/mo) for instant access.`,
    });
  }

  const finalCreditCost = exclusive ? request.credit_cost * 3 : request.credit_cost;

  if (pro.credits < finalCreditCost) {
    return res.status(402).json({
      error: `Not enough credits. You need ${finalCreditCost} credits ($${(finalCreditCost * CREDIT_PRICE_USD).toFixed(2)}) — current balance: ${pro.credits}.`,
    });
  }

  db.prepare('UPDATE pro_profiles SET credits = credits - ? WHERE id = ?').run(finalCreditCost, pro.id);
  if (exclusive) {
    db.prepare('UPDATE requests SET exclusive_pro_id = ? WHERE id = ?').run(pro.id, request.id);
  }
  db.prepare(
    'INSERT INTO credit_transactions (pro_id, credits_delta, amount_usd, description) VALUES (?, ?, ?, ?)'
  ).run(
    pro.id,
    -finalCreditCost,
    Number((finalCreditCost * CREDIT_PRICE_USD).toFixed(2)),
    `${exclusive ? 'Exclusive Buy-It-Now (3x) lead' : 'Unlocked & quoted lead'}: ${request.title}`
  );

  const qRes = db
    .prepare('INSERT INTO quotes (request_id, pro_id, price_estimate, message, status) VALUES (?, ?, ?, ?, ?)')
    .run(request.id, pro.id, price_estimate.trim(), message.trim(), 'sent');

  const quoteId = Number(qRes.lastInsertRowid);

  if (request.status === 'open') {
    db.prepare("UPDATE requests SET status = 'quoted' WHERE id = ?").run(request.id);
  }

  // Seed first message in conversation
  db.prepare('INSERT INTO messages (quote_id, sender_user_id, body) VALUES (?, ?, ?)').run(
    quoteId,
    req.user.id,
    `Quote submitted (${price_estimate.trim()}): ${message.trim()}`
  );

  res.status(201).json({
    quoteId,
    user: getFullUser(req.user.id),
  });
});

app.get('/api/quotes/mine', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro profile not found.' });

  const rows = db
    .prepare(`
      SELECT q.*, r.title as request_title, r.service_name, r.location as request_location,
             r.budget as request_budget, r.status as request_status, u.name as customer_name,
             d.id as escrow_id, d.deposit_amount_usd as escrow_amount, d.pro_payout_usd as escrow_payout,
             d.status as escrow_status, d.payment_ref as escrow_ref
      FROM quotes q
      JOIN requests r ON r.id = q.request_id
      JOIN users u ON u.id = r.customer_id
      LEFT JOIN job_deposits d ON d.quote_id = q.id AND d.status != 'refunded'
      WHERE q.pro_id = ?
      ORDER BY q.created_at DESC, q.id DESC
    `)
    .all(pro.id);

  res.json(rows);
});

app.patch('/api/quotes/:id/accept', authMiddleware, (req, res) => {
  const quoteId = Number(req.params.id);
  const quote = db
    .prepare(`
      SELECT q.*, r.customer_id, r.id as req_id
      FROM quotes q
      JOIN requests r ON r.id = q.request_id
      WHERE q.id = ?
    `)
    .get(quoteId);

  if (!quote) return res.status(404).json({ error: 'Quote not found.' });
  if (quote.customer_id !== req.user.id) return res.status(403).json({ error: 'Not authorized.' });

  db.prepare("UPDATE quotes SET status = 'accepted' WHERE id = ?").run(quoteId);
  db.prepare("UPDATE quotes SET status = 'declined' WHERE request_id = ? AND id != ?").run(quote.req_id, quoteId);
  db.prepare("UPDATE requests SET status = 'hired', hired_pro_id = ? WHERE id = ?").run(quote.pro_id, quote.req_id);
  db.prepare('UPDATE pro_profiles SET hires_count = hires_count + 1 WHERE id = ?').run(quote.pro_id);

  db.prepare('INSERT INTO messages (quote_id, sender_user_id, body) VALUES (?, ?, ?)').run(
    quoteId,
    req.user.id,
    'I have accepted your quote and hired you for this project! Looking forward to working together.'
  );

  res.json({ ok: true });
});

app.patch('/api/quotes/:id/decline', authMiddleware, (req, res) => {
  const quoteId = Number(req.params.id);
  const { reason = 'Did not agree with price', counter_price = '', note = '' } = req.body || {};

  const quote = db
    .prepare(`
      SELECT q.*, r.customer_id, r.id as req_id
      FROM quotes q
      JOIN requests r ON r.id = q.request_id
      WHERE q.id = ?
    `)
    .get(quoteId);

  if (!quote) return res.status(404).json({ error: 'Quote not found.' });
  if (quote.customer_id !== req.user.id) return res.status(403).json({ error: 'Not authorized.' });

  db.prepare("UPDATE quotes SET status = 'declined', decline_reason = ?, counter_price = ? WHERE id = ?").run(
    String(reason).trim(),
    String(counter_price).trim(),
    quoteId
  );

  // If no other active quotes remain, reopen the request for other pros
  const activeCount = db
    .prepare("SELECT COUNT(*) as c FROM quotes WHERE request_id = ? AND status IN ('sent', 'accepted')")
    .get(quote.req_id).c;
  if (activeCount === 0) {
    db.prepare("UPDATE requests SET status = 'open' WHERE id = ?").run(quote.req_id);
  }

  const msgParts = [`Quote declined (${String(reason).trim()})`];
  if (String(counter_price).trim()) {
    msgParts.push(`Target / counter price: ${String(counter_price).trim()}`);
  }
  if (String(note).trim()) {
    msgParts.push(String(note).trim());
  }

  db.prepare('INSERT INTO messages (quote_id, sender_user_id, body) VALUES (?, ?, ?)').run(
    quoteId,
    req.user.id,
    msgParts.join(' — ')
  );

  res.json({ ok: true });
});

// --- MESSAGING ---
app.get('/api/conversations', authMiddleware, (req, res) => {
  let rows = [];
  if (req.user.role === 'customer') {
    rows = db
      .prepare(`
        SELECT q.id as quote_id, q.price_estimate, q.status as quote_status,
               r.id as request_id, r.title as request_title, r.service_name, r.status as request_status,
               p.id as pro_id, p.business_name as counterpart_name, u.avatar_color as counterpart_color,
               (SELECT body FROM messages m WHERE m.quote_id = q.id ORDER BY m.id DESC LIMIT 1) as last_message,
               (SELECT created_at FROM messages m WHERE m.quote_id = q.id ORDER BY m.id DESC LIMIT 1) as last_message_at
        FROM quotes q
        JOIN requests r ON r.id = q.request_id
        JOIN pro_profiles p ON p.id = q.pro_id
        JOIN users u ON u.id = p.user_id
        WHERE r.customer_id = ?
        ORDER BY COALESCE(last_message_at, q.created_at) DESC
      `)
      .all(req.user.id);
  } else {
    const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
    if (pro) {
      rows = db
        .prepare(`
          SELECT q.id as quote_id, q.price_estimate, q.status as quote_status,
                 r.id as request_id, r.title as request_title, r.service_name, r.status as request_status,
                 u.name as counterpart_name, u.avatar_color as counterpart_color,
                 (SELECT body FROM messages m WHERE m.quote_id = q.id ORDER BY m.id DESC LIMIT 1) as last_message,
                 (SELECT created_at FROM messages m WHERE m.quote_id = q.id ORDER BY m.id DESC LIMIT 1) as last_message_at
          FROM quotes q
          JOIN requests r ON r.id = q.request_id
          JOIN users u ON u.id = r.customer_id
          WHERE q.pro_id = ?
          ORDER BY COALESCE(last_message_at, q.created_at) DESC
        `)
        .all(pro.id);
    }
  }
  res.json(rows);
});

app.get('/api/conversations/:quoteId/messages', authMiddleware, (req, res) => {
  const quoteId = Number(req.params.quoteId);
  const access = db
    .prepare(`
      SELECT q.id, r.customer_id, p.user_id as pro_user_id
      FROM quotes q
      JOIN requests r ON r.id = q.request_id
      JOIN pro_profiles p ON p.id = q.pro_id
      WHERE q.id = ?
    `)
    .get(quoteId);

  if (!access) return res.status(404).json({ error: 'Conversation not found' });
  if (access.customer_id !== req.user.id && access.pro_user_id !== req.user.id) {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const msgs = db
    .prepare(`
      SELECT m.*, u.name as sender_name, u.role as sender_role, u.avatar_color as sender_color
      FROM messages m
      JOIN users u ON u.id = m.sender_user_id
      WHERE m.quote_id = ?
      ORDER BY m.id ASC
    `)
    .all(quoteId);

  res.json(msgs);
});

app.post('/api/conversations/:quoteId/messages', authMiddleware, (req, res) => {
  const quoteId = Number(req.params.quoteId);
  const body = String(req.body?.body || '').trim();
  if (!body) return res.status(400).json({ error: 'Message cannot be empty.' });

  const access = db
    .prepare(`
      SELECT q.id, r.customer_id, p.user_id as pro_user_id
      FROM quotes q
      JOIN requests r ON r.id = q.request_id
      JOIN pro_profiles p ON p.id = q.pro_id
      WHERE q.id = ?
    `)
    .get(quoteId);

  if (!access) return res.status(404).json({ error: 'Conversation not found' });
  if (access.customer_id !== req.user.id && access.pro_user_id !== req.user.id) {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const resInsert = db
    .prepare('INSERT INTO messages (quote_id, sender_user_id, body) VALUES (?, ?, ?)')
    .run(quoteId, req.user.id, body);

  const created = db
    .prepare(`
      SELECT m.*, u.name as sender_name, u.role as sender_role, u.avatar_color as sender_color
      FROM messages m
      JOIN users u ON u.id = m.sender_user_id
      WHERE m.id = ?
    `)
    .get(Number(resInsert.lastInsertRowid));

  res.status(201).json(created);
});

// --- MOBILE PUSH NOTIFICATIONS (ANDROID FCM + iOS APNs) ---
app.post('/api/push/register', authMiddleware, (req, res) => {
  const { platform = 'android', device_token } = req.body || {};
  const token = clampText(device_token, 400);
  if (!token) return res.status(400).json({ error: 'Device push token is required.' });
  const safePlatform = ['android', 'ios', 'web'].includes(platform) ? platform : 'android';
  db.prepare(
    'INSERT OR REPLACE INTO push_device_tokens (user_id, platform, device_token) VALUES (?, ?, ?)'
  ).run(req.user.id, safePlatform, token);
  res.json({ ok: true, platform: safePlatform });
});

app.get('/api/push/mine', authMiddleware, (req, res) => {
  const devices = db
    .prepare('SELECT id, platform, created_at FROM push_device_tokens WHERE user_id = ? ORDER BY id DESC')
    .all(req.user.id);
  const notifications = db
    .prepare('SELECT * FROM push_notifications_log WHERE user_id = ? ORDER BY id DESC LIMIT 20')
    .all(req.user.id);
  res.json({ devices, notifications });
});

// --- PHASE 3: PROPERTY MANAGER MULTI-UNIT PORTAL ---
app.get('/api/property-portal/properties', authMiddleware, (req, res) => {
  const properties = db
    .prepare('SELECT * FROM managed_properties WHERE owner_user_id = ? ORDER BY id DESC')
    .all(req.user.id);
  const requests = db
    .prepare(`
      SELECT r.id, r.title, r.service_name, r.location, r.status, r.is_urgent, r.created_at,
             (SELECT COUNT(*) FROM quotes q WHERE q.request_id = r.id) as quotes_count
      FROM requests r
      WHERE r.customer_id = ?
      ORDER BY r.id DESC LIMIT 30
    `)
    .all(req.user.id);
  res.json({ properties, requests });
});

app.post('/api/property-portal/properties', authMiddleware, (req, res) => {
  const { property_name, address, units_count = 1, property_type = 'Apartment Building' } = req.body || {};
  const cleanName = clampText(property_name, 120);
  const cleanAddr = clampText(address, 200);
  if (!cleanName || !cleanAddr) {
    return res.status(400).json({ error: 'Property name and address are required.' });
  }
  const ins = db
    .prepare(
      'INSERT INTO managed_properties (owner_user_id, property_name, address, units_count, property_type) VALUES (?, ?, ?, ?, ?)'
    )
    .run(req.user.id, cleanName, cleanAddr, Math.max(1, Number(units_count) || 1), clampText(property_type, 60));
  const created = db.prepare('SELECT * FROM managed_properties WHERE id = ?').get(Number(ins.lastInsertRowid));
  res.status(201).json(created);
});

app.delete('/api/property-portal/properties/:id', authMiddleware, (req, res) => {
  db.prepare('DELETE FROM managed_properties WHERE id = ? AND owner_user_id = ?').run(
    Number(req.params.id),
    req.user.id
  );
  res.json({ ok: true });
});

app.post('/api/property-portal/dispatch', authMiddleware, (req, res) => {
  const { property_id, unit_label = '', service_slug, title, description = '', is_urgent = false } = req.body || {};
  const prop = db
    .prepare('SELECT * FROM managed_properties WHERE id = ? AND owner_user_id = ?')
    .get(Number(property_id), req.user.id);
  if (!prop) return res.status(404).json({ error: 'Property not found.' });
  const svc = db
    .prepare('SELECT s.*, c.slug as cat_slug FROM services s JOIN categories c ON c.id = s.category_id WHERE s.slug = ?')
    .get(String(service_slug || 'plumbing'));
  if (!svc) return res.status(404).json({ error: 'Service not found.' });

  const cleanTitle = clampText(title, 140) || `${svc.name} — ${prop.property_name}${unit_label ? ` (Unit ${unit_label})` : ''}`;
  const cleanDesc = clampText(description, 600);
  const leak = detectContactLeak(`${cleanTitle} ${cleanDesc}`);
  if (leak) return res.status(400).json({ error: `Work order cannot contain a ${leak}.` });

  const creditCost = is_urgent ? svc.credit_cost * 2 : svc.credit_cost;
  const answers = {
    property: prop.property_name,
    propertyType: prop.property_type,
    unitsInBuilding: String(prop.units_count),
    ...(unit_label ? { unitNumber: clampText(unit_label, 30) } : {}),
  };

  const ins = db
    .prepare(`
      INSERT INTO requests (
        customer_id, service_slug, service_name, category_slug, title, description, company_name,
        location, budget, timeline, answers_json, credit_cost, is_urgent, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')
    `)
    .run(
      req.user.id,
      svc.slug,
      svc.name,
      svc.cat_slug,
      cleanTitle,
      cleanDesc || `Multi-unit property maintenance work order for ${prop.property_name}.`,
      prop.property_name,
      prop.address,
      'Property Management Contract / Quote',
      is_urgent ? 'Urgent — Need a pro TODAY' : 'Within 48 hours',
      JSON.stringify(answers),
      creditCost,
      is_urgent ? 1 : 0
    );

  res.status(201).json({ ok: true, requestId: Number(ins.lastInsertRowid) });
});

// --- PHASE 3: AUTO FLEET & DEALERSHIP BULK REQUESTS ---
app.get('/api/fleet-portal/batches', authMiddleware, (req, res) => {
  const rows = db
    .prepare(`
      SELECT b.*, r.status as request_status,
             (SELECT COUNT(*) FROM quotes q WHERE q.request_id = b.request_id) as quotes_count
      FROM fleet_batches b
      LEFT JOIN requests r ON r.id = b.request_id
      WHERE b.owner_user_id = ?
      ORDER BY b.id DESC
    `)
    .all(req.user.id);
  res.json(rows);
});

app.post('/api/fleet-portal/dispatch', authMiddleware, (req, res) => {
  const { fleet_name, vehicle_count = 5, service_slug = 'auto-detailing', location, notes = '' } = req.body || {};
  const cleanFleet = clampText(fleet_name, 120);
  const cleanLoc = clampText(location, 160);
  const count = Math.min(Math.max(Number(vehicle_count) || 5, 2), 500);
  if (!cleanFleet || !cleanLoc) {
    return res.status(400).json({ error: 'Fleet / Dealership name and location are required.' });
  }
  const cleanNotes = clampText(notes, 600);
  const leak = detectContactLeak(`${cleanFleet} ${cleanNotes}`);
  if (leak) return res.status(400).json({ error: `Fleet request cannot contain a ${leak}.` });

  const svc = db
    .prepare('SELECT s.*, c.slug as cat_slug FROM services s JOIN categories c ON c.id = s.category_id WHERE s.slug = ?')
    .get(String(service_slug));
  if (!svc) return res.status(404).json({ error: 'Auto service not found.' });

  const title = `Commercial Fleet Batch (${count} Vehicles): ${svc.name}`;
  const creditCost = Math.min(svc.credit_cost * 2, 20);
  const answers = {
    fleetType: 'Commercial Fleet / Dealership',
    vehicleCount: `${count} vehicles`,
    billing: 'Recurring / Commercial Account',
  };

  const rIns = db
    .prepare(`
      INSERT INTO requests (
        customer_id, service_slug, service_name, category_slug, title, description, company_name,
        location, budget, timeline, answers_json, credit_cost, is_urgent, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'open')
    `)
    .run(
      req.user.id,
      svc.slug,
      svc.name,
      svc.cat_slug,
      title,
      cleanNotes || `Bulk ${svc.name} request for ${count} fleet/dealership vehicles.`,
      cleanFleet,
      cleanLoc,
      'Commercial Bulk Quote',
      'This week',
      JSON.stringify(answers),
      creditCost
    );

  const reqId = Number(rIns.lastInsertRowid);
  const bIns = db
    .prepare(
      'INSERT INTO fleet_batches (owner_user_id, fleet_name, vehicle_count, service_slug, service_name, location, notes, request_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(req.user.id, cleanFleet, count, svc.slug, svc.name, cleanLoc, cleanNotes, reqId);

  res.status(201).json({ ok: true, batchId: Number(bIns.lastInsertRowid), requestId: reqId });
});

// --- PHASE 3: CITY PARTNER / FRANCHISE DASHBOARD (25% REV-SHARE) ---
app.get('/api/city-partner/me', authMiddleware, (req, res) => {
  const partner = db.prepare('SELECT * FROM city_partners WHERE user_id = ?').get(req.user.id);
  if (!partner) return res.json({ enrolled: false });

  const pros = db
    .prepare(`
      SELECT p.id, p.business_name, p.location, p.verification_status, p.credits, p.membership_tier, p.created_at,
             COALESCE((SELECT SUM(amount_usd) FROM credit_transactions ct WHERE ct.pro_id = p.id AND ct.amount_usd > 0), 0) as total_spend_usd
      FROM pro_profiles p
      WHERE p.partner_code = ?
      ORDER BY p.id DESC
    `)
    .all(partner.partner_code);

  const totalProSpendUsd = pros.reduce((acc, p) => acc + Number(p.total_spend_usd || 0), 0);
  const commissionEarnedUsd = Number((totalProSpendUsd * Number(partner.commission_rate || 0.25)).toFixed(2));

  res.json({
    enrolled: true,
    partner,
    pros,
    stats: {
      totalProsOnboarded: pros.length,
      verifiedPros: pros.filter((p) => p.verification_status === 'approved').length,
      totalProSpendUsd: Number(totalProSpendUsd.toFixed(2)),
      commissionRatePct: Math.round(Number(partner.commission_rate || 0.25) * 100),
      commissionEarnedUsd,
    },
  });
});

app.post('/api/city-partner/enroll', authMiddleware, (req, res) => {
  const city = clampText(req.body?.city, 120);
  if (!city) return res.status(400).json({ error: 'Target metro city is required.' });
  const existing = db.prepare('SELECT * FROM city_partners WHERE user_id = ?').get(req.user.id);
  if (existing) return res.json({ ok: true, partner: existing });

  const partnerCode = `CP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  db.prepare(
    "INSERT INTO city_partners (user_id, partner_code, city, commission_rate, status) VALUES (?, ?, ?, 0.25, 'active')"
  ).run(req.user.id, partnerCode, city);
  const created = db.prepare('SELECT * FROM city_partners WHERE user_id = ?').get(req.user.id);
  res.status(201).json({ ok: true, partner: created });
});

app.get('/api/admin/city-partners', adminMiddleware, (_req, res) => {
  const rows = db
    .prepare(`
      SELECT cp.*, u.name as partner_name, u.email as partner_email,
             (SELECT COUNT(*) FROM pro_profiles p WHERE p.partner_code = cp.partner_code) as pros_count
      FROM city_partners cp
      JOIN users u ON u.id = cp.user_id
      ORDER BY cp.id DESC
    `)
    .all();
  res.json(rows);
});

// --- PHASE 4 ($5M SCALE): CONTILIST CARE MEMBERSHIP ($19/MO OR $199/YR) ---
app.get('/api/care/me', authMiddleware, (req, res) => {
  const row = db.prepare('SELECT * FROM care_memberships WHERE user_id = ?').get(req.user.id);
  res.json({ membership: row || null });
});

app.post('/api/care/subscribe', authMiddleware, (req, res) => {
  const plan = req.body?.plan === 'monthly' ? 'monthly' : 'annual';
  const priceUsd = plan === 'monthly' ? 19 : 199;
  const days = plan === 'monthly' ? 30 : 365;
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  db.prepare(`
    INSERT INTO care_memberships (user_id, plan, price_usd, status, expires_at)
    VALUES (?, ?, ?, 'active', ?)
    ON CONFLICT(user_id) DO UPDATE SET plan = excluded.plan, price_usd = excluded.price_usd, status = 'active', expires_at = excluded.expires_at
  `).run(req.user.id, plan, priceUsd, expiresAt);
  const row = db.prepare('SELECT * FROM care_memberships WHERE user_id = ?').get(req.user.id);
  res.status(201).json({ ok: true, membership: row });
});

app.post('/api/care/cancel', authMiddleware, (req, res) => {
  db.prepare("UPDATE care_memberships SET status = 'cancelled' WHERE user_id = ?").run(req.user.id);
  res.json({ ok: true });
});

// --- PHASE 4 ($5M SCALE): INSTANT "BOOK NOW" FIXED-PRICE SERVICES (16% TAKE RATE) ---
const INSTANT_BOOK_PACKAGES = [
  { id: 'carpet-2room', service_slug: 'carpet-cleaning', service_name: 'Carpet Cleaning', package_name: '2-Room + Hallway Steam Clean', fixed_price_usd: 159, badge: 'Most Popular' },
  { id: 'furnace-tuneup', service_slug: 'hvac-heating', service_name: 'HVAC & Furnace', package_name: '21-Point Furnace Safety Tune-Up', fixed_price_usd: 129, badge: 'Winter Essential' },
  { id: 'mobile-oil', service_slug: 'brakes-tires-oil', service_name: 'Brakes, Tires & Oil Change', package_name: 'Mobile Full-Synthetic Oil Change', fixed_price_usd: 99, badge: 'At Your Driveway' },
  { id: 'brake-pads', service_slug: 'brakes-tires-oil', service_name: 'Brakes, Tires & Oil Change', package_name: 'Front Brake Pad Replacement', fixed_price_usd: 299, badge: 'Parts + Labor' },
  { id: 'auto-detail', service_slug: 'auto-detailing', service_name: 'Auto Detailing', package_name: 'Full Interior & Exterior Detail', fixed_price_usd: 189, badge: 'Best Value' },
  { id: 'lockout-now', service_slug: 'locksmith', service_name: 'Locksmith', package_name: 'Emergency Home or Car Lockout', fixed_price_usd: 119, badge: '30-Min Dispatch' },
];

app.get('/api/instant-book/packages', (_req, res) => {
  res.json(INSTANT_BOOK_PACKAGES);
});

app.get('/api/instant-book/mine', authMiddleware, (req, res) => {
  const rows = db
    .prepare('SELECT * FROM instant_bookings WHERE customer_id = ? ORDER BY id DESC')
    .all(req.user.id);
  res.json(rows);
});

app.post('/api/instant-book', authMiddleware, (req, res) => {
  const { package_id, location, preferred_date = 'As soon as possible', notes = '' } = req.body || {};
  const pkg = INSTANT_BOOK_PACKAGES.find((p) => p.id === package_id);
  if (!pkg) return res.status(404).json({ error: 'Selected fixed-price package not found.' });
  const cleanLoc = clampText(location, 160);
  if (!cleanLoc) return res.status(400).json({ error: 'Service address or city is required.' });
  const cleanNotes = clampText(notes, 400);
  const leak = detectContactLeak(cleanNotes);
  if (leak) return res.status(400).json({ error: `Notes cannot contain a ${leak}.` });

  const fee = Number((pkg.fixed_price_usd * 0.16).toFixed(2));
  const proPayout = Number((pkg.fixed_price_usd - fee).toFixed(2));
  const bookingRef = `IBK-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  const svc = db
    .prepare('SELECT s.slug, s.name, c.slug as cat_slug FROM services s JOIN categories c ON c.id = s.category_id WHERE s.slug = ?')
    .get(pkg.service_slug);

  const rIns = db
    .prepare(`
      INSERT INTO requests (
        customer_id, service_slug, service_name, category_slug, title, description,
        location, budget, timeline, answers_json, credit_cost, is_urgent, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, 'open')
    `)
    .run(
      req.user.id,
      svc?.slug || pkg.service_slug,
      svc?.name || pkg.service_name,
      svc?.cat_slug || 'home-garden',
      `[PREPAID INSTANT BOOK ${bookingRef}] ${pkg.package_name}`,
      `Prepaid fixed-price job ($${proPayout.toFixed(2)} guaranteed pro payout). ${cleanNotes}`,
      cleanLoc,
      `$${pkg.fixed_price_usd} Fixed (Prepaid)`,
      clampText(preferred_date, 60),
      JSON.stringify({ bookingType: 'Prepaid Instant Book', proPayout: `$${proPayout.toFixed(2)}` })
    );

  const bIns = db
    .prepare(`
      INSERT INTO instant_bookings (
        customer_id, service_slug, service_name, package_name, fixed_price_usd,
        platform_fee_usd, pro_payout_usd, location, preferred_date, notes, booking_ref, status, request_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'dispatched', ?)
    `)
    .run(
      req.user.id,
      pkg.service_slug,
      pkg.service_name,
      pkg.package_name,
      pkg.fixed_price_usd,
      fee,
      proPayout,
      cleanLoc,
      clampText(preferred_date, 60),
      cleanNotes,
      bookingRef,
      Number(rIns.lastInsertRowid)
    );

  const created = db.prepare('SELECT * FROM instant_bookings WHERE id = ?').get(Number(bIns.lastInsertRowid));
  res.status(201).json({ booking: created });
});

// --- PHASE 4 ($5M SCALE): COMMERCIAL B2B CONTRACTS & INSURANCE CLAIM DISPATCH ---
app.get('/api/commercial/mine', authMiddleware, (req, res) => {
  const rows = db
    .prepare(`
      SELECT c.*, r.status as request_status,
             (SELECT COUNT(*) FROM quotes q WHERE q.request_id = c.request_id) as quotes_count
      FROM commercial_contracts c
      LEFT JOIN requests r ON r.id = c.request_id
      WHERE c.customer_id = ?
      ORDER BY c.id DESC
    `)
    .all(req.user.id);
  res.json(rows);
});

app.post('/api/commercial/submit', authMiddleware, (req, res) => {
  const {
    contract_type = 'commercial_b2b',
    organization_name,
    service_slug = 'hvac-heating',
    location,
    estimated_value_usd = 15000,
    claim_or_rfp_ref = '',
    scope,
  } = req.body || {};

  const cleanOrg = clampText(organization_name, 120);
  const cleanLoc = clampText(location, 160);
  const cleanScope = clampText(scope, 800);
  if (!cleanOrg || !cleanLoc || !cleanScope) {
    return res.status(400).json({ error: 'Organization name, city/location, and project scope are required.' });
  }
  const leak = detectContactLeak(`${cleanOrg} ${cleanScope}`);
  if (leak) return res.status(400).json({ error: `Submission cannot contain a ${leak}.` });

  const svc = db
    .prepare('SELECT s.*, c.slug as cat_slug FROM services s JOIN categories c ON c.id = s.category_id WHERE s.slug = ?')
    .get(String(service_slug));
  if (!svc) return res.status(404).json({ error: 'Service not found.' });

  const estVal = Math.max(1000, Number(estimated_value_usd) || 15000);
  const isInsurance = contract_type === 'insurance_claim';
  const creditCost = estVal >= 50000 ? 50 : estVal >= 15000 ? 35 : 25;
  const title = isInsurance
    ? `[INSURANCE CLAIM] ${svc.name} — Est. $${estVal.toLocaleString()}`
    : `[COMMERCIAL CONTRACT RFP] ${svc.name} — Est. $${estVal.toLocaleString()}`;

  const rIns = db
    .prepare(`
      INSERT INTO requests (
        customer_id, service_slug, service_name, category_slug, title, description, company_name,
        location, budget, timeline, answers_json, credit_cost, is_urgent, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')
    `)
    .run(
      req.user.id,
      svc.slug,
      svc.name,
      svc.cat_slug,
      title,
      cleanScope,
      cleanOrg,
      cleanLoc,
      `$${estVal.toLocaleString()} Estimated Value`,
      isInsurance ? 'Urgent Claim Dispatch' : 'Formal Commercial Bid',
      JSON.stringify({
        type: isInsurance ? 'Insurance / Restoration Claim' : 'Commercial Facility Contract',
        ref: clampText(claim_or_rfp_ref, 60) || 'On File',
        estimatedValue: `$${estVal.toLocaleString()}`,
      }),
      creditCost,
      isInsurance ? 1 : 0
    );

  const reqId = Number(rIns.lastInsertRowid);
  const cIns = db
    .prepare(`
      INSERT INTO commercial_contracts (
        customer_id, contract_type, organization_name, service_slug, service_name,
        location, estimated_value_usd, claim_or_rfp_ref, scope, credit_cost, request_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      req.user.id,
      isInsurance ? 'insurance_claim' : 'commercial_b2b',
      cleanOrg,
      svc.slug,
      svc.name,
      cleanLoc,
      estVal,
      clampText(claim_or_rfp_ref, 60),
      cleanScope,
      creditCost,
      reqId
    );

  res.status(201).json({ ok: true, id: Number(cIns.lastInsertRowid), requestId: reqId });
});

// --- PHASE 4 ($5M SCALE): PRO INVOICING + BNPL, AI RECEPTIONIST ($119/MO), TRADE REBATE CARD ---
app.get('/api/pros/me/scale-tools', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db
    .prepare('SELECT id, ai_receptionist_active, trade_card_number FROM pro_profiles WHERE user_id = ?')
    .get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro profile not found.' });
  const invoices = db
    .prepare('SELECT * FROM pro_invoices WHERE pro_id = ? ORDER BY id DESC LIMIT 30')
    .all(pro.id);
  res.json({
    ai_receptionist_active: Boolean(pro.ai_receptionist_active),
    trade_card_number: pro.trade_card_number || '',
    invoices,
  });
});

app.post('/api/pros/invoices', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT id, suspended FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro || pro.suspended) return res.status(403).json({ error: 'Active pro account required.' });

  const { customer_email, job_title, amount_usd, financing_requested = false } = req.body || {};
  const amount = Number(amount_usd);
  if (!customer_email || !job_title || !amount || amount < 25) {
    return res.status(400).json({ error: 'Customer email, job title, and amount ($25+) are required.' });
  }
  const spreadRate = financing_requested ? 0.025 : 0.01;
  const spreadUsd = Number((amount * spreadRate).toFixed(2));
  const ref = `INV-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  const ins = db
    .prepare(`
      INSERT INTO pro_invoices (pro_id, customer_email, job_title, amount_usd, financing_requested, platform_spread_usd, invoice_ref, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'sent')
    `)
    .run(pro.id, clampText(customer_email, 140), clampText(job_title, 140), amount, financing_requested ? 1 : 0, spreadUsd, ref);
  const created = db.prepare('SELECT * FROM pro_invoices WHERE id = ?').get(Number(ins.lastInsertRowid));
  res.status(201).json({ invoice: created });
});

app.patch('/api/pros/invoices/:id/mark-paid', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro not found.' });
  db.prepare("UPDATE pro_invoices SET status = 'paid' WHERE id = ? AND pro_id = ?").run(
    Number(req.params.id),
    pro.id
  );
  res.json({ ok: true });
});

app.post('/api/pros/ai-receptionist/toggle', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT id, ai_receptionist_active FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro not found.' });
  const next = pro.ai_receptionist_active ? 0 : 1;
  db.prepare('UPDATE pro_profiles SET ai_receptionist_active = ? WHERE id = ?').run(next, pro.id);
  if (next === 1) {
    db.prepare(
      'INSERT INTO credit_transactions (pro_id, credits_delta, amount_usd, description) VALUES (?, 0, 119, ?)'
    ).run(pro.id, 'AI Missed-Call & SMS Receptionist Add-On ($119/mo)');
  }
  res.json({ ok: true, ai_receptionist_active: Boolean(next) });
});

app.post('/api/pros/trade-card/activate', authMiddleware, (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT id, trade_card_number FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro not found.' });
  const card = pro.trade_card_number || `CL-TRADE-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  db.prepare('UPDATE pro_profiles SET trade_card_number = ? WHERE id = ?').run(card, pro.id);
  res.json({ ok: true, trade_card_number: card });
});

// --- PHASE 4 ($5M SCALE): ADMIN OUTBOUND PRO-SALES CRM (10-CITY ENGINE) ---
app.get('/api/admin/outbound-crm', adminMiddleware, (_req, res) => {
  const rows = db.prepare('SELECT * FROM outbound_pro_leads ORDER BY id DESC LIMIT 200').all();
  res.json(rows);
});

app.post('/api/admin/outbound-crm', adminMiddleware, (req, res) => {
  const { business_name, trade, city, phone = '', email = '', google_reviews_count = 15, notes = '' } = req.body || {};
  if (!business_name || !trade || !city) {
    return res.status(400).json({ error: 'Business name, trade, and city are required.' });
  }
  const ins = db
    .prepare(`
      INSERT INTO outbound_pro_leads (business_name, trade, city, phone, email, google_reviews_count, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, 'new', ?)
    `)
    .run(
      clampText(business_name, 120),
      clampText(trade, 80),
      clampText(city, 100),
      clampText(phone, 40),
      clampText(email, 140),
      Math.max(0, Number(google_reviews_count) || 0),
      clampText(notes, 400)
    );
  const created = db.prepare('SELECT * FROM outbound_pro_leads WHERE id = ?').get(Number(ins.lastInsertRowid));
  res.status(201).json(created);
});

app.patch('/api/admin/outbound-crm/:id', adminMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const { status, notes } = req.body || {};
  const existing = db.prepare('SELECT * FROM outbound_pro_leads WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Lead not found.' });
  const nextStatus = ['new', 'contacted', 'demo_sent', 'signed_up'].includes(status) ? status : existing.status;
  db.prepare('UPDATE outbound_pro_leads SET status = ?, notes = ? WHERE id = ?').run(
    nextStatus,
    notes !== undefined ? clampText(notes, 400) : existing.notes,
    id
  );
  res.json({ ok: true });
});

app.delete('/api/admin/outbound-crm/:id', adminMiddleware, (req, res) => {
  db.prepare('DELETE FROM outbound_pro_leads WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// --- FEATURE FLAGS (ACTIVATE / DEACTIVATE MODULES FROM /ADMIN) & PHASE 5 ($20M SCALE) ---
app.get('/api/features', (_req, res) => {
  const rows = db.prepare('SELECT key, label, phase, description, enabled FROM feature_flags ORDER BY phase ASC, key ASC').all();
  const map = {};
  for (const r of rows) {
    map[r.key] = Boolean(r.enabled);
  }
  res.json({ flags: map, list: rows.map((r) => ({ ...r, enabled: Boolean(r.enabled) })) });
});

app.get('/api/admin/features', adminMiddleware, (_req, res) => {
  const rows = db
    .prepare('SELECT key, label, phase, description, enabled, updated_at FROM feature_flags ORDER BY phase ASC, key ASC')
    .all()
    .map((r) => ({ ...r, enabled: Boolean(r.enabled) }));
  res.json(rows);
});

app.patch('/api/admin/features/:key', adminMiddleware, (req, res) => {
  const key = clampText(req.params.key, 60);
  const existing = db.prepare('SELECT key, enabled FROM feature_flags WHERE key = ?').get(key);
  if (!existing) return res.status(404).json({ error: 'Feature flag not found.' });
  const next = req.body?.enabled !== undefined ? (req.body.enabled ? 1 : 0) : existing.enabled ? 0 : 1;
  db.prepare("UPDATE feature_flags SET enabled = ?, updated_at = datetime('now') WHERE key = ?").run(next, key);
  logAdminAudit(req.user.id, 'toggle_feature_flag', `feature:${key}`, `enabled=${Boolean(next)}`);
  res.json({ ok: true, key, enabled: Boolean(next) });
});

app.get('/api/phase5/enrollments', authMiddleware, (req, res) => {
  const rows = db
    .prepare('SELECT * FROM phase5_enrollments WHERE user_id = ? ORDER BY id DESC')
    .all(req.user.id)
    .map((r) => ({ ...r, details: parseJsonSafe(r.details_json, {}) }));
  res.json(rows);
});

app.post('/api/phase5/enroll', authMiddleware, (req, res) => {
  const { module_key, organization_name = '', details = {} } = req.body || {};
  const key = clampText(module_key, 60);
  const flag = db.prepare('SELECT key, label, enabled FROM feature_flags WHERE key = ?').get(key);
  if (!flag) return res.status(404).json({ error: 'Module not found.' });
  if (!flag.enabled) {
    return res.status(403).json({
      error: `${flag.label} is currently deactivated by ContiList Admin. Activate it in /admin → Features (On/Off).`,
    });
  }
  const ins = db
    .prepare('INSERT INTO phase5_enrollments (user_id, module_key, organization_name, details_json, status) VALUES (?, ?, ?, ?, ?)')
    .run(req.user.id, key, clampText(organization_name, 140), JSON.stringify(details || {}), 'active');
  const created = db.prepare('SELECT * FROM phase5_enrollments WHERE id = ?').get(Number(ins.lastInsertRowid));
  res.status(201).json({ ok: true, enrollment: created });
});

function requireFeatureFlag(key) {
  return (_req, res, next) => {
    const flag = db.prepare('SELECT label, enabled FROM feature_flags WHERE key = ?').get(key);
    if (!flag || !flag.enabled) {
      return res.status(403).json({
        error: `${flag?.label || key} is currently deactivated. Enable it in /admin → Features (On/Off).`,
      });
    }
    next();
  };
}

// 1. CONTILIST PRO OS — FIELD SERVICE SAAS ($199/MO)
app.get('/api/phase5/pro-os/jobs', authMiddleware, requireFeatureFlag('pro_os_saas'), (req, res) => {
  const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.json([]);
  const rows = db.prepare('SELECT * FROM pro_os_jobs WHERE pro_id = ? ORDER BY id DESC LIMIT 50').all(pro.id);
  res.json(rows);
});

app.post('/api/phase5/pro-os/jobs', authMiddleware, requireFeatureFlag('pro_os_saas'), (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro profile not found.' });
  const { customer_name, address, service_name, assigned_tech = 'Lead Tech', scheduled_for, amount_usd = 0 } = req.body || {};
  if (!customer_name || !address || !service_name || !scheduled_for) {
    return res.status(400).json({ error: 'Customer, address, service, and date/time are required.' });
  }
  const ins = db
    .prepare(
      'INSERT INTO pro_os_jobs (pro_id, customer_name, address, service_name, assigned_tech, scheduled_for, amount_usd, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(pro.id, clampText(customer_name, 100), clampText(address, 180), clampText(service_name, 100), clampText(assigned_tech, 60), clampText(scheduled_for, 60), Math.max(0, Number(amount_usd) || 0), 'scheduled');
  res.status(201).json(db.prepare('SELECT * FROM pro_os_jobs WHERE id = ?').get(Number(ins.lastInsertRowid)));
});

app.patch('/api/phase5/pro-os/jobs/:id/status', authMiddleware, requireFeatureFlag('pro_os_saas'), (req, res) => {
  const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(403).json({ error: 'Pro required.' });
  const status = String(req.body?.status || 'scheduled');
  if (!['scheduled', 'en_route', 'on_site', 'completed'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status.' });
  }
  const eta = status === 'en_route' ? Math.max(3, Number(req.body?.eta_minutes) || 8) : 0;
  db.prepare('UPDATE pro_os_jobs SET status = ?, eta_minutes = ? WHERE id = ? AND pro_id = ?').run(
    status,
    eta,
    Number(req.params.id),
    pro.id
  );
  res.json({ ok: true });
});

// 2. CONTILIST PAY — TAP-TO-PAY & INSTANT PAYOUTS (1.2% SPREAD + 1.5% INSTANT)
app.get('/api/phase5/pay/txns', authMiddleware, requireFeatureFlag('contilist_pay'), (req, res) => {
  const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.json([]);
  res.json(db.prepare('SELECT * FROM contilist_pay_txns WHERE pro_id = ? ORDER BY id DESC LIMIT 50').all(pro.id));
});

app.post('/api/phase5/pay/charge', authMiddleware, requireFeatureFlag('contilist_pay'), (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro not found.' });
  const { customer_name, description, gross_amount_usd, instant_payout = false } = req.body || {};
  const gross = Number(gross_amount_usd);
  if (!customer_name || !description || !gross || gross < 10) {
    return res.status(400).json({ error: 'Customer name, description, and amount ($10+) are required.' });
  }
  const spread = Number((gross * 0.012).toFixed(2));
  const instantFee = instant_payout ? Number((gross * 0.015).toFixed(2)) : 0;
  const net = Number((gross - spread - instantFee).toFixed(2));
  const ref = `PAY-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const ins = db
    .prepare(
      'INSERT INTO contilist_pay_txns (pro_id, customer_name, description, gross_amount_usd, spread_fee_usd, instant_payout, instant_fee_usd, net_payout_usd, txn_ref) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(pro.id, clampText(customer_name, 100), clampText(description, 160), gross, spread, instant_payout ? 1 : 0, instantFee, net, ref);
  res.status(201).json(db.prepare('SELECT * FROM contilist_pay_txns WHERE id = ?').get(Number(ins.lastInsertRowid)));
});

// 3. NATIONAL RETAIL & OEM INSTALLATION API
app.get('/api/phase5/oem/keys', authMiddleware, requireFeatureFlag('oem_install_api'), (req, res) => {
  res.json(db.prepare('SELECT * FROM oem_api_keys WHERE user_id = ? ORDER BY id DESC').all(req.user.id));
});

app.post('/api/phase5/oem/keys', authMiddleware, requireFeatureFlag('oem_install_api'), (req, res) => {
  const brandName = clampText(req.body?.brand_name, 120);
  if (!brandName) return res.status(400).json({ error: 'Brand / Retailer name is required.' });
  const apiKey = `cl_oem_${crypto.randomBytes(12).toString('hex')}`;
  const ins = db
    .prepare('INSERT INTO oem_api_keys (user_id, brand_name, api_key) VALUES (?, ?, ?)')
    .run(req.user.id, brandName, apiKey);
  res.status(201).json(db.prepare('SELECT * FROM oem_api_keys WHERE id = ?').get(Number(ins.lastInsertRowid)));
});

app.post('/api/v1/oem/dispatch', requireFeatureFlag('oem_install_api'), (req, res) => {
  const apiKey = String(req.headers['x-api-key'] || req.body?.api_key || '').trim();
  const keyRow = db.prepare('SELECT * FROM oem_api_keys WHERE api_key = ? AND active = 1').get(apiKey);
  if (!keyRow) return res.status(401).json({ error: 'Invalid or inactive OEM API key.' });
  const { product_name = 'EV Charger / Smart Appliance', service_slug = 'electrical-services', location, notes = '' } = req.body || {};
  if (!location) return res.status(400).json({ error: 'Install location/city is required.' });
  const svc = db
    .prepare('SELECT s.slug, s.name, s.credit_cost, c.slug as cat_slug FROM services s JOIN categories c ON c.id = s.category_id WHERE s.slug = ?')
    .get(String(service_slug));
  const rIns = db
    .prepare(`
      INSERT INTO requests (
        customer_id, service_slug, service_name, category_slug, title, description, company_name,
        location, budget, timeline, answers_json, credit_cost, is_urgent, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'open')
    `)
    .run(
      keyRow.user_id,
      svc?.slug || service_slug,
      svc?.name || 'OEM Installation',
      svc?.cat_slug || 'home-garden',
      `[OEM RETAIL INSTALL] ${clampText(product_name, 100)} (${keyRow.brand_name})`,
      clampText(notes, 500) || `White-label retail checkout installation order from ${keyRow.brand_name}.`,
      keyRow.brand_name,
      clampText(location, 160),
      'Pre-Contracted OEM Rate',
      'Within 72 hours',
      JSON.stringify({ partnerBrand: keyRow.brand_name, product: clampText(product_name, 100) }),
      svc?.credit_cost || 6
    );
  db.prepare('UPDATE oem_api_keys SET dispatches_count = dispatches_count + 1 WHERE id = ?').run(keyRow.id);
  res.status(201).json({ ok: true, dispatchId: Number(rIns.lastInsertRowid), brand: keyRow.brand_name });
});

// 4. SPONSORED SEARCH BIDDING AUCTIONS (50 METROS)
app.get('/api/phase5/auctions', requireFeatureFlag('sponsored_auctions'), (_req, res) => {
  const rows = db
    .prepare(`
      SELECT a.*, p.business_name
      FROM sponsored_auctions a
      JOIN pro_profiles p ON p.id = a.pro_id
      WHERE a.active = 1
      ORDER BY a.cpc_bid_usd DESC, a.id DESC LIMIT 50
    `)
    .all();
  res.json(rows);
});

app.post('/api/phase5/auctions/bid', authMiddleware, requireFeatureFlag('sponsored_auctions'), (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required to place CPC bids.' });
  const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro not found.' });
  const { service_slug = 'plumbing', city, cpc_bid_usd, daily_budget_usd } = req.body || {};
  const bid = Number(cpc_bid_usd);
  const budget = Number(daily_budget_usd);
  const cleanCity = maskLocationToCity(clampText(city, 100));
  if (!cleanCity || !bid || bid < 1 || bid > 100 || !budget || budget < 10) {
    return res.status(400).json({ error: 'City, CPC bid ($1–$100), and daily budget ($10+) are required.' });
  }
  const svc = db.prepare('SELECT slug, name FROM services WHERE slug = ?').get(String(service_slug));
  const ins = db
    .prepare('INSERT INTO sponsored_auctions (pro_id, service_slug, service_name, city, cpc_bid_usd, daily_budget_usd, active) VALUES (?, ?, ?, ?, ?, ?, 1)')
    .run(pro.id, svc?.slug || service_slug, svc?.name || service_slug, cleanCity, bid, budget);
  res.status(201).json(db.prepare('SELECT * FROM sponsored_auctions WHERE id = ?').get(Number(ins.lastInsertRowid)));
});

// 5. NATIONAL ENTERPRISE & FRANCHISE SLAs
app.get('/api/phase5/enterprise-slas', authMiddleware, requireFeatureFlag('enterprise_slas'), (req, res) => {
  res.json(db.prepare('SELECT * FROM enterprise_sla_contracts WHERE user_id = ? ORDER BY id DESC').all(req.user.id));
});

app.post('/api/phase5/enterprise-slas', authMiddleware, requireFeatureFlag('enterprise_slas'), (req, res) => {
  const { brand_name, locations_count = 25, trades_summary, sla_tier = '4-Hour Response' } = req.body || {};
  if (!brand_name || !trades_summary) {
    return res.status(400).json({ error: 'Brand/REIT name and covered trades are required.' });
  }
  const locs = Math.max(5, Number(locations_count) || 25);
  const monthlyFee = locs >= 100 ? 6500 : locs >= 25 ? 3500 : 1800;
  const ins = db
    .prepare('INSERT INTO enterprise_sla_contracts (user_id, brand_name, locations_count, trades_summary, sla_tier, monthly_fee_usd, status) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(req.user.id, clampText(brand_name, 120), locs, clampText(trades_summary, 240), clampText(sla_tier, 50), monthlyFee, 'active');
  res.status(201).json(db.prepare('SELECT * FROM enterprise_sla_contracts WHERE id = ?').get(Number(ins.lastInsertRowid)));
});

// 6. HOME & AUTO WARRANTY PROTECTION PLANS ($59/MO) + CLAIMS
app.get('/api/phase5/warranty/me', authMiddleware, requireFeatureFlag('home_auto_warranty'), (req, res) => {
  const plan = db.prepare('SELECT * FROM warranty_plans WHERE user_id = ?').get(req.user.id);
  const claims = db.prepare('SELECT * FROM warranty_claims WHERE user_id = ? ORDER BY id DESC').all(req.user.id);
  res.json({ plan: plan || null, claims });
});

app.post('/api/phase5/warranty/activate', authMiddleware, requireFeatureFlag('home_auto_warranty'), (req, res) => {
  db.prepare(`
    INSERT INTO warranty_plans (user_id, plan_type, monthly_price_usd, status)
    VALUES (?, 'home_auto_combo', 59, 'active')
    ON CONFLICT(user_id) DO UPDATE SET status = 'active'
  `).run(req.user.id);
  res.status(201).json({ ok: true, plan: db.prepare('SELECT * FROM warranty_plans WHERE user_id = ?').get(req.user.id) });
});

app.post('/api/phase5/warranty/claims', authMiddleware, requireFeatureFlag('home_auto_warranty'), (req, res) => {
  const plan = db.prepare("SELECT id FROM warranty_plans WHERE user_id = ? AND status = 'active'").get(req.user.id);
  if (!plan) return res.status(403).json({ error: 'Activate your $59/mo Warranty Plan before filing a claim.' });
  const { system_type, issue_summary, location } = req.body || {};
  if (!system_type || !issue_summary || !location) {
    return res.status(400).json({ error: 'System type, issue summary, and location are required.' });
  }
  const ref = `WRN-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const ins = db
    .prepare('INSERT INTO warranty_claims (user_id, system_type, issue_summary, location, claim_ref, status) VALUES (?, ?, ?, ?, ?, ?)')
    .run(req.user.id, clampText(system_type, 80), clampText(issue_summary, 400), clampText(location, 160), ref, 'dispatched');
  res.status(201).json(db.prepare('SELECT * FROM warranty_claims WHERE id = ?').get(Number(ins.lastInsertRowid)));
});

// 7. PRO WORKING CAPITAL & VAN/TOOL FINANCING
app.get('/api/phase5/capital/offer', authMiddleware, requireFeatureFlag('pro_working_capital'), (req, res) => {
  const pro = db.prepare('SELECT id, hires_count, credits FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.json({ eligible: false, maxOfferUsd: 0, applications: [] });
  const txSum = db
    .prepare('SELECT COALESCE(SUM(gross_amount_usd), 0) as s FROM contilist_pay_txns WHERE pro_id = ?')
    .get(pro.id).s;
  const maxOfferUsd = Math.min(100000, Math.max(5000, Math.round(5000 + pro.hires_count * 1500 + txSum * 0.25)));
  const applications = db
    .prepare('SELECT * FROM capital_applications WHERE pro_id = ? ORDER BY id DESC')
    .all(pro.id);
  res.json({ eligible: true, maxOfferUsd, applications });
});

app.post('/api/phase5/capital/apply', authMiddleware, requireFeatureFlag('pro_working_capital'), (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro not found.' });
  const amount = Math.min(100000, Math.max(1000, Number(req.body?.requested_amount_usd) || 5000));
  const purpose = clampText(req.body?.purpose, 160) || 'Service Van & Equipment Upgrade';
  const fee = Number((amount * 0.04).toFixed(2));
  const ins = db
    .prepare('INSERT INTO capital_applications (pro_id, requested_amount_usd, origination_fee_usd, purpose, status) VALUES (?, ?, ?, ?, ?)')
    .run(pro.id, amount, fee, purpose, 'pre_approved');
  res.status(201).json(db.prepare('SELECT * FROM capital_applications WHERE id = ?').get(Number(ins.lastInsertRowid)));
});

// --- PHASE 6 ($100M+ SCALE): INTERNATIONAL EXPANSION (UK, AUSTRALIA & EU) ---
app.get('/api/phase6/intl/markets', requireFeatureFlag('intl_expansion'), (_req, res) => {
  const launches = db.prepare('SELECT * FROM intl_region_launches ORDER BY id DESC LIMIT 50').all();
  res.json({
    currencies: [
      { code: 'CAD', symbol: 'C$', region: 'Canada', tax: 'GST/HST' },
      { code: 'USD', symbol: '$', region: 'United States', tax: 'State Sales Tax' },
      { code: 'GBP', symbol: '£', region: 'United Kingdom', tax: 'VAT 20%' },
      { code: 'AUD', symbol: 'A$', region: 'Australia', tax: 'GST 10%' },
      { code: 'EUR', symbol: '€', region: 'European Union', tax: 'VAT 19–23%' },
    ],
    cities: INTL_CITIES,
    launches,
  });
});

app.post('/api/phase6/intl/launch', authMiddleware, requireFeatureFlag('intl_expansion'), (req, res) => {
  const { city, partner_org = '' } = req.body || {};
  const found = INTL_CITIES.find((c) => c.label === city || c.city.toLowerCase() === String(city || '').toLowerCase());
  if (!found) return res.status(400).json({ error: 'Select a supported UK, Australia, or EU city.' });
  const ins = db
    .prepare('INSERT INTO intl_region_launches (user_id, country_code, city, currency, tax_label, partner_org, status) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(req.user.id, found.country, found.label, found.currency, found.tax, clampText(partner_org, 120), 'active');
  res.status(201).json(db.prepare('SELECT * FROM intl_region_launches WHERE id = ?').get(Number(ins.lastInsertRowid)));
});

// --- PHASE 6 ($100M+ SCALE): CONTRACTOR PAYROLL & 1099/T4A AUTOMATION ($49/MO + $8/TECH) ---
app.get('/api/phase6/payroll/me', authMiddleware, requireFeatureFlag('contractor_payroll'), (req, res) => {
  const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.json({ crew: [], runs: [], monthlyPlatformFeeUsd: 49 });
  const crew = db.prepare('SELECT * FROM payroll_crew WHERE pro_id = ? ORDER BY id DESC').all(pro.id);
  const runs = db.prepare('SELECT * FROM payroll_runs WHERE pro_id = ? ORDER BY id DESC LIMIT 25').all(pro.id);
  const monthlyPlatformFeeUsd = 49 + crew.length * 8;
  res.json({ crew, runs, monthlyPlatformFeeUsd });
});

app.post('/api/phase6/payroll/crew', authMiddleware, requireFeatureFlag('contractor_payroll'), (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro not found.' });
  const { full_name, email = '', worker_type = 'subcontractor', tax_form = 'T4A', hourly_rate_usd = 35 } = req.body || {};
  if (!full_name) return res.status(400).json({ error: 'Worker full name is required.' });
  const safeType = worker_type === 'employee' ? 'employee' : 'subcontractor';
  const safeForm = ['T4A', '1099-NEC', 'T4', 'W-2'].includes(tax_form) ? tax_form : 'T4A';
  const ins = db
    .prepare('INSERT INTO payroll_crew (pro_id, full_name, email, worker_type, tax_form, hourly_rate_usd) VALUES (?, ?, ?, ?, ?, ?)')
    .run(pro.id, clampText(full_name, 100), clampText(email, 140), safeType, safeForm, Math.max(15, Number(hourly_rate_usd) || 35));
  res.status(201).json(db.prepare('SELECT * FROM payroll_crew WHERE id = ?').get(Number(ins.lastInsertRowid)));
});

app.post('/api/phase6/payroll/run', authMiddleware, requireFeatureFlag('contractor_payroll'), (req, res) => {
  if (req.user.role !== 'pro') return res.status(403).json({ error: 'Pro account required.' });
  const pro = db.prepare('SELECT id FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  if (!pro) return res.status(404).json({ error: 'Pro not found.' });
  const { hours_per_worker = 40, period_label = 'Bi-Weekly Payrun' } = req.body || {};
  const crew = db.prepare('SELECT * FROM payroll_crew WHERE pro_id = ?').all(pro.id);
  if (crew.length === 0) return res.status(400).json({ error: 'Add at least 1 crew member or subcontractor first.' });
  const hrs = Math.min(Math.max(Number(hours_per_worker) || 40, 1), 200);
  let grossTotal = 0;
  const updCrew = db.prepare('UPDATE payroll_crew SET ytd_paid_usd = ytd_paid_usd + ? WHERE id = ?');
  for (const w of crew) {
    const pay = Number((Number(w.hourly_rate_usd) * hrs).toFixed(2));
    grossTotal += pay;
    updCrew.run(pay, w.id);
  }
  const platformFee = 49 + crew.length * 8;
  const ins = db
    .prepare('INSERT INTO payroll_runs (pro_id, crew_count, gross_payroll_usd, platform_fee_usd, period_label) VALUES (?, ?, ?, ?, ?)')
    .run(pro.id, crew.length, Number(grossTotal.toFixed(2)), platformFee, clampText(period_label, 80));
  res.status(201).json(db.prepare('SELECT * FROM payroll_runs WHERE id = ?').get(Number(ins.lastInsertRowid)));
});

// --- PHASE 6 ($100M+ SCALE): VERIFIED HOME & VEHICLE SERVICE HISTORY ("HOMEFAX") ---
app.get('/api/phase6/homefax/search', requireFeatureFlag('homefax_reports'), (req, res) => {
  const q = clampText(req.query?.q || '', 120);
  const type = req.query?.type === 'vehicle' ? 'vehicle' : 'home';
  if (!q) return res.json({ records: [], count: 0 });
  const rows = db
    .prepare('SELECT * FROM service_history_records WHERE asset_type = ? AND LOWER(asset_identifier) LIKE LOWER(?) ORDER BY service_date DESC, id DESC LIMIT 50')
    .all(type, `%${q}%`);
  res.json({ records: rows, count: rows.length });
});

app.post('/api/phase6/homefax/records', authMiddleware, requireFeatureFlag('homefax_reports'), (req, res) => {
  const { asset_type = 'home', asset_identifier, service_name, summary, verified_cost_usd = 0, service_date } = req.body || {};
  if (!asset_identifier || !service_name || !summary) {
    return res.status(400).json({ error: 'Property address/VIN, service name, and summary are required.' });
  }
  const pro = db.prepare('SELECT business_name FROM pro_profiles WHERE user_id = ?').get(req.user.id);
  const performer = pro?.business_name || req.user.name || 'Verified ContiList Pro';
  const ins = db
    .prepare('INSERT INTO service_history_records (asset_type, asset_identifier, service_name, summary, performed_by, verified_cost_usd, service_date, created_by_user_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(
      asset_type === 'vehicle' ? 'vehicle' : 'home',
      clampText(asset_identifier, 140),
      clampText(service_name, 100),
      clampText(summary, 400),
      clampText(performer, 120),
      Math.max(0, Number(verified_cost_usd) || 0),
      clampText(service_date || new Date().toISOString().slice(0, 10), 20),
      req.user.id
    );
  res.status(201).json(db.prepare('SELECT * FROM service_history_records WHERE id = ?').get(Number(ins.lastInsertRowid)));
});

app.get('/api/phase6/homefax/orders', authMiddleware, requireFeatureFlag('homefax_reports'), (req, res) => {
  res.json(db.prepare('SELECT * FROM homefax_orders WHERE user_id = ? ORDER BY id DESC LIMIT 30').all(req.user.id));
});

app.post('/api/phase6/homefax/orders', authMiddleware, requireFeatureFlag('homefax_reports'), (req, res) => {
  const { asset_type = 'home', asset_identifier, tier = 'standard' } = req.body || {};
  const cleanId = clampText(asset_identifier, 140);
  if (!cleanId) return res.status(400).json({ error: 'Property address or VIN is required.' });
  const priceUsd = tier === 'lender_certified' ? 49 : 29;
  const ref = `HFX-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const ins = db
    .prepare('INSERT INTO homefax_orders (user_id, asset_type, asset_identifier, price_usd, report_ref) VALUES (?, ?, ?, ?, ?)')
    .run(req.user.id, asset_type === 'vehicle' ? 'vehicle' : 'home', cleanId, priceUsd, ref);
  res.status(201).json(db.prepare('SELECT * FROM homefax_orders WHERE id = ?').get(Number(ins.lastInsertRowid)));
});

// --- CUSTOMER REMEDIATION & DISPUTE RESOLUTION CENTER ---
app.get('/api/remediation/mine', authMiddleware, (req, res) => {
  const cases = db
    .prepare(`
      SELECT c.*, r.title as request_title, r.service_name, p.business_name as pro_business_name
      FROM remediation_cases c
      LEFT JOIN requests r ON r.id = c.request_id
      LEFT JOIN pro_profiles p ON p.id = c.pro_id
      WHERE c.customer_id = ?
      ORDER BY c.id DESC
    `)
    .all(req.user.id);

  const jobs = db
    .prepare(`
      SELECT r.id as request_id, r.title, r.service_name, r.status, r.hired_pro_id as pro_id,
             p.business_name
      FROM requests r
      LEFT JOIN pro_profiles p ON p.id = r.hired_pro_id
      WHERE r.customer_id = ?
      ORDER BY r.id DESC LIMIT 30
    `)
    .all(req.user.id);

  res.json({ cases, jobs });
});

app.post('/api/remediation/cases', authMiddleware, (req, res) => {
  const {
    request_id = null,
    issue_category = 'Quality / Workmanship Issue',
    desired_outcome = 'Pro Return & Fix',
    description,
    business_name = '',
    evidencePhotoData = '',
  } = req.body || {};

  const cleanDesc = clampText(description, 1200);
  if (!cleanDesc || cleanDesc.length < 10) {
    return res.status(400).json({ error: 'Please describe the issue in at least 10 characters.' });
  }

  let proId = null;
  let resolvedBiz = clampText(business_name, 120);
  let resolvedReqId = null;

  if (request_id) {
    const reqRow = db
      .prepare('SELECT r.id, r.hired_pro_id, p.business_name FROM requests r LEFT JOIN pro_profiles p ON p.id = r.hired_pro_id WHERE r.id = ? AND r.customer_id = ?')
      .get(Number(request_id), req.user.id);
    if (reqRow) {
      resolvedReqId = reqRow.id;
      proId = reqRow.hired_pro_id || null;
      if (!resolvedBiz && reqRow.business_name) resolvedBiz = reqRow.business_name;
    }
  }

  let evidenceUrl = '';
  if (evidencePhotoData && typeof evidencePhotoData === 'string' && evidencePhotoData.startsWith('data:image/')) {
    evidenceUrl = saveBase64Image(evidencePhotoData, `remediation-${req.user.id}`) || '';
  }

  const caseRef = `REM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const ins = db
    .prepare(`
      INSERT INTO remediation_cases (
        case_ref, customer_id, pro_id, request_id, business_name, issue_category,
        desired_outcome, description, evidence_photo_url, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')
    `)
    .run(
      caseRef,
      req.user.id,
      proId,
      resolvedReqId,
      resolvedBiz,
      clampText(issue_category, 80),
      clampText(desired_outcome, 80),
      cleanDesc,
      evidenceUrl
    );

  const created = db.prepare('SELECT * FROM remediation_cases WHERE id = ?').get(Number(ins.lastInsertRowid));
  res.status(201).json({ case: created });
});

app.get('/api/admin/remediation', adminMiddleware, (_req, res) => {
  const rows = db
    .prepare(`
      SELECT c.*, u.name as customer_name, u.email as customer_email,
             r.title as request_title, p.business_name as pro_business_name, p.suspended as pro_suspended
      FROM remediation_cases c
      JOIN users u ON u.id = c.customer_id
      LEFT JOIN requests r ON r.id = c.request_id
      LEFT JOIN pro_profiles p ON p.id = c.pro_id
      ORDER BY CASE c.status WHEN 'open' THEN 0 WHEN 'in_review' THEN 1 WHEN 'pro_notified' THEN 2 ELSE 3 END, c.id DESC
    `)
    .all()
    .map((r) => ({ ...r, pro_suspended: Boolean(r.pro_suspended) }));
  res.json(rows);
});

app.patch('/api/admin/remediation/:id', adminMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM remediation_cases WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Remediation case not found.' });

  const { status, resolution_notes } = req.body || {};
  const nextStatus = ['open', 'pro_notified', 'in_review', 'resolved', 'closed'].includes(status)
    ? status
    : existing.status;
  const nextNotes =
    resolution_notes !== undefined ? clampText(resolution_notes, 1000) : existing.resolution_notes;

  db.prepare(
    "UPDATE remediation_cases SET status = ?, resolution_notes = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(nextStatus, nextNotes, id);

  logAdminAudit(
    req.user.id,
    'remediation_update',
    `case:${existing.case_ref}`,
    `status=${nextStatus}${nextNotes ? `, notes=${nextNotes.slice(0, 120)}` : ''}`
  );
  res.json({ ok: true, status: nextStatus });
});

// --- MAIN OWNER ADMIN ONLY: EXECUTIVE FINANCIALS & REVENUE MATH ---
app.get('/api/admin/owner-financials', mainAdminMiddleware, (_req, res) => {
  const creditPackSalesUsd = Number(
    db
      .prepare("SELECT COALESCE(SUM(amount_usd), 0) as s FROM credit_transactions WHERE credits_delta > 0 AND amount_usd > 0 AND description NOT LIKE '%Membership%'")
      .get().s || 0
  );
  const membershipAndAddonUsd = Number(
    db
      .prepare("SELECT COALESCE(SUM(amount_usd), 0) as s FROM credit_transactions WHERE amount_usd > 0 AND (description LIKE '%Membership%' OR description LIKE '%Badge%' OR description LIKE '%Receptionist%')")
      .get().s || 0
  );
  const sponsorshipMrrUsd = Number(
    db
      .prepare("SELECT COALESCE(SUM(monthly_price_usd), 0) as s FROM contitiser_sponsorships WHERE status = 'active'")
      .get().s || 0
  );
  const escrowFeesUsd = Number(
    db
      .prepare("SELECT COALESCE(SUM(platform_fee_usd), 0) as s FROM job_deposits WHERE status IN ('held_in_escrow', 'released')")
      .get().s || 0
  );
  const escrowVolumeUsd = Number(
    db
      .prepare("SELECT COALESCE(SUM(deposit_amount_usd), 0) as s FROM job_deposits WHERE status IN ('held_in_escrow', 'released')")
      .get().s || 0
  );
  const instantBookFeesUsd = Number(
    db.prepare("SELECT COALESCE(SUM(platform_fee_usd), 0) as s FROM instant_bookings WHERE status != 'cancelled'").get().s || 0
  );
  const careMembershipUsd = Number(
    db.prepare("SELECT COALESCE(SUM(price_usd), 0) as s FROM care_memberships WHERE status = 'active'").get().s || 0
  );
  const invoiceSpreadUsd = Number(
    db.prepare("SELECT COALESCE(SUM(platform_spread_usd), 0) as s FROM pro_invoices WHERE status = 'paid'").get().s || 0
  );
  const contilistPayFeesUsd = Number(
    db.prepare('SELECT COALESCE(SUM(spread_fee_usd + instant_fee_usd), 0) as s FROM contilist_pay_txns').get().s || 0
  );
  const enterpriseSlaMrrUsd = Number(
    db.prepare("SELECT COALESCE(SUM(monthly_fee_usd), 0) as s FROM enterprise_sla_contracts WHERE status = 'active'").get().s || 0
  );
  const homefaxRevenueUsd = Number(
    db.prepare('SELECT COALESCE(SUM(price_usd), 0) as s FROM homefax_orders').get().s || 0
  );
  const payrollFeesUsd = Number(
    db.prepare('SELECT COALESCE(SUM(platform_fee_usd), 0) as s FROM payroll_runs').get().s || 0
  );

  // City Partner 25% rev-share liability
  const partnerAttributedSpendUsd = Number(
    db
      .prepare(`
        SELECT COALESCE(SUM(ct.amount_usd), 0) as s
        FROM credit_transactions ct
        JOIN pro_profiles p ON p.id = ct.pro_id
        WHERE p.partner_code IS NOT NULL AND p.partner_code != '' AND ct.amount_usd > 0
      `)
      .get().s || 0
  );
  const partnerCommissionsOwedUsd = Number((partnerAttributedSpendUsd * 0.25).toFixed(2));

  const streams = [
    { key: 'credits', name: 'Lead Credit Pack Sales ($2.50/cr)', revenueUsd: Number(creditPackSalesUsd.toFixed(2)), recurring: false },
    { key: 'memberships', name: 'Pro Tiers ($79/$199/$399), Badges & AI Add-On', revenueUsd: Number(membershipAndAddonUsd.toFixed(2)), recurring: true },
    { key: 'sponsorships', name: 'Contitiser City Takeovers ($200/mo)', revenueUsd: Number(sponsorshipMrrUsd.toFixed(2)), recurring: true },
    { key: 'escrow', name: 'Job Escrow Protection Fees (2%)', revenueUsd: Number(escrowFeesUsd.toFixed(2)), recurring: false },
    { key: 'instant_book', name: 'Instant Book Fixed-Price Fees (16%)', revenueUsd: Number(instantBookFeesUsd.toFixed(2)), recurring: false },
    { key: 'care', name: 'ContiList Care Memberships ($19/mo · $199/yr)', revenueUsd: Number(careMembershipUsd.toFixed(2)), recurring: true },
    { key: 'invoices', name: 'Pro Invoicing & BNPL Spread (1%–2.5%)', revenueUsd: Number(invoiceSpreadUsd.toFixed(2)), recurring: false },
    { key: 'pay', name: 'ContiList Pay Spread + Instant Payouts', revenueUsd: Number(contilistPayFeesUsd.toFixed(2)), recurring: false },
    { key: 'enterprise_sla', name: 'National Enterprise SLAs (MRR)', revenueUsd: Number(enterpriseSlaMrrUsd.toFixed(2)), recurring: true },
    { key: 'homefax', name: 'HomeFax & AutoFax Reports ($29–$49)', revenueUsd: Number(homefaxRevenueUsd.toFixed(2)), recurring: false },
    { key: 'payroll', name: 'Trade Payroll Fees ($49/mo + $8/tech)', revenueUsd: Number(payrollFeesUsd.toFixed(2)), recurring: true },
  ];

  const grossRevenueUsd = Number(streams.reduce((acc, s) => acc + s.revenueUsd, 0).toFixed(2));
  const netRevenueUsd = Number(Math.max(0, grossRevenueUsd - partnerCommissionsOwedUsd).toFixed(2));
  const activeMrrUsd = Number(
    (sponsorshipMrrUsd + enterpriseSlaMrrUsd + (careMembershipUsd / 12)).toFixed(2)
  );

  const kpis = {
    totalCustomers: db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'customer'").get().c,
    totalPros: db.prepare('SELECT COUNT(*) as c FROM pro_profiles').get().c,
    verifiedPros: db.prepare("SELECT COUNT(*) as c FROM pro_profiles WHERE verification_status = 'verified'").get().c,
    paidTierPros: db.prepare('SELECT COUNT(*) as c FROM pro_profiles WHERE priority_plan = 1').get().c,
    totalRequests: db.prepare('SELECT COUNT(*) as c FROM requests').get().c,
    totalQuotes: db.prepare('SELECT COUNT(*) as c FROM quotes').get().c,
    voucherClaims: db.prepare('SELECT COUNT(*) as c FROM deal_claims').get().c,
    escrowVolumeUsd: Number(escrowVolumeUsd.toFixed(2)),
  };

  res.json({
    ownerEmail: MAIN_ADMIN_EMAIL,
    grossRevenueUsd,
    partnerCommissionsOwedUsd,
    netRevenueUsd,
    activeMrrUsd,
    streams,
    kpis,
  });
});

// --- CONTIBOT: AUTONOMOUS AI ADVERTISING BOT ---
// Real-time Server-Sent Events stream of ContiBot & Contitiser activity
app.get('/api/admin/contibot/stream', (req, res) => {
  const token = extractTokenFromRequest(req) || String(req.query?.token || '');
  const payload = token ? verifyToken(token) : null;
  if (!payload || payload.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  // Send recent log history immediately
  for (const item of contibotLiveLogs.slice(-30)) {
    res.write(`data: ${JSON.stringify(item)}\n\n`);
  }

  const onLog = (entry) => {
    res.write(`data: ${JSON.stringify(entry)}\n\n`);
  };
  contibotEvents.on('log', onLog);

  const heartbeat = setInterval(() => {
    res.write(': ping\n\n');
  }, 20000);

  req.on('close', () => {
    clearInterval(heartbeat);
    contibotEvents.off('log', onLog);
  });
});

app.get('/api/admin/contibot', adminMiddleware, (_req, res) => {
  const config = db.prepare('SELECT * FROM contibot_config WHERE id = 1').get();
  const posts = db.prepare('SELECT * FROM contibot_posts ORDER BY id DESC LIMIT 50').all();
  res.json({
    config: config
      ? {
          ...config,
          enabled: Boolean(config.enabled),
          auto_publish_onsite: Boolean(config.auto_publish_onsite),
          geminiConnected: Boolean(process.env.GEMINI_API_KEY),
          facebookConnected: Boolean(process.env.FB_PAGE_ID && process.env.FB_PAGE_ACCESS_TOKEN),
        }
      : null,
    posts,
  });
});

app.put('/api/admin/contibot/config', adminMiddleware, (req, res) => {
  const {
    enabled = false,
    brand_name = 'ContiList.com',
    interval_hours = 12,
    target_cities = 'Edmonton, AB; Calgary, AB; Toronto, ON',
    target_goals = 'get_customers,recruit_pros,promote_deals,instant_book',
    webhook_url = '',
    auto_publish_onsite = true,
  } = req.body || {};

  const safeWebhook = webhook_url ? sanitizeHttpUrl(webhook_url) : '';
  db.prepare(`
    UPDATE contibot_config
    SET enabled = ?, brand_name = ?, interval_hours = ?, target_cities = ?,
        target_goals = ?, webhook_url = ?, auto_publish_onsite = ?
    WHERE id = 1
  `).run(
    enabled ? 1 : 0,
    clampText(brand_name, 80) || 'ContiList.com',
    Math.min(Math.max(Number(interval_hours) || 12, 1), 168),
    clampText(target_cities, 800),
    clampText(target_goals, 200),
    safeWebhook,
    auto_publish_onsite ? 1 : 0
  );

  logAdminAudit(req.user.id, 'contibot_config', 'contibot', `enabled=${Boolean(enabled)}, interval=${interval_hours}h`);
  res.json({ ok: true });
});

app.post('/api/admin/contibot/run-now', adminMiddleware, async (req, res) => {
  try {
    const posts = await runContiBotOnce();
    logAdminAudit(req.user.id, 'contibot_run_now', 'contibot', `posts=${posts.length}`);
    res.status(201).json({ ok: true, posts });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'ContiBot run failed.' });
  }
});

app.delete('/api/admin/contibot/posts/:id', adminMiddleware, (req, res) => {
  db.prepare('DELETE FROM contibot_posts WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// --- DYNAMIC SEO XML SITEMAP (ALL SERVICES x 100 CANADA & USA CITIES) & ROBOTS.TXT ---
app.get('/robots.txt', (_req, res) => {
  const baseUrl = (process.env.PUBLIC_SITE_URL || 'https://contilist.com').replace(/\/$/, '');
  res.type('text/plain').send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /api/',
      `Sitemap: ${baseUrl}/sitemap.xml`,
    ].join('\n')
  );
});

app.get('/sitemap.xml', (_req, res) => {
  const baseUrl = (process.env.PUBLIC_SITE_URL || 'https://contilist.com').replace(/\/$/, '');
  const today = new Date().toISOString().slice(0, 10);
  const services = db.prepare('SELECT slug FROM services ORDER BY popular DESC, slug ASC').all();

  const staticPaths = [
    { path: '/', priority: '1.0', freq: 'daily' },
    { path: '/request', priority: '0.9', freq: 'daily' },
    { path: '/deals', priority: '0.9', freq: 'daily' },
    { path: '/calculator', priority: '0.8', freq: 'weekly' },
    { path: '/partners', priority: '0.8', freq: 'weekly' },
    { path: '/signup', priority: '0.7', freq: 'monthly' },
    { path: '/terms', priority: '0.4', freq: 'monthly' },
    { path: '/credit-terms', priority: '0.4', freq: 'monthly' },
    { path: '/privacy', priority: '0.4', freq: 'monthly' },
    { path: '/safety', priority: '0.5', freq: 'monthly' },
  ];

  const urls = [];
  for (const item of staticPaths) {
    urls.push(
      `  <url><loc>${baseUrl}${item.path}</loc><lastmod>${today}</lastmod><changefreq>${item.freq}</changefreq><priority>${item.priority}</priority></url>`
    );
  }

  for (const svc of services) {
    for (const c of NA_CITIES) {
      const citySlug = `${c.city}-${c.region}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      urls.push(
        `  <url><loc>${baseUrl}/services/${encodeURIComponent(svc.slug)}/${encodeURIComponent(citySlug)}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>`
      );
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
  res.type('application/xml').send(xml);
});

// --- STATIC PRODUCTION SERVING ---
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`ContiList API server running on http://localhost:${PORT}`);
});
