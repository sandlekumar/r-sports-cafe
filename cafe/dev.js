import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const adminDir = path.resolve(__dirname, '..', 'cafe-admin');

console.log('======================================================');
console.log('   R SPORTS & CAFE - STARTING ALL LOCAL SERVICES      ');
console.log('======================================================');

console.log('🚀 1. Starting Backend Server (Port 5000)...');
const server = spawn('node', ['server/index.js'], { cwd: __dirname, stdio: 'inherit', shell: true });

console.log('⚡ 2. Starting Client Website (Port 5173)...');
const vite = spawn('npx', ['vite'], { cwd: __dirname, stdio: 'inherit', shell: true });

console.log('👑 3. Starting Admin Dashboard (Port 3001)...');
const admin = spawn('npx', ['vite'], { cwd: adminDir, stdio: 'inherit', shell: true });

console.log('\n✅ All services initiated!');
console.log('👉 Website:  http://localhost:5173');
console.log('👉 Admin:    http://localhost:3001/admin/');
console.log('👉 API:      http://localhost:5000/api');
console.log('Press Ctrl+C anytime to stop all servers.\n');

const cleanup = () => {
  console.log('\nShutting down all local servers...');
  server.kill();
  vite.kill();
  admin.kill();
  process.exit();
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
