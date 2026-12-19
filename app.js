// AI קל site v2: mobile menu, copy buttons, WhatsApp community/contact links & lead form.
(function () {
  // === הגדרות מהירות (מלאו פעם אחת וזה עובד בכל האתר!) ===
  // 1. הדביקו כאן את קישור ההזמנה לקבוצת הוואטסאפ השקטה שלכם (למשל https://chat.whatsapp.com/XXXX)
  const WHATSAPP_COMMUNITY_URL = 'https://chat.whatsapp.com/EZ8c7hQmsJVHEeCH7O7f2h?s=cl&p=i&iam=2';
  // 2. מספר הטלפון לפניות וואטסאפ ישירות (בפורמט בינלאומי בלי +, למשל 972501234567)
  const WHATSAPP_DIRECT_PHONE = '972544761241';
  // 3. אופציונלי (מומלץ): כתובת Formspree/Web3Forms לקבלת פניות ישירות למייל בלי לפתוח אפליקציית מייל
  //    למשל 'https://formspree.io/f/xxxxxxx'. אם נשאר ריק — הטופס פותח וואטסאפ/מייל מוכן עם פרטי הפנייה.
  const FORM_ENDPOINT = '';
  const FALLBACK_EMAILS = 'daniel.nahman@gmail.com,nshar1999@gmail.com';

  const track = (eventName, params) => {
    if (typeof window.fbq === 'function') window.fbq('track', eventName, params || {});
    if (window.umami && typeof window.umami.track === 'function') window.umami.track(eventName, params || {});
  };

  // Mobile menu toggle
  const menu = document.querySelector('.menu-btn');
  const nav = document.querySelector('.nav');
  if (menu && nav) {
    menu.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      menu.setAttribute('aria-expanded', String(open));
    });
    nav.querySelectorAll('a').forEach((a) =>
      a.addEventListener('click', () => {
        nav.classList.remove('open');
        menu.setAttribute('aria-expanded', 'false');
      })
    );
  }

  // Wire WhatsApp community CTA buttons
  document.querySelectorAll('[data-wa-community]').forEach((el) => {
    const isConfigured = !WHATSAPP_COMMUNITY_URL.includes('REPLACE_WITH');
    if (isConfigured) {
      el.setAttribute('href', WHATSAPP_COMMUNITY_URL);
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener');
    } else {
      el.setAttribute('href', '#contact');
    }
    el.addEventListener('click', () => track('Lead', { content_name: 'whatsapp_community' }));
  });

  // Wire WhatsApp direct inquiry CTA buttons
  document.querySelectorAll('[data-wa-direct]').forEach((el) => {
    const text = encodeURIComponent('היי דניאל וניר, הגעתי דרך האתר של AI קל ואשמח לשמוע על הרצאה / סדנה!');
    el.setAttribute('href', `https://wa.me/${WHATSAPP_DIRECT_PHONE}?text=${text}`);
    el.setAttribute('target', '_blank');
    el.setAttribute('rel', 'noopener');
    el.addEventListener('click', () => track('Contact', { content_name: 'whatsapp_direct' }));
  });

  // Copy email buttons
  document.querySelectorAll('.copy').forEach((btn) =>
    btn.addEventListener('click', () => {
      const text = btn.dataset.copy;
      const done = () => {
        btn.textContent = 'הועתק ✓';
        setTimeout(() => (btn.textContent = 'העתקה'), 1800);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done).catch(() => select(btn));
      else select(btn);
    })
  );
  function select(btn) {
    const code = btn.parentElement.querySelector('code');
    const r = document.createRange();
    r.selectNodeContents(code);
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(r);
  }

  // Lead capture inquiry form (Formspree if configured, graceful WhatsApp/mailto fallback otherwise)
  document.querySelectorAll('.lead-form').forEach((form) => {
    form.hidden = false;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const status = form.querySelector('.form-status');
      const submitBtn = e.submitter || form.querySelector('button[type="submit"]');
      const data = new FormData(form);
      const name = String(data.get('name') || '').trim();
      const contact = String(data.get('contact') || '').trim();
      const topic = String(data.get('topic') || '').trim();
      const message = String(data.get('message') || '').trim();

      if (!name || !contact) {
        if (status) {
          status.textContent = 'נא למלא שם וטלפון או מייל כדי שנוכל לחזור אליכם.';
          status.classList.add('err');
        }
        return;
      }

      if (status) {
        status.classList.remove('err');
        status.textContent = 'שולח פנייה...';
      }
      if (submitBtn) submitBtn.disabled = true;

      if (FORM_ENDPOINT && !submitBtn.value) {
        try {
          const res = await fetch(FORM_ENDPOINT, {
            method: 'POST',
            headers: { Accept: 'application/json' },
            body: data,
          });
          if (!res.ok) throw new Error('submit failed');
          track('Contact', { content_name: topic || 'site_form' });
          form.reset();
          if (status) status.textContent = 'הפנייה התקבלה! נחזור אליכם תוך יום עסקים אחד.';
        } catch {
          if (status) {
            status.textContent = 'היתה תקלה בשליחה — אפשר לשלוח לנו ישירות בוואטסאפ או במייל למטה.';
            status.classList.add('err');
          }
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
        return;
      }

      // A draft still requires the visitor to send the message in their chosen app.
      const summary = `שלום דניאל וניר,\nשם: ${name}\nטלפון/מייל: ${contact}\nנושא: ${topic}\nהודעה: ${message || 'אשמח לפרטים נוספים'}`;
      track('Contact', { content_name: topic || 'site_form_fallback' });
      if (submitBtn.value === 'whatsapp') {
        window.open(`https://wa.me/${WHATSAPP_DIRECT_PHONE}?text=${encodeURIComponent(summary)}`, '_blank', 'noopener');
        if (status) status.textContent = 'להשלמת הפנייה לחצו על שליחה בוואטסאפ.';
      } else {
        window.location.href = `mailto:${FALLBACK_EMAILS}?subject=${encodeURIComponent(`פנייה מאתר AI קל — ${topic}`)}&body=${encodeURIComponent(summary)}`;
        if (status) status.textContent = 'להשלמת הפנייה שלחו את הטיוטה באפליקציית המייל.';
      }
      if (submitBtn) submitBtn.disabled = false;
    });
  });

  // Fine strands of light behind the portrait. Let the wave settle, then respond to the pointer.
  const canvas = document.querySelector('.waves');
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let phase = 0, target = 1.4, frame;
    function paint() {
      frame = 0;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const density = Math.min(devicePixelRatio, 2);
      if (canvas.width !== Math.round(w * density) || canvas.height !== Math.round(h * density)) {
        canvas.width = Math.round(w * density);
        canvas.height = Math.round(h * density);
        ctx.setTransform(density, 0, 0, density, 0, 0);
      }
      ctx.clearRect(0, 0, w, h);
      const tint = ctx.createLinearGradient(0, 0, w, 0);
      tint.addColorStop(0, '#6f43ff');
      tint.addColorStop(.33, '#4773ff');
      tint.addColorStop(.51, '#8168ff');
      tint.addColorStop(.73, '#819fff40');
      tint.addColorStop(1, '#4972ff');
      ctx.strokeStyle = tint;
      const offset = w <= 820 ? .34 : 0;
      const wave = Math.sin(phase);
      for (let i = 0; i < 66; i++) {
        const t = i / 65;
        const bend = Math.sin(t * Math.PI + phase);
        const join = .71 + .23 * t + .04 * wave + offset * .4;
        const slope = .42 - .39 * t;
        ctx.beginPath();
        ctx.moveTo(0, h * (.27 + offset + t * .39 + .06 * wave));
        ctx.bezierCurveTo(
          w * .2, h * (1.04 + bend * .24), w * .37, h * (join - slope),
          w * .51, h * join
        );
        ctx.bezierCurveTo(
          w * .65, h * (join + slope), w * .86, h * (.75 + .53 * t + .12 * bend),
          w, h * (.68 + t * .17 - .09 * wave)
        );
        ctx.lineWidth = .85;
        ctx.globalAlpha = .08 + .25 * Math.pow(Math.cos(t * Math.PI * 1.5 + .2 * wave), 4);
        ctx.stroke();
      }
      if (!reduced.matches && Math.abs(target - phase) > .002) {
        phase += (target - phase) * .03;
        frame = requestAnimationFrame(paint);
      }
    }
    function refresh() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    canvas.parentElement.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || reduced.matches) return;
      target = event.clientX / innerWidth * Math.PI;
      refresh();
    });
    new ResizeObserver(refresh).observe(canvas);
  }
})();
