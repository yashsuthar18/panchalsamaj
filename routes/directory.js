// Public family directory: side → villages → family → members.
import { Router } from 'express';
import * as store from '../utils/store.js';

export const directory = Router();
// Phone numbers and full birth dates: only for the logged-in admin, unless SHOW_MOBILE_PUBLIC=true.
const showPrivate = res => res.locals.loggedIn || process.env.SHOW_MOBILE_PUBLIC === 'true';
directory.use((_req, res, next) => {
  res.locals.gu = store.gu;
  res.locals.villageName = store.villageName;
  next();
});

// Old search page → search now shows on the directory page itself.
directory.get('/search', (req, res) => {
  const q = String(req.query.q || '').slice(0, 80);
  res.redirect(301, q ? `/directory?q=${encodeURIComponent(q)}` : '/directory');
});

directory.get('/family/:id', (req, res, next) => {
  const fam = store.family(req.params.id);
  if (!fam) return next();
  const vil = store.village(fam.village);
  res.render('directory-family', {
    title: `${store.headOf(fam).name} — કુટુંબ નં. ${fam.no} | પંચાલ સમાજ`,
    description: '',
    fam,
    vil,
    sideInfo: vil && store.side(vil.side),
    head: store.headOf(fam),
    highlight: String(req.query.m || ''),
    ageOf: store.ageOf,
    showPrivate: showPrivate(res)
  });
});

// Side page: side selector at the top (first side chosen by default) → table of villages.
function renderSide(req, res, sideInfo) {
  // Old links (?village=id) now go to the village's own page.
  if (req.query.village && store.village(String(req.query.village))?.side === sideInfo.id) {
    return res.redirect(301, `/directory/${sideInfo.id}/${encodeURIComponent(req.query.village)}`);
  }
  const villages = store.villagesOfSide(sideInfo.id).map(v => ({ ...v, ...store.villageCounts(v) }));
  const q = String(req.query.q || '').trim().slice(0, 80);
  const results = q ? store.search(q) : [];
  res.render('directory-side', {
    q,
    results,
    limited: results.length >= 200,
    gu: store.gu,
    villageOptions: store.villagesOfSide(sideInfo.id),
    title: 'Family Directory | પંચાલ સમાજ',
    description: 'Panchal Samaj family directory — find families by side, village or name.',
    sideInfo,
    sides: store.sides().map(s => ({ ...s, stats: store.sideStats(s.id) })),
    villages,
    side: store.side,
    totals: store.sideStats(sideInfo.id)
  });
}

// Village dropdown → that village's page.
directory.get('/go', (req, res) => {
  const vil = store.village(String(req.query.village || ''));
  res.redirect(vil ? `/directory/${vil.side}/${vil.id}` : '/directory');
});

directory.get('/', (req, res, next) => {
  const first = store.sides()[0];
  if (!first) return next();
  renderSide(req, res, first);
});

directory.get('/:side', (req, res, next) => {
  const sideInfo = store.side(req.params.side);
  if (!sideInfo) return next();
  renderSide(req, res, sideInfo);
});

// Village page: all families of one village, on its own page.
directory.get('/:side/:village', (req, res, next) => {
  const sideInfo = store.side(req.params.side);
  const vil = store.village(req.params.village);
  if (!sideInfo || !vil || vil.side !== sideInfo.id) return next();
  const families = store.familiesOfVillage(vil.id);
  res.render('directory-village', {
    title: `${store.villageName(vil)} ગામના પરિવારો | પંચાલ સમાજ`,
    description: '',
    sideInfo,
    vil,
    families,
    members: families.reduce((sum, f) => sum + f.members.length, 0),
    villageOptions: store.villagesOfSide(sideInfo.id),
    counts: store.villageCounts(vil),
    headOf: store.headOf
  });
});
