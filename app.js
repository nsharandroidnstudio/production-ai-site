// AI קל site: mobile menu and copy buttons.
(function () {
  const menu = document.querySelector('.menu-btn');
  const nav = document.querySelector('.nav');
  if (menu && nav) {
    menu.addEventListener('click', () => { const open = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', String(open)); });
    nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); }));
  }

  document.querySelectorAll('.copy').forEach((btn) => btn.addEventListener('click', () => {
    const text = btn.dataset.copy;
    const done = () => { btn.textContent = 'הועתק'; setTimeout(() => (btn.textContent = 'העתקה'), 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done).catch(() => select(btn)); else select(btn);
  }));
  function select(btn) {
    const code = btn.parentElement.querySelector('code');
    const r = document.createRange(); r.selectNodeContents(code);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  }
})();
