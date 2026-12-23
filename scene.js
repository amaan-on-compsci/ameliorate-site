// The lake's small movements: fireflies, glints on the water, and a light that
// crosses to the far cabin when someone in the preview is checked in. All of it
// is drawn from random numbers on this page. Nothing here reads or stores anything.
(() => {
  const root = document.documentElement;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
  const rand = (a, b) => a + Math.random() * (b - a);

  // One soft dot, drawn once and stamped everywhere.
  const dot = document.createElement('canvas');
  dot.width = dot.height = 64;
  const d = dot.getContext('2d');
  if (!d) return;
  const g = d.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff1c4');
  g.addColorStop(0.12, '#ffe08c');
  g.addColorStop(0.3, '#ffbe5299');
  g.addColorStop(1, '#ffbe5200');
  d.fillStyle = g;
  d.fillRect(0, 0, 64, 64);

  // The opening lake answers a check-in in the preview. The closing one, on the
  // evening half of the page, answers a name typed under "Who do you miss?".
  document.querySelectorAll('.lake[data-live]').forEach(live);

  function live(lake) {
    const canvas = lake.querySelector('.motes');
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    const night = lake.closest('.evening');
    const isDark = () => !!night || (root.dataset.scheme ? root.dataset.scheme === 'dark' : prefersDark.matches);
    const lamps = { home: lake.querySelector('.shore-l .lamp'), away: lake.querySelector('.island .lamp') };

    let W = 0, H = 0, ratio = 1, u = 1.5, horizon = 0, home, away, sunX = 0;
    let flies = [], glints = [], crossings = [], sparks = [];
    let px = 0, pxGoal = 0, running = false, visible = true, frame = 0, last = 0, half = false;
    // One firefly takes an interest in the pointer while it is over the water.
    let pointer = null;
    const friend = { x: 0, y: 0, tx: 0, ty: 0, glow: 0, out: false };

    function measure() {
      const ridge = lake.querySelector('.ridge');
      const box = canvas.getBoundingClientRect();
      if (!box.width) return;
      W = box.width;
      H = box.height;
      // Soft glows need no more than this, and a phone has less to draw.
      ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(W * ratio);
      canvas.height = Math.round(H * ratio);
      u = ridge.offsetWidth / 960;
      horizon = ridge.offsetTop + 96 * u - canvas.offsetTop;
      const spot = (el, fx, fy) => ({
        x: el.offsetLeft + el.offsetWidth * fx,
        y: el.offsetTop + el.offsetHeight * fy - canvas.offsetTop,
        shown: el.offsetWidth > 0,
      });
      home = spot(lake.querySelector('.shore-l'), 0.62, 0.68);
      away = spot(lake.querySelector('.island'), 0.5, 0.54);
      sunX = ridge.offsetLeft + 540 * u;

      // Fireflies keep to the water's edge and the meadow.
      // Where the meadow sits lower than the water, as on a phone, they stay over the water.
      const meadow = lake.querySelector('.meadow');
      const reach = meadow.offsetTop > ridge.offsetTop + 246 * u ? 132 * u : 215 * u;
      const count = Math.round(Math.min(34, Math.max(12, W / 44)));
      flies = Array.from({ length: count }, (_, i) => {
        const edge = i % 3 === 0 ? rand(0.3, 0.7) : Math.random() < 0.5 ? rand(0, 0.3) : rand(0.7, 1);
        return {
          x: edge * W,
          y: horizon + rand(18, Math.min(H - horizon - 34 * u, reach)),
          r: rand(1.6, 4.2) * Math.max(1, u * 0.8),
          a: rand(0, 6.3), b: rand(0, 6.3), c: rand(0, 6.3),
          wander: rand(14, 44), pace: rand(0.12, 0.34), blink: rand(0.5, 1.3),
        };
      });
      glints = Array.from({ length: Math.round(W / 60) }, newGlint);
    }

    function newGlint() {
      // Most glints fall under the sun or a lit window.
      const pick = Math.random();
      const near = pick < 0.4 ? sunX : pick < 0.6 && home ? home.x : pick < 0.8 && away ? away.x : rand(0, W);
      return {
        x: near + rand(-1, 1) * (pick < 0.8 ? 16 * u : 0),
        y: horizon + rand(5, 78) * u,
        w: rand(3, 11) * u,
        born: performance.now() + rand(0, 3200),
        life: rand(900, 2400),
      };
    }

    function stamp(x, y, r, alpha) {
      if (alpha <= 0.01) return;
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.drawImage(dot, x - r * 4, y - r * 4, r * 8, r * 8);
    }

    function draw(now) {
      const t = now / 1000;
      const dark = isDark();
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, W, H);

      ctx.fillStyle = '#fff3d0';
      for (let i = 0; i < glints.length; i++) {
        const s = glints[i];
        const age = (now - s.born) / s.life;
        if (age > 1) glints[i] = newGlint();
        if (age < 0 || age > 1) continue;
        ctx.globalAlpha = Math.sin(age * Math.PI) * (dark ? 0.5 : 0.62);
        ctx.fillRect(s.x - s.w / 2, s.y, s.w, Math.max(1, 0.55 * u));
      }

      const strength = dark ? 1 : 0.72;
      for (const f of flies) {
        const x = f.x + Math.sin(t * f.pace + f.a) * f.wander + Math.sin(t * f.pace * 2.3 + f.b) * 7;
        const y = f.y + Math.cos(t * f.pace * 0.8 + f.b) * f.wander * 0.45;
        const glow = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * f.blink + f.c), 2);
        stamp(x, y, f.r, glow * strength);
      }

      const near = pointer && now - pointer.at < 2600 && canvas.getBoundingClientRect();
      const x = near ? pointer.x - near.left : 0, y = near ? pointer.y - near.top : 0;
      const over = !!near && x > 0 && x < W && y > horizon + 10 * u && y < H;
      if (over) { friend.tx = x; friend.ty = y; }
      friend.glow += ((over ? 1 : 0) - friend.glow) * 0.045;
      if (friend.glow > 0.02) {
        // It turns up beside the pointer, then keeps a little above it.
        if (!friend.out) { friend.x = friend.tx + 46; friend.y = friend.ty + 30; friend.out = true; }
        friend.x += (friend.tx + Math.sin(t * 1.3) * 14 - friend.x) * 0.05;
        friend.y += (friend.ty - 20 + Math.cos(t * 1.7) * 9 - friend.y) * 0.05;
        stamp(friend.x, friend.y, 3.2 * Math.max(1, u * 0.8), friend.glow * (0.78 + 0.22 * Math.sin(t * 2.3)));
      } else friend.out = false;

      for (const c of crossings) {
        const p = Math.min(1, (now - c.start) / c.time);
        const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const from = { x: home.x + px * -17, y: home.y };
        const to = { x: away.x + px * -11, y: away.y };
        const lift = Math.min(70 * u, Math.abs(to.x - from.x) * 0.3);
        const at = (k) => ({
          x: from.x + (to.x - from.x) * k + Math.sin(k * 9 + c.seed) * 3 * u * Math.sin(k * Math.PI),
          y: from.y + (to.y - from.y) * k - Math.sin(k * Math.PI) * lift,
        });
        for (let i = 14; i >= 0; i--) {
          const k = e - i * 0.012;
          if (k < 0) continue;
          const q = at(k);
          const fade = (1 - i / 15) * Math.sin(Math.min(1, p * 6) * Math.PI / 2);
          stamp(q.x, q.y, (i ? 1.5 : 2.8) * u, fade * (i ? 0.5 : 1));
          // Its reflection keeps pace on the water.
          if (i % 3 === 0) {
            ctx.globalAlpha = fade * 0.34;
            ctx.fillRect(q.x - 5 * u, horizon + 6 * u + (horizon - q.y) * 0.22 + i, 10 * u, Math.max(1, 0.6 * u));
          }
        }
        if (p === 1 && !c.landed) {
          c.landed = true;
          c.arrive();
          for (let i = 0; i < 9; i++)
            sparks.push({ x: to.x, y: to.y, vx: rand(-26, 26), vy: rand(-46, -10), born: now, life: rand(900, 1700), r: rand(1, 2.2) * u });
        }
      }
      crossings = crossings.filter((c) => !c.landed);

      for (const s of sparks) {
        const age = (now - s.born) / s.life;
        if (age > 1) continue;
        const k = age * s.life / 1000;
        stamp(s.x + s.vx * k, s.y + s.vy * k + 12 * k * k, s.r, (1 - age) * 0.9);
      }
      sparks = sparks.filter((s) => now - s.born < s.life);
      ctx.globalAlpha = 1;
    }

    function tick(now) {
      frame = 0;
      if (!running) return;
      if (Math.abs(pxGoal - px) > 0.001) {
        px += (pxGoal - px) * Math.min(1, (now - last) / 260);
        lake.style.setProperty('--px', px.toFixed(3));
      }
      last = now;
      // Drifting fireflies need half the frames. A crossing light gets all of them.
      if (crossings.length || sparks.length || friend.glow > 0.02 || (pointer && now - pointer.at < 2600) || (half = !half)) draw(now);
      frame = requestAnimationFrame(tick);
    }

    function update() {
      const should = visible && !document.hidden && !still.matches;
      if (should && !running) {
        running = true;
        last = performance.now();
        frame = requestAnimationFrame(tick);
      } else if (!should) {
        running = false;
        pointer = null;
        friend.glow = 0;
        cancelAnimationFrame(frame);
        // At rest the fireflies hold still instead of vanishing.
        if (W) draw(0);
      }
    }

    function setLamps(count, total) {
      lamps.away.style.opacity = total ? (count / total).toFixed(2) : 0;
      lamps.home.style.opacity = count ? 0.5 : 0;
    }

    document.addEventListener('ameliorate:' + (lake.dataset.live || 'checkin'), (event) => {
      const { count, total, fresh } = event.detail;
      if (!fresh || !running || !home?.shown || !away?.shown) return setLamps(count, total);
      lamps.home.style.opacity = 0.5;
      crossings.push({ start: performance.now(), time: 2100 + Math.abs(away.x - home.x) * 1.1, seed: rand(0, 6), arrive: () => setLamps(count, total) });
    });

    // Tapping your own cabin sends a light over, just to see it go.
    lake.querySelector('.send-light')?.addEventListener('click', () => {
      if (!running || !away?.shown || crossings.length > 2) return;
      const lit = lamps.away.style.opacity;
      crossings.push({ start: performance.now(), time: 2100 + Math.abs(away.x - home.x) * 1.1, seed: rand(0, 6), arrive: () => {
        lamps.away.style.opacity = Math.max(0.45, +lit || 0);
        setTimeout(() => { lamps.away.style.opacity = lit; }, 1600);
      } });
    });

    // This also takes the first measurements, once the page has been laid out.
    new ResizeObserver(() => {
      measure();
      if (!running && W) draw(0);
    }).observe(lake);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }).observe(lake);
    document.addEventListener('visibilitychange', update);
    still.addEventListener('change', update);
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const slides = !lake.classList.contains('still');
      window.addEventListener('pointermove', (event) => {
        if (slides) pxGoal = (event.clientX / window.innerWidth - 0.5) * 2;
        if (running) pointer = { x: event.clientX, y: event.clientY, at: performance.now() };
      }, { passive: true });
    }
    update();
  }
})();
