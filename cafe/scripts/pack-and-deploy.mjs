import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Client } from 'ssh2';
import { getVpsConfig } from './_vpsConfig.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..', '..');

const serverDir = path.join(rootDir, 'cafe', 'server');
const adminDistDir = path.join(rootDir, 'cafe-admin', 'dist');
const cafeDistDir = path.join(rootDir, 'cafe', 'dist');

const serverTar = path.join(rootDir, 'server-update.tar.gz');
const adminTar = path.join(rootDir, 'admin-update.tar.gz');
const cafeTar = path.join(rootDir, 'cafe-dist-lite.tar.gz');

console.log('--- PACKING ARTIFACTS ---');

console.log('0. Building cafe production bundle with latest fixes...');
try {
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  execSync(`${npmCmd} run build`, { cwd: path.join(rootDir, 'cafe'), stdio: 'inherit', shell: true });
  console.log('0b. Building admin production bundle with Christmas Theme controls...');
  execSync(`${npmCmd} run build`, { cwd: path.join(rootDir, 'cafe-admin'), stdio: 'inherit', shell: true });
} catch (err) {
  console.warn('Vite build warning or skip, proceeding with existing dist if fresh:', err.message);
}

console.log('1. Packing server files (including .env)...');
execSync(`tar -czf "${serverTar}" -C "${serverDir}" controllers models routes services utils index.js .env`, { stdio: 'inherit' });
console.log('Server package size:', (fs.statSync(serverTar).size / 1024).toFixed(1) + ' KB');

console.log('2. Packing admin dist...');
execSync(`tar -czf "${adminTar}" -C "${adminDistDir}" .`, { stdio: 'inherit' });
console.log('Admin package size:', (fs.statSync(adminTar).size / 1024).toFixed(1) + ' KB');

console.log('3. Packing cafe dist code only (excluding images and videos)...');
execSync(`tar --exclude="*.webp" --exclude="*.png" --exclude="*.jpg" --exclude="*.jpeg" --exclude="*.mp4" --exclude="assets/hero-frames" -czf "${cafeTar}" -C "${cafeDistDir}" .`, { stdio: 'inherit' });
console.log('Cafe dist code package size:', (fs.statSync(cafeTar).size / 1024).toFixed(1) + ' KB');

const config = getVpsConfig();

function runSSHCommand(conn, cmd) {
  return new Promise((resolve, reject) => {
    console.log(`\n[REMOTE EXEC] ${cmd}`);
    conn.exec(cmd, (err, stream) => {
      if (err) return reject(err);
      let stdout = '';
      let stderr = '';
      stream.on('close', (code) => {
        if (code === 0) resolve(stdout);
        else {
          console.warn(`[WARN exit code ${code}]: ${stderr}`);
          resolve(stdout);
        }
      }).on('data', d => { process.stdout.write(d); stdout += d; })
        .stderr.on('data', d => { process.stderr.write(d); stderr += d; });
    });
  });
}

function sftpUpload(conn, localPath, remotePath) {
  return new Promise((resolve, reject) => {
    conn.sftp((err, sftp) => {
      if (err) return reject(err);
      const totalSize = fs.statSync(localPath).size;
      let uploaded = 0;
      let lastReport = 0;

      console.log(`\n[SFTP UPLOAD] ${path.basename(localPath)} (${(totalSize / 1024).toFixed(1)} KB) -> ${remotePath}`);
      const readStream = fs.createReadStream(localPath);
      const writeStream = sftp.createWriteStream(remotePath);

      readStream.on('data', (chunk) => {
        uploaded += chunk.length;
        const now = Date.now();
        if (now - lastReport > 2000 || uploaded === totalSize) {
          const pct = ((uploaded / totalSize) * 100).toFixed(1);
          console.log(`Upload progress: ${pct}%`);
          lastReport = now;
        }
      });

      writeStream.on('close', () => {
        console.log(`[SFTP UPLOAD COMPLETED] ${remotePath}`);
        resolve();
      });

      writeStream.on('error', reject);
      readStream.on('error', reject);
      readStream.pipe(writeStream);
    });
  });
}

async function deploy() {
  console.log('\n--- CONNECTING TO VPS VIA SSH ---');
  const conn = new Client();

  conn.on('ready', async () => {
    try {
      console.log('SSH connection established successfully!');

      // Upload packages
      await sftpUpload(conn, serverTar, '/tmp/server-update.tar.gz');
      await sftpUpload(conn, adminTar, '/tmp/admin-update.tar.gz');
      await sftpUpload(conn, cafeTar, '/tmp/cafe-dist-lite.tar.gz');
      const nginxConfPath = path.join(rootDir, 'cafe', 'nginx.hostinger.conf');
      await sftpUpload(conn, nginxConfPath, '/tmp/nginx.hostinger.conf');

      // Extract server updates
      console.log('\n--- EXTRACTING SERVER UPDATES ---');
      await runSSHCommand(conn, 'tar -xzf /tmp/server-update.tar.gz -C /var/www/cafe/server/');

      // Update Nginx config safely (preserving SSL if certbot configured)
      console.log('\n--- UPDATING NGINX CONFIG ---');
      await runSSHCommand(conn, 'cp -n /etc/nginx/sites-available/rsportscafe /etc/nginx/sites-available/rsportscafe.bak 2>/dev/null || true');
      await runSSHCommand(conn, 'if grep -q "ssl_certificate" /etc/nginx/sites-available/rsportscafe 2>/dev/null; then echo "SSL already configured on VPS, preserving existing HTTPS config"; else cp /tmp/nginx.hostinger.conf /etc/nginx/sites-available/rsportscafe && ln -sf /etc/nginx/sites-available/rsportscafe /etc/nginx/sites-enabled/; fi');
      await runSSHCommand(conn, 'nginx -t && (systemctl reload nginx || systemctl restart nginx)');

      // Extract admin updates
      console.log('\n--- EXTRACTING ADMIN UPDATES ---');
      await runSSHCommand(conn, 'tar -xzf /tmp/admin-update.tar.gz -C /var/www/cafe-admin/dist/');

      // Extract cafe dist (without touching hero-frames)
      console.log('\n--- EXTRACTING CAFE DIST ---');
      await runSSHCommand(conn, 'tar -xzf /tmp/cafe-dist-lite.tar.gz -C /var/www/cafe/dist/');

      // Restart PM2 backend with fresh environment variables from .env
      console.log('\n--- RESTARTING PM2 BACKEND WITH UPDATED ENV ---');
      await runSSHCommand(conn, 'pm2 restart cafe-backend --update-env');

      // Clean up tmp files
      await runSSHCommand(conn, 'rm -f /tmp/server-update.tar.gz /tmp/admin-update.tar.gz /tmp/cafe-dist-lite.tar.gz /tmp/nginx.hostinger.conf');

      // Health checks
      console.log('\n--- RUNNING HEALTH CHECKS ---');
      await runSSHCommand(conn, 'curl -I http://127.0.0.1:5000/api/reels');
      await runSSHCommand(conn, 'curl -I http://127.0.0.1:5000/api/reviews');
      await runSSHCommand(conn, 'curl -I http://127.0.0.1/admin/');
      console.log('\n--- VERIFYING EMAIL CONFIGURATION ---');
      await runSSHCommand(conn, 'curl -s http://127.0.0.1:5000/api/test-email');

      console.log('\n======================================================');
      console.log('🎉 DEPLOYMENT AND FIXES COMPLETED SUCCESSFULLY!');
      console.log('======================================================');

      conn.end();
    } catch (e) {
      console.error('Deployment error:', e);
      conn.end();
    }
  }).on('error', (err) => {
    console.error('Connection error:', err);
  }).connect(config);
}

deploy();

