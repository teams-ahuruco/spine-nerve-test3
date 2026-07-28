# Spine & Nerve Ghana

Non-surgical spinal decompression and neuropathy therapy website for Accra and Takoradi, Ghana.

This is a **plain HTML, CSS, and JavaScript** site.  
Appointment emails are handled by `/api/appointments` and newsletter signups by `/api/newsletter`, both backed by Resend (same destination inbox).

## Run locally

Use the local server so appointment emails can be sent:

```powershell
node server.js
# then visit http://localhost:3000
```

## Deploy to a domain (email still works)

This is a **static site with no build step**. Upload the repo root as-is (keep `index.html` at the root).

### Option A: Vercel (recommended)

1. Import the GitHub repo in Vercel (root directory = `.`, Framework Preset = **Other**)
2. Leave **Build Command** empty
3. Leave **Output Directory** empty
4. Deploy
5. In Project → Settings → Environment Variables, add:
   - `RESEND_API_KEY`
   - `RESEND_FROM`
   - `APPOINTMENT_TO_EMAIL`

`api/appointments.js` and `api/newsletter.js` deploy automatically.

### Option B: Netlify

1. Connect the repo (publish directory = `.`)
2. No build command needed
3. Set the same env vars as above
4. `netlify.toml` already maps `/api/*` to Netlify functions

### Option C: Any static host (cPanel / FTP / GitHub Pages)

Upload these folders/files to the web root:

- `index.html`, `404.html`, `robots.txt`, `sitemap.xml`
- `css/`, `js/`, `assets/`, `pages/`, `embed/`, `resources/`

The site pages and styling will open normally.  
Forms (`/api/appointments`, `/api/newsletter`) only work on hosts that support serverless functions (Vercel/Netlify) with Resend env vars set.

## Email setup (Resend)

1. Copy `.env.example` to `.env` (local only)
2. Set values:
   - `RESEND_API_KEY=...`
   - `RESEND_FROM="Spine & Nerve Ghana <onboarding@resend.dev>"` (or your verified sender)
   - `APPOINTMENT_TO_EMAIL=spineandnervecenterghana@gmail.com`

If Resend rejects delivery, verify your sender identity/domain in Resend and update `RESEND_FROM`.

## Project structure

```
index.html              Homepage
404.html
pages/                  Care guide & content pages
css/
  styles.css            Compiled design system styles
  custom.css            Brand utilities, patterns, page styles
js/
  data.js               Blog posts, clinics, differentiators
  icons.js              SVG icon helper
  app.js                Homepage interactivity
  page-nav.js           Mobile nav for care guide pages
assets/
  logo/                 Brand logos & favicons
  patterns/             Section background patterns
  video/                Hero video
api/                    Vercel serverless functions
netlify/functions/      Netlify serverless functions
embed/youtube.html      Optional YouTube embed helper
resources/get-directions/  Legacy redirect stub
server.js               Local static server + email API
vercel.json / netlify.toml  Hosting redirects & rewrites
```

| File | Purpose |
|---|---|
| `index.html` | Homepage layout and static content |
| `pages/*.html` | Care guides and secondary content pages |
| `css/styles.css` | Compiled visual styles |
| `css/custom.css` | Extra animations and brand utilities |
| `js/data.js` | Blog posts, clinic info, and differentiator content |
| `js/icons.js` | SVG icon helper |
| `js/app.js` | Tabs, blog modal, booking form, care guides toggle |
| `js/page-nav.js` | Mobile menu for pages under `pages/` |
| `server.js` | Local static server + appointment/newsletter API |
| `.env` | Local Resend credentials (ignored by git) |
| `api/*.js` | Vercel serverless email endpoints |
| `netlify/functions/*.js` | Netlify serverless email endpoints |

## Features

- Responsive navigation with mobile menu
- Blog with search and article reader modal
- Interactive "What makes us different" section
- Care guides with View More / View Less
- Clinic location switcher (Accra / Takoradi)
- Appointment booking form with confirmation screen
- YouTube testimonial links
- Newsletter signup
