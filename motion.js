// AI קל site v3: living motion engine.
// 1) Interactive Hero luminous particle & neural-filament canvas (pauses offscreen)
// 2) Living AI Problem-to-Solution interactive stage with morphing themes & auto-cycle
// 3) 3D perspective tilt + specular sheen on Reels gallery & Hero phone
// 4) Cursor radial spotlight glow on cards + scroll-linked parallax on Studio Cover
// 5) Scroll progress bar, staggered reveals, proof count-up & gentle magnetic CTAs
// Respects prefers-reduced-motion cleanly.
(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const root = document.documentElement;
  const header = document.querySelector('.top');

  // 1. Scroll progress bar + header shadow + Studio cover parallax
  const bar = document.createElement('div');
  bar.className = 'scroll-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);

  const studioImgs = document.querySelectorAll('.studio-media img');
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const max = root.scrollHeight - root.clientHeight;
      bar.style.transform = `scaleX(${max > 0 ? root.scrollTop / max : 0})`;
      if (header) header.classList.toggle('scrolled', root.scrollTop > 8);
      if (!reduce && studioImgs.length) {
        const vh = window.innerHeight || 800;
        studioImgs.forEach((img) => {
          const rect = img.parentElement.getBoundingClientRect();
          if (rect.bottom > 0 && rect.top < vh) {
            const norm = (rect.top + rect.height * 0.5) / vh - 0.5;
            img.style.setProperty('--py', `${(norm * -26).toFixed(1)}px`);
          }
        });
      }
      ticking = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 2. Living AI Demo Lab (works even with reduced motion — instant switch, no auto-cycle if reduced)
  const labSection = document.querySelector('#lab');
  if (labSection) {
    const shell = labSection.querySelector('.lab-shell');
    const tabs = Array.from(labSection.querySelectorAll('.lab-tab'));
    const panels = Array.from(labSection.querySelectorAll('.lab-panel'));
    let activeIdx = 0;
    let timer = null;
    let paused = false;

    const showScene = (idx, userTriggered) => {
      activeIdx = (idx + tabs.length) % tabs.length;
      const theme = tabs[activeIdx].dataset.theme || 'emerald';
      labSection.setAttribute('data-theme', theme);
      tabs.forEach((t, i) => {
        const on = i === activeIdx;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', String(on));
        // Restart progress bar animation cleanly
        const b = t.querySelector('.lab-tab-bar');
        if (b) { b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; }
      });
      panels.forEach((p, i) => {
        const on = i === activeIdx;
        p.hidden = !on;
        p.classList.toggle('active', on);
      });
      const live = panels[activeIdx];
      if (live && !reduce) {
        live.querySelectorAll('[data-count]').forEach((el) => {
          const to = Number(el.dataset.count); const pre = el.dataset.prefix || '';
          const keep = el.querySelector('small'); const t0 = performance.now() + 1100; const dur = 1100;
          const fmt = (v) => pre + Math.round(v).toLocaleString('en-US');
          const tick = (now) => {
            const k = Math.min(1, Math.max(0, (now - t0) / dur)); const e = 1 - Math.pow(1 - k, 3);
            el.firstChild.nodeValue = fmt(to * e);
            if (k < 1) requestAnimationFrame(tick);
          };
          if (el.firstChild && el.firstChild.nodeType === 3) { el.firstChild.nodeValue = fmt(0); requestAnimationFrame(tick); }
        });
      }
      if (userTriggered && window.umami && typeof window.umami.track === 'function') {
        window.umami.track('LabTab', { theme });
      }
    };

    const schedule = () => {
      clearTimeout(timer);
      if (reduce || paused) return;
      timer = setTimeout(() => { showScene(activeIdx + 1, false); schedule(); }, 9000);
    };

    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => {
        showScene(i, true);
        schedule();
      });
    });

    if (shell && !reduce) {
      shell.addEventListener('mouseenter', () => { paused = true; shell.classList.add('paused'); clearTimeout(timer); });
      shell.addEventListener('mouseleave', () => { paused = false; shell.classList.remove('paused'); schedule(); });
      schedule();
    }
  }

  if (reduce || !('IntersectionObserver' in window)) return;
  root.classList.add('motion');

  // 3. Interactive Luminous Particle & Neural Field Canvas in Hero
  const canvas = document.querySelector('.hero-canvas');
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    const hero = canvas.parentElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const palette = [
      [0, 113, 227],   // Apple blue
      [124, 58, 237],  // Electric violet
      [34, 197, 94],   // Emerald green
      [56, 189, 248],  // Cyan glow
    ];
    let w = 0, h = 0, visible = true, rafId = 0;
    const pointer = { x: -9999, y: -9999, active: false };
    const count = window.innerWidth < 700 ? 22 : 42;
    const nodes = [];

    const resize = () => {
      const rect = hero.getBoundingClientRect();
      w = Math.max(rect.width, 320);
      h = Math.max(rect.height, 420);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    addEventListener('resize', resize, { passive: true });

    for (let i = 0; i < count; i++) {
      const c = palette[i % palette.length];
      nodes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        r: 2.2 + Math.random() * 3.4,
        glow: 18 + Math.random() * 28,
        c,
        phase: Math.random() * Math.PI * 2,
      });
    }

    if (finePointer) {
      hero.addEventListener('pointermove', (e) => {
        const rect = hero.getBoundingClientRect();
        pointer.x = e.clientX - rect.left;
        pointer.y = e.clientY - rect.top;
        pointer.active = true;
      }, { passive: true });
      hero.addEventListener('pointerleave', () => { pointer.active = false; });
    }

    const darkMql = window.matchMedia('(prefers-color-scheme: dark)');
    const draw = (t) => {
      if (!visible) { rafId = 0; return; }
      ctx.clearRect(0, 0, w, h);
      const isDark = darkMql.matches;
      const linkDist = window.innerWidth < 700 ? 110 : 145;

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < -30) n.x = w + 30; else if (n.x > w + 30) n.x = -30;
        if (n.y < -30) n.y = h + 30; else if (n.y > h + 30) n.y = -30;

        if (pointer.active) {
          const dx = pointer.x - n.x;
          const dy = pointer.y - n.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 180 && dist > 1) {
            const force = (1 - dist / 180) * 0.035;
            n.vx += (dx / dist) * force;
            n.vy += (dy / dist) * force;
          }
        }
        // Gentle velocity damping
        n.vx *= 0.992;
        n.vy *= 0.992;
        if (Math.hypot(n.vx, n.vy) < 0.14) {
          n.vx += (Math.random() - 0.5) * 0.04;
          n.vy += (Math.random() - 0.5) * 0.04;
        }
      }

      // Connect nearby luminous filaments
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < linkDist) {
            const alpha = (1 - d / linkDist) * (isDark ? 0.24 : 0.16);
            ctx.strokeStyle = `rgba(${a.c[0]}, ${a.c[1]}, ${a.c[2]}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        if (pointer.active) {
          const dp = Math.hypot(a.x - pointer.x, a.y - pointer.y);
          if (dp < 175) {
            const alpha = (1 - dp / 175) * (isDark ? 0.36 : 0.24);
            ctx.strokeStyle = `rgba(${a.c[0]}, ${a.c[1]}, ${a.c[2]}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }

      // Draw soft glowing light orbs
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const pulse = 0.8 + 0.2 * Math.sin(t * 0.0018 + n.phase);
        const rad = n.glow * pulse;
        const grad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, rad);
        const coreA = isDark ? 0.42 : 0.25;
        grad.addColorStop(0, `rgba(${n.c[0]}, ${n.c[1]}, ${n.c[2]}, ${coreA})`);
        grad.addColorStop(1, `rgba(${n.c[0]}, ${n.c[1]}, ${n.c[2]}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(n.x, n.y, rad, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(${n.c[0]}, ${n.c[1]}, ${n.c[2]}, ${isDark ? 0.78 : 0.55})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
      rafId = requestAnimationFrame(draw);
    };

    const visIO = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible && !rafId) rafId = requestAnimationFrame(draw);
    }, { threshold: 0.01 });
    visIO.observe(hero);
    rafId = requestAnimationFrame(draw);
  }

  // 4. Staggered scroll reveals
  const targets = document.querySelectorAll(
    'main > section:not(.hero) .sec-head, .lab-shell, .studio-frame, .reel, .reels-note, .community-box, .person, .offer > div, .orgs-more, .contact, .card, .track-card'
  );
  const siblingIndex = new Map();
  targets.forEach((el) => {
    const parent = el.parentElement;
    const i = siblingIndex.get(parent) || 0;
    siblingIndex.set(parent, i + 1);
    el.style.setProperty('--d', `${Math.min(i, 6) * 80}ms`);
    el.classList.add('reveal');
  });
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }),
    { rootMargin: '0px 0px -6% 0px', threshold: 0.1 }
  );
  targets.forEach((el) => io.observe(el));

  // 5. Proof numbers count-up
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
    const dur = 1350;
    const step = (now) => {
      const p = Math.min((now - t0) / dur, 1);
      const v = Math.round(target * (1 - Math.pow(1 - p, 3)));
      el.textContent = (useComma ? v.toLocaleString('en-US') : String(v)) + m[2];
      if (p < 1) requestAnimationFrame(step); else el.textContent = final;
    };
    requestAnimationFrame(step);
  }), { threshold: 0.6 });
  nums.forEach((n) => countIO.observe(n));

  // 6. Desktop-only interactive pointer physics: Hero phone 3D tilt, Reels 3D gallery, Card spotlight, Magnetic CTAs
  if (finePointer) {
    const art = document.querySelector('.hero-art');
    const phone = art && art.querySelector('.phone');
    if (phone) {
      art.addEventListener('pointermove', (e) => {
        const r = art.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        phone.style.setProperty('--ry', `${(x * 16).toFixed(2)}deg`);
        phone.style.setProperty('--rx', `${(-y * 12).toFixed(2)}deg`);
      });
      art.addEventListener('pointerleave', () => {
        phone.style.setProperty('--ry', '0deg');
        phone.style.setProperty('--rx', '0deg');
      });
    }

    // 3D perspective tilt + specular light sheen on each Reel card
    document.querySelectorAll('.reel').forEach((reel) => {
      const thumb = reel.querySelector('.reel-thumb');
      if (!thumb) return;
      reel.addEventListener('pointermove', (e) => {
        const r = thumb.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        thumb.style.setProperty('--ry', `${((px - 0.5) * 14).toFixed(2)}deg`);
        thumb.style.setProperty('--rx', `${((0.5 - py) * 10).toFixed(2)}deg`);
        thumb.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        thumb.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      });
      reel.addEventListener('pointerleave', () => {
        thumb.style.setProperty('--ry', '0deg');
        thumb.style.setProperty('--rx', '0deg');
      });
    });

    // Cursor radial spotlight glow on cards
    document.querySelectorAll('.spotlight').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(0)}px`);
        card.style.setProperty('--my', `${(e.clientY - r.top).toFixed(0)}px`);
      }, { passive: true });
    });

    // Subtle magnetic pull on primary buttons
    document.querySelectorAll('.hero-actions .btn, .community-cta .btn, .lab-info .btn').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const dx = ((e.clientX - r.left) / r.width - 0.5) * 8;
        const dy = ((e.clientY - r.top) / r.height - 0.5) * 6;
        btn.style.transform = `translate(${dx.toFixed(1)}px, ${(dy - 1).toFixed(1)}px)`;
      });
      btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
    });
  }
})();
