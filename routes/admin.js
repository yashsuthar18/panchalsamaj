// Admin panel — login with the mobile number and password from .env.
import express, { Router } from 'express';
import * as store from '../utils/store.js';
import { SECTIONS } from '../utils/sections.js';
import { adminConfigured, checkLogin, endSession, isAdmin, requireAdmin, sameOrigin, startSession } from '../utils/auth.js';

export const admin = Router();
admin.use(express.urlencoded({ extended: false, limit: '5mb', parameterLimit: 5000 }));
admin.use(sameOrigin);
admin.use((_req, res, next) => {
  res.set('X-Robots-Tag', 'noindex, nofollow');
  res.set('Cache-Control', 'no-store');
  res.locals.adminPage = true;
  res.locals.description = '';
  res.locals.flash = '';
  res.locals.error = '';
  res.locals.SECTIONS = SECTIONS;
  res.locals.newEnquiries = store.newEnquiries();
  next();
});

const safeNext = value => (typeof value === 'string' && value.startsWith('/admin') && !value.startsWith('//') ? value : '/admin');
const back = (res, path, message) => res.redirect(`${path}${path.includes('?') ? '&' : '?'}done=${encodeURIComponent(message)}`);
const toArray = value => (value === undefined ? [] : Array.isArray(value) ? value : [value]);

// ---------- Login / logout ----------
admin.get('/login', (req, res) => {
  if (isAdmin(req)) return res.redirect('/admin');
  res.render('admin/login', { title: 'Admin login | Panchal Samaj', next: safeNext(req.query.next), configured: adminConfigured() });
});

admin.post('/login', async (req, res) => {
  const ip = req.ip || 'unknown';
  const render = error => res.status(401).render('admin/login', { title: 'Admin login | Panchal Samaj', next: safeNext(req.body.next), configured: adminConfigured(), error, mobile: req.body.mobile || '' });
  const { ok, wait } = await checkLogin(ip, req.body.mobile, req.body.password);
  if (wait) return render(`Too many wrong attempts. Try again after ${wait} minute(s).`);
  if (!ok) return render('Wrong mobile number or password.');
  startSession(req, res);
  res.redirect(safeNext(req.body.next));
});

admin.post('/logout', (_req, res) => {
  endSession(res);
  res.redirect('/admin/login');
});

admin.use(requireAdmin);
admin.use((req, res, next) => {
  res.locals.flash = String(req.query.done || '').slice(0, 200);
  next();
});

// ---------- Dashboard ----------
// What is still missing on the website, with a link to the screen that fixes it.
function todoList(stats) {
  const { whatsapp, phone, address } = store.settings();
  const count = (name, test) => store.items(name).filter(test).length;
  return [
    [store.newEnquiries(), n => `${n} નવા સંદેશ વાંચવાના બાકી`, '/admin/enquiries'],
    [stats.bookFamilies - stats.families, n => `${n} પરિવાર હજુ ઉમેરવાના બાકી`, '/admin/villages'],
    [!whatsapp, () => 'WhatsApp નંબર લખો (બટન છુપાયેલું છે)', '/admin/settings'],
    [!phone, () => 'કાર્યાલયનો ફોન નંબર લખો', '/admin/settings'],
    [!address, () => 'કાર્યાલયનું સરનામું લખો', '/admin/settings'],
    [count('committee', p => !p.name), n => `${n} કારોબારી સભ્યનાં નામ બાકી`, '/admin/committee'],
    [count('events', e => !e.day), n => `${n} કાર્યક્રમની તારીખ બાકી`, '/admin/events'],
    [count('matrimonial', p => p.sample), n => `${n} લગ્ન પ્રોફાઇલ નમૂનાની છે, બદલો અથવા કાઢો`, '/admin/matrimonial'],
    [count('gallery', g => !g.photo), n => `${n} ફોટા નમૂનાના છે, સમાજના ફોટા મૂકો`, '/admin/gallery']
  ].filter(([n]) => n === true || n > 0).map(([n, text, href]) => ({ text: text(n), href }));
}

admin.get('/', (req, res) => {
  if (req.query.village || req.query.q) return res.redirect(`/admin/families?${new URLSearchParams(Object.entries(req.query).filter(([, v]) => typeof v === 'string'))}`);
  const stats = store.stats();
  res.render('admin/dashboard', {
    title: 'Dashboard | Admin',
    stats,
    todo: todoList(stats),
    live: store.activeAnnouncements().length,
    progress: store.sides().map(s => {
      const villages = store.villagesOfSide(s.id);
      const entered = villages.reduce((sum, v) => sum + store.villageCounts(v).entered, 0);
      const total = Math.max(entered, villages.reduce((sum, v) => sum + (v.bookFamilies || 0), 0));
      return { name: s.nameGu || s.name, entered, total, percent: total ? Math.round((entered / total) * 1000) / 10 : 0 };
    })
  });
});

// ---------- Families: list, search, filter ----------
admin.get('/families', (req, res) => {
  const villageId = String(req.query.village || '');
  const typed = String(req.query.q || '').trim().slice(0, 80);
  const q = /^\d+$/.test(typed) || typed.length >= 2 ? typed : '';
  let rows;
  if (/^\d+$/.test(q)) {
    rows = (villageId ? store.familiesOfVillage(villageId) : store.allFamilies()).filter(f => f.no === Number(q));
  } else if (q) {
    const seen = new Set();
    rows = store.search(q, { villageId, limit: 1000 }).filter(r => !seen.has(r.family.id) && seen.add(r.family.id)).map(r => r.family);
  } else if (villageId) rows = store.familiesOfVillage(villageId);
  else rows = store.allFamilies();
  // Every family with all its members, in booklet order, 25 families per page.
  const pages = Math.max(1, Math.ceil(rows.length / 25));
  const page = Math.min(pages, Math.max(1, Math.trunc(Number(req.query.page)) || 1));
  const pageLink = n => `/admin/families?${new URLSearchParams({ ...(villageId && { village: villageId }), ...(q && { q }), page: n })}`;
  res.render('admin/families', {
    title: 'Families | Admin',
    villages: store.allVillages(),
    side: store.side,
    village: store.village,
    villageName: store.villageName,
    headOf: store.headOf,
    ageOf: store.ageOf,
    gu: store.gu,
    total: rows.length,
    totalMembers: rows.reduce((sum, f) => sum + f.members.length, 0),
    rows: rows.slice((page - 1) * 25, page * 25),
    page,
    pages,
    pageLink,
    q,
    villageId
  });
});

// ---------- Families ----------
const familyForm = (res, { fam, error = '', status = 200, villageId = '' }) => {
  res.status(status).render('admin/family-form', {
    title: `${fam?.id ? 'Edit' : 'Add'} family | Admin`,
    fam: fam || { village: villageId, no: store.nextFamilyNo(villageId), members: [{ relation: 'Head' }] },
    villages: store.allVillages(),
    side: store.side,
    RELATIONS: store.RELATIONS,
    MARITAL: store.MARITAL,
    ageOf: store.ageOf,
    gu: store.gu,
    villageName: store.villageName,
    error
  });
};

const familyInput = body => {
  const columns = Object.fromEntries(store.MEMBER_FIELDS.map(field => [field, toArray(body[`m_${field}`])]));
  const ids = toArray(body.m_id);
  const members = columns.name.map((_name, i) => ({ id: ids[i], ...Object.fromEntries(store.MEMBER_FIELDS.map(field => [field, columns[field][i]])) }));
  return { village: body.village, no: body.no, address: body.address, city: body.city, phone: body.phone, note: body.note, members };
};

admin.get('/family/new', (req, res) => familyForm(res, { villageId: String(req.query.village || '') }));

admin.post('/family/new', async (req, res) => {
  const input = familyInput(req.body);
  try {
    const fam = await store.saveFamily(input);
    const next = req.body.then === 'next' ? '/admin/family/new' : '/admin/families';
    back(res, `${next}?village=${fam.village}`, `કુટુંબ નં. ${fam.no} ઉમેરાયું.`);
  } catch (error) {
    familyForm(res, { fam: input, error: error.message, status: 400 });
  }
});

admin.get('/family/:id', (req, res, next) => {
  const fam = store.family(req.params.id);
  if (!fam) return next();
  familyForm(res, { fam });
});

admin.post('/family/:id', async (req, res, next) => {
  const fam = store.family(req.params.id);
  if (!fam) return next();
  const input = familyInput(req.body);
  try {
    const now = await store.saveFamily(input, fam.id);
    back(res, `/admin/families?village=${now.village}`, `કુટુંબ નં. ${now.no} સેવ થયું.`);
  } catch (error) {
    familyForm(res, { fam: { ...input, id: fam.id }, error: error.message, status: 400 });
  }
});

admin.post('/family/:id/delete', async (req, res, next) => {
  const fam = store.family(req.params.id);
  if (!fam) return next();
  await store.deleteFamily(fam.id);
  back(res, `/admin/families?village=${fam.village}`, `કુટુંબ નં. ${fam.no} કાઢી નાખ્યું.`);
});

// ---------- Villages and sides ----------
const villagePage = (res, { error = '', status = 200, form = null } = {}) => {
  res.status(status).render('admin/villages', {
    title: 'Villages | Admin',
    sides: store.sides(),
    villagesOfSide: store.villagesOfSide,
    villageCounts: store.villageCounts,
    villageName: store.villageName,
    error,
    form
  });
};

admin.get('/villages', (req, res) => {
  const form = req.query.add !== undefined ? {} : store.village(String(req.query.edit || ''));
  villagePage(res, { form: form || null });
});

admin.post('/villages', async (req, res) => {
  try {
    await store.saveVillage(req.body, req.body.id || undefined);
    back(res, '/admin/villages', `ગામ "${req.body.nameGu}" સેવ થયું.`);
  } catch (error) {
    villagePage(res, { error: error.message, status: 400, form: req.body });
  }
});

admin.post('/villages/:id/delete', async (req, res) => {
  try {
    await store.deleteVillage(req.params.id);
    back(res, '/admin/villages', 'ગામ કાઢી નાખ્યું.');
  } catch (error) {
    villagePage(res, { error: error.message, status: 400 });
  }
});

admin.post('/sides', async (req, res) => {
  await store.saveSides(req.body);
  back(res, '/admin/villages', 'વિભાગનાં નામ સેવ થયાં.');
});

// ---------- Enquiries from the website forms ----------
admin.get('/enquiries', (_req, res) => res.render('admin/enquiries', { title: 'Enquiries | Admin', list: store.enquiries() }));
admin.post('/enquiries/:id/toggle', async (req, res) => {
  await store.toggleEnquiry(req.params.id);
  res.redirect('/admin/enquiries');
});
admin.post('/enquiries/:id/delete', async (req, res) => {
  await store.deleteEnquiry(req.params.id);
  back(res, '/admin/enquiries', 'સંદેશ કાઢી નાખ્યો.');
});

// ---------- Contact, WhatsApp, suvichar ----------
const settingsPage = (res, { form = store.settings(), error = '', status = 200 } = {}) =>
  res.status(status).render('admin/settings', { title: 'Contact & settings | Admin', form, error });

admin.get('/settings', (_req, res) => settingsPage(res));
admin.post('/settings', async (req, res) => {
  try {
    await store.saveSettings(req.body);
    back(res, '/admin/settings', 'બધું સેવ થયું. વેબસાઇટ પર દેખાય છે.');
  } catch (error) {
    settingsPage(res, { form: req.body, error: error.message, status: 400 });
  }
});

// ---------- Backup ----------
admin.get('/backup', (_req, res) => {
  const date = new Date().toISOString().slice(0, 10);
  res.set('Content-Disposition', `attachment; filename="panchal-samaj-families-${date}.json"`);
  res.type('application/json').send(store.exportJson());
});

// Puts a downloaded backup back, or moves the data from your computer to the live website.
const restorePage = (res, { error = '', status = 200 } = {}) => res.status(status).render('admin/restore', { title: 'Restore backup | Admin', stats: store.stats(), error });

admin.get('/restore', (_req, res) => restorePage(res));
admin.post('/restore', async (req, res) => {
  try {
    const { families, members } = await store.restoreBackup(store.readBackup(req.body.backup));
    back(res, '/admin', `બેકઅપ મુકાઈ ગયો: ${families} પરિવાર, ${members} સભ્યો.`);
  } catch (error) {
    restorePage(res, { error: error.message, status: 400 });
  }
});

// ---------- Website sections: announcements, events, notices, committee, matrimonial, gallery ----------
// The fields and texts of each screen are in utils/sections.js.
admin.param('section', (_req, _res, next, name) => next(Object.hasOwn(SECTIONS, name) ? undefined : 'route'));

const sectionPage = (res, name, { form = null, error = '', status = 200 } = {}) =>
  res.status(status).render('admin/section', { title: `${SECTIONS[name].title} | Admin`, name, section: SECTIONS[name], list: store.items(name), shown: store.shown, form, error });

admin.get('/:section', (req, res) => {
  const { section } = req.params;
  const form = req.query.add !== undefined ? {} : store.items(section).find(item => item.id === req.query.edit);
  sectionPage(res, section, { form: form || null });
});

admin.post('/:section', async (req, res) => {
  const { section } = req.params;
  try {
    await store.saveItem(section, req.body, req.body.id || undefined);
    back(res, `/admin/${section}`, req.body.id ? 'સુધારો સેવ થયો. વેબસાઇટ પર દેખાય છે.' : 'ઉમેરાઈ ગયું. વેબસાઇટ પર દેખાય છે.');
  } catch (error) {
    const saved = store.items(section).find(item => item.id === req.body.id);
    // Keep what was typed; `alt` twins are blanked so the typed text is shown.
    const typed = { ...saved, ...req.body, photo: saved?.photo };
    for (const field of SECTIONS[section].fields) if (field.alt) typed[field.alt] = '';
    sectionPage(res, section, { form: typed, error: error.message, status: 400 });
  }
});

admin.post('/:section/:id/move', async (req, res) => {
  await store.moveItem(req.params.section, req.params.id, req.body.dir === 'up' ? -1 : 1);
  res.redirect(`/admin/${req.params.section}`);
});

admin.post('/:section/:id/toggle', async (req, res) => {
  await store.toggleItem(req.params.section, req.params.id);
  res.redirect(`/admin/${req.params.section}`);
});

admin.post('/:section/:id/delete', async (req, res) => {
  await store.deleteItem(req.params.section, req.params.id);
  back(res, `/admin/${req.params.section}`, 'કાઢી નાખ્યું.');
});
