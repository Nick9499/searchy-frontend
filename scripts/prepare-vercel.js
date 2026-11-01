import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const vercelConfigPath = path.resolve(__dirname, '../vercel.json');

const rawBackendHost = (process.env.BACKEND_HOST || '').trim();

if (rawBackendHost && fs.existsSync(vercelConfigPath)) {
  // Ensure host has protocol prefix and no trailing slash
  const backendHost = rawBackendHost.startsWith('http://') || rawBackendHost.startsWith('https://')
    ? rawBackendHost.replace(/\/+$/, '')
    : `http://${rawBackendHost.replace(/\/+$/, '')}`;

  const content = fs.readFileSync(vercelConfigPath, 'utf8');
  const updated = content.replace(/http:\/\/<YOUR_EC2_PUBLIC_IP>/g, backendHost);
  fs.writeFileSync(vercelConfigPath, updated, 'utf8');
  console.log(`[Vercel Setup] Configured vercel.json rewrites to: ${backendHost}`);
} else if (!rawBackendHost) {
  console.log('[Vercel Setup] No BACKEND_HOST env provided; preserving existing vercel.json.');
}
