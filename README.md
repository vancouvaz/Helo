# Helo — website

Single-page static site for Project Helo. No build step, no framework.

## What it is

A one-pager that speaks to both audiences, buyers first:

- **Hero / What Helo is** — first-person video of licensed tradespeople on real jobs, turned into training data for AI labs and robotics teams.
- **For buyers** — tasks, capture, annotation & delivery, and how a pilot is scoped. No fixed price is quoted; pricing is scoped on a discovery call.
- **For schools & technicians** — how filming works in plain language, who can take part, consent, privacy, paid participation (no specific rate stated — the JD pay line is still unresolved).
- **Example format** — a clearly labelled placeholder. Helo has not filmed its own clips yet, so nothing here is presented as Helo footage.
- **Contact** — Troy Rosales, troyarosales1@gmail.com, the operating contact.

## Honesty rules built into the copy

- No school is listed as a partner, client or pilot site. No school has agreed to be one yet.
- The company is not called “Helo Demo Inc.” — it is not formed. Footer: “Helo — a project of Coffee Creek Capital LLC.”
- No buyer is claimed. The site says Helo is a pilot seeking partners, looking for one anchor pilot in 2027.
- The video section label is: **“Example of the finished format — not Helo footage.”** Do not embed a Talos clip publicly — Talos free samples are CC BY-NC, internal-only. Only Verbose (CC BY 4.0), HubEgo-100K (CC BY 4.0) and Tradeye (Apache-2.0) are safe for outward-facing cuts, and only when labelled as third-party samples, not Helo’s.
- No specific pay rate is stated anywhere.

## Preview locally

```bash
cd website
python3 -m http.server 8000
# open http://localhost:8000
```

Or open `index.html` directly in a browser.

## Edit

Edit `index.html` for copy and `styles.css` for design. Keep it one page, keep the copy short, keep the honesty labels in place.

## Deploy on Vercel

This repo is ready for Vercel as a static site — no build command needed.

1. In Vercel: **Add New → Project → Import** this repo (`vancouvaz/helo-site`).
2. Framework preset: **Other**. Build command: leave empty. Output directory: leave as the repo root.
3. Deploy. Vercel will give it a `*.vercel.app` URL.
4. Add a custom domain later in Vercel → Settings → Domains (buy the domain separately; do not buy one from inside Vercel until Nick approves the name).

## Collaborating with Troy

Troy does not have a GitHub username on file yet — do not guess it.

Once his username is known, a repo admin (Nick) can add him at:
GitHub repo → **Settings → Collaborators → Add people** → enter Troy’s GitHub username → send the invite.

Troy can then edit in the browser (click a file → pencil icon → commit), or clone the repo and push a branch / open a pull request. Every change should keep the honesty rules above.
