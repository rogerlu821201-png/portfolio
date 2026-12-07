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
const outDir = process.env.SHOT_OUT ? path.resolve(process.env.SHOT_OUT) : out;
mkdirSync(outDir, { recursive: true });
const ev = async expression => (await send('Runtime.evaluate', { expression, returnByValue: true })).result.result.value;
const sizes = { 手機390: [390, 844], 桌機1280: [1280, 900] };
const pages = ['介紹', '記帳本', '客服機器人', '聯絡'];
for (const [name, [width, height]] of Object.entries(sizes)) {
  for (const scheme of ['light', 'dark']) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
    await send('Page.navigate', { url });
    await sleep(800);
    for (let i = 0; i < 4; i++) {
      for (const open of (i === 1 || i === 2 ? [false, true] : [false])) {
        await ev(`(()=>{const t=document.querySelector('.track');t.style.scrollBehavior='auto';t.scrollTo({left:${i}*t.clientWidth,behavior:'instant'});document.querySelectorAll('.slide').forEach(s=>s.scrollTop=0);document.querySelectorAll('details.more').forEach(d=>d.open=${open});})()`);
        await sleep(1400);
        if (open) await ev(`document.querySelectorAll('.slide')[${i}].scrollTop=99999`);
        if (open) await sleep(200);
        const info = await ev(`JSON.stringify({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,cur:document.getElementById('cur').textContent,cardH:document.querySelector('.card').offsetHeight,slideOver:(()=>{const s=document.querySelectorAll('.slide')[${i}];return s.scrollWidth-s.clientWidth})()})`);
        console.log(name, scheme, pages[i], open ? '展開' : '', info);
        const shot = (await send('Page.captureScreenshot', { format: 'png' })).result.data;
        writeFileSync(path.join(outDir, `${name}_${scheme === 'light' ? '淺色' : '深色'}_${i + 1}${pages[i]}${open ? '_展開' : ''}.png`), Buffer.from(shot, 'base64'));
      }
    }
  }
}
ws.close(); proc.kill();
