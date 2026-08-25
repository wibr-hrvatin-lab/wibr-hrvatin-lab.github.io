import { defineConfig } from 'astro/config';
import devPhotoEditor from './integrations/dev-photo-editor.mjs';

export default defineConfig({
  site: 'https://hrvatinlab.wi.mit.edu',
  integrations: [devPhotoEditor()],
});
