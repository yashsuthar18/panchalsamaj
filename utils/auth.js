// Admin login without a database.
// The mobile number and password come from .env (ADMIN_MOBILE, ADMIN_PASSWORD).
// After login the browser gets a signed, HttpOnly cookie that expires after 8 hours.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const COOKIE = 'ps_admin';
const SESSION_HOURS = 8;
const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;

const secret = process.env.SESSION_SECRET || randomBytes(32).toString('hex');
if (!process.env.SESSION_SECRET) console.warn('SESSION_SECRET is not set in .env — admin will be logged out whenever the server restarts.');

const sign = value => createHmac('sha256', secret).update(value).digest('hex');
const sameText = (a, b) => {
  const x = createHmac('sha256', secret).update(String(a)).digest();
  const y = createHmac('sha256', secret).update(String(b)).digest();
  return timingSafeEqual(x, y);
};

export const adminConfigured = () => Boolean(process.env.ADMIN_MOBILE && process.env.ADMIN_PASSWORD);

function readCookie(req, name) {
  for (const part of (req.headers.cookie || '').split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return '';
}

export function isAdmin(req) {
  const [expires, signature] = readCookie(req, COOKIE).split('.');
  if (!expires || !signature || Number(expires) < Date.now()) return false;
  return sameText(signature, sign(`admin.${expires}`));
}

// ---- Brute-force protection: lock an IP after repeated wrong passwords ----
const failures = new Map();
export function lockedMinutes(ip) {
  const entry = failures.get(ip);
  if (!entry || entry.count < MAX_FAILURES) return 0;
  const left = entry.until - Date.now();
  if (left <= 0) { failures.delete(ip); return 0; }
  return Math.ceil(left / 60000);
}

export function checkLogin(ip, mobile, password) {
  if (!adminConfigured()) return false;
  const ok = sameText(String(mobile || '').replace(/\D/g, ''), String(process.env.ADMIN_MOBILE).replace(/\D/g, '')) && sameText(password || '', process.env.ADMIN_PASSWORD);
  if (ok) { failures.delete(ip); return true; }
  const entry = failures.get(ip) || { count: 0, until: 0 };
  entry.count++;
  if (entry.count >= MAX_FAILURES) entry.until = Date.now() + LOCK_MINUTES * 60000;
  failures.set(ip, entry);
  return false;
}

export function startSession(req, res) {
  const expires = Date.now() + SESSION_HOURS * 3600000;
  const secure = req.secure || req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=${expires}.${sign(`admin.${expires}`)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_HOURS * 3600}${secure}`);
}

export function endSession(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
}

// Blocks admin pages for visitors who are not logged in.
export function requireAdmin(req, res, next) {
  if (isAdmin(req)) return next();
  if (req.method === 'GET') return res.redirect(`/admin/login?next=${encodeURIComponent(req.originalUrl)}`);
  res.status(401).send('Please log in again.');
}

// Extra protection for admin form posts: reject requests sent from other websites.
export function sameOrigin(req, res, next) {
  const origin = req.headers.origin;
  if (req.method !== 'POST' || !origin) return next();
  try {
    // Some hosts pass the real address in X-Forwarded-Host; another website's form cannot set it.
    if ([req.headers.host, req.headers['x-forwarded-host']].includes(new URL(origin).host)) return next();
  } catch {}
  res.status(403).send('Request blocked.');
}
