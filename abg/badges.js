// Team badges: each hangs on a cord and swings like a pendulum. Drag to swing, tap to flip.
// When a badge comes to rest, its piece of the logo above lights up; all three complete the logo.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MAX = 1.1;
  const whole = document.querySelector('.whole');
  const pieces = { a: whole.querySelector('.pa'), b: whole.querySelector('.pb'), g: whole.querySelector('.pg') };
  const badges = [...document.querySelectorAll('.badge')].map((el, i) => ({
    el,
    piece: pieces[el.dataset.piece],
    body: el.querySelector('.b-body'),
    line: el.querySelector('.cord line'),
    th: 0, w: 0, drag: null, extra: [36, 0, 36][i % 3], rest: 0,
  }));
  const cordLen = (b) => (innerWidth <= 720 ? 120 : 140) + b.extra;
  let started = reduce;
  let wasDone = false;

  const draw = (b) => {
    const L = cordLen(b);
    const cx = b.el.clientWidth / 2;
    const x = Math.sin(b.th) * L;
    const y = Math.cos(b.th) * L;
    b.body.style.transformOrigin = '50% 0';
    b.body.style.transform = `translate(${x}px, ${y}px) rotate(${-b.th}rad)`;
    b.line.setAttribute('x1', cx); b.line.setAttribute('y1', 0);
    b.line.setAttribute('x2', cx + x); b.line.setAttribute('y2', y);
  };

  let last = performance.now();
  const tick = (now) => {
    const dt = Math.min(0.032, (now - last) / 1000);
    last = now;
    let all = true;
    for (const b of badges) {
      const k = 9.8 / (cordLen(b) / 100) * 1.4;
      if (!b.drag && !reduce) {
        b.w += (-k * Math.sin(b.th) - 0.9 * b.w) * dt;
        b.th += b.w * dt;
        if (Math.abs(b.th) > MAX) { b.th = Math.sign(b.th) * MAX; b.w *= -0.35; }
      }
      draw(b);
      const still = !b.drag && Math.abs(b.th) < 0.035 && Math.abs(b.w) < 0.08;
      b.rest = still ? b.rest + dt : 0;
      const lit = started && b.rest > 0.25;
      b.piece.classList.toggle('lit', lit);
      all = all && lit;
    }
    if (all && !wasDone) { whole.classList.remove('done'); void whole.offsetWidth; whole.classList.add('done'); }
    wasDone = all;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  for (const b of badges) {
    b.body.addEventListener('pointerdown', (e) => {
      if (e.target.closest('a')) return;
      b.body.setPointerCapture(e.pointerId);
      const r = b.el.getBoundingClientRect();
      b.drag = { ax: r.left + r.width / 2, ay: r.top, x0: e.clientX, y0: e.clientY, prev: b.th, pt: performance.now(), moved: false };
    });
    b.body.addEventListener('pointermove', (e) => {
      const d = b.drag;
      if (!d) return;
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 6) d.moved = true;
      if (!d.moved || reduce) return;
      started = true;
      const th = Math.max(-MAX, Math.min(MAX, Math.atan2(e.clientX - d.ax, Math.max(20, e.clientY - d.ay))));
      const now = performance.now();
      b.w = (th - d.prev) / Math.max(0.008, (now - d.pt) / 1000);
      d.prev = th; d.pt = now;
      b.th = th;
    });
    const end = () => {
      const d = b.drag;
      if (!d) return;
      b.drag = null;
      b.w = Math.max(-4, Math.min(4, b.w));
      if (!d.moved) b.body.classList.toggle('flipped');
    };
    b.body.addEventListener('pointerup', end);
    b.body.addEventListener('pointercancel', () => { b.drag = null; });
    b.body.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.body.classList.toggle('flipped'); }
    });
  }

  // A push when the team comes into view, so the badges look freshly hung.
  new IntersectionObserver((entries, obs) => {
    if (!entries[0].isIntersecting || reduce) return;
    obs.disconnect();
    started = true;
    badges.forEach((b, i) => { b.w = [1.1, -0.8, 0.95][i % 3]; });
  }, { threshold: 0.35 }).observe(document.querySelector('.rig'));
})();
