// Where the website's data is kept. There are two places with the same functions:
//
// • files — your own computer or a normal server: data/families.json, data/backups/, data/photos/
// • cloud — Vercel: its servers do not keep files, so the same data is kept in Upstash Redis
//   (Vercel → Storage → Upstash). It is used when KV_REST_API_URL and KV_REST_API_TOKEN are set.
//
// On Vercel without Upstash the website opens with the starting data, but nothing can be saved.
//
// `rev` names the saved version. `save` refuses (returns null) when someone else saved in between.
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const projectData = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const startFile = path.join(projectData, 'families.start.json');
const KEEP_BACKUPS = 30;
const isPhotoName = name => /^[0-9a-f]+\.jpg$/.test(name || '');
const today = () => new Date().toISOString().slice(0, 10);

// ---------- Files ----------
function fileStorage() {
  // DATA_DIR lets the tests (and a normal server) use a folder outside the project.
  const dataDir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : projectData;
  const dataFile = path.join(dataDir, 'families.json');
  const backupDir = path.join(dataDir, 'backups');
  const photoDir = path.join(dataDir, 'photos');
  const counters = new Map();
  let loaded = false;

  return {
    shared: false,
    // Only this server writes the file, so it is read once.
    async load() {
      if (loaded) return null;
      fs.mkdirSync(dataDir, { recursive: true });
      if (!fs.existsSync(dataFile)) fs.copyFileSync(startFile, dataFile);
      const text = fs.readFileSync(dataFile, 'utf8');
      loaded = true;
      return { text, rev: 'file' };
    },
    // Written to a temp file and renamed, so a power cut can never leave a half-written file.
    async save(text, _rev, extraBackup) {
      fs.mkdirSync(backupDir, { recursive: true });
      const backup = path.join(backupDir, `families-${extraBackup || today()}.json`);
      if (fs.existsSync(dataFile) && !fs.existsSync(backup)) fs.copyFileSync(dataFile, backup);
      const old = fs.readdirSync(backupDir).filter(name => name.startsWith('families-')).sort().slice(0, -KEEP_BACKUPS);
      old.forEach(name => fs.rmSync(path.join(backupDir, name)));
      const temp = `${dataFile}.tmp`;
      fs.writeFileSync(temp, text);
      fs.renameSync(temp, dataFile);
      return 'file';
    },
    async savePhoto(name, bytes) {
      fs.mkdirSync(photoDir, { recursive: true });
      fs.writeFileSync(path.join(photoDir, name), bytes);
    },
    async readPhoto(name) {
      const file = path.join(photoDir, name);
      return isPhotoName(name) && fs.existsSync(file) ? fs.readFileSync(file) : null;
    },
    async removePhoto(name) {
      if (isPhotoName(name)) fs.rmSync(path.join(photoDir, name), { force: true });
    },
    async hit(key, seconds) {
      const now = Date.now();
      for (const [k, c] of counters) if (c.until <= now) counters.delete(k);
      const counter = counters.get(key) || { count: 0, until: now + seconds * 1000 };
      counter.count++;
      counters.set(key, counter);
      return { count: counter.count, left: Math.ceil((counter.until - now) / 1000) };
    },
    async clear(key) { counters.delete(key); }
  };
}

// ---------- Upstash Redis (plain HTTPS requests, no extra package) ----------
// Saves only if nobody else saved since `rev`, and keeps the first copy of each day for 30 days.
const SAVE = `
if (redis.call('GET', KEYS[1]) or '') ~= ARGV[1] then return 0 end
local old = redis.call('GET', KEYS[2])
if old then redis.call('SET', KEYS[3], old, 'NX', 'EX', ${KEEP_BACKUPS * 86400}) end
redis.call('SET', KEYS[2], ARGV[3])
redis.call('SET', KEYS[1], ARGV[2])
return 1`;
const HIT = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return {count, redis.call('TTL', KEYS[1])}`;

function cloudStorage(url, token) {
  const REV = 'samaj:rev';
  const DATA = 'samaj:data';
  const redis = async (...command) => {
    const response = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(10000)
    });
    const reply = await response.json().catch(() => ({}));
    if (!response.ok || reply.error) throw new Error(`Upstash ${command[0]}: ${reply.error || response.status}`);
    return reply.result;
  };
  const pack = text => gzipSync(text).toString('base64');
  const unpack = value => gunzipSync(Buffer.from(value, 'base64')).toString('utf8');

  return {
    shared: true,
    async load(rev) {
      if (rev !== undefined && ((await redis('GET', REV)) || '') === rev) return null;
      const [newRev, data] = await redis('MGET', REV, DATA);
      return data ? { text: unpack(data), rev: newRev || '' } : { text: fs.readFileSync(startFile, 'utf8'), rev: newRev || '' };
    },
    async save(text, rev, extraBackup) {
      const next = randomBytes(8).toString('hex');
      const saved = await redis('EVAL', SAVE, 3, REV, DATA, `samaj:backup:${extraBackup || today()}`, rev, next, pack(text));
      return saved === 1 ? next : null;
    },
    async savePhoto(name, bytes) { await redis('SET', `samaj:photo:${name}`, bytes.toString('base64')); },
    async readPhoto(name) {
      const value = isPhotoName(name) && await redis('GET', `samaj:photo:${name}`);
      return value ? Buffer.from(value, 'base64') : null;
    },
    async removePhoto(name) { if (isPhotoName(name)) await redis('DEL', `samaj:photo:${name}`); },
    async hit(key, seconds) {
      const [count, left] = await redis('EVAL', HIT, 1, `samaj:count:${key}`, seconds);
      return { count, left };
    },
    async clear(key) { await redis('DEL', `samaj:count:${key}`); }
  };
}

// ---------- Vercel before Upstash is connected: the website can be read, saving is refused ----------
function readOnlyStorage() {
  const refuse = async () => { throw new Error('Not saved: Upstash is not connected to this Vercel project.'); };
  return {
    ...fileStorage(), // only its in-memory counters are used
    load: async rev => (rev === undefined ? { text: fs.readFileSync(startFile, 'utf8'), rev: 'start' } : null),
    save: refuse,
    savePhoto: refuse,
    readPhoto: async () => null,
    removePhoto: async () => {}
  };
}

// Vercel may put a prefix in front of the names (e.g. STORAGE_KV_REST_API_URL).
function cloudSettings() {
  for (const [name, url] of Object.entries(process.env)) {
    const match = /^(.*)(KV_REST_API|UPSTASH_REDIS_REST)_URL$/.exec(name);
    const token = match && process.env[`${match[1]}${match[2]}_TOKEN`];
    if (url && token) return [url, token];
  }
  return null;
}

const cloud = cloudSettings();
// False only on Vercel before Upstash is connected; the admin panel then shows a warning.
export const storageReady = Boolean(cloud) || !process.env.VERCEL;
export const storage = cloud ? cloudStorage(...cloud) : storageReady ? fileStorage() : readOnlyStorage();

// Counts an action (wrong login, enquiry) for `seconds` from the first one.
export const hit = (key, seconds) => storage.hit(key, seconds);
export const clearHits = key => storage.clear(key);
