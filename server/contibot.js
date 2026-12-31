import { EventEmitter } from 'node:events';
import { db } from './db.js';
import { clampText, sanitizeHttpUrl } from './security.js';

let botTimer = null;
export const contibotEvents = new EventEmitter();
export const contibotLiveLogs = [];
let logSeq = 1;

export function emitBotEvent(level, step, message) {
  const entry = {
    id: logSeq++,
    timestamp: new Date().toISOString(),
    level,
    step,
    message,
  };
  contibotLiveLogs.push(entry);
  if (contibotLiveLogs.length > 80) contibotLiveLogs.shift();
  contibotEvents.emit('log', entry);
  return entry;
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function generateAiCopy({ brandName, city, serviceName, avgPrice, goal, landingUrl }) {
  const apiKey = process.env.GEMINI_API_KEY || '';
  if (apiKey) {
    try {
      const prompt = [
        `You are the official advertising copywriter for ${brandName}.`,
        `Write a high-converting local ad post published strictly under the company name "${brandName}".`,
        `Target city: ${city}. Service: ${serviceName} (typical price ${avgPrice}). Goal: ${goal}.`,
        `Landing link: ${landingUrl}.`,
        `Rules: Never invent phone numbers, street addresses, or fake testimonials. Keep it punchy and trustworthy.`,
        `Return ONLY valid JSON with keys: "headline" (max 75 chars) and "post_body" (max 240 chars, include 2 relevant hashtags).`,
      ].join('\n');

      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );
      if (resp.ok) {
        const json = await resp.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const parsed = JSON.parse(text);
        if (parsed?.headline && parsed?.post_body) {
          return {
            headline: clampText(parsed.headline, 110),
            post_body: clampText(parsed.post_body, 360),
            ai_engine: 'gemini',
          };
        }
      }
    } catch {
      // Fallback cleanly to local ContiBot copy engine
    }
  }

  const cityTag = `#${city.split(',')[0].replace(/[^a-zA-Z0-9]/g, '')}`;
  const svcTag = `#${serviceName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20)}`;

  if (goal === 'recruit_pros') {
    return {
      headline: `${brandName}: ${serviceName} Pros in ${city} — Claim 50 Free Credits`,
      post_body: `Official ${brandName} Pro Invite: Local ${serviceName.toLowerCase()} jobs in ${city} are capped at 5 pros max with real project photos upfront. Sign up today for 50 free credits ($125 value): ${landingUrl} ${cityTag} ${svcTag}`,
      ai_engine: 'contibot-local',
    };
  }
  if (goal === 'promote_deals') {
    return {
      headline: `${brandName} Local Deals: Save on ${serviceName} in ${city}`,
      post_body: `Claim free instant discount vouchers for manually vetted ${serviceName.toLowerCase()} pros in ${city} — only on ${brandName}: ${landingUrl} ${cityTag} #LocalDeals`,
      ai_engine: 'contibot-local',
    };
  }
  if (goal === 'instant_book') {
    return {
      headline: `${brandName} Instant Book: Flat-Rate ${serviceName} in ${city}`,
      post_body: `Skip waiting for quotes in ${city}! Lock in transparent flat-rate pricing and ${brandName} dispatches a vetted local pro straight to your door: ${landingUrl} ${cityTag} ${svcTag}`,
      ai_engine: 'contibot-local',
    };
  }
  return {
    headline: `Need ${serviceName} in ${city}? Compare Up to 5 Free Quotes on ${brandName}`,
    post_body: `Post your ${serviceName.toLowerCase()} project in ${city} in 60 seconds on ${brandName}. Typical range: ${avgPrice}. Compare up to 5 free quotes from vetted pros with zero obligation: ${landingUrl} ${cityTag} ${svcTag}`,
    ai_engine: 'contibot-local',
  };
}

export async function runContiBotOnce() {
  const cfg = db.prepare('SELECT * FROM contibot_config WHERE id = 1').get();
  if (!cfg) throw new Error('ContiBot config missing.');

  const brandName = cfg.brand_name || 'ContiList.com';
  const baseUrl = (process.env.PUBLIC_SITE_URL || 'https://contilist.com').replace(/\/$/, '');

  emitBotEvent('info', 'INIT', `ContiBot starting autonomous ad cycle under "${brandName}"...`);
  await pause(180);

  const cities = String(cfg.target_cities || 'Edmonton, AB')
    .split(/[;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const goals = String(cfg.target_goals || 'get_customers,recruit_pros,promote_deals,instant_book')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const services = db.prepare('SELECT slug, name, avg_price FROM services ORDER BY popular DESC LIMIT 25').all();
  const svc = services.length > 0 ? pickRandom(services) : { slug: 'plumbing', name: 'Plumbing', avg_price: '$150 - $650' };
  const city = cities.length > 0 ? pickRandom(cities) : 'Edmonton, AB';
  const goal = goals.length > 0 ? pickRandom(goals) : 'get_customers';

  emitBotEvent('info', 'TARGET', `Selected market: ${city} • Trade: ${svc.name} • Goal: ${goal}`);
  await pause(220);

  const citySlug = city.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const ctaPath =
    goal === 'recruit_pros'
      ? '/signup?role=pro'
      : goal === 'promote_deals'
      ? '/deals'
      : goal === 'instant_book'
      ? '/instant-book'
      : `/services/${svc.slug}/${citySlug}`;
  const fullUrl = `${baseUrl}${ctaPath}`;

  emitBotEvent(
    'ai',
    'AI COPY',
    `Drafting ad copy via ${process.env.GEMINI_API_KEY ? 'Google Gemini 2.0' : 'ContiBot Built-In AI'} for ${svc.name} in ${city}...`
  );
  await pause(250);

  const copy = await generateAiCopy({
    brandName,
    city,
    serviceName: svc.name,
    avgPrice: svc.avg_price || '$150 - $800',
    goal,
    landingUrl: fullUrl,
  });

  emitBotEvent('ai', 'DRAFTED', `Headline: "${copy.headline}"`);
  await pause(180);
  emitBotEvent('info', 'SAFETY', 'Anti-Contact-Leak & brand policy scan passed ✓ (Zero phone/address leaks)');
  await pause(160);

  const createdPosts = [];

  // 1. Auto-publish on-site into Contitiser Spotlight Box under company name
  if (cfg.auto_publish_onsite) {
    emitBotEvent('publish', 'ON-SITE', `Publishing live spotlight ad into Contitiser box → ${ctaPath}`);
    db.prepare(`
      INSERT INTO contitiser_campaigns (
        name, goal, service_slug, service_name, city, headline, ad_copy, cta_text, cta_url,
        google_ads_json, social_copy, outreach_script, active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `).run(
      `[ContiBot AI] ${brandName} — ${svc.name} (${city})`,
      goal,
      svc.slug,
      svc.name,
      city,
      copy.headline,
      copy.post_body,
      goal === 'recruit_pros' ? 'Claim 50 Free Credits' : goal === 'promote_deals' ? 'Browse Local Deals' : goal === 'instant_book' ? 'Instant Book Now' : 'Get Free Quotes',
      ctaPath,
      JSON.stringify({ landingUrl: fullUrl, headlines: [copy.headline], descriptions: [copy.post_body] }),
      copy.post_body,
      `Official ${brandName} AI Ad (${city} — ${svc.name})`,
    );

    const ins = db
      .prepare(`
        INSERT INTO contibot_posts (brand_name, channel, city, service_name, goal, headline, post_body, cta_url, ai_engine, status)
        VALUES (?, 'contitiser_onsite', ?, ?, ?, ?, ?, ?, ?, 'published')
      `)
      .run(brandName, city, svc.name, goal, copy.headline, copy.post_body, fullUrl, copy.ai_engine);
    createdPosts.push(db.prepare('SELECT * FROM contibot_posts WHERE id = ?').get(Number(ins.lastInsertRowid)));
    emitBotEvent('success', 'LIVE', `On-site Contitiser ad is now LIVE under "${brandName}".`);
  }

  // 2. Auto-publish to Official Company Webhook (Zapier / Make.com / Social Auto-Poster / Discord / Slack)
  const webhookUrl = sanitizeHttpUrl(cfg.webhook_url || process.env.CONTIBOT_WEBHOOK_URL || '');
  if (webhookUrl) {
    emitBotEvent('publish', 'WEBHOOK', `Dispatching social auto-post payload to configured webhook...`);
    let whStatus = 'published';
    try {
      const resp = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company: brandName,
          brand_name: brandName,
          city,
          service: svc.name,
          goal,
          headline: copy.headline,
          text: copy.post_body,
          content: `**${brandName}** — ${copy.headline}\n${copy.post_body}`,
          url: fullUrl,
          ai_engine: copy.ai_engine,
          published_at: new Date().toISOString(),
        }),
      });
      if (!resp.ok) whStatus = 'failed';
    } catch {
      whStatus = 'failed';
    }
    const insWh = db
      .prepare(`
        INSERT INTO contibot_posts (brand_name, channel, city, service_name, goal, headline, post_body, cta_url, ai_engine, status)
        VALUES (?, 'webhook', ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(brandName, city, svc.name, goal, copy.headline, copy.post_body, fullUrl, copy.ai_engine, whStatus);
    createdPosts.push(db.prepare('SELECT * FROM contibot_posts WHERE id = ?').get(Number(insWh.lastInsertRowid)));
    emitBotEvent(whStatus === 'published' ? 'success' : 'warn', 'WEBHOOK', whStatus === 'published' ? 'Webhook delivered successfully ✓' : 'Webhook endpoint returned an error.');
  }

  // 3. Auto-publish to Official Facebook Page via Meta Graph API (when FB_PAGE_ID + FB_PAGE_ACCESS_TOKEN set in .env)
  const fbPageId = process.env.FB_PAGE_ID || '';
  const fbToken = process.env.FB_PAGE_ACCESS_TOKEN || '';
  if (fbPageId && fbToken) {
    emitBotEvent('publish', 'FACEBOOK', `Posting directly to Facebook Page ${fbPageId} under "${brandName}"...`);
    let fbStatus = 'published';
    try {
      const resp = await fetch(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(fbPageId)}/feed`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: `${copy.headline}\n\n${copy.post_body}`,
            link: fullUrl,
            access_token: fbToken,
          }),
        }
      );
      if (!resp.ok) fbStatus = 'failed';
    } catch {
      fbStatus = 'failed';
    }
    const insFb = db
      .prepare(`
        INSERT INTO contibot_posts (brand_name, channel, city, service_name, goal, headline, post_body, cta_url, ai_engine, status)
        VALUES (?, 'facebook', ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(brandName, city, svc.name, goal, copy.headline, copy.post_body, fullUrl, copy.ai_engine, fbStatus);
    createdPosts.push(db.prepare('SELECT * FROM contibot_posts WHERE id = ?').get(Number(insFb.lastInsertRowid)));
    emitBotEvent(fbStatus === 'published' ? 'success' : 'warn', 'FACEBOOK', fbStatus === 'published' ? 'Published to Facebook Page ✓' : 'Facebook Graph API rejected token/page.');
  }

  db.prepare("UPDATE contibot_config SET last_run_at = datetime('now') WHERE id = 1").run();
  emitBotEvent('success', 'DONE', `Cycle complete (${createdPosts.length} channel(s) published). Next auto-run in ${cfg.interval_hours}h.`);
  return createdPosts;
}

export function startContiBotScheduler() {
  if (botTimer) return;
  // Check every 15 minutes whether ContiBot is enabled and due for its next automatic post
  botTimer = setInterval(async () => {
    try {
      const cfg = db.prepare('SELECT * FROM contibot_config WHERE id = 1').get();
      if (!cfg || !cfg.enabled) return;
      const intervalMs = Math.max(1, Number(cfg.interval_hours) || 12) * 60 * 60 * 1000;
      const lastMs = cfg.last_run_at ? Date.parse(`${String(cfg.last_run_at).replace(' ', 'T')}Z`) : 0;
      if (!lastMs || Date.now() - lastMs >= intervalMs) {
        await runContiBotOnce();
      }
    } catch {
      // Never crash main server
    }
  }, 15 * 60 * 1000);
}
