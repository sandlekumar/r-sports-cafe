import { Client } from 'ssh2';
import { getVpsConfig } from './_vpsConfig.mjs';

const config = getVpsConfig();

function runSSHCommand(conn, cmd) {
  return new Promise((resolve) => {
    conn.exec(cmd, (err, stream) => {
      if (err) {
        console.error(`Exec error: ${err.message}`);
        return resolve({ stdout: '', stderr: err.message });
      }
      let stdout = '';
      let stderr = '';
      stream
        .on('close', () => resolve({ stdout, stderr }))
        .on('data', d => { process.stdout.write(d); stdout += d; })
        .stderr.on('data', d => { process.stderr.write(d); stderr += d; });
    });
  });
}

console.log('======================================================');
console.log('   R SPORTS & CAFE - EMAIL SYSTEM DIAGNOSTIC TOOL    ');
console.log('======================================================');
console.log('Connecting to VPS (201.18.205.150) via SSH...\n');

const conn = new Client();
conn.on('ready', async () => {
  try {
    console.log('✅ Connected to VPS!\n');

    console.log('------------------------------------------------------');
    console.log('1. CHECKING DEPLOYMENT TIMESTAMPS ON VPS');
    console.log('------------------------------------------------------');
    await runSSHCommand(conn, 'ls -la /var/www/cafe/server/utils/emailService.js /var/www/cafe/server/.env');

    console.log('\n------------------------------------------------------');
    console.log('2. CHECKING .ENV SMTP CONFIGURATION ON VPS');
    console.log('------------------------------------------------------');
    await runSSHCommand(conn, 'grep -E "^(SMTP_|ADMIN_EMAIL)" /var/www/cafe/server/.env');

    console.log('\n------------------------------------------------------');
    console.log('3. TESTING LIVE EMAIL DISPATCH (GOOGLE SMTP)');
    console.log('------------------------------------------------------');
    const apiRes = await runSSHCommand(conn, 'curl -s http://127.0.0.1:5000/api/test-email');
    console.log('\n');

    console.log('------------------------------------------------------');
    console.log('4. RECENT PM2 LOGS (TABLE BOOKING & EMAIL ERRORS)');
    console.log('------------------------------------------------------');
    await runSSHCommand(conn, 'pm2 logs cafe-backend --lines 30 --nostream');

    console.log('\n======================================================');
    console.log('                DIAGNOSTIC SUMMARY                   ');
    console.log('======================================================');
    console.log('👉 If Step 3 showed {"success":true}:');
    console.log('   Emails ARE leaving the server successfully!');
    console.log('   Check Gmail (rsportsandcafe@gmail.com):');
    console.log('   - Look in "Spam", "All Mail", or "Sent" folder.');
    console.log('   - When sending from rsportsandcafe to rsportsandcafe,');
    console.log('     Gmail hides phone notification alerts (self-sent).');
    console.log('');
    console.log('👉 If Step 3 showed "Invalid login" (535-5.7.8):');
    console.log('   The Google App Password configured in server/.env (SMTP_PASS) is invalid.');
    console.log('   Generate a fresh 16-character App Password at:');
    console.log('   https://myaccount.google.com/apppasswords');
    console.log('');
    console.log('👉 If Step 3 showed "ETIMEDOUT" or connection error:');
    console.log('   Run deploy.bat first to update the dual-port failover code.');
    console.log('======================================================\n');

    conn.end();
  } catch (e) {
    console.error('Error during diagnostics:', e.message);
    conn.end();
  }
}).on('error', (err) => {
  console.error('SSH connection failed:', err.message);
}).connect(config);
