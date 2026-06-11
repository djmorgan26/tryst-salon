# Tryst Hair Salon & Boutique — Website

Static website for **Tryst Hair Salon & Boutique**, 4005 Old Milton Pkwy STE 105, Alpharetta, GA 30005 · (770) 772-7007.

Built as a zero-dependency static site (plain HTML/CSS/JS modules) so it can be hosted anywhere — Vercel, Netlify, GitHub Pages, or any static file server.

## Run locally

Any static server works (ES modules require http://, not file://):

```bash
npx serve .          # or: python3 -m http.server 8000
```

Then open the printed URL.

## Tests

```bash
npm install
npm test
```

Covers: business-hours logic (open/closed status, timezone handling), real-info verification (phone, address, hours match structured data), asset integrity (every referenced file exists), and accessibility basics (alt text, landmarks, one h1, noopener).

## Deploy to Vercel

```bash
vercel deploy        # zero config — it's a static site
```

`vercel.json` adds long-lived caching for images and fonts.

## Structure

- `index.html` — single-page site (hero, about, services, gallery, boutique, reviews, visit/hours/map)
- `css/styles.css` — design system (palette drawn from the salon's actual interior/awning)
- `js/hours.js` — verified business hours + open-now logic (single source of truth, also feeds the JSON-LD test)
- `js/main.js` — nav, open-status chips, hours table, lightbox, reveal animations
- `images/` — optimized real photos of the salon (from its public business listing)
- `assets/` — original photo downloads + favicon source font (not deployed; excluded via robots + not referenced)
- `fonts/` — self-hosted Cormorant Garamond & Jost (woff2)

## Facts & sources

All business details (hours, phone, address, founding year, reviews) were verified June 2026 against the salon's public listings (Google Business Profile data via BestProsInTown, Fresha, BBB, Facebook). No contact info was invented; the salon has no public email, so all CTAs use phone.
