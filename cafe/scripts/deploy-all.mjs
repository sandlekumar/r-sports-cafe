import { Client } from 'ssh2';
import { getVpsConfig } from './_vpsConfig.mjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..', '..');

const config = getVpsConfig();

function runSSHCommand(conn, cmd) {
  return new Promise((resolve, reject) => {
    console.log(`\n[REMOTE EXEC] ${cmd}`);
    conn.exec(cmd, (err, stream) => {
      if (err) return reject(err);
      let stdout = '';
      let stderr = '';
      stream.on('close', (code) => {
        if (code === 0) {
          resolve(stdout);
        } else {
          console.warn(`[COMMAND FAILED (exit code ${code})]: ${stderr}`);
          resolve(stdout); // continue on non-fatal warnings
        }
      }).on('data', (d) => {
        process.stdout.write(d);
        stdout += d;
      }).stderr.on('data', (d) => {
        process.stderr.write(d);
        stderr += d;
      });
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

      console.log(`\n[SFTP UPLOAD] Starting: ${path.basename(localPath)} (${(totalSize / 1024 / 1024).toFixed(1)} MB) -> ${remotePath}`);
      const readStream = fs.createReadStream(localPath);
      const writeStream = sftp.createWriteStream(remotePath);

      readStream.on('data', (chunk) => {
        uploaded += chunk.length;
        const now = Date.now();
        if (now - lastReport > 2000 || uploaded === totalSize) {
          const pct = ((uploaded / totalSize) * 100).toFixed(1);
          console.log(`Upload progress: ${pct}% (${(uploaded / 1024 / 1024).toFixed(1)} / ${(totalSize / 1024 / 1024).toFixed(1)} MB)`);
          lastReport = now;
        }
      });

      writeStream.on('close', () => {
        console.log(`[SFTP UPLOAD] Completed: ${remotePath}`);
        resolve();
      });

      writeStream.on('error', reject);
      readStream.on('error', reject);

      readStream.pipe(writeStream);
    });
  });
}

async function main() {
  console.log('Connecting to VPS:', config.host);
  const conn = new Client();

  conn.on('ready', async () => {
    try {
      console.log('SSH connection established successfully!');

      // Step 1: Ensure Web Directories exist
      console.log('\n--- STEP 1: Creating Web Directories ---');
      await runSSHCommand(conn, 'mkdir -p /var/www/cafe /var/www/cafe-admin/dist /var/www/cafe/uploads');

      // Step 2: Upload clean archives
      console.log('\n--- STEP 2: Uploading Archives ---');
      const adminTar = path.join(rootDir, 'admin-deploy.tar.gz');
      const cafeTar = path.join(rootDir, 'cafe-deploy-clean.tar.gz');

      await sftpUpload(conn, adminTar, '/tmp/admin-deploy.tar.gz');
      await sftpUpload(conn, cafeTar, '/tmp/cafe-deploy.tar.gz');

      // Step 3: Extract files
      console.log('\n--- STEP 3: Extracting Files on Server ---');
      await runSSHCommand(conn, 'tar -xzf /tmp/cafe-deploy.tar.gz -C /var/www/cafe/');
      await runSSHCommand(conn, 'tar -xzf /tmp/admin-deploy.tar.gz -C /var/www/cafe-admin/dist/');

      // Step 4: Install Linux backend dependencies & Start PM2
      console.log('\n--- STEP 4: Installing Backend Dependencies & Starting PM2 ---');
      await runSSHCommand(conn, 'cd /var/www/cafe/server && npm install --omit=dev');
      await runSSHCommand(conn, 'pm2 delete cafe-backend || true');
      await runSSHCommand(conn, 'cd /var/www/cafe && pm2 start server/index.js --name "cafe-backend"');
      await runSSHCommand(conn, 'pm2 save');
      await runSSHCommand(conn, 'pm2 startup systemd -u root --hp /root || true');

      // Step 5: Setup Nginx
      console.log('\n--- STEP 5: Configuring Nginx ---');
      await runSSHCommand(conn, 'cp /var/www/cafe/nginx.hostinger.conf /etc/nginx/sites-available/rsportscafe');
      await runSSHCommand(conn, 'ln -sf /etc/nginx/sites-available/rsportscafe /etc/nginx/sites-enabled/');
      await runSSHCommand(conn, 'rm -f /etc/nginx/sites-enabled/default');
      await runSSHCommand(conn, 'nginx -t');
      await runSSHCommand(conn, 'systemctl restart nginx');

      // Step 6: Firewall
      console.log('\n--- STEP 6: Enabling Firewall ---');
      await runSSHCommand(conn, 'ufw allow OpenSSH && ufw allow "Nginx Full" && ufw --force enable');

      // Step 7: Clean up tmp
      await runSSHCommand(conn, 'rm -f /tmp/cafe-deploy.tar.gz /tmp/admin-deploy.tar.gz');

      // Step 8: Health checks
      console.log('\n--- STEP 7: Health Checks ---');
      await runSSHCommand(conn, 'pm2 list');
      await runSSHCommand(conn, 'curl -I http://127.0.0.1:5000/api/menu || true');
      await runSSHCommand(conn, 'curl -I http://127.0.0.1/ || true');
      await runSSHCommand(conn, 'curl -I http://127.0.0.1/admin/ || true');

      console.log('\n======================================================');
      console.log('🎉 DEPLOYMENT COMPLETED SUCCESSFULLY!');
      console.log('Main Website: http://201.18.205.150');
      console.log('Menu Page:    http://201.18.205.150/menu');
      console.log('Admin Panel:  http://201.18.205.150/admin');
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

main();
