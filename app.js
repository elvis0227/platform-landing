const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const $ = (sel, root = document) => root.querySelector(sel);

function prefersReducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function initYear() {
  const el = $("#year");
  if (el) el.textContent = String(new Date().getFullYear());
}

function initHeaderElevate() {
  const header = document.querySelector("[data-elevate]");
  if (!header) return;
  const set = () => header.setAttribute("data-elevated", String(window.scrollY > 8));
  set();
  window.addEventListener("scroll", set, { passive: true });
}

function initMobileMenu() {
  const btn = document.querySelector("[data-menu]");
  const panel = document.querySelector("[data-mobile]");
  if (!btn || !panel) return;

  const close = () => {
    btn.setAttribute("aria-expanded", "false");
    panel.setAttribute("data-open", "false");
  };
  const open = () => {
    btn.setAttribute("aria-expanded", "true");
    panel.setAttribute("data-open", "true");
  };

  close();

  btn.addEventListener("click", () => {
    const expanded = btn.getAttribute("aria-expanded") === "true";
    expanded ? close() : open();
  });

  $$(".mobile__link", panel).forEach((a) =>
    a.addEventListener("click", () => close()),
  );

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });
}

function initDialog() {
  const dlg = $("#demo");
  if (!dlg) return;

  const openers = $$("[data-open='demo']");
  const canShowModal = typeof dlg.showModal === "function";

  openers.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (canShowModal) dlg.showModal();
      else dlg.setAttribute("open", "true");
    });
  });

  dlg.addEventListener("click", (e) => {
    const r = dlg.getBoundingClientRect();
    const inDialog =
      e.clientX >= r.left &&
      e.clientX <= r.right &&
      e.clientY >= r.top &&
      e.clientY <= r.bottom;
    if (!inDialog) dlg.close?.();
  });
}

function initReveal() {
  const items = $$("[data-reveal]");
  if (!items.length) return;
  if (prefersReducedMotion()) {
    items.forEach((el) => el.classList.add("is-in"));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((ent) => {
        if (!ent.isIntersecting) return;
        ent.target.classList.add("is-in");
        io.unobserve(ent.target);
      });
    },
    { threshold: 0.14, rootMargin: "20px 0px -10% 0px" },
  );

  items.forEach((el) => io.observe(el));
}

function initStagger() {
  const groups = $$("[data-stagger]");
  groups.forEach((group) => {
    const kids = $$("[data-reveal]", group);
    kids.forEach((el, i) => {
      el.style.transitionDelay = `${Math.min(i * 70, 420)}ms`;
    });
  });
}

function initCounters() {
  const els = $$("[data-count]");
  if (!els.length) return;

  const format = (v) => {
    const isInt = Math.abs(v - Math.round(v)) < 1e-6;
    return isInt ? String(Math.round(v)) : v.toFixed(2);
  };

  const run = (el) => {
    const target = Number(el.getAttribute("data-count"));
    const isDecimal = String(target).includes(".");
    const duration = 950;
    const start = performance.now();
    const from = 0;

    const tick = (now) => {
      const t = clamp((now - start) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const v = lerp(from, target, eased);
      el.textContent = isDecimal ? format(v) : String(Math.round(v));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const seen = new WeakSet();
  const io = new IntersectionObserver(
    (entries) => {
      for (const ent of entries) {
        if (!ent.isIntersecting) continue;
        const el = ent.target;
        if (seen.has(el)) continue;
        seen.add(el);
        run(el);
      }
    },
    { threshold: 0.45 },
  );

  els.forEach((el) => io.observe(el));
}

function initParallax() {
  const items = $$("[data-parallax]");
  if (!items.length || prefersReducedMotion()) return;

  const onScroll = () => {
    const y = window.scrollY || 0;
    items.forEach((el) => {
      const r = el.getBoundingClientRect();
      const mid = r.top + r.height / 2;
      const dist = (mid - window.innerHeight / 2) / window.innerHeight;
      const move = clamp(dist, -0.9, 0.9) * -12;
      el.style.transform = `translate3d(0, ${move}px, 0)`;
    });
  };

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

function initTilt() {
  const el = document.querySelector("[data-tilt]");
  if (!el || prefersReducedMotion()) return;

  let mx = 0;
  let my = 0;
  let tx = 0;
  let ty = 0;
  let raf = 0;

  const loop = () => {
    tx = lerp(tx, mx, 0.08);
    ty = lerp(ty, my, 0.08);
    const rx = ty * -7;
    const ry = tx * 8;
    el.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg) translateZ(0)`;
    raf = requestAnimationFrame(loop);
  };

  const onMove = (e) => {
    const r = el.getBoundingClientRect();
    const x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    const y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    mx = clamp(x, -1, 1);
    my = clamp(y, -1, 1);
  };

  const onLeave = () => {
    mx = 0;
    my = 0;
  };

  el.addEventListener("pointermove", onMove, { passive: true });
  el.addEventListener("pointerleave", onLeave, { passive: true });
  raf = requestAnimationFrame(loop);

  window.addEventListener("blur", () => cancelAnimationFrame(raf), { once: true });
}

function initParticles() {
  const canvas = document.getElementById("particles");
  if (!(canvas instanceof HTMLCanvasElement)) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reduced = prefersReducedMotion();
  const DPR = () => Math.min(2, window.devicePixelRatio || 1);

  let w = 0;
  let h = 0;
  let dpr = 1;

  const particles = [];
  const maxParticles = reduced ? 0 : 90;

  const resize = () => {
    dpr = DPR();
    w = Math.floor(canvas.clientWidth * dpr);
    h = Math.floor(canvas.clientHeight * dpr);
    canvas.width = w;
    canvas.height = h;
  };

  const rand = (a, b) => a + Math.random() * (b - a);

  const spawn = () => {
    particles.length = 0;
    for (let i = 0; i < maxParticles; i++) {
      particles.push({
        x: rand(0, w),
        y: rand(0, h),
        r: rand(1.0, 2.3) * dpr,
        vx: rand(-0.25, 0.25) * dpr,
        vy: rand(-0.20, 0.20) * dpr,
        a: rand(0.16, 0.52),
        hue: rand(190, 310),
      });
    }
  };

  let mouse = { x: w * 0.5, y: h * 0.35, active: false };
  window.addEventListener(
    "pointermove",
    (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) * dpr;
      mouse.y = (e.clientY - r.top) * dpr;
      mouse.active = true;
    },
    { passive: true },
  );
  window.addEventListener("pointerleave", () => (mouse.active = false), {
    passive: true,
  });

  const step = () => {
    ctx.clearRect(0, 0, w, h);

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < -40) p.x = w + 40;
      if (p.x > w + 40) p.x = -40;
      if (p.y < -40) p.y = h + 40;
      if (p.y > h + 40) p.y = -40;

      let glow = 0;
      if (mouse.active) {
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const dist = Math.hypot(dx, dy);
        glow = clamp(1 - dist / (260 * dpr), 0, 1);
      }

      ctx.beginPath();
      ctx.fillStyle = `hsla(${p.hue}, 100%, 70%, ${p.a + glow * 0.25})`;
      ctx.arc(p.x, p.y, p.r + glow * 1.2 * dpr, 0, Math.PI * 2);
      ctx.fill();
    }

    // connections
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i];
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 150 * dpr) continue;
        const alpha = (1 - dist / (150 * dpr)) * 0.12;
        ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
        ctx.lineWidth = 1 * dpr;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    requestAnimationFrame(step);
  };

  resize();
  spawn();
  step();

  window.addEventListener("resize", () => {
    resize();
    spawn();
  });
}

initYear();
initHeaderElevate();
initMobileMenu();
initDialog();
initStagger();
initReveal();
initCounters();
initParallax();
initTilt();
initParticles();

