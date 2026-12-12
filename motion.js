// AI קל site: motion layer. Scroll reveals, hero phone tilt, number count-up, scroll progress.
// Everything here is optional polish: without it (or with reduced motion) the page is fully usable.
(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const header = document.querySelector('.top');

  // Scroll progress bar + header shadow (cheap: one rAF per scroll burst)
  const bar = document.createElement('div');
  bar.className = 'scroll-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const max = root.scrollHeight - root.clientHeight;
      bar.style.transform = `scaleX(${max > 0 ? root.scrollTop / max : 0})`;
      if (header) header.classList.toggle('scrolled', root.scrollTop > 8);
      ticking = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (reduce || !('IntersectionObserver' in window)) return;
  root.classList.add('motion');

  // Scroll reveal, staggered among siblings
  const targets = document.querySelectorAll(
    'main > section:not(.hero) .sec-head, .reel, .reels-note, .community-box, .person, .offer > div, .orgs-more, .contact, .card, .track-card, .follow-actions'
  );
  const siblingIndex = new Map();
  targets.forEach((el) => {
    const parent = el.parentElement;
    const i = siblingIndex.get(parent) || 0;
    siblingIndex.set(parent, i + 1);
    el.style.setProperty('--d', `${Math.min(i, 6) * 90}ms`);
    el.classList.add('reveal');
  });
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }),
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
  );
  targets.forEach((el) => io.observe(el));

  // Count-up for proof numbers ("22,000+", "600+", "100%")
  const nums = document.querySelectorAll('.proof-strip b');
  const countIO = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    countIO.unobserve(e.target);
    const el = e.target;
    const final = el.textContent;
    const m = final.match(/^([\d,]+)(.*)$/);
    if (!m) return;
    const target = parseInt(m[1].replace(/,/g, ''), 10);
    const useComma = m[1].includes(',');
    const t0 = performance.now();
    const dur = 1400;
    const step = (now) => {
      const p = Math.min((now - t0) / dur, 1);
      const v = Math.round(target * (1 - Math.pow(1 - p, 3)));
      el.textContent = (useComma ? v.toLocaleString('en-US') : String(v)) + m[2];
      if (p < 1) requestAnimationFrame(step); else el.textContent = final;
    };
    requestAnimationFrame(step);
  }), { threshold: 0.6 });
  nums.forEach((n) => countIO.observe(n));

  // Hero phone: gentle 3D tilt that follows the pointer (desktop only)
  const art = document.querySelector('.hero-art');
  const phone = art && art.querySelector('.phone');
  if (phone && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    art.addEventListener('pointermove', (e) => {
      const r = art.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      phone.style.setProperty('--ry', `${x * 14}deg`);
      phone.style.setProperty('--rx', `${-y * 10}deg`);
    });
    art.addEventListener('pointerleave', () => {
      phone.style.setProperty('--ry', '0deg');
      phone.style.setProperty('--rx', '0deg');
    });
  }
})();
