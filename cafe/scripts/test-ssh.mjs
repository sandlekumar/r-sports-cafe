import { Client } from 'ssh2';
import { getVpsConfig } from './_vpsConfig.mjs';

const config = getVpsConfig();
const host = config.host;
const username = config.username;
const passwordsToTry = [config.password];

async function tryLogin(pass) {
  return new Promise((resolve, reject) => {
    const conn = new Client();
    conn.on('ready', () => {
      console.log('SSH connection successful!');
      conn.exec('uname -a && node -v || echo "no node"', (err, stream) => {
        if (err) {
          conn.end();
          return reject(err);
        }
        stream.on('close', (code, signal) => {
          conn.end();
          resolve(true);
        }).on('data', (data) => {
          console.log('STDOUT: ' + data);
        }).stderr.on('data', (data) => {
          console.log('STDERR: ' + data);
        });
      });
    }).on('error', (err) => {
      reject(err);
    }).connect({
      host,
      port: 22,
      username,
      password: pass,
      readyTimeout: 10000,
    });
  });
}

async function run() {
  for (const p of passwordsToTry) {
    try {
      console.log('Trying configured password...');
      await tryLogin(p);
      console.log('Login passed!');
      return;
    } catch (e) {
      console.log('Login failed:', e.message);
    }
  }
}

run();

