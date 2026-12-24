import { defineConfig } from 'vite';

// "sporist" modunda sitenin SDK'sı oyun kodundan önce yüklenir.
// Tek başına çalışırken SDK yoktur, oyun kendi yedeklerini kullanır.
export default defineConfig(({ mode }) => ({
  base: './',
  css: { postcss: {} }, // üst klasörlerdeki postcss ayarlarını yok say
  build: { outDir: mode === 'sporist' ? 'dist-sporist' : 'dist', emptyOutDir: true },
  plugins: [
    {
      name: 'sporist-sdk',
      transformIndexHtml: (html: string) =>
        html.replace(
          '<!-- sporist-sdk -->',
          mode === 'sporist' ? '<script src="/sporist-sdk.js"></script>' : '',
        ),
    },
  ],
}));
