import { Client } from 'ssh2';
import { getVpsConfig } from './_vpsConfig.mjs';

const config = getVpsConfig();

const conn = new Client();
conn.on('ready', () => {
  conn.exec(`
    echo "=== /var/www/cafe ==="
    ls -la /var/www/cafe
    echo "=== /var/www/cafe/dist ==="
    ls -la /var/www/cafe/dist || true
    echo "=== /var/www/cafe-admin/dist ==="
    ls -la /var/www/cafe-admin/dist
    echo "=== Nginx error log (last 20 lines) ==="
    tail -n 20 /var/log/nginx/error.log || true
  `, (err, stream) => {
    if (err) throw err;
    stream.on('data', (d) => process.stdout.write(d));
    stream.on('close', () => conn.end());
  });
}).connect(config);

