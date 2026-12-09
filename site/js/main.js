// Introduction to Coffee — scroll engine.
//
// Always runs: the flavour wheel, the ratio slider and the progress tracker.
// Motion (parallax, pinned hero scenes) only runs when GSAP loaded and the reader
// has not asked for reduced motion; otherwise the page stays a stacked article.

// ?static shows the stacked article layout, the same one reduced-motion readers get.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  || new URLSearchParams(location.search).has('static');
// (start-up runs at the end of this file, once every constant is defined)

// ---------------------------------------------------------------------------
// Flavour wheel (scene 9): a simplified wheel of our own, built as SVG.
function buildWheel() {
  const svg = document.querySelector('.wheel');
  if (!svg) return;
  const NS = 'http://www.w3.org/2000/svg';
  const cx = 1350, cy = 425, rC = 62, rIn = 186, rOut = 290;
  const cats = [
    ['Fruity', '#B5382F', ['Berry', 'Citrus']],
    ['Floral', '#C98AA0', ['Jasmine', 'Black tea']],
    ['Sweet', '#D9A441', ['Caramel', 'Honey']],
    ['Nutty / cocoa', '#8A5A3A', ['Almond', 'Chocolate']],
    ['Spice', '#C2672E', ['Clove', 'Cinnamon']],
    ['Roasted', '#2B1B14', ['Toast', 'Smoky']],
  ];
  const el = (name, attrs, parent) => {
    const n = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    parent.appendChild(n);
    return n;
  };
  const pt = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  const sector = (r0, r1, a0, a1) => {
    const [x0, y0] = pt(r1, a0), [x1, y1] = pt(r1, a1), [x2, y2] = pt(r0, a1), [x3, y3] = pt(r0, a0);
    const large = a1 - a0 > 180 ? 1 : 0;
    return `M${x0},${y0} A${r1},${r1} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 ${large} 0 ${x3},${y3}Z`;
  };
  const lighten = (hex, t) => {
    const n = parseInt(hex.slice(1), 16);
    const mix = (c) => Math.round(c + (255 - c) * t);
    return `rgb(${mix(n >> 16)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
  };
  // radial text: reads outward on the right half, inward on the left half
  const radialLabel = (g, text, r0, r1, mid, fill) => {
    const [x, y] = pt((r0 + r1) / 2, mid);
    const rot = mid <= 180 ? mid - 90 : mid + 90;
    el('text', { x, y, fill, transform: `rotate(${rot} ${x} ${y})` }, g).textContent = text;
  };

  const title = el('title', {}, svg);
  title.textContent = svg.getAttribute('aria-label');
  const span = 360 / cats.length;
  cats.forEach(([name, color, subs], i) => {
    const a0 = i * span, a1 = a0 + span;
    const gi = el('g', { class: 'w-in' }, svg);
    el('path', { d: sector(rC, rIn, a0, a1), fill: color, stroke: '#F4E9D8', 'stroke-width': 4 }, gi);
    radialLabel(gi, name, rC, rIn, (a0 + a1) / 2, i === 2 || i === 1 ? '#2B1B14' : '#FBF5EA');
    subs.forEach((sub, k) => {
      const b0 = a0 + (k * span) / 2, b1 = b0 + span / 2;
      const go = el('g', { class: 'w-out' }, svg);
      el('path', { d: sector(rIn, rOut, b0, b1), fill: lighten(color, 0.35), stroke: '#F4E9D8', 'stroke-width': 4 }, go);
      radialLabel(go, sub, rIn, rOut, (b0 + b1) / 2, '#2B1B14');
    });
  });
  const gc = el('g', { class: 'w-center' }, svg);
  el('circle', { cx, cy, r: rC, fill: '#FBF5EA' }, gc);
  el('text', { x: cx, y: cy, fill: '#2B1B14' }, gc).textContent = 'Flavour';
  svg.dataset.cx = cx; svg.dataset.cy = cy;
}

// ---------------------------------------------------------------------------
// Ratio slider (scene 8)
function initRatio() {
  const input = document.getElementById('ratio');
  if (!input) return;
  const out = document.getElementById('ratio-out');
  const yieldOut = document.getElementById('ratio-yield');
  const styleOut = document.getElementById('ratio-style');
  const mark = document.querySelector('.meter__mark');
  const DOSE = 18; // grams of ground coffee in the basket
  const MIN = Number(input.min), MAX = Number(input.max);
  // Espresso ratios are dose : yield (ground coffee in, liquid espresso out).
  const style = r => (r <= 1.5 ? 'a ristretto' : r >= 2.5 ? 'a lungo' : 'a normale');
  const update = () => {
    const r = Number(input.value);
    const grams = Math.round(DOSE * r);
    out.value = `1:${r}`;
    yieldOut.value = `${grams} g`;
    styleOut.value = style(r);
    mark.style.left = `${((r - MIN) / (MAX - MIN)) * 100}%`;
    input.setAttribute('aria-valuetext', `1 to ${r}: ${DOSE} grams of coffee in, ${grams} grams of espresso out, ${style(r)}`);
  };
  input.addEventListener('input', update);
  update();
}

// ---------------------------------------------------------------------------
// Progress tracker: a plain scroll listener, so it also works without motion.
function initTracker() {
  const fill = document.querySelector('.tracker__fill');
  const bean = document.querySelector('.tracker__bean');
  const links = [...document.querySelectorAll('.tracker__nav a')];
  const scenes = [...document.querySelectorAll('.scene')];
  let queued = false;
  const update = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    fill.style.transform = `scaleX(${p})`;
    bean.style.left = `${p * 100}%`;
    let act = '0';
    for (const s of scenes) if (s.getBoundingClientRect().top <= innerHeight * 0.5) act = s.dataset.act;
    for (const a of links) {
      if (a.dataset.act === act) a.setAttribute('aria-current', 'step');
      else a.removeAttribute('aria-current');
    }
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  update();
}

// ---------------------------------------------------------------------------
// Phones: the copy sits in a sheet at the bottom of the screen, and each stage is
// sized and placed so that the part of the scene that teaches (its frame, in stage
// units: x0, y0, x1, y1) fits in the space between the header and the sheet.
// The back layer's bleed still has to cover that space, which sets a minimum size.
const PHONE_FRAMES = {
  0: [980, 240, 1520, 800], 1: [1060, 100, 1870, 1010], 2: [840, 130, 1830, 740],
  3: [880, 320, 1770, 960], 4: [1150, 300, 1920, 1060], 5: [840, 180, 1770, 930],
  6: [780, 380, 1920, 1080], 7: [930, 190, 1620, 850], 8: [880, 390, 1740, 1060],
  9: [1040, 120, 1680, 800], 10: [700, 440, 1560, 1060], 11: [980, 240, 1520, 800],
};

function isPhone() { return window.matchMedia('(max-width: 760px)').matches; }

function fitStages() {
  const phone = isPhone() && document.documentElement.classList.contains('motion');
  const header = document.querySelector('.tracker').offsetHeight;
  for (const s of document.querySelectorAll('.scene')) {
    const stage = s.querySelector('.stage');
    const n = Number(s.id.replace('scene-', ''));
    const frame = PHONE_FRAMES[n];
    if (!phone || !frame) {
      stage.classList.remove('is-fitted');
      for (const p of ['left', 'top', 'width', 'height']) stage.style.removeProperty(p);
      continue;
    }
    const sticky = s.querySelector('.scene__sticky');
    const W = sticky.clientWidth, H = sticky.clientHeight;
    const sheetTop = H - s.querySelector('.card').offsetHeight;
    const [x0, y0, x1, y1] = frame;
    // px per stage unit: fit the frame, but never so small that the back layer
    // (2304 x 1253 units, less what parallax uses) leaves a gap
    let u = Math.min(W / (x1 - x0), (sheetTop - header - 16) / (y1 - y0));
    u = Math.max(u, W / 2150, sheetTop / 1150);
    let left = W / 2 - u * (x0 + x1) / 2;
    let top = (header + sheetTop) / 2 - u * (y0 + y1) / 2;
    left = Math.min(u * 132, Math.max(W - u * 2052, left));
    top = Math.min(u * 50, Math.max(sheetTop - u * 1117, top));
    stage.classList.add('is-fitted');
    Object.assign(stage.style, { left: `${left}px`, top: `${top}px`, width: `${1920 * u}px`, height: `${1080 * u}px` });
  }
}

// ---------------------------------------------------------------------------
function initMotion() {
  document.documentElement.classList.add('motion');
  gsap.registerPlugin(ScrollTrigger);
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const scene = (n) => document.getElementById(`scene-${n}`);

  // Parallax: back layers drift slowly, front layers fastest. The copy card
  // moves at plain scroll speed. Values are a share of the viewport height.
  // On phones the stage is drawn smaller (see fitStages), so the drift is smaller too.
  const DEPTH = { back: 0.06, mid: 0.025, front: -0.05 };
  const drift = (k) => k * innerHeight * (isPhone() ? 0.35 : 1);
  for (const s of $$('.scene')) {
    for (const el of $$('[data-depth]', s)) {
      const k = DEPTH[el.dataset.depth];
      gsap.fromTo(el,
        { y: () => -drift(k), xPercent: el.classList.contains('layer--back') ? 2.5 : 0 },
        { y: () => drift(k), xPercent: el.classList.contains('layer--back') ? -2.5 : 0, ease: 'none',
          scrollTrigger: { trigger: s, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
    }
  }

  fitStages();
  let fitQueued = false;
  addEventListener('resize', () => {
    if (fitQueued) return;
    fitQueued = true;
    requestAnimationFrame(() => { fitQueued = false; fitStages(); });
  });
  document.fonts?.ready.then(fitStages);

  // Timeline scrubbed while a tall (sticky) scene is held on screen.
  const held = (s, st = {}) => gsap.timeline({ defaults: { ease: 'none' },
    scrollTrigger: { trigger: s, start: 'top top', end: 'bottom bottom', scrub: 0.6, ...st } });
  // Timeline scrubbed while a normal scene scrolls into view; it finishes as the scene settles.
  const passing = (s) => gsap.timeline({ defaults: { ease: 'none' },
    scrollTrigger: { trigger: s, start: 'top 85%', end: 'top top', scrub: 0.6 } });
  const draw = (tl, paths, opts = {}, at) => tl.fromTo(paths, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1, ...opts }, at);

  // 0. From seed to cup: the camera falls into the cup.
  {
    const s = scene(0), cam = $('.camera', s);
    gsap.set(cam, { transformOrigin: '65.1% 52%' });
    held(s)
      .to($('.scroll-cue', s), { autoAlpha: 0, duration: 0.1 }, 0)
      // on phones the sheet stays until the cup fades, so no empty strip shows below the art
      .to($('.card', s), { autoAlpha: 0, duration: 0.3 }, isPhone() ? 0.7 : 0.05)
      .to(cam, { scale: 3.2, duration: 1, ease: 'power2.in' }, 0)
      .to(cam, { autoAlpha: 0, duration: 0.3 }, 0.7);
  }

  // 1. Origins: goats hop at different speeds, then the trade route draws itself.
  {
    const s = scene(1), tl = passing(s), goats = $$('.goat', s);
    [[5, 0.12], [3, 0.2], [7, 0.085]].forEach(([n, d], i) =>
      tl.to(goats[i], { y: -45, repeat: n, yoyo: true, duration: d, ease: 'sine.inOut' }, 0));
    tl.from($$('.node', s), { scale: 0, transformOrigin: '50% 50%', stagger: 0.08, duration: 0.15 }, 0.15);
    const masks = $$('.trail-mask', s);
    draw(tl, masks[0], { duration: 0.2 }, 0.2);
    draw(tl, masks.slice(1, 3), { duration: 0.25 }, 0.4);
    draw(tl, masks[3], { duration: 0.25 }, 0.65);
    tl.from($$('.map__labels text', s), { opacity: 0, stagger: 0.06, duration: 0.15 }, 0.25);
  }

  // 2. The Coffee Belt: the globe turns, altitude markers rise up the slope.
  {
    const s = scene(2), tl = passing(s);
    tl.fromTo($('.globe__land', s), { x: -380 }, { x: 0, duration: 1 }, 0);
    tl.from($$('.globe__labels text, .globe__lead', s), { opacity: 0, stagger: 0.08, duration: 0.2 }, 0.1);
    $$('.alt-flag', s).forEach((f, i) => tl.from(f, { y: 70, opacity: 0, duration: 0.2 }, 0.3 + i * 0.12));
    $$('.pins .label', s).forEach((l, i) => tl.from(l, { y: 30, opacity: 0, duration: 0.2 }, 0.35 + i * 0.12));
    tl.from($('.thermo', s), { opacity: 0, duration: 0.2 }, 0.75);
  }

  // 3. Plant and cherry (held): the cherry opens out layer by layer.
  {
    const s = scene(3), tl = held(s);
    const layers = $$('.cherry__layer', s);
    const leads = $$('.cherry__leads path', s);
    const labels = $$('.pins .label', s);
    const STEP = 110;
    layers.forEach((l, i) => gsap.set(l, { x: -STEP * i }));
    gsap.set([...leads, ...labels], { autoAlpha: 0 });
    tl.from($('.cherry', s), { opacity: 0, scale: 0.9, transformOrigin: '50% 50%', duration: 0.6 });
    for (let k = 1; k < layers.length; k++) {
      tl.to(layers.slice(k), { x: `+=${STEP}`, duration: 0.8, ease: 'power1.inOut' });
      tl.to([leads[k - 1], labels[k - 1]], { autoAlpha: 1, duration: 0.3 }, '-=0.3');
    }
    tl.to([leads.at(-1), labels.at(-1)], { autoAlpha: 1, duration: 0.3 });
    tl.to({}, { duration: 0.6 }); // hold the finished diagram before the scene leaves
  }

  // 4. Harvest: cherries ripen from green to red, then the ripe ones drop into the basket.
  {
    const s = scene(4), tl = passing(s);
    const cherries = $$('.ripen__cherry', s);
    cherries.forEach((c, i) => {
      const dot = $('circle', c);
      tl.fromTo(dot, { fill: '#7DA34F' }, { fill: c.dataset.final, duration: 0.4 }, i * 0.04);
    });
    tl.from($$('.legend .label', s), { opacity: 0, y: 20, stagger: 0.1, duration: 0.2 }, 0.15);
    for (const c of cherries.filter((c) => c.dataset.drop)) {
      const [tx, ty] = c.dataset.drop.split(',').map(Number);
      const dot = $('circle', c);
      tl.to(c, { x: tx - Number(dot.getAttribute('cx')), y: ty - Number(dot.getAttribute('cy')), duration: 0.25, ease: 'power2.in' }, 0.65 + Math.random() * 0.08);
    }
  }

  // 5. Processing (held): one bean splits into three lanes, each ending at a cup.
  {
    const s = scene(5), tl = held(s);
    const [trunk, ...lanes] = $$('.process__path', s);
    const beans = $$('.process__bean', s);
    const follow = (path, targets) => {
      const len = path.getTotalLength();
      const proxy = { t: 0 };
      return gsap.to(proxy, { t: 1, duration: 1, onUpdate: () => {
        const p = path.getPointAtLength(proxy.t * len);
        gsap.set(targets, { x: p.x, y: p.y });
      } });
    };
    const start = trunk.getPointAtLength(0);
    gsap.set(beans, { x: start.x, y: start.y });
    gsap.set([...$$('.process__icon, .process__cup', s), ...$$('.lanes .label', s)], { autoAlpha: 0 });
    tl.from(beans, { scale: 0, transformOrigin: '50% 50%', duration: 0.3 });
    draw(tl, trunk, { duration: 0.6 });
    tl.add(follow(trunk, beans), '<');
    draw(tl, lanes, { duration: 1.6 });
    lanes.forEach((lane, i) => {
      tl.add(follow(lane, beans[i]).duration(1.6), '<');
      tl.to($('ellipse', beans[i]), { fill: beans[i].dataset.to, duration: 1.2 }, '<0.2');
    });
    const icons = $$('.process__icon', s), cups = $$('.process__cup', s), labels = $$('.lanes .label', s);
    icons.forEach((icon, i) => tl.to(icon, { autoAlpha: 1, duration: 0.3 }, `<${i === 0 ? 0.5 : 0}`));
    tl.to(beans, { autoAlpha: 0, scale: 0.4, duration: 0.3 });
    tl.to(cups, { autoAlpha: 1, stagger: 0.12, duration: 0.3 }, '<');
    tl.to(labels, { autoAlpha: 1, stagger: 0.12, duration: 0.3 }, '<0.1');
    tl.to({}, { duration: 0.6 });
  }

  // 6. Drying, milling and export: the rake turns the beans, the ship sails.
  {
    const s = scene(6), tl = passing(s);
    tl.fromTo($('.ship', s), { xPercent: -260 }, { xPercent: 110, duration: 1 }, 0);
    tl.fromTo($('.rake', s), { xPercent: -120 }, { xPercent: 160, duration: 0.25, repeat: 3, yoyo: true, ease: 'sine.inOut' }, 0);
  }

  // 7. Roasting (held): bean colour follows scroll, with a burst at first crack.
  {
    const s = scene(7), tl = held(s);
    const COLORS = ['#8FA060', '#D8C36A', '#B07A45', '#8A5A32', '#6B4226', '#3A2418'];
    const beans = $$('.r-bean', s);
    const steps = $$('.roast-scale li', s);
    tl.to($('.roast__beans', s), { rotation: 720, svgOrigin: '1250 520', duration: COLORS.length - 1 }, 0);
    tl.set(beans, { fill: COLORS[0] }, 0);
    COLORS.slice(1).forEach((c, i) => tl.to(beans, { fill: c, duration: 1 }, i));
    tl.fromTo($('.roast__burst', s), { scale: 0, autoAlpha: 0, svgOrigin: '1590 260' },
      { scale: 1, autoAlpha: 1, duration: 0.25, ease: 'back.out(3)' }, 2.4);
    tl.fromTo($('.roast__label .label', s), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.25 }, 2.5);
    tl.to({}, { duration: 0.5 });
    tl.eventCallback('onUpdate', () => {
      const idx = Math.min(COLORS.length - 1, Math.floor(tl.time() + 0.15));
      steps.forEach((li, i) => li.classList.toggle('is-active', i === idx));
    });
  }

  // 8. Brewing: the four dials turn and an espresso shot runs into the cup.
  {
    const s = scene(8), tl = passing(s);
    $$('.dial', s).forEach((d, i) => tl.fromTo($('.dial__needle', d), { rotation: -130, svgOrigin: '0 0' },
      { rotation: Number(d.dataset.angle), svgOrigin: '0 0', duration: 0.45, ease: 'power2.out' }, 0.1 + i * 0.1));
    tl.from($$('.dial .label', s), { opacity: 0, y: 15, stagger: 0.1, duration: 0.2 }, 0.1);
    draw(tl, $$('.pour__stream', s), { duration: 0.3, ease: 'none' }, 0.25);
    draw(tl, $('.pour__crema', s), { duration: 0.25 }, 0.55);
  }

  // 9. Tasting (held): the flavour wheel unfolds ring by ring, the spoon dips.
  {
    const s = scene(9), tl = held(s);
    const wheel = $('.wheel', s), origin = `${wheel.dataset.cx} ${wheel.dataset.cy}`;
    tl.from($('.w-center', s), { scale: 0, svgOrigin: origin, duration: 0.4, ease: 'back.out(2)' });
    tl.from($$('.w-in', s), { scale: 0.3, rotation: -40, autoAlpha: 0, svgOrigin: origin, stagger: 0.15, duration: 0.5 });
    tl.from($$('.w-out', s), { scale: 0.6, rotation: -20, autoAlpha: 0, svgOrigin: origin, stagger: 0.07, duration: 0.4 });
    $$('.attributes li', s).forEach((li, i) => tl.from(li, { autoAlpha: 0, y: 10, duration: 0.25 }, 0.5 + i * 0.35));
    tl.fromTo($('.spoon__g', s), { y: -140, rotation: -12, svgOrigin: '1722 540' }, { y: 0, rotation: 0, svgOrigin: '1722 540', duration: 0.6, ease: 'power2.inOut' }, '-=0.3');
    tl.to({}, { duration: 0.5 });
  }

  // 10. Many hands (held): pan along the chain while the cup is passed on.
  {
    const s = scene(10), tl = held(s, { invalidateOnRefresh: true });
    const chain = $('.chain', s), cup = $('.chain__cup', s);
    const N = 6, STEP = 440, WIDTH = 2600;
    // move the row so "You" ends up where the farmer started on the right of the card
    tl.to(chain, { xPercent: -((N - 1) * STEP - 350) / WIDTH * 100, duration: N - 1, ease: 'power1.inOut' }, 0);
    for (let k = 1; k < N; k++) {
      tl.to(cup, { x: () => (chain.offsetWidth * k * STEP) / WIDTH, duration: 0.6, ease: 'power1.inOut' }, k - 0.7);
      tl.to(cup, { y: () => -chain.offsetHeight * 0.06, duration: 0.3, yoyo: true, repeat: 1, ease: 'sine.out' }, k - 0.7);
    }
    tl.to({}, { duration: 0.4 });
  }

  // 11. Your cup: steam returns and the call to action fades in.
  {
    const s = scene(11);
    gsap.timeline({ scrollTrigger: { trigger: s, start: 'top 70%', end: 'top 10%', scrub: 0.6 } })
      .from($('.steam', s), { opacity: 0, duration: 1 }, 0)
      .from($$('.cta .btn', s), { autoAlpha: 0, y: 20, stagger: 0.2, duration: 0.6 }, 0.3);
  }

  addEventListener('load', () => ScrollTrigger.refresh());
}

// ---------------------------------------------------------------------------
buildWheel();
initRatio();
initTracker();
if (!reduceMotion && window.gsap && window.ScrollTrigger) initMotion();
