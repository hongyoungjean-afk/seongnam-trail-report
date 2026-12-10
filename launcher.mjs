import net from 'node:net';
import { exec, spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const URL = 'http://localhost:5173/';

function openBrowser() {
  exec(`cmd /c start "" "${URL}"`);
}

function isPortOpen(port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port, host: '127.0.0.1' });
    socket.setTimeout(500);
    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.on('error', () => resolve(false));
    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });
  });
}

async function main() {
  const running = await isPortOpen(5173);
  if (running) {
    console.log('Server is already running. Opening browser...');
    openBrowser();
    return;
  }

  console.log('==================================================');
  console.log(' Seongnam Trail Complaint Report Server Starting...');
  console.log(' Keep this window open while using localhost:5173.');
  console.log('==================================================');

  const viteBin = path.join(__dirname, 'node_modules', 'vite', 'bin', 'vite.js');
  const child = spawn(process.execPath, [viteBin], {
    cwd: __dirname,
    stdio: 'inherit',
  });

  setTimeout(() => {
    openBrowser();
  }, 1800);

  child.on('exit', (code) => {
    console.log(`Server exited with code ${code ?? 0}`);
  });
}

main();
