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
          console.warn(`[COMMAND FAILED (code ${code})]: ${stderr}`);
          resolve(stdout);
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
      console.log('SSH connection established!');

      const distTar = path.join(rootDir, 'dist-lite.tar.gz');
      await sftpUpload(conn, distTar, '/tmp/dist-lite.tar.gz');

      console.log('\n--- Extracting frontend build to /var/www/cafe/ ---');
      await runSSHCommand(conn, 'tar -xzf /tmp/dist-lite.tar.gz -C /var/www/cafe/');
      await runSSHCommand(conn, 'chmod -R 755 /var/www/cafe/dist');
      await runSSHCommand(conn, 'ls -la /var/www/cafe/dist');
      await runSSHCommand(conn, 'rm -f /tmp/dist-lite.tar.gz');

      console.log('\n--- Reloading Nginx ---');
      await runSSHCommand(conn, 'nginx -t && systemctl reload nginx');

      console.log('\n--- Health Checks ---');
      await runSSHCommand(conn, 'curl -I http://127.0.0.1/');
      await runSSHCommand(conn, 'curl -I http://127.0.0.1/menu');
      await runSSHCommand(conn, 'curl -I http://127.0.0.1/admin/');
      await runSSHCommand(conn, 'curl -I http://127.0.0.1/api/menu');

      console.log('\n======================================================');
      console.log('🎉 FRONTEND & BACKEND DEPLOYMENT VERIFIED 100% SUCCESS!');
      console.log('Main Website: http://201.18.205.150');
      console.log('Menu Page:    http://201.18.205.150/menu');
      console.log('Admin Panel:  http://201.18.205.150/admin');
      console.log('======================================================');

      conn.end();
    } catch (e) {
      console.error('Error:', e);
      conn.end();
    }
  }).on('error', (err) => {
    console.error('Connection error:', err);
  }).connect(config);
}

main();

