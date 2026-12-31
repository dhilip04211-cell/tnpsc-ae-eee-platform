import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'icon.svg'],
      manifest: {
        id: '/',
        name: 'TNPSC AE EEE — Code 400 Prep',
        short_name: 'AE EEE Prep',
        description:
          'Installable TNPSC / TNEB Assistant Engineer (Electrical & Electronics Engineering - Code 400) study, PYQ bank, and mock exam platform.',
        theme_color: '#1e3a8a',
        background_color: '#f4f7fb',
        display: 'standalone',
        display_override: ['standalone', 'minimal-ui', 'browser'],
        orientation: 'portrait-primary',
        start_url: '/',
        scope: '/',
        categories: ['education'],
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ],
        shortcuts: [
          {
            name: 'PYQ Bank',
            short_name: 'PYQs',
            url: '/pyq-bank',
            icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }]
          },
          {
            name: 'Mock Exam',
            short_name: 'Mock',
            url: '/practice',
            icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }]
          },
          {
            name: 'Revision Center',
            short_name: 'Revise',
            url: '/revision',
            icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }]
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/diagrams\//, /^\/data\//, /^\/pdfjs\//],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/data/yct-notes/pages/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'ae-eee-yct-notes-pages',
              expiration: {
                maxEntries: 180,
                maxAgeSeconds: 60 * 60 * 24 * 30
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/data/yct/'),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'ae-eee-yct-questions',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 * 30
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/pdfjs/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'ae-eee-pdfjs-v1',
              expiration: {
                maxEntries: 200,
                maxAgeSeconds: 60 * 60 * 24 * 30
              },
              cacheableResponse: {
                statuses: [200]
              }
            }
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/data/'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'ae-eee-data-bundle-v2',
              networkTimeoutSeconds: 4,
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 30
              },
              cacheableResponse: {
                statuses: [200]
              }
            }
          },
          {
            // Never cache per-account private API responses across logins
            urlPattern: ({ url, request }) =>
              url.pathname.startsWith('/api/account-backup') ||
              url.pathname.startsWith('/api/explain') ||
              url.pathname.startsWith('/api/dashboard') ||
              url.pathname.startsWith('/api/mistakes') ||
              url.pathname.startsWith('/api/revision') ||
              url.pathname.startsWith('/api/practice/') ||
              request.headers.has('authorization'),
            handler: 'NetworkOnly'
          },
          {
            urlPattern: ({ url }) =>
              url.pathname === '/api/topics-index' || url.pathname === '/api/health',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'ae-eee-public-api-cache',
              networkTimeoutSeconds: 4,
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 7
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/diagrams/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'ae-eee-diagrams-cache',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 * 30
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          }
        ]
      },
      devOptions: {
        enabled: true,
        type: 'module'
      }
    })
  ],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
    proxy: {
      '/api': 'http://localhost:3000',
      '/assets': 'http://localhost:3000',
      '/diagrams': 'http://localhost:3000'
    }
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
});
