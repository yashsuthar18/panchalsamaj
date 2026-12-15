# Panchal Samaj Website

A single Node.js project (Express + EJS). One server runs the whole website.

## Run — one command

Requires Node.js 24+. From this folder:

```powershell
npm install      # only the first time
npm start
```

The site opens at http://127.0.0.1:3000. Press `Ctrl+C` to stop.

For development with automatic restart: `npm run dev`.

## Project structure

```
server.js          the server — all pages and routes
routes/            family directory pages and admin panel
data/site.js       website text (committee, events, contact…)
data/families.json family directory data (created automatically, edited from the admin panel)
data/backups/      automatic daily copies of families.json (last 30 days)
utils/store.js     reads / saves families.json (no database)
utils/auth.js      admin login
utils/icons.js     SVG icons used in the pages
views/             EJS pages (home, about, committee, directory, matrimonial, events, gallery, contact)
views/partials/    shared header, footer, cards and forms
public/css/        style.css — colours and responsive layout
public/js/         main.js — menu, slider, filters, search, photo viewer
public/images/     logo and photographs
```

## Family directory & admin panel

- Public: **/directory** → choose ઉત્તર / દક્ષિણ side → village → family → full member table. Name search at the top.
- Admin: **/admin** (or "Admin Login" in the top bar). Set the login in `.env`:

  ```
  ADMIN_MOBILE=9xxxxxxxxx
  ADMIN_PASSWORD=a-strong-password
  SESSION_SECRET=any-long-random-text
  SHOW_MOBILE_PUBLIC=false
  ```

  The admin panel (`/admin`) manages everything on the website:
  - **Dashboard** — what each screen does, what is still missing, booklet progress, button guide.
  - **Families / Villages** — search, add, edit, delete; "Save & add next" opens the next family number.
  - **Announcements, Events, Notices, Committee, Matrimonial, Gallery** — add, edit, reorder, delete. Photos are resized in the browser and kept in `data/photos/`.
  - **Contact & settings** — phone, email, address, WhatsApp button, mantra / suvichar.
  - **Download backup** — all data as one JSON file (photos are separate: copy `data/photos/` too).
- No database: all directory data is in `data/families.json`. It is loaded into memory (5000 people ≈ 1.5 MB, search takes a few milliseconds) and saved safely on every change. Copy this file (or use "Download backup") to keep a backup. Hosting must have a normal disk that keeps files (a VPS or Node.js hosting — not serverless).
- On first start the file is created from `data/families.start.json`: the 72 real villages (32 north, 40 south) with the family number range and totals from the 2024 booklet, and no families.
- Member fields are the booklet's columns: name, piyar, relation, birth date or age, education, marital status, current address and phone, occupation and phone. Family numbers run separately for each side, as in the booklet.
- Until all families of a village are entered, public pages show the booklet's totals; the admin dashboard shows progress (e.g. 8 / 18).
- Phone numbers and full birth dates are shown only to the logged-in admin. `SHOW_MOBILE_PUBLIC=true` shows both to everyone.
- The fields and help texts of the website screens are in `utils/sections.js`.
- `data/families.json` holds real people's details: do not put it in a public repository.

## Editing content

Use the admin panel. `data/site.js` only holds fixed page text (samaj name, menu, home page slides, questions) and the starting values of the sections above; after the first save the admin's version in `data/families.json` is used.

## Going live

1. The host must run Node.js 24 or newer and keep files on disk (not a "static site" or serverless plan).
2. Upload the project **without** `node_modules`, `.reference`, `.env` and `data/families.json`. Run `npm install --omit=dev`, start with `npm start`.
3. Set these in the host's environment settings (use a new, strong password):
   `NODE_ENV=production`, `HOST=0.0.0.0`, `OPEN_BROWSER=false`, `ADMIN_MOBILE`, `ADMIN_PASSWORD`, `SESSION_SECRET` (long random text), `SHOW_MOBILE_PUBLIC=false`.
   `PORT` is usually set by the host.
4. Set `DATA_DIR` to a folder **outside** the project, e.g. `/home/<user>/samaj-data`, and put `families.json` (and `photos/`) there. Otherwise a new upload of the code can overwrite everything entered online.
5. Turn on HTTPS, open `/admin`, and check that a test enquiry arrives.
6. After going live, edit only on the live website and use Admin → Download backup regularly.

## Notes

- The Contact and Matrimonial forms are saved in `data/families.json` and read in Admin → Enquiries (no e-mail is sent). Limit: 5 per hour from one connection.
- `/directory` is marked `noindex`, so search engines do not list families' names and addresses.
- Logo `public/images/vishwakarma.png` is cropped from [Vishwakarmaji.png](https://commons.wikimedia.org/wiki/File:Vishwakarmaji.png) on Wikimedia Commons (marked public domain there). After replacing it, raise the `?v=` number in the views so browsers load the new one.
- Current photos are representative stock images; replace them with real samaj photographs.
- Settings (`PORT`, `HOST`, `OPEN_BROWSER`, admin login) are in the `.env` file. For hosting use `HOST=0.0.0.0` and `OPEN_BROWSER=false`.

## Check

```powershell
npm run check
```
"# panchalsamaj" 
