# Hrvatin Lab website (Astro rebuild)

A static rebuild of https://hrvatinlab.wi.mit.edu/ using [Astro](https://astro.build/),
with content pulled from the live WordPress site into version-controlled Markdown files.

## Structure

```
src/
  layouts/Base.astro       shared nav + footer
  pages/
    index.astro             home
    research.astro          research topics (content inline, rarely changes)
    team.astro              renders src/content/team/*
    news/index.astro        news archive
    news/[slug].astro       individual news post
    publications.astro      renders src/content/publications/*
    contact.astro
  content/
    team/*.md                one file per person (current + alumni)
    news/*.md                one file per news post
    publications/*.md        one file per publication
public/
  images/                   downloaded from the live site (research, team, news)
  admin/                    Decap CMS (see "Editing content" below)
  global.css
```

Team members, news posts, and publications are Astro "content collections" —
schemas are enforced in `src/content/config.ts`, so a malformed entry fails
the build instead of breaking the page silently.

## Local development

Requires Node.js 18+ (not available on this machine — install on your laptop,
or ask me to set up a user-space Node here via nvm).

```
npm install
npm run dev       # http://localhost:4321
npm run build     # outputs to dist/
npm run preview   # serve the production build locally
```

## Editing content without touching code

- **News, Team, Publications**: edit the Markdown files directly in
  `src/content/`, or use the Decap CMS admin UI at `/admin/` once deployed
  (see below) — it gives a form-based editor that commits changes to git for
  you.
- **Research page**: content is inline in `src/pages/research.astro` since it
  changes rarely; edit the `topics` array directly.

## Deploying

1. Push this repo to GitHub.
2. Create a new site on [Netlify](https://netlify.com), pointing at the repo.
   Build command: `npm run build`, publish directory: `dist`.
3. In the Netlify dashboard: **Identity** tab → enable Identity, then enable
   **Git Gateway** (under Identity → Services). Invite the lab members who
   should be able to post news via `/admin/` as Identity users.
4. Point `hrvatinlab.wi.mit.edu` at the Netlify site (a CNAME record) — this
   requires Whitehead/MIT IT to update DNS, since it's a `wi.mit.edu`
   subdomain not in your control.
5. Keep the WordPress site live until the new one is verified end-to-end.

## Content provenance

Text, team roster, publications, and images were pulled directly from the
live site on 2026-08-24. A few things were simplified in the port:

- The old site is a single scrolling page with anchor links; this rebuild
  uses separate pages per section (Research / Team / News / Publications /
  Contact) for clearer navigation.
- Each news post kept only its first photo (the originals often had 2-4);
  add more via the `images` list in that post's frontmatter or through the
  CMS.
- Sumiko Williams' listed email was corrected to `swilliam@wi.mit.edu`
  (a parsing artifact briefly picked up an unrelated address during import).
