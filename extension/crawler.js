// Running this file a second time stops the spider.
(() => {
  if (window.__spidey) { window.__spidey.stop(); return; }

  const COLORS = 6, SPEED = 230;
  const CUES = /\b(evidence|proof|proves?[dn]?|stud(y|ies)|research(ers)?|found|findings?|data|survey|report(ed|s)?|according to|results?|shows?|showed|shown|confirm(ed|s)?|discover(ed|y)|experiment|statistics?|source|because|therefore|important|significant(ly)?|key|warning|first|largest|most)\b/gi;
  const FIGURES = /\d+(\.\d+)?\s?(%|percent|million|billion|thousand|km|kg|miles|years?)|\b(1[5-9]|20)\d\d\b|[$€£]\s?\d/i;
  const STOP = new Set('about after also been before being between both could does each from have here into just more most only other over same some such than that their them then there these they this those through very were what when where which while will with would your'.split(' '));

  document.querySelectorAll('[data-spidey]').forEach(e => e.remove());
  for (let i = 0; i < COLORS; i++) CSS.highlights.delete('spidey-' + i);
  const marks = Array.from({ length: COLORS }, () => new Highlight());
  marks.forEach((m, i) => CSS.highlights.set('spidey-' + i, m));

  // ---------- find sentences on the page ----------
  const found = new WeakMap(); // text node -> starts of colored sentences
  let colored = 0;
  let sentences = [];

  function visible(el) {
    if (el.closest('script,style,noscript,textarea,input,select,button,nav,header,footer,aside,[contenteditable]:not([contenteditable="false"]),[aria-hidden="true"],[data-spidey]')) return false;
    return el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  }

  function collect() {
    const blocks = new Map();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode());) {
      const el = node.parentElement;
      if (!el || !node.data.length || !visible(el)) continue;
      let block = el;
      while (block !== document.body && getComputedStyle(block).display.startsWith('inline')) block = block.parentElement;
      if (!blocks.has(block)) blocks.set(block, []);
      blocks.get(block).push(node);
    }
    const list = [], segmenter = new Intl.Segmenter(undefined, { granularity: 'sentence' });
    for (const nodes of blocks.values()) {
      const text = nodes.map(n => n.data).join('');
      const at = offset => {
        for (const n of nodes) {
          if (offset <= n.data.length) return [n, offset];
          offset -= n.data.length;
        }
        const last = nodes[nodes.length - 1];
        return [last, last.data.length];
      };
      for (const { segment, index } of segmenter.segment(text)) {
        const clean = segment.trim();
        if (clean.length < 15) continue;
        const start = index + segment.indexOf(clean[0]);
        const range = document.createRange();
        range.setStart(...at(start + 1)); // step past node edges
        range.setStart(range.startContainer, range.startOffset - 1);
        range.setEnd(...at(start + clean.length));
        list.push({ range, text: clean.replace(/\s+/g, ' ') });
      }
    }
    rank(list);
    return list;
  }

  // Important means: has figures or evidence words, or is full of the page's main words.
  function rank(list) {
    const words = s => (s.toLowerCase().match(/\p{L}{4,}/gu) || []).filter(w => !STOP.has(w));
    const count = new Map();
    for (const s of list) for (const w of words(s.text)) count.set(w, (count.get(w) || 0) + 1);
    for (const s of list) {
      const w = words(s.text);
      s.score = w.length >= 5 ? w.reduce((a, x) => a + count.get(x), 0) / Math.max(w.length, 8) : 0;
    }
    const scores = list.map(s => s.score).filter(Boolean).sort((a, b) => b - a);
    const bar = scores[Math.floor(scores.length * 0.15)] || Infinity;
    for (const s of list) {
      const longEnough = s.text.split(' ').length >= 5;
      const cues = (s.text.match(CUES) || []).length;
      s.important = longEnough && (FIGURES.test(s.text) || cues >= 1 || s.score >= bar);
      s.done = !!found.get(s.range.startContainer)?.has(s.range.startOffset);
    }
  }

  // ---------- the spiders ----------
  const SPEEDS = [0.55, 1, 1.7, 2.7], SIZES = [0.65, 1, 1.35], LEGS = [0.75, 1, 1.35], BODIES = [0.75, 1, 1.45];
  const PAINT = ['#e815e8', '#1c8cff', '#e0a912', '#19b85a', '#ee2f3c'];
  const FOLLOW = 1, ZOOM = 4;
  const alone = { ID: 1, Name: 'SPIDEY/01', Favorite: 0, Speed: 1, Size: 1, Legs: 1, Body: 1, Color: 0, ShowLabel: true, Still: false };

  const canvas = document.createElement('canvas');
  const panel = document.createElement('div');
  const label = document.createElement('span');
  const style = (el, css) => { el.dataset.spidey = ''; Object.assign(el.style, css); };
  const top = { position: 'fixed', zIndex: '2147483647', margin: '0', boxSizing: 'border-box' };
  style(canvas, { ...top, left: '0', top: '0', pointerEvents: 'none' });
  style(panel, { ...top, right: '16px', bottom: '16px', background: '#17172a', color: '#fff', font: '14px system-ui,sans-serif', padding: '10px 12px', borderRadius: '10px', display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', maxWidth: 'calc(100vw - 32px)', boxShadow: '0 4px 16px #0006' });
  const button = (text, run) => {
    const b = document.createElement('button');
    b.textContent = text;
    style(b, { font: 'inherit', background: '#e815e8', color: '#fff', border: '0', borderRadius: '6px', padding: '5px 12px', cursor: 'pointer' });
    b.onclick = run;
    return b;
  };
  let followAll = false, mouse = null;
  const followButton = button('Follow mouse: off', () => {
    followAll = !followAll;
    followButton.textContent = 'Follow mouse: ' + (followAll ? 'on' : 'off');
  });
  const stopButton = button('Stop reading', () => stop());
  panel.append(label, followButton, stopButton);
  document.documentElement.append(canvas, panel);
  const ctx = canvas.getContext('2d');
  const rot = (x, y, a) => ({ x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) });

  let spiders = [], running = true, linked = false, scrolled = 0;

  // Changes a spider's looks without moving it.
  function dress(p, cfg) {
    const shape = c => `${c.Size},${c.Legs},${c.Body}`;
    const rebuild = !p.cfg || shape(p.cfg) !== shape(cfg);
    p.cfg = cfg;
    if (!rebuild) return;
    p.k = SIZES[cfg.Size] ?? 1; p.l = LEGS[cfg.Legs] ?? 1; p.b = BODIES[cfg.Body] ?? 1;
    p.legs = [];
    [[8, -6, 34, -48], [9, 0, 57, -17], [9, 6, 56, 20], [6, 11, 32, 49]].forEach(([hx, hy, rx, ry], n) => {
      for (const side of [1, -1]) {
        const rest = { x: rx * side * p.k * p.l, y: ry * p.k * p.l }, r = rot(rest.x, rest.y, p.heading);
        p.legs.push({ hip: { x: hx * side * p.k, y: hy * p.k * p.b }, rest, group: (n + (side < 0)) % 2,
          foot: { x: p.pos.x + r.x, y: p.pos.y + r.y }, t: 1, from: null, to: null });
      }
    });
    p.grip.style.width = p.grip.style.height = 64 * p.k + 'px';
  }

  function hatch(cfg, n) {
    const p = { heading: Math.PI / 2, speed: 0, pat: 0, drag: null, job: null,
      pos: { x: innerWidth * (0.2 + 0.13 * n), y: 70 + 45 * (n % 3) } };
    const grip = p.grip = document.createElement('div');
    style(grip, { ...top, borderRadius: '50%', cursor: 'grab', touchAction: 'none' });
    grip.onpointerdown = e => { p.drag = { x: p.pos.x - e.clientX, y: p.pos.y - e.clientY }; p.job = null; grip.setPointerCapture(e.pointerId); e.preventDefault(); };
    grip.onpointermove = e => { if (p.drag) { p.pos.x = e.clientX + p.drag.x; p.pos.y = e.clientY + p.drag.y; } };
    grip.onpointerup = grip.onpointercancel = () => { p.drag = null; };
    grip.ondblclick = () => { p.pat = 2; };
    document.documentElement.append(grip);
    dress(p, cfg);
    return p;
  }

  // Makes the spiders on the page match the desktop app's list.
  function gather(list) {
    const old = new Map(spiders.map(p => [p.cfg.ID, p]));
    spiders = list.slice(0, 6).map((cfg, n) => {
      const p = old.get(cfg.ID);
      if (!p) return hatch(cfg, n);
      old.delete(cfg.ID);
      dress(p, cfg);
      return p;
    });
    old.forEach(p => p.grip.remove());
    panel.before(canvas); // keep the panel clickable above the grips
    document.documentElement.append(panel);
  }

  function ask() {
    const answer = data => {
      if (!running) return;
      linked = !!data?.Spiders?.length;
      if (linked) gather(data.Spiders);
      else if (!spiders.length) gather([alone]);
    };
    try {
      chrome.runtime.sendMessage({ type: 'buddies', crawling: document.visibilityState === 'visible' })
        .then(answer, () => answer(null));
    } catch { answer(null); }
  }

  // ---------- walking the page ----------
  let cursor = 0, laps = 0, retry = 0;
  const follows = p => (followAll || p.cfg.Favorite === FOLLOW) && mouse;
  const rectsOf = s => s.range.startContainer.isConnected ? [...s.range.getClientRects()].filter(r => r.width > 2) : [];
  const inView = r => r.bottom > 40 && r.top < innerHeight - 30 && r.right > 0 && r.left < innerWidth;

  function reread() {
    sentences = collect();
    cursor = 0;
  }

  // One spider leads: it goes through the page in order and does the scrolling.
  // The others take unread sentences that are already on screen.
  function pick(p, leader) {
    let s;
    if (leader) {
      const busy = new Set(spiders.map(o => o.job?.s));
      while (cursor < sentences.length && (sentences[cursor].visited || busy.has(sentences[cursor]))) cursor++;
      if (cursor >= sentences.length) { // start over, picking up any new text
        if (retry > 0) return;
        retry = 0.5;
        if (sentences.length) laps++;
        reread();
        if (!sentences.length) return;
      }
      s = sentences[cursor++];
      const r = s.range.getBoundingClientRect();
      if (r.top < 60 || r.bottom > innerHeight - 80) {
        s.range.startContainer.parentElement?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        scrolled = 0.7;
      }
    } else {
      const busy = new Set(spiders.map(o => o.job?.s));
      s = sentences.find(x => !x.visited && !busy.has(x) && inView(x.range.getBoundingClientRect()));
    }
    if (s) p.job = { s, line: 0, end: false, since: 0 };
  }

  // A spider walks each line of its sentence from left to right.
  function goal(p, leader, dt) {
    if (!p.job) { pick(p, leader); return null; }
    const j = p.job;
    j.since += dt;
    const rects = rectsOf(j.s), r = rects[j.line];
    const lost = r && !leader && !inView(r);
    if (!r || lost || j.since > 8) {
      if (!lost) j.s.visited = true;
      p.job = null;
      return null;
    }
    const g = { x: j.end ? r.right : r.left, y: r.top + r.height / 2 };
    if (g.x < -50 || g.x > innerWidth + 50) { j.s.visited = true; p.job = null; return null; }
    if (Math.hypot(g.x - p.pos.x, g.y - p.pos.y) < 14) { j.since = 0; if (j.end) j.line++; j.end = !j.end; }
    return g;
  }

  function touch(p) {
    const feet = p.legs.filter(l => l.t >= 1).map(l => l.foot);
    feet.push(p.pos);
    const reach = 110 * p.k * p.l;
    for (const s of sentences) {
      if (!s.important || s.done) continue;
      const box = s.range.getBoundingClientRect();
      if (box.bottom < p.pos.y - reach || box.top > p.pos.y + reach) continue;
      const rects = [...s.range.getClientRects()];
      if (feet.some(f => rects.some(r => f.x >= r.left - 3 && f.x <= r.right + 3 && f.y >= r.top - 3 && f.y <= r.bottom + 3))) {
        s.done = true;
        const node = s.range.startContainer;
        if (!found.has(node)) found.set(node, new Set());
        found.get(node).add(s.range.startOffset);
        colored++;
        marks[Math.floor(Math.random() * COLORS)].add(s.range);
      }
    }
  }

  function update(p, n, leader, dt) {
    p.speed = 0;
    p.pat = Math.max(0, p.pat - dt);
    const k = p.k * p.l;
    if (!p.drag && !p.pat) {
      let g = null;
      if (follows(p)) {
        p.job = null;
        // spread out around the pointer so followers do not stack up
        const off = spiders.length > 1 ? rot(45, 0, n * 2.4) : { x: 0, y: 0 };
        const t = { x: mouse.x + off.x, y: mouse.y + off.y };
        if (Math.hypot(t.x - p.pos.x, t.y - p.pos.y) > 24) g = t;
      } else if (!p.cfg.Still && (leader || !scrolled)) {
        g = goal(p, leader, dt);
      }
      if (g) {
        const dx = g.x - p.pos.x, dy = g.y - p.pos.y, d = Math.hypot(dx, dy);
        let turn = Math.atan2(dx, -dy) - p.heading;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        const pace = SPEED * (SPEEDS[p.cfg.Speed] ?? 1) * (p.cfg.Favorite === ZOOM ? 1.6 : 1);
        const rate = Math.max(10, pace / 22);
        p.heading += Math.max(-rate * dt, Math.min(rate * dt, turn));
        if (Math.abs(turn) < 1) {
          p.speed = d > 300 ? pace * 3 : pace; // hurry when far away
          const step = Math.min(d, p.speed * dt);
          p.pos.x += Math.sin(p.heading) * step;
          p.pos.y -= Math.cos(p.heading) * step;
        }
      }
    }
    const busy = [false, false];
    p.legs.forEach(l => { if (l.t < 1) busy[l.group] = true; });
    for (const l of p.legs) {
      const r = rot(l.rest.x, l.rest.y, p.heading), home = { x: p.pos.x + r.x, y: p.pos.y + r.y };
      const d = Math.hypot(home.x - l.foot.x, home.y - l.foot.y);
      if (p.drag || scrolled || d > 110 * k) { l.foot = home; l.t = 1; }
      else if (l.t < 1) {
        l.t = Math.min(1, l.t + dt / 0.08);
        const e = l.t * l.t * (3 - 2 * l.t);
        l.foot = { x: l.from.x + (l.to.x - l.from.x) * e, y: l.from.y + (l.to.y - l.from.y) * e };
      } else if (d > 32 * k || (d > 14 * k && !busy[1 - l.group])) {
        const ahead = Math.min(22 * k, p.speed * 0.1);
        l.from = l.foot; l.t = 0; busy[l.group] = true;
        l.to = { x: home.x + Math.sin(p.heading) * ahead, y: home.y - Math.cos(p.heading) * ahead };
      }
    }
    if (!p.drag && !scrolled) touch(p);
  }

  function draw(p, now) {
    const { pos, k } = p;
    const accent = i => PAINT[p.cfg.Color] || PAINT[(i + Math.floor(now / 250)) % PAINT.length];
    const square = (q, size, fill, edge) => {
      ctx.fillStyle = fill; ctx.fillRect(q.x - size / 2, q.y - size / 2, size, size);
      if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1.5; ctx.strokeRect(q.x - size / 2, q.y - size / 2, size, size); }
    };
    const joints = p.legs.map(l => {
      const h = rot(l.hip.x, l.hip.y, p.heading), a = { x: pos.x + h.x, y: pos.y + h.y }, f = l.foot;
      const dx = f.x - a.x, dy = f.y - a.y, d = Math.hypot(dx, dy) || 1, bend = Math.max(5 * k, (74 * k * p.l - d) * 0.55);
      const knee = [1, -1].map(s => ({ x: a.x + dx / 2 - s * dy / d * bend, y: a.y + dy / 2 + s * dx / d * bend }))
        .sort((u, v) => Math.hypot(v.x - pos.x, v.y - pos.y) - Math.hypot(u.x - pos.x, u.y - pos.y))[0];
      return [a, knee, f];
    });
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const [width, color] of [[2.2 * k + 2.3, '#ffffffaa'], [2.2 * k, '#0d0d10']]) {
      ctx.lineWidth = width; ctx.strokeStyle = color;
      for (const j of joints) { ctx.beginPath(); ctx.moveTo(j[0].x, j[0].y); ctx.lineTo(j[1].x, j[1].y); ctx.lineTo(j[2].x, j[2].y); ctx.stroke(); }
    }
    ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(p.heading); ctx.scale(k, k * p.b);
    ctx.fillStyle = '#0d0d10';
    ctx.fillRect(-10, -22, 20, 34); ctx.fillRect(-2, 12, 4, 7); ctx.fillRect(-4, 18, 8, 7);
    ctx.fillStyle = '#0f5f8f'; ctx.fillRect(-3, -1, 6, 6);
    ctx.fillStyle = accent(0); ctx.fillRect(-6, -18, 4, p.pat ? 1 : 4); ctx.fillRect(2, -18, 4, p.pat ? 1 : 4);
    ctx.restore();
    joints.forEach((j, i) => { square(j[0], 4 * k, accent(i)); square(j[1], 7 * k, accent(i)); square(j[2], 7 * k, '#fff', '#0d0d10'); });
    if (p.cfg.ShowLabel || p.pat) {
      const tag = p.pat ? 'HAPPY <3' : `${p.cfg.Name} ${Math.round(p.speed)} px/s`;
      ctx.font = 'bold 11px monospace';
      ctx.fillStyle = accent(0); ctx.fillRect(pos.x + 34 * k, pos.y - 48 * k, ctx.measureText(tag).width + 12, 18);
      ctx.fillStyle = p.cfg.Color === 2 || p.cfg.Color === 3 ? '#000' : '#fff';
      ctx.fillText(tag, pos.x + 34 * k + 6, pos.y - 48 * k + 13);
    }
    Object.assign(p.grip.style, { left: pos.x - 32 * k + 'px', top: pos.y - 32 * k + 'px' });
  }

  let last = performance.now(), idle = 0;
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    scrolled = Math.max(0, scrolled - dt);
    retry = Math.max(0, retry - dt);
    const leader = spiders.find(p => !follows(p) && !p.cfg.Still && !p.drag);
    // with nobody leading, keep the list of sentences fresh for followers
    if (!leader && (idle -= dt) <= 0) { idle = 2; reread(); }
    spiders.forEach((p, n) => update(p, n, p === leader, dt));

    const dpr = devicePixelRatio || 1;
    if (canvas.width !== Math.round(innerWidth * dpr) || canvas.height !== Math.round(innerHeight * dpr)) {
      canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
      Object.assign(canvas.style, { width: innerWidth + 'px', height: innerHeight + 'px' });
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    spiders.forEach(p => draw(p, now));
    label.textContent = (linked ? `Buddies: ${spiders.length}` : 'Desktop app not found') +
      ` · Colored: ${colored}` + (laps ? ` · round ${laps + 1}` : '');
    requestAnimationFrame(frame);
  }

  const onKey = e => { if (e.key === 'Escape') stop(); };
  const onMouse = e => { mouse = { x: e.clientX, y: e.clientY }; };
  addEventListener('keydown', onKey, true);
  addEventListener('pointermove', onMouse, { capture: true, passive: true });
  const timer = setInterval(ask, 1000);

  // Stops crawling. Colors stay until cleared or the next start.
  function stop() {
    if (!running) return;
    running = false;
    clearInterval(timer);
    delete window.__spidey;
    removeEventListener('keydown', onKey, true);
    removeEventListener('pointermove', onMouse, { capture: true });
    canvas.remove(); spiders.forEach(p => p.grip.remove());
    try { chrome.runtime.sendMessage({ type: 'buddies', crawling: false }).catch(() => {}); } catch {}
    label.textContent = `Stopped. Colored: ${colored}`;
    followButton.remove();
    stopButton.replaceWith(button('Clear colors', () => { marks.forEach(m => m.clear()); panel.remove(); }));
  }

  window.__spidey = { stop };
  sentences = collect();
  ask();
  requestAnimationFrame(frame);
})();

