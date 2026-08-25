import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

const TEAM_DIR = path.resolve('src/content/team');
const NEWS_DIR = path.resolve('src/content/news');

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
            const { contentType, slug, field, position, zoom } = payload;

            if (typeof position !== 'string' || typeof zoom !== 'number') {
              throw new Error('invalid position/zoom');
            }

            if (contentType === 'team') {
              if (field !== 'photo' && field !== 'photo2') throw new Error('invalid field');
              const file = resolveContentFile(TEAM_DIR, slug);
              const parsed = matter.read(file);
              parsed.data[`${field}Position`] = position;
              parsed.data[`${field}Zoom`] = zoom;
              fs.writeFileSync(file, matter.stringify(parsed.content, parsed.data));
            } else if (contentType === 'news') {
              const index = Number(field);
              if (!Number.isInteger(index) || index < 0) throw new Error('invalid field');
              const file = resolveContentFile(NEWS_DIR, slug);
              const parsed = matter.read(file);
              const images = Array.isArray(parsed.data.images) ? parsed.data.images : [];
              const current = images[index];
              if (!current) throw new Error('image index not found');
              const src = typeof current === 'string' ? current : current.src;
              images[index] = { src, position, zoom };
              parsed.data.images = images;
              fs.writeFileSync(file, matter.stringify(parsed.content, parsed.data));
            } else {
              throw new Error('invalid contentType');
            }

            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true }));
          } catch (err) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: false, error: String(err && err.message ? err.message : err) }));
          }
        });
      },
    },
  };
}
