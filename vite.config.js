import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';

function detectCloudMedia() {
  const mediaDir = path.resolve(process.cwd(), 'public/media');
  const layers = ['far', 'mid', 'near'];
  const assets = {};

  layers.forEach((layer, index) => {
    const num = index + 1;
    const candidates = [`cloud-${num}.webp`, `cloud-${num}.png`];
    const match = candidates.find((file) =>
      fs.existsSync(path.join(mediaDir, file))
    );
    assets[layer] = match ? `/media/${match}` : null;
  });

  return assets;
}

export default defineConfig({
  define: {
    __CLOUD_MEDIA__: JSON.stringify(detectCloudMedia()),
  },
  server: {
    open: false,
  },
  build: {
    target: 'es2020',
  },
});
