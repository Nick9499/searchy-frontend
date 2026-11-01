import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const vercelConfigPath = path.resolve(__dirname, '../vercel.json');

const rawHost = (process.env.BACKEND_HOST || '').trim();

let host = 'http://localhost:5000';

if (rawHost) {
  host = rawHost.startsWith('http://') || rawHost.startsWith('https://')
    ? rawHost.replace(/\/+$/, '')
    : `http://${rawHost.replace(/\/+$/, '')}`;
}

const config = {
  rewrites: [
    {
      source: '/api/:path*',
      destination: `${host}/api/:path*`,
    },
    {
      source: '/health',
      destination: `${host}/health`,
    },
    {
      source: '/(.*)',
      destination: '/index.html',
    },
  ],
};

fs.writeFileSync(vercelConfigPath, JSON.stringify(config, null, 2) + '\n', 'utf8');
console.log(`[Vercel Setup] Dynamically generated vercel.json pointing to: ${host}`);
