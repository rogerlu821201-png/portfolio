// 產生預覽截圖：node scripts/screenshot.mjs [chrome路徑]
// 需要 Node 22+（內建 WebSocket）與 Chrome 或 Edge。輸出到 .scratch/預覽/
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, '.scratch', '預覽');
mkdirSync(out, { recursive: true });
const candidates = [process.argv[2],
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].filter(Boolean);
const chrome = candidates.find(existsSync);
if (!chrome) throw new Error('找不到 Chrome 或 Edge，請把路徑當第一個參數傳入');
const port = 9333;
const profile = path.join(root, '.scratch', 'chrome-profile');
const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let targets;
for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.length) break; } catch {} await sleep(200); }
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const pending = new Map();
ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });

const url = pathToFileURL(path.join(root, 'index.html')).href;
const sizes = { 手機390: 390, 桌機1280: 1280 };
for (const [name, width] of Object.entries(sizes)) {
  for (const scheme of ['light', 'dark']) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
    await send('Page.navigate', { url });
    await sleep(800);
    const m = (await send('Page.getLayoutMetrics')).result;
    const h = Math.ceil(m.cssContentSize.height);
    const sw = (await send('Runtime.evaluate', { expression: 'document.documentElement.scrollWidth' })).result.result.value;
    console.log(name, scheme, 'scrollWidth', sw, 'height', h);
    await send('Emulation.setDeviceMetricsOverride', { width, height: h, deviceScaleFactor: 1, mobile: width < 600 });
    const shot = (await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })).result.data;
    writeFileSync(path.join(out, `${name}_${scheme === 'light' ? '淺色' : '深色'}.png`), Buffer.from(shot, 'base64'));
  }
}
ws.close(); proc.kill();
