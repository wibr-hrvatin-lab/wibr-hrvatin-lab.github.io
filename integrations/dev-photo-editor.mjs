import fs from 'node:fs';
import path from 'node:path';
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

function writeCrop({ contentType, slug, field, position, zoom }) {
  const dir = DIRS[contentType];
  if (!dir) throw new Error('invalid contentType');

  const file = resolveContentFile(dir, slug);
  const parsed = matter.read(file);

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

  fs.writeFileSync(file, matter.stringify(parsed.content, parsed.data));
}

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
            if (typeof payload.position !== 'string' || typeof payload.zoom !== 'number') {
              throw new Error('invalid position/zoom');
            }
            writeCrop(payload);
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true }));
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
