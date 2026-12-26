// A clickable copy of the whole purchase, with no real money, PayPal or Google Drive.
// node tests/demo.mjs, then open http://localhost:8090/course.html
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { world } from './fake-google.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT || 8090);
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4' };
const w = world();
w.noGoogleAccount.add('nogoogle@example.com');

const config = `window.COURSE_CHECKOUT = { api: '/api', paypalClientId: 'demo', paypalSdk: '/fake-paypal.js', seller: 'הדגמה בלבד' };`;
const sdk = `window.paypal = { Buttons: (o) => ({ render: async (el) => {
  const b = document.createElement('button');
  b.type = 'button'; b.id = 'demo-pay'; b.textContent = 'PayPal (הדגמה, בלי כסף אמיתי)';
  b.style.cssText = 'width:100%;min-height:50px;border:0;border-radius:99px;background:#ffc439;color:#111;font:700 17px Heebo,Arial;cursor:pointer';
  b.onclick = async () => { try { const id = await o.createOrder(); await fetch('/approve/' + id, { method: 'POST' }); await o.onApprove({ orderID: id }, { restart() {} }); } catch (e) { o.onError(e); } };
  el.append(b);
} }) };`;

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const send = (code, type, body) => { res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(body); };
  if (req.method === 'POST') {
    let body = '';
    req.on('data', (d) => { body += d; });
    req.on('end', () => {
      if (url.pathname.startsWith('/approve/')) { w.approve(url.pathname.slice(9)); return send(200, 'text/plain', ''); }
      setTimeout(() => send(200, 'application/json', JSON.stringify(w.post(body))), 900);
    });
    return;
  }
  if (url.pathname === '/course-config.js') return send(200, 'text/javascript', config);
  if (url.pathname === '/fake-paypal.js') return send(200, 'text/javascript', sdk);
  const file = path.join(root, decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return send(404, 'text/plain', 'not found');
  send(200, types[path.extname(file)] || 'application/octet-stream', fs.readFileSync(file));
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}/course.html`));
