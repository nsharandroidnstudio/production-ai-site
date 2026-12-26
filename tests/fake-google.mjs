// Loads server/Code.gs with in-memory stand-ins for PayPal, Drive, Sheets and Mail.
import fs from 'node:fs';
import vm from 'node:vm';
import { randomUUID } from 'node:crypto';

export function world() {
  const w = {
    orders: {}, shared: new Map(), mails: [], calls: [], locked: [], cache: new Map(), table: [],
    noGoogleAccount: new Set(), decline: false, nextCapture: 'COMPLETED', nextAmount: null, mailDown: false,
    props: { PAYPAL_ENV: 'sandbox', PAYPAL_CLIENT_ID: 'id', PAYPAL_SECRET: 'secret', OWNER_EMAIL: 'owner@example.com' }
  };
  const reply = (code, body) => ({ getResponseCode: () => code, getContentText: () => JSON.stringify(body) });
  const fetch = (url, o) => {
    const path = url.replace('https://api-m.sandbox.paypal.com', '');
    w.calls.push(o.method + ' ' + path);
    if (path === '/v1/oauth2/token') return reply(200, { access_token: 'T', expires_in: 32400 });
    let m;
    if (path === '/v2/checkout/orders') {
      const id = 'ORDER' + (Object.keys(w.orders).length + 1);
      w.orders[id] = { id, status: 'CREATED', purchase_units: JSON.parse(o.payload).purchase_units };
      return reply(201, w.orders[id]);
    }
    if ((m = path.match(/^\/v2\/checkout\/orders\/(\w+)\/capture$/))) {
      if (w.decline) return reply(422, { details: [{ issue: 'INSTRUMENT_DECLINED' }] });
      w.pay(m[1]);
      return reply(201, { id: m[1], status: 'COMPLETED' });
    }
    if ((m = path.match(/^\/v2\/checkout\/orders\/(\w+)$/))) return reply(200, w.orders[m[1]]);
    if ((m = path.match(/^\/v2\/payments\/captures\/CAP-(\w+)$/))) return reply(200, w.orders[m[1]].purchase_units[0].payments.captures[0]);
    return reply(404, {});
  };
  w.pay = (id) => {
    const order = w.orders[id], unit = order.purchase_units[0];
    order.status = 'COMPLETED';
    unit.payments = { captures: [{ id: 'CAP-' + id, status: w.nextCapture, amount: w.nextAmount || unit.amount }] };
  };
  const sheet = {
    appendRow: (r) => w.table.push([...r]),
    getDataRange: () => ({ getValues: () => w.table.map((r) => [...r]) }),
    getRange: (row, col) => ({ setValues: ([vals]) => vals.forEach((v, i) => { w.table[row - 1][col - 1 + i] = v; }) })
  };
  const files = (list) => { let i = 0; return { hasNext: () => i < list.length, next: () => list[i++] }; };
  const trigger = { timeBased: () => trigger, everyMinutes: () => trigger, everyDays: () => trigger, atHour: () => trigger, create: () => {} };
  const ctx = {
    console: { log() {}, error() {} }, Date, JSON, Math,
    UrlFetchApp: { fetch },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => w.props[k] ?? null, setProperty: (k, v) => { w.props[k] = v; } }) },
    CacheService: { getScriptCache: () => ({ get: (k) => w.cache.get(k) ?? null, put: (k, v) => w.cache.set(k, v) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Utilities: { getUuid: () => randomUUID(), base64Encode: (s) => Buffer.from(s).toString('base64') },
    SpreadsheetApp: { create: () => ({ getSheets: () => [sheet], getId: () => 'SHEET' }), openById: () => ({ getSheets: () => [sheet] }), flush() {} },
    DriveApp: { createFolder: () => ({ getId: () => 'FOLDER' }), getFolderById: () => ({ getFiles: () => files([{ getId: () => 'video1' }]), getFolders: () => files([]) }) },
    Drive: {
      Permissions: {
        create: (p, folder, opts) => {
          if (w.noGoogleAccount.has(p.emailAddress)) throw new Error('invalidSharingRequest');
          w.shared.set(p.emailAddress, { folder, role: p.role, type: p.type, opts });
          return { id: 'perm-' + p.emailAddress };
        },
        remove: (folder, id) => w.shared.delete(id.replace('perm-', ''))
      },
      Files: { update: (b, id) => w.locked.push([id, b.copyRequiresWriterPermission]) }
    },
    MailApp: { sendEmail: (m) => { if (w.mailDown) throw new Error('quota'); w.mails.push(m); } },
    ScriptApp: { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: () => trigger },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (text) => ({ text, setMimeType() { return this; } }) }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(new URL('../server/Code.gs', import.meta.url), 'utf8'), ctx);
  w.post = (body) => JSON.parse(ctx.doPost({ postData: { contents: typeof body === 'string' ? body : JSON.stringify(body) } }).text);
  w.approve = (id) => { w.orders[id].status = 'APPROVED'; };
  w.run = (name) => ctx[name]();
  ctx.setup();
  return w;
}
