import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { VitePWA } from 'vite-plugin-pwa';
import { cpSync, existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

// pdf.js needs its standard fonts (PDFs that don't embed their fonts) and character maps beside the
// app: copy them from the package into public/pdfjs (not kept in git).
function pdfjsAssets() {
  const copy = () => {
    const pkg = dirname(createRequire(import.meta.url).resolve('pdfjs-dist/package.json'));
    for (const dir of ['standard_fonts', 'cmaps']) {
      const to = join('public', 'pdfjs', dir);
      if (!existsSync(to)) cpSync(join(pkg, dir), to, { recursive: true });
    }
  };
  return { name: 'classroomstack-pdfjs-assets', buildStart: copy, configureServer: copy };
}

// Hover effects only where a pointer can hover. On a touch screen (a smartboard, a tablet) a :hover style
// sticks after a tap and reads as a selected state, so every :hover rule, components' included, goes
// inside @media (hover: hover), right where it was, so the cascade doesn't change.
function hoverOnlyWhereItWorks() {
  return {
    postcssPlugin: 'classroomstack-hover-only',
    Rule(rule, { AtRule }) {
      if (!rule.selector.includes(':hover')) return;
      for (let p = rule.parent; p; p = p.parent) if (p.type === 'atrule' && (/hover/.test(p.params) || /keyframes/.test(p.name))) return;
      const hover = rule.selectors.filter((s) => s.includes(':hover'));
      const rest = rule.selectors.filter((s) => !s.includes(':hover'));
      const media = new AtRule({ name: 'media', params: '(hover: hover)' });
      media.append(rule.clone({ selectors: hover }));
      rule.after(media);
      if (rest.length) rule.selectors = rest;
      else rule.remove();
    },
  };
}
hoverOnlyWhereItWorks.postcss = true;

// The app's version, for the feedback email and the server's health answer.
const VERSION = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version;

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(VERSION) },
  css: { postcss: { plugins: [hoverOnlyWhereItWorks()] } },
  plugins: [
    vue(),
    pdfjsAssets(),
    // Installable and offline after the first visit. Updates wait for the teacher to say so
    // (a toast), so the app never reloads itself in the middle of a lesson.
    VitePWA({
      registerType: 'prompt',
      injectRegister: null,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Classroom Stack',
        short_name: 'Classroom Stack',
        description: 'Classroom tools for bingo, telling time, finding words and tracking participation.',
        lang: 'en-CA',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#FDFDFC',
        theme_color: '#2B5CE6', // --signal, the brand blue
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // The pdf.js worker is an .mjs file; its standard fonts make PDFs look right offline too.
        globPatterns: ['**/*.{js,mjs,css,html,svg,png,woff2}', 'tools/*.webp', 'pdfjs/standard_fonts/*.{pfb,ttf}'], // tools/: the home page's pictures
        // The fonts' extra letters beyond English and French (latin-ext: ł, ő, ạ…) download only when such
        // a letter is on screen, so they're kept the first time they're used instead of in the offline copy.
        globIgnores: ['**/node_modules/**/*', '**/*-latin-ext-*.woff2'],
        runtimeCaching: [{ urlPattern: /-latin-ext-[^/]*\.woff2$/, handler: 'CacheFirst', options: { cacheName: 'fonts-latin-ext', expiration: { maxEntries: 10 } } }],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/join/, /^\/api\//],
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
      },
    }),
  ],
  appType: 'mpa',
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        join: 'join/index.html',
      },
    },
  },
  server: { port: 5173 },
});
