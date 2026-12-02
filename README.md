# Helo — website

Single-page static site for Helo Demo Inc. No build step, no framework.

## What it is

A landing page for **trade contractors** (electrical, HVAC, and plumbing companies) as future customers of Helo's tools. Helo builds software and AI tools for the skilled trades.

- **Hero** — "Built from how skilled work really gets done." Early access for electrical, HVAC, and plumbing teams.
- **The problem** — skilled work is hard to teach and hard to check.
- **What we're building** — step-by-step job guidance and work checks, hands-free on smart glasses, with an office view. Both in development.
- **How it's built** — trained on first-person video of real trades work, with a consent/privacy line and a "Watch an example" button that opens the sample video in a pop-up (no autoplay).
- **Who it's for** — electrical, HVAC, and plumbing contractors.
- **Early access** — contact Troy Rosales, troyarosales1@gmail.com.

## What this site is not

- Not a recruiting page for people to film.
- Not for data buyers or schools. No buyer, training-data, annotation, or school content anywhere on the page.
- No customer logos, testimonials, partner names, usage numbers, or claims the tools are live. The product is in development.
- No device brand names — say "smart glasses", not a brand.
- US spelling throughout.

## Sample video

The "Watch an example" pop-up plays a 30-second, 720p trim of Robots Dream's POV Residential Framing sample (framing_01), CC-BY-NC-4.0, hosted in the repo at `assets/framing-sample-30s.mp4` with a poster at `assets/framing-sample-poster.jpg`, served via jsDelivr. It is labeled "Illustrative framing sample" and credited as a sample, not Helo's own work. The full raw clip (432 MB) is at `~/workspace/helo/data/samples/robotsdream-framing/clips/framing_01.mp4` — do not upload the raw file to the repo.

## Later

- Swap in an email on a custom domain once one is set up, and move the site off the vercel.app address.
- The company name on the site is Helo Demo Inc. Do not use any other entity name on the page.

## Preview locally

```bash
cd website
python3 -m http.server 8000
# open http://localhost:8000
```

Or open `index.html` directly in a browser.

## Edit

Edit `index.html` for copy and `styles.css` for design. Keep it one page, keep the copy short.

## Deploy on Vercel

This repo is a static site — no build command needed. The Vercel project is `helo` (team "vancouvaz's projects"), live at https://helo-vancouvazs-projects.vercel.app. The Vercel GitHub App does not yet have access to this repo, so GitHub pushes do not auto-deploy — redeploy inline via the Vercel connector with the text files.

## Collaborating with Troy

Troy does not have a GitHub username on file yet — do not guess it.

Once his username is known, a repo admin (Nick) can add him at:
GitHub repo → **Settings → Collaborators → Add people** → enter Troy's GitHub username → send the invite.
