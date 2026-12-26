import test from 'node:test';
import assert from 'node:assert/strict';
import { world } from './fake-google.mjs';

const buy = (w, email = 'maya@gmail.com') => {
  const { id } = w.post({ action: 'create', email, terms: true });
  w.approve(id);
  return id;
};
const status = (w, n = 1) => w.table[n][3];

test('a paid order opens the folder for that buyer only, and mails the link', () => {
  const w = world(), id = buy(w);
  assert.equal(w.shared.size, 0);
  assert.deepEqual(w.post({ action: 'capture', orderId: id }), { status: 'active', link: 'https://drive.google.com/drive/folders/FOLDER' });
  assert.deepEqual([...w.shared.keys()], ['maya@gmail.com']);
  const s = w.shared.get('maya@gmail.com');
  assert.deepEqual([s.role, s.type, s.folder], ['reader', 'user', 'FOLDER']);
  assert.deepEqual(w.mails.map((m) => m.to), ['maya@gmail.com', 'owner@example.com']);
});

test('the server sets the price, whatever the browser sends', () => {
  const w = world();
  const { id } = w.post({ action: 'create', email: 'a@gmail.com', terms: true, price: '1.00', amount: '1.00' });
  assert.deepEqual({ ...w.orders[id].purchase_units[0].amount }, { currency_code: 'ILS', value: '300.00' });
});

test('no approval in PayPal means no access', () => {
  const w = world();
  const { id } = w.post({ action: 'create', email: 'a@gmail.com', terms: true });
  assert.deepEqual(w.post({ action: 'capture', orderId: id }), { error: 'not_paid' });
  w.run('sweep');
  assert.equal(w.shared.size, 0);
});

test('unknown, malformed and wrong requests open nothing', () => {
  const w = world();
  assert.equal(w.post({ action: 'capture', orderId: 'NOPE' }).error, 'unknown_order');
  assert.equal(w.post({ action: 'capture' }).error, 'unknown_order');
  assert.equal(w.post({ action: 'grant', email: 'a@gmail.com' }).error, 'bad_request');
  assert.equal(w.post('not json').error, 'server');
  for (const email of ['', 'x', '=IMPORTXML(1)@a.com', '+1@a.com', 'a@b', 'a b@c.com']) {
    assert.equal(w.post({ action: 'create', email, terms: true }).error, 'bad_email', email);
  }
  assert.equal(w.post({ action: 'create', email: 'a@gmail.com' }).error, 'terms');
  assert.equal(w.shared.size, 0);
});

test('a payment with another amount or another order reference is rejected', () => {
  for (const spoil of [(w) => { w.nextAmount = { currency_code: 'ILS', value: '1.00' }; },
    (w) => { w.nextAmount = { currency_code: 'USD', value: '300.00' }; },
    (w, id) => { w.orders[id].purchase_units[0].custom_id = 'other'; }]) {
    const w = world(), id = buy(w);
    spoil(w, id);
    assert.equal(w.post({ action: 'capture', orderId: id }).error, 'not_paid');
    assert.equal(status(w), 'REJECTED');
    assert.equal(w.shared.size, 0);
  }
});

test('capturing twice charges once and shares once', () => {
  const w = world(), id = buy(w);
  w.post({ action: 'capture', orderId: id });
  assert.equal(w.post({ action: 'capture', orderId: id }).status, 'active');
  assert.equal(w.calls.filter((c) => c.endsWith('/capture')).length, 1);
  assert.equal(w.mails.length, 2);
});

test('a declined card can be tried again', () => {
  const w = world(), id = buy(w);
  w.decline = true;
  assert.equal(w.post({ action: 'capture', orderId: id }).error, 'declined');
  w.decline = false;
  assert.equal(w.post({ action: 'capture', orderId: id }).status, 'active');
});

test('the sweep finishes a paid order whose browser closed', () => {
  const w = world(), id = buy(w);
  w.pay(id);
  w.run('sweep');
  assert.equal(status(w), 'ACTIVE');
  assert.ok(w.shared.has('maya@gmail.com'));
});

test('a payment under review opens access only when PayPal clears it', () => {
  const w = world(), id = buy(w);
  w.nextCapture = 'PENDING';
  assert.equal(w.post({ action: 'capture', orderId: id }).status, 'pending');
  assert.equal(w.shared.size, 0);
  w.orders[id].purchase_units[0].payments.captures[0].status = 'COMPLETED';
  w.run('sweep');
  assert.ok(w.shared.has('maya@gmail.com'));
});

test('an address with no Google account asks for help once, and works after the sheet is fixed', () => {
  const w = world();
  w.noGoogleAccount.add('maya@work.co.il');
  const id = buy(w, 'maya@work.co.il');
  assert.equal(w.post({ action: 'capture', orderId: id }).status, 'help');
  w.run('sweep'); w.run('sweep');
  assert.equal(w.mails.length, 2);
  w.table[1][2] = ' Maya@gmail.com ';
  w.run('sweep');
  assert.equal(status(w), 'ACTIVE');
  assert.deepEqual([...w.shared.keys()], ['maya@gmail.com']);
});

test('a refund removes access, unless the same person paid twice', () => {
  const w = world(), first = buy(w), second = buy(w);
  w.post({ action: 'capture', orderId: first });
  w.post({ action: 'capture', orderId: second });
  const refund = (id) => { w.orders[id].purchase_units[0].payments.captures[0].status = 'REFUNDED'; w.run('daily'); };
  refund(first);
  assert.ok(w.shared.has('maya@gmail.com'));
  refund(second);
  assert.equal(w.shared.size, 0);
});

test('a mail problem does not lose the sale, and downloads are turned off', () => {
  const w = world(), id = buy(w);
  w.mailDown = true;
  assert.equal(w.post({ action: 'capture', orderId: id }).status, 'active');
  w.run('daily');
  assert.deepEqual(w.locked, [['video1', true]]);
});

test('one address cannot flood PayPal with orders', () => {
  const w = world();
  const results = Array.from({ length: 6 }, () => w.post({ action: 'create', email: 'a@gmail.com', terms: true }));
  assert.equal(results[5].error, 'busy');
  assert.equal(Object.keys(w.orders).length, 5);
});
