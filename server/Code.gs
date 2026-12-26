/**
 * AI קל course checkout. Runs as a Google Apps Script web app.
 *
 * The site asks this script to create and capture PayPal orders. The script alone decides the
 * price, checks the payment with PayPal, and then shares the course folder with one buyer's
 * Google account. Setup steps: server/README.md.
 *
 * Script properties: PAYPAL_ENV (sandbox or live), PAYPAL_CLIENT_ID, PAYPAL_SECRET, OWNER_EMAIL.
 * setup() adds FOLDER_ID and SHEET_ID.
 */
const PRICE = '300.00';
const CURRENCY = 'ILS';
const COURSE_NAME = 'העסק על אוטומט, קורס AI לבעלי עסקים';
const COLUMNS = ['created', 'orderId', 'email', 'status', 'captureId', 'paidAt', 'permissionId', 'reference'];
const DAY = 24 * 60 * 60 * 1000;

/* Order status, column D of the sheet:
 *   CREATED   the buyer opened PayPal, nothing was charged yet
 *   PENDING   PayPal is still reviewing the payment
 *   HELP      paid, but Google refused to share with this email. Fix the email in the sheet
 *             and the next sweep opens access.
 *   ACTIVE    paid and the folder is shared
 *   REFUNDED  refunded in PayPal, access removed
 *   REJECTED  the payment did not match the order, needs a look */

function doPost(e) {
  let result;
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.action === 'create') result = createOrder(body);
    else if (body.action === 'capture') result = captureOrder(body);
    else result = { error: 'bad_request' };
  } catch (err) {
    console.error(err && err.stack || err);
    result = { error: 'server' };
  }
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}

function createOrder(body) {
  const email = String(body.email || '').trim().toLowerCase();
  if (!isEmail(email)) return { error: 'bad_email' };
  if (body.terms !== true) return { error: 'terms' };
  if (tooMany('all', 60) || tooMany(email, 5)) return { error: 'busy' };

  const reference = Utilities.getUuid();
  const res = paypal('post', '/v2/checkout/orders', {
    intent: 'CAPTURE',
    purchase_units: [{
      custom_id: reference,
      description: COURSE_NAME,
      amount: { currency_code: CURRENCY, value: PRICE }
    }]
  }, reference);
  if (res.code >= 300 || !res.body.id) throw new Error('PayPal create failed: ' + res.code + ' ' + issue(res));

  withLock(() => sheet().appendRow([new Date(), res.body.id, email, 'CREATED', '', '', '', reference]));
  return { id: res.body.id };
}

function captureOrder(body) {
  const orderId = String(body.orderId || '');
  return withLock(() => {
    const row = findRow(orderId);
    if (!row) return { error: 'unknown_order' };
    if (row.status !== 'CREATED') return answer(row);

    let order = paypal('get', '/v2/checkout/orders/' + row.orderId).body;
    if (order.status === 'APPROVED') {
      const res = paypal('post', '/v2/checkout/orders/' + row.orderId + '/capture', {}, 'capture-' + row.orderId);
      if (issue(res) === 'INSTRUMENT_DECLINED') return { error: 'declined' };
      if (res.code >= 300 && issue(res) !== 'ORDER_ALREADY_CAPTURED') {
        throw new Error('PayPal capture failed: ' + res.code + ' ' + issue(res));
      }
      // Read the order again: it holds the custom_id and the amount next to the capture.
      order = paypal('get', '/v2/checkout/orders/' + row.orderId).body;
    }
    settle(row, order);
    return answer(row);
  });
}

function answer(row) {
  if (row.status === 'ACTIVE') return { status: 'active', link: folderLink() };
  if (row.status === 'PENDING') return { status: 'pending' };
  if (row.status === 'HELP') return { status: 'help' };
  return { error: 'not_paid' };
}

/** Moves a row forward according to what PayPal says about the order. */
function settle(row, order) {
  if (order.status !== 'COMPLETED') return;
  const unit = order.purchase_units[0];
  const capture = unit.payments && unit.payments.captures && unit.payments.captures[0];
  if (!capture) return;

  const matches = unit.custom_id === row.reference &&
    capture.amount.value === PRICE && capture.amount.currency_code === CURRENCY;
  row.captureId = capture.id;
  if (!matches) {
    row.status = 'REJECTED';
    save(row);
    tellOwner('תשלום לא תואם להזמנה', 'הזמנה ' + row.orderId + '. לא נפתחה גישה. צריך לבדוק ב-PayPal.');
  } else if (capture.status === 'COMPLETED') {
    row.paidAt = row.paidAt || new Date();
    grant(row);
  } else if (capture.status === 'PENDING') {
    row.status = 'PENDING';
    save(row);
  }
}

/** Shares the course folder with the buyer, and only with the buyer. */
function grant(row) {
  const alreadyKnown = row.status === 'HELP';
  try {
    // Without a notification Google refuses addresses that have no Google account,
    // so a wrong address shows up here and not as a buyer who cannot get in.
    const permission = Drive.Permissions.create(
      { role: 'reader', type: 'user', emailAddress: row.email },
      property('FOLDER_ID'),
      { sendNotificationEmail: false, fields: 'id' }
    );
    row.permissionId = permission.id;
    row.status = 'ACTIVE';
  } catch (err) {
    console.error('Share failed for ' + row.orderId + ': ' + err);
    row.status = 'HELP';
  }
  save(row);

  if (row.status === 'ACTIVE') {
    mail(row.email, 'אתם בפנים! הנה הקישור לקורס העסק על אוטומט',
      'תודה שקניתם את הקורס!\n\nהשיעורים מחכים כאן:\n' + folderLink() +
      '\n\nהקישור נפתח רק כשמחוברים לחשבון Google של ' + row.email + '.' +
      '\n\nמשהו לא עובד? פשוט עונים למייל הזה.\n\nדניאל וניר');
    tellOwner('מכירה חדשה של הקורס', row.email + '\nהזמנה ' + row.orderId);
  } else if (!alreadyKnown) {
    mail(row.email, 'קיבלנו את התשלום, חסר לנו חשבון Google',
      'התשלום על הקורס התקבל.\n\nלא הצלחנו לפתוח גישה לכתובת ' + row.email +
      ', כנראה כי היא לא מחוברת לחשבון Google.\n\nענו למייל הזה עם כתובת Gmail ונפתח לכם גישה.\n\nדניאל וניר');
    tellOwner('שילמו ואין גישה', row.email + '\nהזמנה ' + row.orderId +
      '\nמתקנים את המייל בגיליון ההזמנות, והגישה תיפתח תוך רבע שעה.');
  }
}

/** Every 15 minutes: finishes orders whose browser closed too early, pending payments and fixed emails. */
function sweep() {
  withLock(() => rows().forEach((row) => {
    try {
      const recent = Date.now() - new Date(row.created).getTime() < DAY;
      if (row.status === 'HELP') grant(row);
      else if (row.status === 'PENDING' || (row.status === 'CREATED' && recent)) {
        settle(row, paypal('get', '/v2/checkout/orders/' + row.orderId).body);
      }
    } catch (err) {
      console.error('Sweep failed for ' + row.orderId + ': ' + err);
    }
  }));
}

/** Once a day: removes access after a refund, and turns off downloads for new videos. */
function daily() {
  withLock(() => {
    const all = rows();
    all.forEach((row) => {
      if (row.status !== 'ACTIVE' || Date.now() - new Date(row.paidAt).getTime() > 180 * DAY) return;
      try {
        const capture = paypal('get', '/v2/payments/captures/' + row.captureId).body;
        if (capture.status !== 'REFUNDED') return;
        // The same person may have paid twice and got one payment back.
        const stillPaid = all.some((r) => r !== row && r.email === row.email && r.status === 'ACTIVE');
        if (!stillPaid) Drive.Permissions.remove(property('FOLDER_ID'), row.permissionId);
        row.status = 'REFUNDED';
        save(row);
      } catch (err) {
        console.error('Refund check failed for ' + row.orderId + ': ' + err);
      }
    });
  });
  protectVideos(DriveApp.getFolderById(property('FOLDER_ID')));
}

function protectVideos(folder) {
  const files = folder.getFiles();
  while (files.hasNext()) {
    const id = files.next().getId();
    try {
      Drive.Files.update({ copyRequiresWriterPermission: true }, id);
    } catch (err) {
      console.error('Could not turn off downloads for ' + id + ': ' + err);
    }
  }
  const folders = folder.getFolders();
  while (folders.hasNext()) protectVideos(folders.next());
}

/** Run once by hand. Safe to run again. */
function setup() {
  const props = PropertiesService.getScriptProperties();
  const missing = ['PAYPAL_ENV', 'PAYPAL_CLIENT_ID', 'PAYPAL_SECRET', 'OWNER_EMAIL'].filter((k) => !props.getProperty(k));
  if (missing.length) throw new Error('Add these script properties first: ' + missing.join(', '));

  if (!props.getProperty('FOLDER_ID')) {
    props.setProperty('FOLDER_ID', DriveApp.createFolder(COURSE_NAME).getId());
  }
  if (!props.getProperty('SHEET_ID')) {
    const file = SpreadsheetApp.create('הזמנות הקורס של AI קל');
    file.getSheets()[0].appendRow(COLUMNS);
    props.setProperty('SHEET_ID', file.getId());
  }
  ScriptApp.getProjectTriggers().forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sweep').timeBased().everyMinutes(15).create();
  ScriptApp.newTrigger('daily').timeBased().everyDays(1).atHour(4).create();
  token(); // fails here, not on the first buyer, if the PayPal keys are wrong
  console.log('Ready. Put the lessons in ' + folderLink());
}

/* ---------- PayPal ---------- */

function paypal(method, path, payload, requestId) {
  const headers = { Authorization: 'Bearer ' + token() };
  if (requestId) headers['PayPal-Request-Id'] = requestId;
  const options = { method: method, headers: headers, contentType: 'application/json', muteHttpExceptions: true };
  if (payload) options.payload = JSON.stringify(payload);
  const res = UrlFetchApp.fetch(host() + path, options);
  const code = res.getResponseCode();
  const text = res.getContentText();
  if (method === 'get' && code >= 300) throw new Error('PayPal GET ' + path + ': ' + code);
  return { code: code, body: text ? JSON.parse(text) : {} };
}

function token() {
  const cache = CacheService.getScriptCache();
  const key = 'token-' + property('PAYPAL_ENV');
  const saved = cache.get(key);
  if (saved) return saved;
  const basic = Utilities.base64Encode(property('PAYPAL_CLIENT_ID') + ':' + property('PAYPAL_SECRET'));
  const res = UrlFetchApp.fetch(host() + '/v1/oauth2/token', {
    method: 'post', headers: { Authorization: 'Basic ' + basic },
    payload: { grant_type: 'client_credentials' }, muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) throw new Error('PayPal refused the keys: ' + res.getResponseCode());
  const data = JSON.parse(res.getContentText());
  cache.put(key, data.access_token, Math.max(60, Math.min(21600, data.expires_in - 300)));
  return data.access_token;
}

function host() {
  return property('PAYPAL_ENV') === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
}

function issue(res) {
  return res.body && res.body.details && res.body.details[0] && res.body.details[0].issue || '';
}

/* ---------- Orders sheet ---------- */

function sheet() { return SpreadsheetApp.openById(property('SHEET_ID')).getSheets()[0]; }

function rows() {
  return sheet().getDataRange().getValues().slice(1).map((v, i) => ({
    index: i + 2, created: v[0], orderId: v[1], email: String(v[2]).trim().toLowerCase(), status: v[3],
    captureId: v[4], paidAt: v[5], permissionId: v[6], reference: v[7]
  }));
}

function findRow(orderId) { return orderId && rows().find((r) => r.orderId === orderId); }

function save(row) {
  sheet().getRange(row.index, 4, 1, 4).setValues([[row.status, row.captureId, row.paidAt, row.permissionId]]);
  SpreadsheetApp.flush();
}

/* ---------- Helpers ---------- */

// Starts with a letter or digit, so a value can never become a formula in the sheet.
function isEmail(s) { return s.length <= 254 && /^[a-z0-9][a-z0-9._%+-]*@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(s); }

function tooMany(key, limit) {
  const cache = CacheService.getScriptCache();
  const name = 'rate-' + key;
  const count = Number(cache.get(name) || 0) + 1;
  cache.put(name, String(count), 600);
  return count > limit;
}

function withLock(work) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try { return work(); } finally { lock.releaseLock(); }
}

// A mail problem must never undo a sale.
function mail(to, subject, body) {
  try {
    MailApp.sendEmail({ to: to, subject: subject, body: body, name: 'AI קל', replyTo: property('OWNER_EMAIL') });
  } catch (err) {
    console.error('Mail failed: ' + err);
  }
}

function tellOwner(subject, body) { mail(property('OWNER_EMAIL'), subject, body); }

function folderLink() { return 'https://drive.google.com/drive/folders/' + property('FOLDER_ID'); }

function property(name) {
  const value = PropertiesService.getScriptProperties().getProperty(name);
  if (!value) throw new Error('Missing script property ' + name);
  return value;
}
