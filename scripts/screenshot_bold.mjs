// 大膽版截圖：node scripts/screenshot_bold.mjs [chrome路徑]；輸出 .scratch/預覽/bold_*.png
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, '.scratch', '預覽'); mkdirSync(out, { recursive: true });
const chrome = [process.argv[2], 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].filter(Boolean).find(existsSync);
if (!chrome) throw new Error('找不到 Chrome 或 Edge');
const port = 9334;
const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(root, '.scratch', 'chrome-profile-bold')}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let targets;
for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.length) break; } catch {} await sleep(200); }
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const pending = new Map();
ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expression => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.result.value;
const url = pathToFileURL(path.join(root, 'index.html')).href;
const sizes = { 手機390: [390, 844, true], 桌機1280: [1280, 800, false], 桌機1440: [1440, 900, false] };
for (const [name, [w, h, mobile]] of Object.entries(sizes)) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  await send('Page.navigate', { url }); await sleep(1200);
  const total = await ev('document.documentElement.scrollHeight');
  for (let y = 0; y < total; y += h / 2) { await ev(`scrollTo(0,${y})`); await sleep(250); }
  await sleep(1200); await ev('scrollTo(0,0)'); await sleep(300);
  const info = await ev(`JSON.stringify({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,hidden:document.querySelectorAll('.rv:not(.in)').length,over:[...document.querySelectorAll('.work-text,.talk,.hero h1,.email')].map(e=>e.scrollWidth>e.clientWidth+1).some(Boolean)})`);
  console.log(name, info);
  const full = await ev('document.documentElement.scrollHeight');
  const shot = (await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: full, scale: 1 } })).result.data;
  writeFileSync(path.join(out, `bold_${name}.png`), Buffer.from(shot, 'base64'));
}
ws.close(); proc.kill();
