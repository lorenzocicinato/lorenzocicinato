(() => {
  const CONFIG = {
    baseSpeed: 160,
    hoverSpeed: 20,
    smoothing: 0.4,
    wheelGain: 1.5,
    touchGain: 3,
    boostDecay: 0.7,
    maxBoost: 1500,
    backScale: 0.4,
    backScaleCurve: 0.85,
    backVeil: 0.65,
    edgeLead: 0,
    edgeVeil: 0.6,
    backBlur: 6,
    introSpin: 3500,
    introSpinDecay: 0.6,
  };

  const reel = document.querySelector(".reel");
  const track = reel && reel.querySelector(".reel__track");
  if (!track) return;

  const originals = [...track.querySelectorAll(".reel__item")];
  if (!originals.length) return;
  const items = [...originals];

  originals.forEach((el) => {
    const veil = document.createElement("span");
    veil.className = "reel__veil";
    el.appendChild(veil);
  });

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, max) => Math.max(-max, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const cssNumber = (el, name, fallback) => {
    const n = parseFloat(getComputedStyle(el).getPropertyValue(name));
    return Number.isFinite(n) ? n : fallback;
  };

  const isVisible = () => getComputedStyle(reel).visibility !== "hidden";
  const isInteractive = () => root.dataset.view === "home";

  const t0 = performance.now();
  const intro = root.classList.contains("intro") && !reduceMotion.matches;
  const introDelay = cssNumber(root, "--intro-reel-delay", 2.4);
  const introDuration = cssNumber(root, "--intro-reel-duration", 2);

  function introScale(now) {
    if (!intro) return 1;
    const p = ((now - t0) / 1000 - introDelay) / introDuration;
    const q = Math.max(0, Math.min(1, p));
    return 1 - Math.pow(1 - q, 3);
  }

  function introSpinNow(now) {
    if (!intro) return 0;
    const t = (now - t0) / 1000 - introDelay;
    return CONFIG.introSpin * Math.exp(-Math.max(0, t) / CONFIG.introSpinDecay);
  }

  let trackH = 0, trackW = 0, itemW = 0, itemH = 0, radius = 0;

  function measure() {
    trackW = track.clientWidth;
    trackH = track.clientHeight;
    itemW = originals[0].offsetWidth;
    itemH = originals[0].offsetHeight;
    if (!trackH || !itemH) return false;

    radius = (trackH / 2) * cssNumber(root, "--reel-radius", 1.15);
    const gap = cssNumber(root, "--reel-gap", 0.3);

    let want = originals.length;
    if (want % 2 === 0) want += 1;

    while (items.length > want) track.removeChild(items.pop());
    for (let i = 0; items.length < want; i++) {
      const copy = originals[i % originals.length].cloneNode(true);
      track.appendChild(copy);
      items.push(copy);
    }

    if (cssNumber(root, "--reel-fit", 0) && items.length > 4) {
      const step = (Math.PI * 2) / items.length;
      radius = Math.max(radius, (itemH * (1 + gap)) / Math.sin(step));
    }
    return true;
  }

  let pos = 0;

  function render(now) {
    const tr = track.getBoundingClientRect();
    const trackLeft = tr.left, trackTop = tr.top;
    const k = introScale(now);
    const R = radius * k;
    const angle = radius ? pos / radius : 0;
    const step = (Math.PI * 2) / items.length;
    const cx = (trackW - itemW) / 2, cy = trackH / 2;

    for (let i = 0; i < items.length; i++) {
      const a = i * step + angle;
      const near = (Math.cos(a) + 1) / 2;
      const scale = lerp(1, CONFIG.backScale, Math.pow(1 - near, CONFIG.backScaleCurve)) * k;
      const y = cy - R * Math.sin(a) - itemH / 2;
      const el = items[i];

      el.style.transform = `translate3d(${cx}px, ${y}px, 0) scale(${scale})`;
      el.style.opacity = 1;
      const vy = trackTop + cy - R * Math.sin(a);
      const ih = itemH * scale;
      const dist = Math.abs(vy - window.innerHeight / 2);
      const outStart = window.innerHeight / 2 - ih / 2 - CONFIG.edgeLead * ih;
      const t = Math.max(0, Math.min(1, (dist - outStart) / (ih * (1 + CONFIG.edgeLead))));
      const edge = t * CONFIG.edgeVeil;
      const depth = (1 - near) * CONFIG.backVeil;
      el.style.setProperty("--veil", (1 - (1 - depth) * (1 - edge)).toFixed(3));
      el.style.filter = CONFIG.backBlur ? `blur(${((1 - near) * CONFIG.backBlur).toFixed(2)}px)` : "";
      el.style.zIndex = Math.round(near * 100);

      el._g = { x: trackLeft + trackW / 2, y: trackTop + cy - R * Math.sin(a),
                hw: (itemW * scale) / 2, hh: (itemH * scale) / 2, z: Math.round(near * 100) };
    }
    updateHover();
  }

  let pointer = null;
  let hoverItem = null;

  function updateHover() {
    let top = null;
    if (pointer && isInteractive()) {
      for (const el of items) {
        const g = el._g;
        if (!g || g.z < 50) continue;
        if (Math.abs(pointer.x - g.x) <= g.hw && Math.abs(pointer.y - g.y) <= g.hh && (!top || g.z > top._g.z)) top = el;
      }
    }
    const target = top && top.hasAttribute("data-soon") ? top : null;
    if (target === hoverItem) return;
    if (hoverItem) hoverItem.classList.remove("is-hover");
    if (target) target.classList.add("is-hover");
    hoverItem = target;
  }

  let hovering = false;
  let boost = 0;

  window.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    pointer = { x: e.clientX, y: e.clientY };
    const r = track.getBoundingClientRect();
    hovering = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  }, { passive: true });
  root.addEventListener("mouseleave", () => { hovering = false; pointer = null; });

  window.addEventListener("wheel", (e) => {
    if (e.ctrlKey || !isVisible() || !isInteractive()) return;
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    boost = clamp(boost + dy * CONFIG.wheelGain, CONFIG.maxBoost);
  }, { passive: true });

  const TAP_SHOW_MS = 1500;
  let tapStart = null, tapItem = null, tapTimer = null;

  function showSoon(x, y) {
    let top = null;
    for (const el of items) {
      const g = el._g;
      if (!g || g.z < 50) continue;
      if (Math.abs(x - g.x) <= g.hw && Math.abs(y - g.y) <= g.hh && (!top || g.z > top._g.z)) top = el;
    }
    clearTimeout(tapTimer);
    if (tapItem && tapItem !== top) tapItem.classList.remove("is-hover");
    tapItem = top && top.hasAttribute("data-soon") ? top : null;
    if (!tapItem) return;
    tapItem.classList.add("is-hover");
    tapTimer = setTimeout(() => { tapItem.classList.remove("is-hover"); tapItem = null; }, TAP_SHOW_MS);
  }

  let lastTouchY = null;
  window.addEventListener("touchstart", (e) => {
    lastTouchY = e.touches[0].clientY;
    tapStart = e.touches.length === 1
      ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now() }
      : null;
  }, { passive: true });
  window.addEventListener("touchmove", (e) => {
    const y = e.touches[0].clientY;
    if (lastTouchY !== null && isVisible() && isInteractive()) {
      boost = clamp(boost - (y - lastTouchY) * CONFIG.touchGain, CONFIG.maxBoost);
    }
    lastTouchY = y;
  }, { passive: true });
  window.addEventListener("touchend", (e) => {
    lastTouchY = null;
    const t = e.changedTouches[0];
    if (tapStart && t && isVisible() && isInteractive() &&
        Math.hypot(t.clientX - tapStart.x, t.clientY - tapStart.y) < 10 &&
        performance.now() - tapStart.t < 400) {
      showSoon(t.clientX, t.clientY);
    }
    tapStart = null;
  });

  let speed = reduceMotion.matches ? 0 : CONFIG.baseSpeed;
  let last = performance.now();

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    if (isVisible()) {
      if (!trackH) measure();

      const normal = hovering && isInteractive() ? CONFIG.hoverSpeed : CONFIG.baseSpeed;
      const target = reduceMotion.matches ? 0 : normal;
      speed += (target - speed) * (1 - Math.exp(-dt / CONFIG.smoothing));
      boost *= Math.exp(-dt / CONFIG.boostDecay);

      pos += (speed + boost + introSpinNow(now)) * dt;
      if (trackH) render(now);
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener("touchend", (e) => {
    lastTouchY = null;
    const t = e.changedTouches[0];
    if (tapStart && t && isVisible() && isInteractive() &&
        Math.hypot(t.clientX - tapStart.x, t.clientY - tapStart.y) < 10 &&
        performance.now() - tapStart.t < 400) {
      showSoon(t.clientX, t.clientY);
    }
    tapStart = null;
  });

  if (measure()) render(performance.now());
  requestAnimationFrame(frame);
})();
