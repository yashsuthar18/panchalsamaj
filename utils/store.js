// Data store for the whole website: families, villages, website sections, enquiries.
//
// • Everything is one JSON document held in memory, so reads and searches are instant even for 5000+ people.
// • utils/storage.js keeps it: in data/families.json on a computer or server, in Upstash Redis on Vercel.
// • Every change goes through `change()`: take the newest copy, change it, save it. If the save fails,
//   the change is undone and the admin sees a message, so the website never shows something that was not saved.
import { randomBytes } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { site } from '../data/site.js';
import { SECTIONS } from './sections.js';
import { storage } from './storage.js';

export const RELATIONS = ['Head', 'Wife', 'Husband', 'Son', 'Daughter', 'Daughter-in-law', 'Son-in-law', 'Grandson', 'Granddaughter', 'Father', 'Mother', 'Brother', 'Sister', 'Brother\'s wife', 'Other'];
export const MARITAL = ['Married', 'Unmarried', 'Widower', 'Widow', 'Divorced'];
// Same columns as the samaj's printed booklet (કુટુંબ પરિચય પુસ્તિકા).
export const MEMBER_FIELDS = ['name', 'piyar', 'relation', 'dob', 'age', 'education', 'marital', 'address', 'mobile', 'occupation', 'workPhone'];

// Values are stored in English (stable keys); these Gujarati labels are what visitors see.
export const GU = {
  relation: { Head: 'પોતે', Wife: 'પત્ની', Husband: 'પતિ', Son: 'પુત્ર', Daughter: 'પુત્રી', 'Daughter-in-law': 'પુત્રવધૂ', 'Son-in-law': 'જમાઈ', Grandson: 'પૌત્ર', Granddaughter: 'પૌત્રી', Father: 'પિતા', Mother: 'માતા', Brother: 'ભાઈ', Sister: 'બહેન', "Brother's wife": 'ભાભી', Other: 'અન્ય' },
  marital: { Married: 'વિવાહિત', Unmarried: 'અવિવાહિત', Widower: 'વિધુર', Widow: 'વિધવા', Divorced: 'છૂટાછેડા' }
};
export const gu = (type, value) => GU[type]?.[value] || value || '';
// Village shown in Gujarati when available.
export const villageName = v => (v ? v.nameGu || v.name : '');

// The starting texts; `site` itself is pointed at the saved copy later.
const START = structuredClone(site);
let db;
// Families grouped by village; built when needed and thrown away after every change.
let villageIndex = null;
const familiesIn = villageId => {
  villageIndex ??= Map.groupBy(db.families, f => f.village);
  return villageIndex.get(villageId) || [];
};
const newId = () => randomBytes(5).toString('hex');
const clean = (value, max = 120) => String(value ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, max);
const whole = value => Math.max(0, Math.min(99999, Math.trunc(Number(value)) || 0));
const digits = (value, max = 15) => String(value ?? '').replace(/[^\d+]/g, '').slice(0, max);
const collator = new Intl.Collator(['gu', 'en'], { sensitivity: 'base', numeric: true });
const byName = (a, b) => collator.compare(a.nameGu || a.name, b.nameGu || b.name);
// Villages keep the booklet's serial order; villages added later come after them by name.
const byOrder = (a, b) => (a.order || 9999) - (b.order || 9999) || byName(a, b);

// Puts a saved document into use.
function open(text) {
  db = JSON.parse(text);
  villageIndex = null;
  db.meta ??= {};
  db.sides ??= [];
  db.villages ??= [];
  db.families ??= [];
  // Announcements (header ticker) come only from the admin panel.
  db.announcements ??= [];
  db.enquiries ??= [];
  db.suvichar ??= START.suvichar || '';
  // Other website sections start from data/site.js and are managed in the admin panel after that.
  // `site` is pointed at the saved copy, so every page shows admin changes straight away.
  db.content ??= {};
  for (const name of ['contact', 'whatsapp']) site[name] = db.content[name] ??= structuredClone(START[name]);
  for (const name of Object.keys(SECTIONS)) {
    if (name === 'announcements') continue;
    site[name] = db.content[name] ??= START[name].map((item, i) => ({ id: `${name}-${i + 1}`, ...item }));
  }
}

let saved; // the document as it was last saved
let rev; // its version
let checked = 0; // when we last looked for a newer version
async function load() {
  const started = Date.now();
  const newer = await storage.load(rev);
  if (newer) {
    open(newer.text);
    saved = newer.text;
    rev = newer.rev;
  }
  checked = started;
}

// Loads and saves run one after another.
let queue = Promise.resolve();
const inTurn = job => {
  const run = queue.then(job);
  queue = run.catch(() => {});
  return run;
};

// Called before every page. On Vercel several servers can run at once, so each one looks for
// a newer copy when its own is older than `maxAge` milliseconds.
export async function refresh(maxAge = 0) {
  const oldest = Date.now() - maxAge;
  const fresh = () => db && (!storage.shared || checked >= oldest);
  try {
    if (!fresh()) await inTurn(() => (fresh() ? null : load()));
  } catch (error) {
    // Visitors keep seeing the copy in memory while the storage cannot be reached; the admin must not edit an old copy.
    if (!db || !maxAge) throw error;
    console.error(error);
  }
}

const NOT_SAVED = 'સેવ થઈ શક્યું નહીં. થોડી વાર પછી ફરી પ્રયત્ન કરો. (Could not save. Please try again.)';
let changed = false;
let photos;
let extraBackup;
const persist = () => { changed = true; };

// Runs `edit` on the newest copy and saves the result. Runs it again if another server saved in between.
const change = edit => inTurn(async () => {
  for (let attempt = 0; attempt < 5; attempt++) {
    changed = false;
    extraBackup = '';
    photos = { add: [], remove: [] };
    try {
      await load();
    } catch (error) {
      console.error(error);
      throw new Error(NOT_SAVED);
    }
    let result;
    try {
      result = edit();
    } catch (error) {
      open(saved);
      throw error;
    }
    if (!changed) return result;
    villageIndex = null;
    db.meta.updatedAt = new Date().toISOString();
    const text = JSON.stringify(db, null, 1);
    try {
      for (const [name, bytes] of photos.add) await storage.savePhoto(name, bytes);
      const next = await storage.save(text, rev, extraBackup);
      if (next) {
        saved = text;
        rev = next;
        for (const name of photos.remove) await storage.removePhoto(name).catch(console.error);
        return result;
      }
    } catch (error) {
      console.error(error);
      open(saved);
      if (storage.shared) rev = undefined; // not known whether it was saved: read it again next time
      throw new Error(NOT_SAVED);
    }
    for (const [name] of photos.add) await storage.removePhoto(name).catch(console.error);
    open(saved);
  }
  throw new Error(NOT_SAVED);
});
const changing = edit => (...args) => change(() => edit(...args));

// ---------- Reading ----------
export const sides = () => db.sides;
export const side = id => db.sides.find(s => s.id === id);
export const village = id => db.villages.find(v => v.id === id);
export const family = id => db.families.find(f => f.id === id);
export const villagesOfSide = sideId => db.villages.filter(v => v.side === sideId).sort(byOrder);
export const allVillages = () => [...db.villages].sort((a, b) => db.sides.findIndex(s => s.id === a.side) - db.sides.findIndex(s => s.id === b.side) || byOrder(a, b));
export const headOf = fam => fam.members.find(m => m.relation === 'Head') || fam.members[0];
export const allFamilies = () => allVillages().flatMap(v => familiesOfVillage(v.id));
export const familiesOfVillage = villageId => [...familiesIn(villageId)].sort((a, b) => a.no - b.no);

// The booklet gives either a birth date or only an age; an age is kept as a birth year so it stays correct.
export function ageOf(member) {
  const now = new Date();
  if (!member.dob) return member.birthYear ? now.getFullYear() - member.birthYear : '';
  const birth = new Date(member.dob);
  if (Number.isNaN(birth.getTime())) return '';
  let years = now.getFullYear() - birth.getFullYear();
  if (now < new Date(now.getFullYear(), birth.getMonth(), birth.getDate())) years--;
  return years >= 0 ? years : '';
}

// Family / member totals of a village. Until every family is typed in, the booklet's totals are shown.
export function villageCounts(v) {
  const families = familiesIn(v.id);
  const members = families.reduce((sum, f) => sum + f.members.length, 0);
  const pending = families.length < (v.bookFamilies || 0);
  return { entered: families.length, pending, families: pending ? v.bookFamilies : families.length, members: pending ? Math.max(members, v.bookMembers || 0) : members };
}

export function stats() {
  return {
    sides: db.sides.length,
    villages: db.villages.length,
    families: db.families.length,
    members: db.families.reduce((sum, f) => sum + f.members.length, 0),
    bookFamilies: db.villages.reduce((sum, v) => sum + (v.bookFamilies || 0), 0),
    updatedAt: db.meta.updatedAt
  };
}

export function sideStats(sideId) {
  const counts = db.villages.filter(v => v.side === sideId).map(villageCounts);
  return { villages: counts.length, families: counts.reduce((sum, c) => sum + c.families, 0), members: counts.reduce((sum, c) => sum + c.members, 0) };
}

// Search member names, family numbers, villages and cities. Returns one row per matching person.
export function search(query, { villageId = '', limit = 200 } = {}) {
  const q = clean(query, 80).toLowerCase();
  if (q.length < 2 && !villageId) return [];
  const terms = q.split(' ').filter(Boolean);
  const results = [];
  for (const fam of db.families) {
    if (villageId && fam.village !== villageId) continue;
    const vil = village(fam.village);
    const familyText = `${vil?.name || ''} ${vil?.nameGu || ''} ${fam.city || ''} ${fam.no}`.normalize('NFC').toLowerCase();
    for (const member of fam.members) {
      const text = `${member.name.normalize('NFC')} ${familyText}`.toLowerCase();
      if (terms.every(term => text.includes(term))) {
        results.push({ member, family: fam, village: vil, head: headOf(fam) });
        if (results.length >= limit) return results;
      }
    }
  }
  return results;
}

// ---------- Website sections (announcements, events, committee, …) ----------
export const items = name => (name === 'announcements' ? db.announcements : db.content[name]);
export const activeAnnouncements = () => db.announcements.filter(a => a.active);
// What the admin sees for a field: the Gujarati twin when there is one.
export const shown = (item, field) => (field.alt && item[field.alt]) || item[field.key] || '';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const isLink = link => /^\/(?!\/)/.test(link) || /^https?:\/\/[^\s]+$/i.test(link);
// Photos are written just before the document is saved and removed just after (see change()).
const removePhoto = name => { if (name) photos.remove.push(name); };
export const readPhoto = name => storage.readPhoto(name);

// The browser sends the photo already resized, as a JPEG data URL.
function photoBytes(value) {
  const base64 = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+=*)$/.exec(String(value || ''))?.[1];
  const bytes = base64 && Buffer.from(base64, 'base64');
  if (!bytes || bytes.length > 3_000_000 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) throw new Error('આ ફોટો વાંચી શકાયો નથી. બીજો JPG અથવા PNG ફોટો પસંદ કરો.');
  return bytes;
}

function readField(field, input) {
  const value = clean(input[field.key], field.max || 120);
  if (field.required && !value) throw new Error(`"${field.label}" લખવું જરૂરી છે.`);
  if (!value) return '';
  if (field.type === 'link' && !isLink(value)) throw new Error('લિંક "/" અથવા "https://" થી શરૂ થવી જોઈએ.');
  if (field.type === 'select' && !Object.hasOwn(field.options, value)) throw new Error(`"${field.label}" પસંદ કરો.`);
  if (field.type === 'date' && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value)))) throw new Error('તારીખ બરાબર લખો.');
  if (field.type === 'number') {
    const number = Number(value);
    if (!Number.isInteger(number) || number < field.min || number > field.highest) throw new Error(`"${field.label}" ${field.min} થી ${field.highest} વચ્ચે લખો.`);
    return number;
  }
  return value;
}

export const saveItem = changing((name, input, id) => {
  const list = items(name);
  const existing = id ? list.find(item => item.id === id) : null;
  if (id && !existing) throw new Error('આ લાઇન મળી નથી. કદાચ પહેલેથી કાઢી નાખી છે.');
  const changes = {};
  let photo;
  for (const field of SECTIONS[name].fields) {
    if (field.type === 'photo') {
      if (input.photo) photo = photoBytes(input.photo);
      else if (!existing) throw new Error('ફોટો પસંદ કરો.');
      continue;
    }
    const value = readField(field, input);
    if (field.alt && existing && value === shown(existing, field)) continue;
    changes[field.key] = value;
    if (field.alt) changes[field.alt] = '';
  }
  if (name === 'events') {
    changes.day = changes.date ? changes.date.slice(8) : '';
    changes.month = changes.date ? MONTHS[Number(changes.date.slice(5, 7)) - 1] : '';
  }
  if (name === 'matrimonial') {
    if (list.some(item => item !== existing && item.code === changes.code)) throw new Error(`પ્રોફાઇલ નંબર ${changes.code} પહેલેથી છે.`);
    changes.sample = false;
  }
  if (photo) {
    changes.photo = `${newId()}.jpg`;
    photos.add.push([changes.photo, photo]);
    removePhoto(existing?.photo);
  }
  if (existing) Object.assign(existing, changes);
  else {
    const item = { id: newId(), ...changes, ...(SECTIONS[name].canHide && { active: true }) };
    if (SECTIONS[name].newFirst) list.unshift(item); else list.push(item);
  }
  persist();
});

export const toggleItem = changing((name, id) => {
  const item = items(name).find(i => i.id === id);
  if (!item || !SECTIONS[name].canHide) return;
  item.active = !item.active;
  persist();
});

export const deleteItem = changing((name, id) => {
  const list = items(name);
  const index = list.findIndex(item => item.id === id);
  if (index === -1) return;
  const [item] = list.splice(index, 1);
  persist();
  removePhoto(item.photo);
});

export const moveItem = changing((name, id, step) => {
  const list = items(name);
  const from = list.findIndex(item => item.id === id);
  const to = from + (step < 0 ? -1 : 1);
  if (from === -1 || to < 0 || to >= list.length) return;
  [list[from], list[to]] = [list[to], list[from]];
  persist();
});

// ---------- Settings: contact details, WhatsApp button, suvichar ----------
export const suvichar = () => db.suvichar;
export const settings = () => ({ ...db.content.contact, whatsapp: db.content.whatsapp.number, message: db.content.whatsapp.message, suvichar: db.suvichar });

export const saveSettings = changing((input) => {
  const phone = clean(input.phone, 40);
  const email = clean(input.email, 120);
  const whatsapp = digits(input.whatsapp).replace(/\D/g, '');
  if (phone && !/^[+\d][\d\s-]{5,}$/.test(phone)) throw new Error('ફોન નંબર બરાબર લખો.');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('ઇમેઇલ બરાબર લખો.');
  if (clean(input.whatsapp) && (whatsapp.length < 10 || whatsapp.length > 15)) throw new Error('WhatsApp નંબર 10 આંકડાનો લખો.');
  Object.assign(db.content.contact, { phone, email, address: clean(input.address, 250), hours: clean(input.hours, 120) });
  Object.assign(db.content.whatsapp, { number: whatsapp, message: clean(input.message, 300) });
  db.suvichar = String(input.suvichar ?? '').normalize('NFC').split(/\r?\n/).map(line => clean(line, 200)).filter(Boolean).slice(0, 12).join('\n');
  persist();
});

// ---------- Enquiries (Contact and Matrimonial forms) ----------
export const SUBJECTS = ['Member registration', 'Matrimonial biodata', 'Events & programmes', 'Student support', 'Seva & donation', 'Correction in directory', 'General enquiry'];
const KEEP_ENQUIRIES = 2000;
export const enquiries = () => db.enquiries;
export const newEnquiries = () => db.enquiries.filter(e => !e.done).length;

// Checks the form; throws when something is missing.
export function readEnquiry(input) {
  const entry = {
    id: newId(),
    at: new Date().toISOString(),
    name: clean(input.name, 100),
    phone: digits(input.phone),
    native: clean(input.native, 80),
    subject: SUBJECTS.includes(input.subject) ? input.subject : '',
    message: String(input.message ?? '').normalize('NFC').replace(/\r/g, '').trim().slice(0, 2000),
    done: false
  };
  if (!entry.name) throw new Error('Please write your name. (નામ લખો.)');
  if (!/^\+?\d{10,15}$/.test(entry.phone)) throw new Error('Please write a 10-digit mobile number. (10 આંકડાનો મોબાઇલ નંબર લખો.)');
  if (!entry.subject) throw new Error('Please choose a subject. (વિષય પસંદ કરો.)');
  return entry;
}

export const addEnquiry = changing(entry => {
  db.enquiries.unshift(entry);
  db.enquiries.length = Math.min(db.enquiries.length, KEEP_ENQUIRIES);
  persist();
});

export const toggleEnquiry = changing((id) => {
  const entry = db.enquiries.find(e => e.id === id);
  if (!entry) return;
  entry.done = !entry.done;
  persist();
});

export const deleteEnquiry = changing((id) => {
  const index = db.enquiries.findIndex(e => e.id === id);
  if (index === -1) return;
  db.enquiries.splice(index, 1);
  persist();
});

// ---------- Writing (admin) ----------
const pick = (list, value, fallback = '') => (list.includes(value) ? value : fallback);

export function memberFromInput(input) {
  const dob = /^\d{4}-\d{2}-\d{2}$/.test(input.dob || '') ? input.dob : '';
  const years = whole(input.age);
  return {
    id: /^[a-f0-9]{10}$/.test(input.id || '') ? input.id : newId(),
    name: clean(input.name, 100),
    piyar: clean(input.piyar, 60),
    relation: pick(RELATIONS, input.relation, 'Other'),
    dob,
    birthYear: !dob && years && years < 130 ? new Date().getFullYear() - years : '',
    education: clean(input.education, 80),
    marital: pick(MARITAL, input.marital),
    address: clean(input.address, 250),
    mobile: digits(input.mobile),
    occupation: clean(input.occupation, 160),
    workPhone: digits(input.workPhone)
  };
}

// Family numbers run separately for each side, as in the booklet.
const numbersOfSide = (sideId, exceptId) => new Set(db.families.filter(f => f.id !== exceptId && village(f.village)?.side === sideId).map(f => f.no));

export function nextFamilyNo(villageId, exceptId) {
  const vil = village(villageId);
  if (!vil) return '';
  const used = numbersOfSide(vil.side, exceptId);
  for (let no = vil.from || 1; vil.from && no <= vil.to; no++) if (!used.has(no)) return no;
  return Math.max(0, ...used, ...db.villages.filter(v => v.side === vil.side).map(v => v.to || 0)) + 1;
}

export const saveFamily = changing((input, id) => {
  const vil = village(input.village);
  if (!vil) throw new Error('ગામ પસંદ કરો. (Please choose a village.)');
  const members = input.members.map(memberFromInput).filter(m => m.name);
  if (!members.length) throw new Error('ઓછામાં ઓછા એક સભ્યનું નામ લખો. (Add at least one member with a name.)');
  if (!members.some(m => m.relation === 'Head')) members[0].relation = 'Head';
  const no = whole(input.no) || nextFamilyNo(vil.id, id);
  if (numbersOfSide(vil.side, id).has(no)) throw new Error(`કુટુંબ નં. ${no} ${side(vil.side).nameGu}માં પહેલેથી છે. બીજો નંબર લખો. (This family number is already used.)`);
  const fields = {
    village: vil.id,
    no,
    address: clean(input.address, 250),
    city: clean(input.city, 60),
    phone: digits(input.phone),
    note: clean(input.note, 300),
    members
  };
  let fam = id && family(id);
  if (id && !fam) throw new Error('Family not found.');
  if (fam) Object.assign(fam, fields);
  else {
    fam = { id: newId(), ...fields };
    db.families.push(fam);
  }
  persist();
  return fam;
});

export const deleteFamily = changing((id) => {
  const index = db.families.findIndex(f => f.id === id);
  if (index === -1) throw new Error('Family not found.');
  db.families.splice(index, 1);
  persist();
});

export const saveVillage = changing((input, id) => {
  const nameGu = clean(input.nameGu, 60);
  if (!nameGu) throw new Error('ગામનું નામ લખો. (Village name is required.)');
  if (!side(input.side)) throw new Error('વિભાગ પસંદ કરો. (Please choose a side.)');
  const duplicate = db.villages.find(v => v.id !== id && v.side === input.side && v.nameGu === nameGu);
  if (duplicate) throw new Error(`"${nameGu}" આ વિભાગમાં પહેલેથી છે. (already exists on this side)`);
  const from = whole(input.from);
  const to = whole(input.to);
  if (to < from || (to && !from)) throw new Error('કુટુંબ નંબર "થી" અને "સુધી" બરાબર લખો. (Check the family number range.)');
  // The booklet villages also keep an English `name` (search only); it is not edited in the admin.
  const fields = { nameGu, side: input.side, from, to, bookFamilies: whole(input.bookFamilies), bookMembers: whole(input.bookMembers) };
  const existing = id && village(id);
  if (id && !existing) throw new Error('Village not found.');
  if (existing) Object.assign(existing, fields);
  else db.villages.push({ id: newId(), name: '', ...fields });
  persist();
});

export const deleteVillage = changing((id) => {
  if (db.families.some(f => f.village === id)) throw new Error('This village still has families. Move or delete them first.');
  const index = db.villages.findIndex(v => v.id === id);
  if (index === -1) throw new Error('Village not found.');
  db.villages.splice(index, 1);
  persist();
});

export const saveSides = changing((input) => {
  for (const s of db.sides) {
    s.nameGu = clean(input[`${s.id}_nameGu`], 40) || s.nameGu;
  }
  persist();
});

export function exportJson() {
  return JSON.stringify(db, null, 1);
}

// Admin → Restore backup: replaces everything with a file made by "Download backup".
// The browser sends it compressed, because Vercel accepts at most 4.5 MB per request.
const isList = (list, test) => Array.isArray(list) && list.every(item => item && typeof item === 'object' && test(item));
const hasId = item => typeof item.id === 'string' && item.id !== '';
export function readBackup(packed) {
  let text;
  let data;
  try {
    text = gunzipSync(Buffer.from(String(packed || ''), 'base64'), { maxOutputLength: 50_000_000 }).toString('utf8').replace(/^\uFEFF/, '');
    data = JSON.parse(text);
  } catch {
    throw new Error('આ ફાઇલ વાંચી શકાઈ નથી. "Download backup" થી મળેલી .json ફાઇલ પસંદ કરો.');
  }
  const content = data?.content ?? {};
  const good = data && typeof data === 'object'
    && isList(data.sides, hasId) && data.sides.length > 0
    && isList(data.villages, v => hasId(v) && data.sides.some(s => s.id === v.side))
    && isList(data.families, f => hasId(f) && data.villages.some(v => v.id === f.village) && isList(f.members, m => typeof m.name === 'string') && f.members.length > 0)
    && isList(data.announcements ?? [], hasId)
    && isList(data.enquiries ?? [], hasId)
    && typeof (data.suvichar ?? '') === 'string'
    && typeof content === 'object'
    && ['contact', 'whatsapp'].every(name => typeof (content[name] ?? {}) === 'object')
    && Object.keys(SECTIONS).every(name => isList(content[name] ?? [], hasId));
  if (!good) throw new Error('આ ફાઇલ આ વેબસાઇટનો બેકઅપ નથી.');
  return text;
}

export const restoreBackup = changing(text => {
  open(text);
  // What was on the website until now is kept as one more backup.
  extraBackup = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
  persist();
  return stats();
});
