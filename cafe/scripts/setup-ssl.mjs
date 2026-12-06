import { Client } from 'ssh2';
import { getVpsConfig } from './_vpsConfig.mjs';

const config = getVpsConfig();

function runSSH(conn, cmd) {
  return new Promise((resolve, reject) => {
    console.log(`\n[VPS] $ ${cmd}`);
    conn.exec(cmd, (err, stream) => {
      if (err) return reject(err);
      let stdout = '';
      let stderr = '';
      stream
        .on('close', (code) => {
          resolve({ code, stdout: stdout.trim(), stderr: stderr.trim() });
        })
        .on('data', (d) => {
          process.stdout.write(d);
          stdout += d;
        })
        .stderr.on('data', (d) => {
          process.stderr.write(d);
          stderr += d;
        });
    });
  });
}

async function setupSSL() {
  console.log('======================================================');
  console.log('  R SPORTS & CAFE - DOMAIN HTTPS SSL & FIREWALL SETUP');
  console.log('======================================================');

  const conn = new Client();

  conn
    .on('ready', async () => {
      try {
        console.log('Connected to Hostinger VPS (201.18.205.150)!\n');

        // 1. Check live DNS via Google DNS (8.8.8.8)
        console.log('--- 1. CHECKING LIVE DNS ---');
        const rootDns = await runSSH(conn, 'dig @8.8.8.8 +short rsportscafe.com A | tail -n 1');
        const wwwDns = await runSSH(conn, 'dig @8.8.8.8 +short www.rsportscafe.com A | tail -n 1');
        const ipv6Dns = await runSSH(conn, 'dig @8.8.8.8 +short rsportscafe.com AAAA | tail -n 1');

        console.log(`rsportscafe.com A     -> ${rootDns.stdout || 'NOT FOUND'}`);
        console.log(`www.rsportscafe.com A -> ${wwwDns.stdout || 'NOT FOUND'}`);
        if (ipv6Dns.stdout) {
          console.warn(`WARNING: AAAA (IPv6) record found (${ipv6Dns.stdout}). Delete AAAA in GoDaddy/Hostinger if it is not your VPS IPv6!`);
        }

        if (rootDns.stdout !== '201.18.205.150') {
          console.error('\n[ERROR] rsportscafe.com does NOT point to 201.18.205.150 yet!');
          console.error(`Currently resolves to: "${rootDns.stdout || 'NONE'}"`);
          console.error('Fix DNS in GoDaddy / Hostinger DNS Zone first: A @ -> 201.18.205.150');
          conn.end();
          return;
        }

        // 2. Open Firewall Ports 80 & 443
        console.log('\n--- 2. OPENING FIREWALL PORTS (80 & 443) ---');
        await runSSH(conn, 'ufw allow 80/tcp || true');
        await runSSH(conn, 'ufw allow 443/tcp || true');
        await runSSH(conn, "ufw allow 'Nginx Full' || true");

        // 3. Check Nginx sites-enabled & ensure no conflicting default site blocks port 80
        console.log('\n--- 3. CHECKING NGINX SITE CONFIG ---');
        await runSSH(conn, 'ls -la /etc/nginx/sites-enabled/');
        await runSSH(conn, 'rm -f /etc/nginx/sites-enabled/default');
        await runSSH(conn, 'ln -sf /etc/nginx/sites-available/rsportscafe /etc/nginx/sites-enabled/');
        await runSSH(conn, 'nginx -t && systemctl reload nginx');

        // 4. Install Certbot if not installed
        console.log('\n--- 4. CHECKING / INSTALLING CERTBOT ---');
        const certbotCheck = await runSSH(conn, 'which certbot');
        if (!certbotCheck.stdout) {
          await runSSH(conn, 'apt-get update -y && apt-get install -y certbot python3-certbot-nginx');
        }

        // 5. Issue Let's Encrypt SSL Certificate & Auto-Redirect HTTP -> HTTPS
        console.log('\n--- 5. ISSUING FREE HTTPS SSL CERTIFICATE ---');
        const domains = wwwDns.stdout === '201.18.205.150'
          ? '-d rsportscafe.com -d www.rsportscafe.com'
          : '-d rsportscafe.com';

        const sslRes = await runSSH(
          conn,
          `certbot --nginx --non-interactive --agree-tos --redirect -m rsportsandcafe@gmail.com ${domains}`
        );

        if (sslRes.code !== 0) {
          console.warn('\n[WARN] Certbot returned non-zero code. Attempting expand/reinstall...');
          await runSSH(conn, `certbot --nginx --non-interactive --agree-tos --redirect --expand -m rsportsandcafe@gmail.com ${domains}`);
        }

        await runSSH(conn, 'nginx -t && systemctl reload nginx');

        // 6. Verify Live HTTPS URL
        console.log('\n--- 6. VERIFYING HTTPS LIVE STATUS ---');
        await runSSH(conn, 'curl -I -s https://rsportscafe.com | head -n 5');

        console.log('\n======================================================');
        console.log('  HTTPS SSL SETUP COMPLETED! CHECK https://rsportscafe.com');
        console.log('======================================================');

        conn.end();
      } catch (err) {
        console.error('SSL Setup Error:', err);
        conn.end();
      }
    })
    .on('error', (err) => {
      console.error('SSH Connection Error:', err.message);
    })
    .connect(config);
}

setupSSL();

