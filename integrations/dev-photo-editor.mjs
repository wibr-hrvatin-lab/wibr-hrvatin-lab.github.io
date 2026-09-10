import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import matter from 'gray-matter';

const DIRS = {
  team: path.resolve('src/content/team'),
  news: path.resolve('src/content/news'),
  social: path.resolve('src/content/social'),
};

function resolveContentFile(dir, slug) {
  if (typeof slug !== 'string' || !/^[a-zA-Z0-9-]+$/.test(slug)) {
    throw new Error('invalid slug');
  }
  const file = path.resolve(dir, `${slug}.md`);
  if (!file.startsWith(dir + path.sep) || !fs.existsSync(file)) {
    throw new Error('file not found');
  }
  return file;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

/* Applies one crop into an already-parsed file. Kept separate from the write so
   that a card with both a primary and a hover photo lands in a SINGLE write: it
   is one markdown file, and every write to it trips Astro's content watcher and
   reloads the page. Two writes meant the reload could land between them and
   tear down the second request mid-flight, losing that crop silently. */
function applyCrop(parsed, contentType, { field, position, zoom }) {
  if (typeof position !== 'string' || typeof zoom !== 'number') {
    throw new Error('invalid position/zoom');
  }

  if (contentType === 'team') {
    // photo/photo2 each carry their own <field>Position and <field>Zoom keys
    if (field !== 'photo' && field !== 'photo2') throw new Error('invalid field');
    parsed.data[`${field}Position`] = position;
    parsed.data[`${field}Zoom`] = zoom;
  } else if (contentType === 'news') {
    // field is the index into the post's images list
    const index = Number(field);
    if (!Number.isInteger(index) || index < 0) throw new Error('invalid field');
    const images = Array.isArray(parsed.data.images) ? parsed.data.images : [];
    const current = images[index];
    if (!current) throw new Error('image index not found');
    images[index] = { src: typeof current === 'string' ? current : current.src, position, zoom };
    parsed.data.images = images;
  } else {
    // social: one image per entry, so position/zoom sit at the top level
    parsed.data.position = position;
    parsed.data.zoom = zoom;
  }
}

function writeCrops({ contentType, slug, crops }) {
  const dir = DIRS[contentType];
  if (!dir) throw new Error('invalid contentType');
  if (!Array.isArray(crops) || crops.length === 0) throw new Error('no crops given');

  const file = resolveContentFile(dir, slug);
  const parsed = matter.read(file);
  for (const crop of crops) applyCrop(parsed, contentType, crop);
  fs.writeFileSync(file, matter.stringify(parsed.content, parsed.data));
  return file;
}

const git = (args) =>
  execFileSync('git', args, {
    cwd: process.cwd(),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();

const gitError = (err) => String((err && (err.stderr || err.message)) || err).trim().split('\n')[0];

/* Writing the file is only half of saving. src/content is tracked, so a crop
   that is merely on disk is an uncommitted working-tree change -- and a later
   `git pull`, branch switch or fresh clone throws it away without a word, which
   is exactly how crops kept coming undone between sessions.

   So every save is committed on the spot. Scoped to the one file by pathspec,
   so whatever else happens to be dirty is never swept in. Pushing is
   deliberately NOT done here: that is the outward-facing step and stays a
   `git push` run by hand. */
function commitFile(file, message) {
  try {
    git(['rev-parse', '--is-inside-work-tree']);
  } catch {
    return { committed: false, reason: 'not a git repository' };
  }
  const state = git(['status', '--porcelain', '--', file]);
  // The drag ended where it started -- nothing to record.
  if (!state) return { committed: false, reason: 'crop unchanged' };
  try {
    // A brand new entry that has never been added would make the pathspec
    // commit below fail on a file that is plainly right there, so track it
    // first rather than reporting a git error nobody asked for.
    if (state.startsWith('??')) git(['add', '--', file]);
    git(['commit', '--quiet', '-m', message, '--', file]);
  } catch (err) {
    return { committed: false, reason: gitError(err) };
  }
  return { committed: true, sha: git(['rev-parse', '--short', 'HEAD']) };
}

const fieldLabel = (contentType, field) =>
  contentType === 'news' ? `image ${field}` : contentType === 'social' ? 'image' : String(field);

// Registers a dev-server-only endpoint (via Vite's middleware) that the
// browser-side DevPhotoEditor component posts to. `astro:server:setup` only
// fires for `astro dev`, never for `astro build` or `astro preview`, so this
// endpoint — and its ability to write into src/content — never exists in the
// deployed site.
export default function devPhotoEditor() {
  return {
    name: 'dev-photo-editor',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use('/__editor/save-photo', async (req, res) => {
          if (req.method !== 'POST') {
            res.statusCode = 405;
            res.end('method not allowed');
            return;
          }
          try {
            const payload = JSON.parse(await readBody(req));
            const file = writeCrops(payload);
            const fields = payload.crops
              .map((c) => fieldLabel(payload.contentType, c.field))
              .join(', ');
            const commit = commitFile(file, `Recrop ${payload.slug} (${fields})`);

            const where = path.relative(process.cwd(), file);
            console.info(
              commit.committed
                ? `[dev photo editor] ${where} saved and committed as ${commit.sha} — push when you're done`
                : `[dev photo editor] ${where} saved but NOT committed: ${commit.reason}`
            );

            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true, file: where, ...commit }));
          } catch (err) {
            const message = String(err && err.message ? err.message : err);
            console.error('[dev photo editor] save failed:', message);
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: false, error: message }));
          }
        });
        console.info('[dev photo editor] save endpoint ready at /__editor/save-photo');
      },
    },
  };
}
