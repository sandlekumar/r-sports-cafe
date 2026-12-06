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
const serverTar = path.join(rootDir, 'server-update.tar.gz');
const nginxConfPath = path.join(rootDir, 'cafe', 'nginx.hostinger.conf');

console.log('======================================================');
console.log('   FAST SERVER DEPLOYMENT TO VPS (201.18.205.150)    ');
console.log('======================================================\n');

console.log('1. Packing server updates (controllers, routes, utils, .env)...');
execSync(`tar -czf "${serverTar}" -C "${serverDir}" controllers models routes services utils index.js .env`, { stdio: 'inherit' });
console.log('   Package size:', (fs.statSync(serverTar).size / 1024).toFixed(1) + ' KB\n');

const config = getVpsConfig();

function runSSHCommand(conn, cmd) {
  return new Promise((resolve) => {
    console.log(`[VPS] $ ${cmd}`);
    conn.exec(cmd, (err, stream) => {
      if (err) {
        console.error(`Exec error: ${err.message}`);
        return resolve({ stdout: '', stderr: err.message });
      }
      let stdout = '';
      let stderr = '';
      stream
        .on('close', (code) => {
          resolve({ stdout, stderr, code });
        })
        .on('data', d => { process.stdout.write(d); stdout += d; })
        .stderr.on('data', d => { process.stderr.write(d); stderr += d; });
    });
  });
}

function sftpUpload(conn, localPath, remotePath) {
  return new Promise((resolve, reject) => {
    conn.sftp((err, sftp) => {
      if (err) return reject(err);
      const readStream = fs.createReadStream(localPath);
      const writeStream = sftp.createWriteStream(remotePath);
      writeStream.on('close', resolve);
      writeStream.on('error', reject);
      readStream.on('error', reject);
      readStream.pipe(writeStream);
    });
  });
}

const conn = new Client();
conn.on('ready', async () => {
  try {
    console.log('2. Connected to VPS! Uploading files...');
    await sftpUpload(conn, serverTar, '/tmp/server-update.tar.gz');
    await sftpUpload(conn, nginxConfPath, '/tmp/nginx.hostinger.conf');
    const indexHtmlPath = path.join(rootDir, 'cafe', 'dist', 'index.html');
    if (fs.existsSync(indexHtmlPath)) {
      await sftpUpload(conn, indexHtmlPath, '/var/www/cafe/dist/index.html');
      console.log('   Uploaded index.html with Google Search Console verification tag!');
    }

    console.log('\n3. Extracting server files to /var/www/cafe/server/...');
    await runSSHCommand(conn, 'mkdir -p /var/www/cafe/server /var/www/cafe/dist /var/www/cafe-admin/dist');
    await runSSHCommand(conn, 'tar -xzf /tmp/server-update.tar.gz -C /var/www/cafe/server/');
    await runSSHCommand(conn, 'rm -f /tmp/server-update.tar.gz');

    console.log('\n4. Configuring Nginx Reverse Proxy (Fixing 404 Nginx error)...');
    // Disable default ubuntu site which intercepts port 80 and causes 404
    await runSSHCommand(conn, 'rm -f /etc/nginx/sites-enabled/default');
    await runSSHCommand(conn, 'cp /tmp/nginx.hostinger.conf /etc/nginx/sites-available/rsportscafe');
    await runSSHCommand(conn, 'ln -sf /etc/nginx/sites-available/rsportscafe /etc/nginx/sites-enabled/rsportscafe');
    await runSSHCommand(conn, 'rm -f /tmp/nginx.hostinger.conf');
    await runSSHCommand(conn, 'nginx -t && (systemctl reload nginx || systemctl restart nginx)');

    console.log('\n5. Restarting PM2 backend with fresh environment variables...');
    await runSSHCommand(conn, 'pm2 restart cafe-backend --update-env || pm2 start /var/www/cafe/server/index.js --name cafe-backend');

    console.log('\n6. TESTING EMAIL SYSTEM LIVE (PORT 5000 & NGINX PROXY)...');
    console.log('--- Direct Backend Test (Port 5000) ---');
    await runSSHCommand(conn, 'curl -s http://127.0.0.1:5000/api/test-email');
    console.log('\n--- Nginx Reverse Proxy Test (Port 80) ---');
    await runSSHCommand(conn, 'curl -s http://127.0.0.1/api/test-email');
    console.log('\n');

    console.log('======================================================');
    console.log('🎉 DEPLOYMENT AND NGINX FIX COMPLETED!');
    console.log('======================================================');
    conn.end();
  } catch (err) {
    console.error('Deployment error:', err.message);
    conn.end();
  }
}).on('error', (err) => {
  console.error('SSH connection failed:', err.message);
}).connect(config);
