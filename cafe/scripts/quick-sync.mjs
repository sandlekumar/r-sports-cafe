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
    console.log(`[EXEC] ${cmd}`);
    conn.exec(cmd, (err, stream) => {
      if (err) return reject(err);
      let stdout = '';
      stream.on('close', (code) => resolve(stdout))
            .on('data', (d) => { process.stdout.write(d); stdout += d; })
            .stderr.on('data', (d) => process.stderr.write(d));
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
      const rs = fs.createReadStream(localPath);
      const ws = sftp.createWriteStream(remotePath);
      rs.on('data', (chunk) => {
        uploaded += chunk.length;
        const now = Date.now();
        if (now - lastReport > 2000 || uploaded === totalSize) {
          console.log(`Upload ${path.basename(localPath)}: ${((uploaded/totalSize)*100).toFixed(0)}%`);
          lastReport = now;
        }
      });
      ws.on('close', () => resolve());
      ws.on('error', reject);
      rs.on('error', reject);
      rs.pipe(ws);
    });
  });
}

async function main() {
  const conn = new Client();
  conn.on('ready', async () => {
    try {
      console.log('Connected to VPS!');
      const adminTar = path.join(rootDir, 'admin-sync.tar.gz');
      const distTar = path.join(rootDir, 'dist-sync.tar.gz');

      if (fs.existsSync(adminTar)) {
        await sftpUpload(conn, adminTar, '/tmp/admin-sync.tar.gz');
        await runSSHCommand(conn, 'tar -xzf /tmp/admin-sync.tar.gz -C /var/www/cafe-admin/dist/ && rm -f /tmp/admin-sync.tar.gz');
      }

      if (fs.existsSync(distTar)) {
        await sftpUpload(conn, distTar, '/tmp/dist-sync.tar.gz');
        await runSSHCommand(conn, 'tar -xzf /tmp/dist-sync.tar.gz -C /var/www/cafe/ && rm -f /tmp/dist-sync.tar.gz');
      }

      await runSSHCommand(conn, 'chmod -R 755 /var/www/cafe/dist /var/www/cafe-admin/dist');
      await runSSHCommand(conn, 'systemctl reload nginx');
      console.log('Sync finished successfully!');
      conn.end();
    } catch (e) {
      console.error(e);
      conn.end();
    }
  }).connect(config);
}

main();

