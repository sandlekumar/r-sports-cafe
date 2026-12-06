import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..', '..');

function loadEnvDeploy() {
  const envPath = path.join(rootDir, '.env.deploy');
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    const val = line.slice(eqIndex + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

export function getVpsConfig() {
  loadEnvDeploy();

  const host = process.env.VPS_HOST || '201.18.205.150';
  const port = Number(process.env.VPS_PORT || 22);
  const username = process.env.VPS_USER || 'root';
  const password = process.env.VPS_PASSWORD;

  if (!password) {
    throw new Error(
      'Missing VPS_PASSWORD. Create .env.deploy in the repo root (or set VPS_PASSWORD env var).'
    );
  }

  return { host, port, username, password };
}
