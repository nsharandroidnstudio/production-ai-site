// AI קל course checkout: email, PayPal, then the course link. The server sets the price and opens access.
(function () {
  const config = window.COURSE_CHECKOUT || {};
  const open = Boolean(config.api && config.paypalClientId && config.seller);

  const seller = document.querySelector('[data-seller]');
  if (seller && config.seller) seller.textContent = config.seller + '.';

  const box = document.getElementById('checkout');
  if (!box || !open) return;

  const form = box.querySelector('form');
  const input = form.elements.email;
  const terms = form.elements.terms;
  const status = document.getElementById('buy-status');
  const MESSAGES = {
    bad_email: 'משהו לא תקין בכתובת המייל. בדקו אותה ונסו שוב.',
    terms: 'כדי להמשיך צריך לאשר את תנאי הרכישה.',
    busy: 'היו הרבה ניסיונות. חכו עשר דקות ונסו שוב.',
    declined: 'הכרטיס לא אושר ולא חויבתם. אפשר לנסות אמצעי תשלום אחר.',
    failed: 'לא הצלחנו להתחיל את התשלום ולא חויבתם. נסו שוב בעוד רגע.',
    unsure: 'החיבור נקטע לפני שקיבלנו אישור. אם חויבתם, הקישור יגיע למייל תוך רבע שעה. לפני שמשלמים שוב, כתבו לנו: simpleai339@gmail.com'
  };
  let email = '';
  let sdk;

  const say = (key) => {
    status.textContent = key ? MESSAGES[key] || MESSAGES.failed : '';
    status.classList.toggle('err', Boolean(key));
  };
  const track = (name) => {
    if (typeof window.fbq === 'function') window.fbq('track', name, { value: 300, currency: 'ILS' });
    if (window.umami && window.umami.track) window.umami.track(name);
  };
  const show = (step) => {
    box.querySelectorAll('[data-step]').forEach((el) => { el.hidden = el.dataset.step !== step; });
    box.querySelectorAll('[data-email]').forEach((el) => { el.textContent = email; });
    const now = box.querySelector(`[data-step="${step}"]`);
    if (now.hasAttribute('tabindex')) now.focus();
  };

  // text/plain keeps this a simple request. Apps Script cannot answer a CORS preflight.
  const api = async (body) => {
    const res = await fetch(config.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
    return res.json();
  };

  const loadPayPal = () => {
    sdk = sdk || new Promise((resolve, reject) => {
      const s = document.createElement('script');
      const query = new URLSearchParams({ 'client-id': config.paypalClientId, currency: 'ILS', locale: 'he_IL', intent: 'capture' });
      s.src = (config.paypalSdk || 'https://www.paypal.com/sdk/js') + '?' + query;
      s.onload = resolve;
      s.onerror = () => { sdk = null; s.remove(); reject(new Error('PayPal did not load')); };
      document.head.append(s);
    });
    return sdk;
  };

  const capture = async (orderId) => {
    for (let attempt = 1; ; attempt++) {
      try {
        const result = await api({ action: 'capture', orderId });
        if (result.error !== 'server' || attempt === 3) return result;
      } catch (err) {
        if (attempt === 3) return { error: 'unsure' };
      }
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  };

  const buttons = () => window.paypal.Buttons({
    style: { layout: 'vertical', shape: 'pill', label: 'pay' },
    createOrder: async () => {
      say();
      const order = await api({ action: 'create', email, terms: true });
      if (!order.id) { say(order.error); throw new Error(order.error); }
      return order.id;
    },
    onApprove: async (data, actions) => {
      say();
      show('wait');
      const result = await capture(data.orderID);
      if (result.status) {
        if (result.link) box.querySelector('[data-course-link]').href = result.link;
        show(result.status === 'active' ? 'done' : result.status);
        track('Purchase');
        return;
      }
      show('pay');
      say(result.error === 'declined' ? 'declined' : 'unsure');
      if (result.error === 'declined') return actions.restart();
    },
    onError: () => { if (!status.textContent) say('failed'); }
  });

  form.addEventListener('input', () => { say(); input.removeAttribute('aria-invalid'); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    say();
    email = input.value.trim().toLowerCase();
    const badEmail = !input.checkValidity() || !/\.[a-z]{2,}$/.test(email);
    input.setAttribute('aria-invalid', String(badEmail));
    if (badEmail) { say('bad_email'); input.focus(); return; }
    if (!terms.checked) { say('terms'); terms.focus(); return; }
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      await loadPayPal();
      const holder = document.getElementById('paypal-buttons');
      holder.replaceChildren();
      show('pay');
      await buttons().render(holder);
      track('InitiateCheckout');
    } catch (err) {
      show('email');
      say('failed');
    }
    submit.disabled = false;
  });
  box.querySelector('[data-back]').addEventListener('click', () => { say(); show('email'); input.focus(); });

  show('email');
})();
