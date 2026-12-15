// Panchal Samaj website — one Node.js (Express) server renders every page.
// Start with:  npm start
import express from 'express';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { site } from './data/site.js';
import { icon } from './utils/icons.js';
import { refresh, activeAnnouncements, readPhoto, suvichar, SUBJECTS } from './utils/store.js';
import { storageReady } from './utils/storage.js';
import { isAdmin } from './utils/auth.js';
import { directory } from './routes/directory.js';
import { admin } from './routes/admin.js';
import { enquiry } from './routes/enquiry.js';

const root = path.dirname(fileURLToPath(import.meta.url));
export const app = express();
export default app; // Vercel starts the website from this

app.disable('x-powered-by');
// The visitor's address and https come from the host's proxy. Vercel always writes these headers itself;
// elsewhere trust only a proxy on this machine or the host's private network.
app.set('trust proxy', process.env.VERCEL ? true : ['loopback', 'linklocal', 'uniquelocal']);
app.set('view engine', 'ejs');
app.set('views', path.join(root, 'views'));

// Security headers: only this site's own scripts run, and other sites cannot frame the pages.
app.use((_req, res, next) => {
  res.set({
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
  });
  next();
});

// Photos are kept by the browser for a week; CSS and JS are checked on every visit, so changes show at once.
app.use('/images', express.static(path.join(root, 'public', 'images'), { maxAge: '7d' }));
app.use(express.static(path.join(root, 'public')));

if (!storageReady) {
  app.use((_req, res) => res.status(503).set('Cache-Control', 'no-store').type('text').send('Almost ready: the data storage is not connected yet.\nVercel → this project → Storage → Upstash for Redis → Connect. Then Deployments → Redeploy.'));
}

// Photos added in Admin → Gallery. A changed photo gets a new name, so it can be kept by the browser.
app.get('/photos/:name', async (req, res) => {
  const photo = await readPhoto(req.params.name);
  if (!photo) return res.sendStatus(404);
  res.set('Cache-Control', 'public, max-age=604800, s-maxage=86400').type('jpg').send(photo);
});

// Available in every view.
app.locals.site = site;
app.locals.icon = icon;
app.locals.SUBJECTS = SUBJECTS;
// WhatsApp chat link (Admin → Contact & settings); 10-digit Indian numbers get +91 added.
const whatsappLink = () => {
  let number = String(site.whatsapp?.number || '').replace(/\D/g, '');
  if (!number) return '';
  if (number.length === 10) number = `91${number}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(site.whatsapp.message || '')}`;
};

// Defaults for every page.
app.use(async (req, res, next) => {
  res.locals.loggedIn = isAdmin(req);
  // The admin always sees the newest data; visitors see a change within 10 seconds.
  await refresh(res.locals.loggedIn || req.path.startsWith('/admin') ? 0 : 10000);
  res.locals.current = req.path;
  res.locals.description = '';
  res.locals.origin = `${req.protocol}://${req.get('host')}`;
  res.locals.sent = req.query.sent === '1';
  res.locals.failed = req.query.failed === '1';
  res.locals.year = new Date().getFullYear();
  res.locals.announcements = activeAnnouncements();
  res.locals.suvichar = suvichar();
  res.locals.whatsappLink = whatsappLink();
  next();
});

// Pages. Add API routes and database logic below when needed.
const pages = [
  { path: '/', view: 'home', title: `${site.nameGu} | ${site.placeGu}`, description: 'Official website of Panchal Samaj — member directory, matrimonial, events, student support and community news.' },
  { path: '/about', view: 'about', title: 'About Samaj | Panchal Samaj', description: 'About Panchal Samaj: our purpose, values and the traditions we carry forward.' },
  { path: '/committee', view: 'committee', title: 'Committee | Panchal Samaj', description: 'Office bearers and committee members of Panchal Samaj.' },
  { path: '/matrimonial', view: 'matrimonial', title: 'Matrimonial | Panchal Samaj', description: 'Matrimonial biodata of brides and grooms from Panchal Samaj.' },
  { path: '/events', view: 'events', title: 'Events & News | Panchal Samaj', description: 'Panchal Samaj events, notices and student support announcements.' },
  { path: '/gallery', view: 'gallery', title: 'Photo Gallery | Panchal Samaj', description: 'Photographs from Panchal Samaj festivals, gatherings and student programmes.' },
  { path: '/contact', view: 'contact', title: 'Contact | Panchal Samaj', description: 'Contact the Panchal Samaj office for membership, events, student and matrimonial enquiries.' }
];

for (const page of pages) {
  app.get(page.path, (_req, res) => {
    res.render(page.view, { title: page.title, description: page.description, current: page.path, year: new Date().getFullYear() });
  });
}

// The old Members page was removed; send old links to the Family Directory.
app.get('/members', (_req, res) => res.redirect(301, '/directory'));
// Families' names and addresses: visitors can read them, search engines must not list them.
app.use('/directory', (_req, res, next) => { res.set('X-Robots-Tag', 'noindex, noarchive'); next(); }, directory);
app.use('/enquiry', enquiry);
app.use('/admin', admin);

app.use((_req, res) => {
  res.locals.adminPage = false;
  res.status(404).render('404', { title: 'Page not found | Panchal Samaj', description: '', current: '', year: new Date().getFullYear() });
});

app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status >= 400 && error.status < 500 ? error.status : 500;
  if (status === 500) console.error(error);
  res.status(status).type('text').send(status === 500 ? 'Something went wrong. Please try again later.' : 'This request could not be read.');
});

// Start the server only when this file is run directly (not when imported by tests).
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '127.0.0.1';

  const server = app.listen(port, host, () => {
    const browserHost = host === '0.0.0.0' || host === '::' ? 'localhost' : host;
    const url = `http://${browserHost}:${port}`;
    console.log(`\nPanchal Samaj is running: ${url}\nPress Ctrl+C to stop.\n`);

    if (process.env.OPEN_BROWSER !== 'false') {
      const command = process.platform === 'win32' ? 'explorer.exe' : process.platform === 'darwin' ? 'open' : 'xdg-open';
      const browser = spawn(command, [url], { detached: true, stdio: 'ignore', windowsHide: true });
      browser.on('error', () => console.log(`Open ${url} in your browser.`));
      browser.unref();
    }
  });

  server.on('error', error => {
    console.error(error.code === 'EADDRINUSE' ? `Port ${port} is busy. Set a different PORT in .env.` : error.message);
    process.exitCode = 1;
  });

  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
}
