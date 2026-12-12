// AI קל site v2: mobile menu, copy buttons, WhatsApp community/contact links & lead form.
(function () {
  // === הגדרות מהירות (מלאו פעם אחת וזה עובד בכל האתר!) ===
  // 1. הדביקו כאן את קישור ההזמנה לקבוצת הוואטסאפ השקטה שלכם (למשל https://chat.whatsapp.com/XXXX)
  const WHATSAPP_COMMUNITY_URL = 'https://chat.whatsapp.com/EZ8c7hQmsJVHEeCH7O7f2h?s=cl&p=i&iam=2';
  // 2. מספר הטלפון לפניות וואטסאפ ישירות (בפורמט בינלאומי בלי +, למשל 972501234567)
  const WHATSAPP_DIRECT_PHONE = '972500000000';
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
    const isConfigured = WHATSAPP_DIRECT_PHONE !== '972500000000';
    const text = encodeURIComponent('היי דניאל וניר, הגעתי דרך האתר של AI קל ואשמח לשמוע על הרצאה / סדנה!');
    if (isConfigured) {
      el.setAttribute('href', `https://wa.me/${WHATSAPP_DIRECT_PHONE}?text=${text}`);
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener');
    } else {
      el.setAttribute('href', `mailto:${FALLBACK_EMAILS}?subject=${encodeURIComponent('פנייה מהאתר - AI קל')}&body=${text}`);
    }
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
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const status = form.querySelector('.form-status');
      const submitBtn = form.querySelector('button[type="submit"]');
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

      if (FORM_ENDPOINT) {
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

      // Fallback when FORM_ENDPOINT is not configured yet: open pre-filled WhatsApp (if phone set) or mailto
      const summary = `שלום דניאל וניר,\nשם: ${name}\nטלפון/מייל: ${contact}\nנושא: ${topic}\nהודעה: ${message || 'אשמח לפרטים נוספים'}`;
      track('Contact', { content_name: topic || 'site_form_fallback' });
      if (WHATSAPP_DIRECT_PHONE !== '972500000000') {
        window.open(`https://wa.me/${WHATSAPP_DIRECT_PHONE}?text=${encodeURIComponent(summary)}`, '_blank', 'noopener');
        if (status) status.textContent = 'פתחנו לכם הודעת וואטסאפ מוכנה עם הפרטים!';
      } else {
        window.location.href = `mailto:${FALLBACK_EMAILS}?subject=${encodeURIComponent(`פנייה מאתר AI קל — ${topic}`)}&body=${encodeURIComponent(summary)}`;
        if (status) status.textContent = 'פתחנו לכם טיוטת מייל מוכנה עם הפרטים!';
      }
      if (submitBtn) submitBtn.disabled = false;
    });
  });
})();
