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

## Running this locally (for other lab members)

This repo is private, so there are two things to sort out before `npm install`
works: getting access, and authenticating as yourself. No shared password or
API key is involved — each person uses their own GitHub account.

### 1. Set up GitHub authentication on your machine

Pick one of these two. If you're not sure, use SSH — it's set up once and
then you never have to think about it again.

**Option A: SSH key (recommended)**

1. Check whether you already have a key: `ls ~/.ssh/id_ed25519.pub`. If that
   file exists, skip to step 3.
2. Generate one: `ssh-keygen -t ed25519 -C "you@wi.mit.edu"` and press enter
   through the prompts to accept the defaults.
3. Copy its contents: `cat ~/.ssh/id_ed25519.pub`.
4. On GitHub: Settings (click your profile photo, top right) → SSH and GPG
   keys → New SSH key → paste it in → Add SSH key.
5. Confirm it worked: `ssh -T git@github.com` should print a message
   confirming you're authenticated.

**Option B: HTTPS with a personal access token**

1. On GitHub: Settings → Developer settings → Personal access tokens →
   Fine-grained tokens → Generate new token.
2. Under "Repository access," select this repo only. Under "Permissions,"
   set Contents to Read-only. Generate the token and copy it somewhere safe
   — GitHub only shows it once.
3. When you clone or pull over HTTPS and Git asks for a username and
   password, enter your GitHub username and paste the token as the
   password (not your GitHub account password).
4. Use the HTTPS clone URL in step 3 below instead of the SSH one:
   `https://github.com/wibr-hrvatin-lab/lab-website-test.git`

### 2. Clone, install, and run

```
git clone git@github.com:wibr-hrvatin-lab/lab-website-test.git
cd lab-website-test
npm install
npm run dev       # use the link http://localhost:4321 in your browser
```

All members of wibr-hrvatin-lab **should** have read access to all repos in the organization; however, if git clone doesn't work, it may be that you don't have read access. Let me know and I can give you read access. 

Requires Node.js 18+ (install from [nodejs.org](https://nodejs.org/) or via
`nvm` if you don't already have it).

## Editing content without touching code

- **News, Team, Publications**: edit the Markdown files directly in
  `src/content/`, or use the Decap CMS admin UI at `/admin/` once deployed
  (see below) — it gives a form-based editor that commits changes to git for
  you.
- **Photo cropping/centering**: run `npm run dev` and an **Edit photo** button
  appears under every team photo and news thumbnail, and on each social
  carousel photo. It opens the full original picture with a crop window you
  drag and resize (powered by [Cropper.js](https://fengyuanchen.github.io/cropperjs/)),
  next to a live preview clipped to the shape the photo actually lands in — the
  circle on a team card, the rounded square of a news tile — so you can see what
  the page will cut off while you drag.

  **Save writes the crop into the Markdown file and commits it for you**, then
  prints the short SHA in the dialog and in your `npm run dev` terminal. It does
  *not* push: run `git push` yourself once you are happy. (It used to only write
  the file, which meant a crop was an uncommitted change that the next
  `git pull` or fresh clone quietly threw away.) The button only exists in
  `npm run dev` — it is compiled out of the deployed site, which has no way to
  write to your files.

  Under the hood it is just two frontmatter values you can also edit by hand:
  `photoPosition` (e.g. `"50% 50%"`, which point of the photo sits at the
  center of the circle) and `photoZoom` (`1` = no zoom, `1.3` = 30% closer),
  with `photo2Position`/`photo2Zoom` for the hover-flip photo. News posts'
  `images` list holds either a plain path string or
  `{src: "...", position: "50% 50%", zoom: 1}`; social photos use top-level
  `position`/`zoom`. If you'd rather not deal with any of this, crop the photo
  yourself (any image editor, or even Preview/Photos) and send me the cropped
  file — I'll swap it in directly.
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
