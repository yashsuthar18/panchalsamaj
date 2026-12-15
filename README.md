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
utils/store.js     all reading and changing of the data
utils/storage.js   where the data is kept: files, or Upstash Redis on Vercel
vercel.json        settings for Vercel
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
  - **Restore backup** — puts such a file back. It replaces everything on that website. Also used to move the data from your computer to the live website.
- No database: all directory data is in `data/families.json`. It is loaded into memory (5000 people ≈ 1.5 MB, search takes a few milliseconds) and saved safely on every change. Copy this file (or use "Download backup") to keep a backup. On Vercel, which does not keep files, the same data is kept in Upstash Redis (see "Going live on Vercel").
- On first start the file is created from `data/families.start.json`: the 72 real villages (32 north, 40 south) with the family number range and totals from the 2024 booklet, and no families.
- Member fields are the booklet's columns: name, piyar, relation, birth date or age, education, marital status, current address and phone, occupation and phone. Family numbers run separately for each side, as in the booklet.
- Until all families of a village are entered, public pages show the booklet's totals; the admin dashboard shows progress (e.g. 8 / 18).
- Phone numbers and full birth dates are shown only to the logged-in admin. `SHOW_MOBILE_PUBLIC=true` shows both to everyone.
- The fields and help texts of the website screens are in `utils/sections.js`.
- `data/families.json` holds real people's details: do not put it in a public repository.

## Editing content

Use the admin panel. `data/site.js` only holds fixed page text (samaj name, menu, home page slides, questions) and the starting values of the sections above; after the first save the admin's version in `data/families.json` is used.

## Going live on Vercel

1. Push the code to GitHub. `.env` and `data/families.json` stay on your computer (`.gitignore`).
2. [vercel.com/new](https://vercel.com/new) → import the repository. Vercel finds Express by itself; leave the build settings as they are.
3. Before pressing Deploy, open **Environment Variables** and add:

   | Name | Value |
   |---|---|
   | `ADMIN_MOBILE` | the admin's mobile number |
   | `ADMIN_PASSWORD` | a new, strong password |
   | `SESSION_SECRET` | 40 or more random characters |

   Do not add `PORT`, `HOST`, `OPEN_BROWSER` or `DATA_DIR`. Add `SHOW_MOBILE_PUBLIC=true` only if phone numbers and full birth dates should be visible to everyone.
4. Press **Deploy**. The website opens, but nothing can be saved yet and the directory has no families.
5. In the project: **Storage → Create Database → Upstash → Redis**, region **Mumbai** (`ap-south-1`), Free plan, and connect it to this project, **Production only**. It adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` by itself.
6. **Deployments → ⋯ → Redeploy**.
7. Move the data: on your computer open `/admin` → **Download backup**. On the live website open `/admin` → **Restore backup** and choose that file. Gallery photos are added again in Admin → Gallery.
8. From now on edit only on the live website, and use **Download backup** regularly. Every later `git push` updates the code and never touches the data.

Without the storage nothing can be saved on Vercel. A copy from the start of each day is also kept in Upstash for 30 days (`samaj:backup:<date>`). Visitors see a change within 10 seconds, the admin at once.

## Going live on a normal server

1. The host must run Node.js 24 and keep files on disk.
2. Upload the project **without** `node_modules`, `.reference`, `.env` and `data/families.json`. Run `npm install --omit=dev`, start with `npm start`.
3. Set in the host's environment settings: `NODE_ENV=production`, `HOST=0.0.0.0`, `OPEN_BROWSER=false`, `ADMIN_MOBILE`, `ADMIN_PASSWORD`, `SESSION_SECRET`.
4. Set `DATA_DIR` to a folder **outside** the project, e.g. `/home/<user>/samaj-data`. Otherwise a new upload of the code can overwrite everything entered online.
5. Turn on HTTPS and move the data as in step 7 above.

## Notes

- The Contact and Matrimonial forms are saved with the other data and read in Admin → Enquiries (no e-mail is sent). Limit: 5 per hour from one connection.
- `/directory` is marked `noindex`, so search engines do not list families' names and addresses.
- Logo `public/images/vishwakarma.png` is cropped from [Vishwakarmaji.png](https://commons.wikimedia.org/wiki/File:Vishwakarmaji.png) on Wikimedia Commons (marked public domain there). After replacing it, raise the `?v=` number in the views so browsers load the new one.
- Current photos are representative stock images; replace them with real samaj photographs.
- Settings (`PORT`, `HOST`, `OPEN_BROWSER`, admin login) are in the `.env` file. For hosting use `HOST=0.0.0.0` and `OPEN_BROWSER=false`.

## Check

```powershell
npm run check
```
