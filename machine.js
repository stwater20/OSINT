// Positions, contact impulses and rotation in the glass chamber use SVG units.
(() => {
  const $ = (s) => document.querySelector(s);
  const inks = [
    "#ff654d",
    "#ffcf53",
    "#65b4ef",
    "#ac8ae4",
    "#70ce9b",
    "#ff91ac",
  ];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  function capsule(parent, i, r) {
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.innerHTML = `<g transform="scale(${r / 32})" stroke="#342733" stroke-width="4" stroke-linejoin="round">
  <circle r="30" fill="#fff7df"/>
  <path d="M-30 0a30 30 0 0 1 60 0q-30 12-60 0Z" fill="${inks[i % inks.length]}" stroke-width="3.5"/>
  <path d="M-25 9q25 17 50 0A27 27 0 0 1-25 9" fill="#c1a48d" opacity=".27" stroke="none"/>
  <path d="M-17 -12Q-13 -20 -3 -21" stroke-linecap="round" stroke="#fff" stroke-width="5" opacity=".87"/></g>`;
    parent.append(g);
    return g;
  }
  function place(g, x, y, a) {
    g.setAttribute("transform", `translate(${x} ${y}) rotate(${a})`);
  }
  const balls = Array.from({ length: 15 }, (_, i) => {
    const r = 29 + ((i * 13) % 4);
    const row = Math.floor(i / 5);
    return {
      x: 109 + (i % 5) * 65 + (row === 1 ? 13 : 0),
      y: 265 - row * 56,
      vx: 0,
      vy: 0,
      r,
      angle: (i * 137) % 360,
      g: capsule($("#balls"), (i * 5 + row * 3) % 6, r),
    };
  });
  function simulate(dt) {
    for (const b of balls) {
      b.vy += 1550 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.angle += b.vx * dt * 1.4;
      b.vx *= 0.994;
    }
    for (let k = 0; k < 5; k++) {
      balls.forEach((a, i) => {
        for (let j = 0; j < i; j++) {
          const b = balls[j],
            dx = b.x - a.x,
            dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.01,
            depth = (a.r + b.r - dist) / 2;
          if (depth <= 0) continue;
          const nx = dx / dist,
            ny = dy / dist;
          a.x -= nx * depth;
          a.y -= ny * depth;
          b.x += nx * depth;
          b.y += ny * depth;
          const impulse = Math.max(
            0,
            ((a.vx - b.vx) * nx + (a.vy - b.vy) * ny) * 0.81,
          );
          a.vx -= nx * impulse;
          a.vy -= ny * impulse;
          b.vx += nx * impulse;
          b.vy += ny * impulse;
        }
        const side = 77 + a.r;
        if (a.x < side || a.x > 480 - side) {
          a.x = Math.max(side, Math.min(a.x, 480 - side));
          a.vx *= -0.62;
        }
        if (a.y > 304 - a.r) {
          a.y = 304 - a.r;
          a.vy = -Math.abs(a.vy) * 0.5;
          a.vx *= 0.94;
        }
        if (a.y < 87 + a.r) {
          a.y = 87 + a.r;
          a.vy = Math.abs(a.vy) * 0.6;
        }
      });
    }
  }
  function paint() {
    balls.forEach((b) => place(b.g, b.x, b.y, b.angle));
  }
  for (let i = 0; i < 80; i++) simulate(1 / 120);
  paint();
  const prize = $("#prize");
  window.rollCapsule = (done) => {
    const chosen = balls[Math.floor(Math.random() * balls.length)];
    const color = chosen.g.querySelector("path").getAttribute("fill");
    if (reduce.matches) {
      done(color);
      return;
    }
    const start = performance.now();
    balls.forEach((b) => {
      b.vx = Math.random() * 810 - 405;
      b.vy = -220 - Math.random() * 625;
    });
    prize.replaceChildren(chosen.g.cloneNode(true));
    const token = prize.firstChild;
    let last = 0;
    function tick(time) {
      const elapsed = time - start,
        t = Math.min(1, elapsed / 1150);
      const ms = Math.min(60, elapsed - last);
      last = elapsed;
      const steps = Math.ceil(ms / 8);
      for (let k = 0; k < steps; k++) simulate(ms / steps / 1000);
      paint();
      $("#dial").setAttribute(
        "transform",
        "rotate(" + 360 * (1 - (1 - Math.min(t * 1.65, 1)) ** 3) + ")",
      );
      const u = Math.max(0, (t - 0.47) / 0.53);
      const y =
        423 +
        67 * Math.min(1, u * 1.5) ** 2 -
        34 * Math.max(0, Math.sin(Math.PI * (u - 0.667) * 3));
      token.setAttribute(
        "transform",
        `translate(${315 - u * 50} ${y}) rotate(${u * 205}) scale(${Math.min(1, u * 6)})`,
      );
      if (t < 1) requestAnimationFrame(tick);
      else {
        prize.replaceChildren();
        done(color);
      }
    }
    requestAnimationFrame(tick);
  };
})();
