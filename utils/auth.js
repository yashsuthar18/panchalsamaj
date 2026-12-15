// Admin login without a database.
// The mobile number and password come from .env, or from the host's settings (ADMIN_MOBILE, ADMIN_PASSWORD).
// After login the browser gets a signed, HttpOnly cookie that expires after 8 hours.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { clearHits, hit } from './storage.js';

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

// On Vercel several servers run at once, so they must share the same SESSION_SECRET.
export const adminConfigured = () => Boolean(process.env.ADMIN_MOBILE && process.env.ADMIN_PASSWORD && (process.env.SESSION_SECRET || !process.env.VERCEL));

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

// Checks the login. After 5 tries within 15 minutes a connection has to wait; a correct login clears the count.
// Returns { ok } or { ok: false, wait: minutes }.
export async function checkLogin(ip, mobile, password) {
  if (!adminConfigured()) return { ok: false };
  const { count, left } = await hit(`login:${ip}`, LOCK_MINUTES * 60);
  if (count > MAX_FAILURES) return { ok: false, wait: Math.max(1, Math.ceil(left / 60)) };
  const rightMobile = sameText(String(mobile || '').replace(/\D/g, ''), String(process.env.ADMIN_MOBILE).replace(/\D/g, ''));
  const ok = sameText(password || '', process.env.ADMIN_PASSWORD) && rightMobile;
  if (ok) await clearHits(`login:${ip}`);
  return { ok };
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
