import { defineConfig, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';

function readAdminPathFromEnv(): string {
  const envPath = path.resolve(__dirname, '../.env');
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    const match = content.match(/^ADMIN_PATH=(.+)$/m);
    if (match) {
      return match[1].trim().replace(/^["']|["']$/g, '').replace(/^\/+|\/+$/g, '') || 'biblioteca';
    }
  }
  return process.env.VITE_ADMIN_PATH || 'biblioteca';
}

function servePublicAssetsInDev() {
  const publicDir = path.resolve(__dirname, '../public');
  return {
    name: 'serve-php-public-assets',
    configureServer(server: ViteDevServer) {
      server.middlewares.use((req: IncomingMessage, res: ServerResponse, next: () => void) => {
        const urlPath = (req.url || '').split('?')[0];
        if (urlPath === '/favicon.ico' || urlPath.startsWith('/assets/images/') || urlPath.startsWith('/uploads/')) {
          const decoded = decodeURIComponent(urlPath);
          const candidate = path.resolve(publicDir, '.' + decoded);
          if (candidate.startsWith(publicDir + path.sep) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
            const ext = path.extname(candidate).toLowerCase();
            const mimeMap: Record<string, string> = {
              '.png': 'image/png',
              '.jpg': 'image/jpeg',
              '.jpeg': 'image/jpeg',
              '.webp': 'image/webp',
              '.gif': 'image/gif',
              '.svg': 'image/svg+xml',
              '.ico': 'image/x-icon',
            };
            res.setHeader('Content-Type', mimeMap[ext] || 'application/octet-stream');
            fs.createReadStream(candidate).pipe(res);
            return;
          }
        }
        next();
      });
    },
  };
}

function cleanOldAppAssets() {
  const appAssetsDir = path.resolve(__dirname, '../public/app-assets');
  return {
    name: 'clean-old-app-assets',
    buildStart() {
      if (!fs.existsSync(appAssetsDir)) return;
      for (const entry of fs.readdirSync(appAssetsDir)) {
        if (entry.endsWith('.js') || entry.endsWith('.css')) {
          fs.unlinkSync(path.join(appAssetsDir, entry));
        }
      }
    },
  };
}

const adminPath = readAdminPathFromEnv();

export default defineConfig({
  plugins: [react(), servePublicAssetsInDev(), cleanOldAppAssets()],
  define: {
    __ADMIN_PATH__: JSON.stringify(adminPath),
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/download': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/sitemap.xml': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/robots.txt': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: '../public',
    emptyOutDir: false,
    assetsDir: 'app-assets',
    sourcemap: false,
  },
});
