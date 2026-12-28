import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/**
 * Generates a precache manifest in dist/sw.js from the actual Vite build output
 * so the PWA app shell works reliably offline while keeping API/WS network-only.
 */
function fireguardPwaPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'fireguard-pwa-precache',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir || 'dist';
    },
    closeBundle() {
      const distDir = path.resolve(process.cwd(), outDir);
      const swPath = path.join(distDir, 'sw.js');
      if (!fs.existsSync(distDir) || !fs.existsSync(swPath)) return;

      const urls = new Set<string>(['/', '/index.html', '/manifest.webmanifest']);
      const walk = (dir: string) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            walk(full);
          } else {
            const rel = '/' + path.relative(distDir, full).replaceAll(path.sep, '/');
            if (rel === '/sw.js' || rel.endsWith('.map')) continue;
            if (/\.(html|js|css|png|svg|ico|webmanifest|woff2?)$/i.test(rel)) {
              urls.add(rel);
            }
          }
        }
      };
      walk(distDir);

      const list = [...urls].sort();
      const version = crypto.createHash('sha256').update(JSON.stringify(list)).digest('hex').slice(0, 12);
      const swSource = fs.readFileSync(swPath, 'utf8');
      const updated = swSource
        .replace('__FIREGUARD_CACHE_VERSION__', version)
        .replace("'__FIREGUARD_PRECACHE_URLS__'", JSON.stringify(list));
      fs.writeFileSync(swPath, updated, 'utf8');
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backendUrl = env.FIREGUARD_BACKEND_URL;
  return {
    resolve: {
      alias: {
        '@': path.resolve(process.cwd(), 'src'),
      },
    },
    plugins: [fireguardPwaPlugin()],
    server: {
      proxy: backendUrl
        ? {
            '/api': { target: backendUrl, changeOrigin: true },
            '/ws': { target: backendUrl, ws: true, changeOrigin: true },
          }
        : undefined,
    },
    build: {
      target: 'es2022',
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;
            if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) return 'react';
            if (id.includes('/framer-motion/') || id.includes('/motion')) return 'motion';
            if (id.includes('/recharts/') || id.includes('/d3-') || id.includes('/victory-vendor/')) return 'charts';
            if (id.includes('/jsqr/')) return 'qr';
            if (id.includes('/@radix-ui/')) return 'radix';
            if (id.includes('/lucide-react/')) return 'icons';
            if (id.includes('/zod/')) return 'zod';
          },
        },
      },
    },
  };
});
