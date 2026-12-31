// Security middleware & helpers: HTTP headers, IP rate limiting, per-email lockout,
// anti-contact-leak filter, binary magic-byte image validation, URL & password checks

export function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), payment=(), usb=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https://images.unsplash.com https://*.unsplash.com https://api.qrserver.com",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "frame-ancestors 'none'",
    ].join('; ')
  );
  next();
}

export function createRateLimiter({ windowMs, max, message }) {
  const hits = new Map();

  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, timestamps] of hits.entries()) {
      const fresh = timestamps.filter((t) => now - t < windowMs);
      if (fresh.length === 0) hits.delete(key);
      else hits.set(key, fresh);
    }
  }, Math.max(windowMs, 60_000));
  if (cleanup.unref) cleanup.unref();

  return (req, res, next) => {
    const ip =
      String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown')
        .split(',')[0]
        .trim();
    const now = Date.now();
    const list = (hits.get(ip) || []).filter((t) => now - t < windowMs);
    if (list.length >= max) {
      res.setHeader('Retry-After', String(Math.ceil(windowMs / 1000)));
      return res.status(429).json({ error: message || 'Too many requests. Please slow down.' });
    }
    list.push(now);
    hits.set(ip, list);
    next();
  };
}

// Per-Email Brute-Force Lockout (5 failed attempts -> 15 min lock)
const emailFailures = new Map(); // email -> { count, lockedUntil }
const MAX_EMAIL_FAILURES = 5;
const EMAIL_LOCK_MS = 15 * 60 * 1000;

export function checkEmailLockout(email = '') {
  const key = String(email).trim().toLowerCase();
  const entry = emailFailures.get(key);
  if (!entry) return { locked: false, minutesLeft: 0 };
  if (entry.lockedUntil && Date.now() < entry.lockedUntil) {
    return {
      locked: true,
      minutesLeft: Math.max(1, Math.ceil((entry.lockedUntil - Date.now()) / 60000)),
    };
  }
  if (entry.lockedUntil && Date.now() >= entry.lockedUntil) {
    emailFailures.delete(key);
  }
  return { locked: false, minutesLeft: 0 };
}

export function recordFailedEmailLogin(email = '') {
  const key = String(email).trim().toLowerCase();
  const entry = emailFailures.get(key) || { count: 0, lockedUntil: 0 };
  entry.count += 1;
  if (entry.count >= MAX_EMAIL_FAILURES) {
    entry.lockedUntil = Date.now() + EMAIL_LOCK_MS;
  }
  emailFailures.set(key, entry);
  return {
    attemptsRemaining: Math.max(0, MAX_EMAIL_FAILURES - entry.count),
    locked: entry.count >= MAX_EMAIL_FAILURES,
  };
}

export function clearFailedEmailLogin(email = '') {
  emailFailures.delete(String(email).trim().toLowerCase());
}

// Anti-Contact-Leak Text Filter (blocks phone numbers, emails, and URLs in public fields)
const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const URL_RE = /(https?:\/\/|www\.|[a-z0-9-]+\.(com|ca|net|org|io|co|biz|info)\b)/i;
const PHONE_RE = /(?:\+?1[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}\b/;

export function detectContactLeak(text = '') {
  const s = String(text || '');
  if (EMAIL_RE.test(s)) return 'email address';
  if (PHONE_RE.test(s)) return 'phone number';
  if (URL_RE.test(s)) return 'website link';
  return null;
}

// Strip exact street numbers/names and postal/ZIP codes so only City, Province/State, Country is shown publicly
export function maskLocationToCity(locationStr = '') {
  const raw = String(locationStr || '').trim();
  if (!raw) return 'Local Area';
  const parts = raw
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return 'Local Area';

  // Drop leading street address segment if it starts with a house/unit number (e.g. "9335 54 Street NW")
  if (parts.length >= 2 && /^\d+/.test(parts[0])) {
    parts.shift();
  }

  // Strip exact postal codes (e.g. "AB T6B 3W2" -> "AB") and US ZIP codes (e.g. "TX 78701" -> "TX")
  const cleaned = parts
    .map((p) =>
      p
        .replace(/\b[A-Z]\d[A-Z]\s?\d[A-Z]\d\b/gi, '')
        .replace(/\b\d{5}(?:-\d{4})?\b/g, '')
        .replace(/\s{2,}/g, ' ')
        .trim()
    )
    .filter(Boolean);

  return cleaned.join(', ') || 'Local Area';
}

// Verify actual binary magic bytes of uploaded images (blocks disguised HTML/SVG/scripts)
export function detectImageMagicBytes(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return 'png';
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x38) {
    return 'gif';
  }
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return 'webp';
  }
  return null;
}

export function sanitizeHttpUrl(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return '';
  try {
    const parsed = new URL(
      s.startsWith('http://') || s.startsWith('https://') ? s : `https://${s}`
    );
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.toString().slice(0, 500);
  } catch {
    return '';
  }
}

export function clampText(raw = '', maxLen = 500) {
  return String(raw || '').trim().slice(0, maxLen);
}

export function validatePasswordStrength(password = '') {
  const s = String(password);
  if (s.length < 8) return 'Password must be at least 8 characters long.';
  if (!/[a-zA-Z]/.test(s) || !/[0-9]/.test(s)) {
    return 'Password must include at least one letter and one number.';
  }
  return null;
}
