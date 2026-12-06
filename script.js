// Hero: full-screen slideshow of installation photos, with a short glitch as each photo arrives
(() => {
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const slides = [...hero.querySelectorAll(".slide")];
  const count = hero.querySelector(".slide-count");
  const cap = hero.querySelector(".slide-cap");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const INTERVAL = 6500;
  const pad = n => String(n).padStart(2, "0");
  let i = 0, timer = 0;

  // load the remaining photos once the page is ready
  window.addEventListener("load", () => {
    slides.forEach(s => {
      const img = s.querySelector("img[data-src]");
      if (img) { img.src = img.dataset.src; img.removeAttribute("data-src"); }
    });
  });

  function show(n) {
    slides[i].classList.remove("is-active", "glitch");
    i = (n + slides.length) % slides.length;
    const s = slides[i];
    void s.offsetWidth; // restart the drift animation
    s.classList.add("is-active");
    if (!reduced) s.classList.add("glitch");
    if (count) count.textContent = `${pad(i + 1)} / ${pad(slides.length)}`;
    if (cap) cap.textContent = s.dataset.caption || "";
  }
  const start = () => { clearInterval(timer); if (slides.length > 1) timer = setInterval(() => show(i + 1), INTERVAL); };
  document.addEventListener("visibilitychange", () => { clearInterval(timer); if (!document.hidden) start(); });
  start();
})();

// Lightbox for the gallery
(() => {
  const lb = document.getElementById("lightbox");
  if (!lb) return;
  const img = lb.querySelector("img"), cap = lb.querySelector(".lb-cap");
  const close = () => { lb.hidden = true; img.src = ""; };
  document.querySelectorAll(".shot").forEach(a => a.addEventListener("click", e => {
    e.preventDefault();
    img.src = a.href; img.alt = a.dataset.caption; cap.textContent = a.dataset.caption;
    lb.hidden = false;
  }));
  lb.addEventListener("click", e => { if (e.target !== img) close(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
})();

// YouTube player: a playlist link, or a list of single video links
(() => {
  const box = document.querySelector(".video");
  if (!box) return;
  const frame = box.querySelector("iframe");
  const base = "https://www.youtube-nocookie.com/embed/";
  const idFrom = url => {
    const m = String(url).match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/);
    return m ? m[1] : (/^[\w-]{11}$/.test(url) ? url : null);
  };
  const listFrom = url => {
    const m = String(url).match(/[?&]list=([\w-]+)/);
    return m ? m[1] : (/^(PL|UU|OL|FL|RD)[\w-]+$/.test(url) ? url : null);
  };
  const params = "rel=0&modestbranding=1&color=white";

  const pl = listFrom(box.dataset.playlist || "");
  if (pl) { frame.src = `${base}videoseries?list=${pl}&${params}`; return; }

  const buttons = [...box.querySelectorAll(".video-list button")];
  const ids = buttons.map(b => idFrom(b.dataset.url));
  const play = (i, autoplay) => {
    const id = ids[i];
    if (!id) return;
    // YouTube plays the "playlist" queue from its first entry, so the chosen
    // video must lead the queue, followed by the rest of the list in order.
    const queue = [id].concat(ids.slice(i + 1), ids.slice(0, i)).filter(Boolean).join(",");
    frame.src = `${base}${id}?${params}&playlist=${queue}${autoplay ? "&autoplay=1" : ""}`;
    buttons.forEach((b, j) => b.setAttribute("aria-current", String(j === i)));
  };
  buttons.forEach((b, i) => b.addEventListener("click", () => play(i, true)));
  const first = ids.findIndex(Boolean);
  if (first >= 0) play(first, false);
  else {
    // a single video link with no list shown
    const one = idFrom(box.dataset.playlist || "");
    if (one) frame.src = `${base}${one}?${params}`;
  }
})();

// Turn @handles in project text and credits into Instagram links
(() => {
  const RE = /(^|[\s(,·])@([A-Za-z0-9_](?:[A-Za-z0-9_.]{0,28}[A-Za-z0-9_])?)/g;
  document.querySelectorAll(".work .desc, .work .credit, .releases .c").forEach(root => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) if (!walker.currentNode.parentElement.closest("a")) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const text = node.nodeValue;
      if (!RE.test(text)) return;
      RE.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let last = 0, m;
      while ((m = RE.exec(text))) {
        const start = m.index + m[1].length;
        frag.append(text.slice(last, start));
        const a = document.createElement("a");
        a.href = `https://www.instagram.com/${m[2]}/`;
        a.target = "_blank"; a.rel = "noopener";
        a.textContent = "@" + m[2];
        frag.append(a);
        last = start + 1 + m[2].length;
      }
      frag.append(text.slice(last));
      node.replaceWith(frag);
    });
  });
})();

// Phone menu
(() => {
  const nav = document.querySelector(".nav");
  const btn = nav && nav.querySelector(".menu-toggle");
  if (!btn) return;
  const set = open => {
    nav.classList.toggle("open", open);
    document.body.classList.toggle("menu-open", open);
    btn.setAttribute("aria-expanded", String(open));
  };
  btn.addEventListener("click", () => set(!nav.classList.contains("open")));
  nav.querySelectorAll("nav a").forEach(a => a.addEventListener("click", () => set(false)));
  document.addEventListener("keydown", e => { if (e.key === "Escape") set(false); });
  window.addEventListener("resize", () => { if (window.innerWidth > 760) set(false); });
})();

// Always start at the top after a refresh, and keep section links out of the address bar
(() => {
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  const nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
  const isReload = nav ? nav.type === "reload" : (performance.navigation && performance.navigation.type === 1);
  if (isReload || !location.hash) {
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    window.scrollTo(0, 0);
    window.addEventListener("load", () => window.scrollTo(0, 0));
  }
  // in-page links scroll smoothly without adding #section to the URL
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
    const id = a.getAttribute("href").slice(1);
    const target = id === "top" ? document.body : document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    if (id === "top") window.scrollTo({ top: 0, behavior: "smooth" });
    else target.scrollIntoView({ behavior: "smooth" });
  }));
})();

// SoundCloud player: SoundCloud's widget plays the audio in a hidden frame;
// this draws our own dark controls, the track's waveform and the track list.
(() => {
  const box = document.querySelector(".sc");
  if (!box) return;
  const url = box.dataset.url;
  const $ = s => box.querySelector(s);
  const engine = $(".sc-engine"), art = $(".sc-art"), title = $(".sc-title"), link = $(".sc-link");
  const playBtn = $(".sc-play"), wave = $(".sc-wave"), canvas = wave.querySelector("canvas");
  const cur = $(".sc-cur"), dur = $(".sc-dur"), list = $(".sc-list");
  const ctx = canvas.getContext("2d");
  let widget = null, sounds = [], index = 0, shown = -1, progress = 0, duration = 0, peaks = null, started = false;

  const fmt = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  const bigArt = u => (u || "").replace("-large.", "-t300x300.");

  // ----- waveform -----
  function loadPeaks(sound) {
    peaks = null; draw();
    const w = sound && sound.waveform_url;
    if (!w) return;
    const jsonUrl = w.replace(/\.png(\?.*)?$/, ".json");
    fetch(jsonUrl).then(r => r.ok ? r.json() : Promise.reject())
      .then(d => {
        const s = d.samples || [], max = d.height || Math.max(...s, 1);
        peaks = s.map(v => v / max);
        draw();
      }).catch(() => { peaks = null; draw(); });
  }
  function draw() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = wave.clientWidth, H = wave.clientHeight;
    if (!W) return;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const split = W * progress;
    // played part uses the site's accent colour
    const played = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#ffffff";
    if (!peaks) {
      // no waveform available: a plain progress line
      ctx.fillStyle = "#3a3a3a"; ctx.fillRect(0, H / 2 - 1, W, 2);
      ctx.fillStyle = played; ctx.fillRect(0, H / 2 - 1, split, 2);
      return;
    }
    const bar = 2, gap = 1, n = Math.floor(W / (bar + gap));
    for (let i = 0; i < n; i++) {
      const a = Math.floor(i * peaks.length / n), b = Math.max(a + 1, Math.floor((i + 1) * peaks.length / n));
      let v = 0; for (let j = a; j < b; j++) v = Math.max(v, peaks[j] || 0);
      const h = Math.max(2, v * H), x = i * (bar + gap);
      ctx.fillStyle = x < split ? played : "#3a3a3a";
      ctx.fillRect(x, (H - h) / 2, bar, h);
    }
  }
  window.addEventListener("resize", draw);

  // ----- now playing + list -----
  function showSound(i) {
    const s = sounds[i];
    if (!s) return;
    index = i; shown = i;
    title.textContent = s.title || `Track ${i + 1}`;
    if (s.permalink_url) link.href = s.permalink_url;
    if (s.artwork_url) { art.src = bigArt(s.artwork_url); art.hidden = false; }
    duration = s.duration || duration;
    dur.textContent = fmt(duration);
    [...list.querySelectorAll("button")].forEach((b, j) => b.setAttribute("aria-current", String(j === i)));
    loadPeaks(s);
  }
  function renderList() {
    list.innerHTML = "";
    sounds.forEach((s, i) => {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      b.innerHTML = `<span class="sc-n">${String(i + 1).padStart(2, "0")}</span><span class="sc-t"></span><span class="sc-d">${s.duration ? fmt(s.duration) : ""}</span>`;
      b.querySelector(".sc-t").textContent = s.title || `Track ${i + 1}`;
      b.setAttribute("aria-current", String(i === index));
      b.addEventListener("click", () => { started = true; widget.skip(i); });
      li.append(b); list.append(li);
    });
  }
  // the widget fills in track details in batches; refresh until every track has a title
  function refreshSounds(tries) {
    widget.getSounds(list2 => {
      if (!list2 || !list2.length) return;
      const changed = list2.length !== sounds.length || list2.some((s, i) => (s.title || "") !== ((sounds[i] && sounds[i].title) || ""));
      sounds = list2;
      if (changed) { renderList(); if (!started) { shown = -1; showSound(index); } }
      if (tries > 0 && sounds.some(s => !s.title)) setTimeout(() => refreshSounds(tries - 1), 1500);
    });
  }

  // ----- controls -----
  playBtn.addEventListener("click", () => { if (!widget) return; started = true; widget.toggle(); });
  function seekTo(frac) {
    if (!widget || !duration) return;
    frac = Math.min(1, Math.max(0, frac));
    progress = frac; draw();
    widget.seekTo(frac * duration);
  }
  wave.addEventListener("click", e => { const r = wave.getBoundingClientRect(); seekTo((e.clientX - r.left) / r.width); });
  wave.addEventListener("keydown", e => {
    if (!duration) return;
    const step = 5000 / duration;
    if (e.key === "ArrowRight") { e.preventDefault(); seekTo(progress + step); }
    if (e.key === "ArrowLeft") { e.preventDefault(); seekTo(progress - step); }
  });

  function fail() {
    if (widget) return;
    box.querySelector(".sc-now").hidden = true;
    wave.hidden = true; $(".sc-time").hidden = true;
    list.outerHTML = `<p class="sc-error">The SoundCloud player could not load. <a href="${url}" target="_blank" rel="noopener">Listen on SoundCloud ↗</a></p>`;
  }

  // ----- start: load the widget API when the Music section comes near the screen -----
  function boot() {
    const iframe = document.createElement("iframe");
    iframe.title = "SoundCloud audio engine";
    iframe.allow = "autoplay";
    iframe.tabIndex = -1;
    iframe.src = "https://w.soundcloud.com/player/?url=" + encodeURIComponent(url) +
      "&auto_play=false&hide_related=true&show_comments=false&show_user=false&show_reposts=false&show_teaser=false&visual=false";
    engine.append(iframe);
    const script = document.createElement("script");
    script.src = "https://w.soundcloud.com/player/api.js";
    script.onerror = fail;
    script.onload = () => {
      const w = window.SC && window.SC.Widget(iframe);
      if (!w) return fail();
      const E = window.SC.Widget.Events;
      w.bind(E.READY, () => {
        widget = w;
        playBtn.disabled = false;
        refreshSounds(8);
      });
      w.bind(E.PLAY, () => {
        box.classList.add("playing"); playBtn.setAttribute("aria-label", "Pause");
        w.getCurrentSoundIndex(i => { if (i !== shown) showSound(i); });
        w.getDuration(d => { duration = d; dur.textContent = fmt(d); });
      });
      w.bind(E.PAUSE, () => { box.classList.remove("playing"); playBtn.setAttribute("aria-label", "Play"); });
      w.bind(E.FINISH, () => { box.classList.remove("playing"); playBtn.setAttribute("aria-label", "Play"); });
      w.bind(E.PLAY_PROGRESS, e => {
        progress = e.relativePosition || 0;
        cur.textContent = fmt(e.currentPosition);
        wave.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
        draw();
      });
    };
    document.head.append(script);
    setTimeout(fail, 12000);
  }
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); boot(); } }, { rootMargin: "600px" });
    io.observe(box);
  } else boot();
  draw();
})();

// Releases: show the newest few, with a button to reveal the full list
(() => {
  const btn = document.querySelector(".more-releases");
  const list = document.getElementById("release-list");
  if (!btn || !list) return;
  btn.addEventListener("click", () => {
    const open = !list.classList.contains("expanded");
    list.classList.toggle("expanded", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.textContent = open ? btn.dataset.less : btn.dataset.more;
    if (!open) list.scrollIntoView({ behavior: "smooth", block: "start" });
  });
})();

// Liquid lens. On with ?lens=1 (this tab) or the "Liquid lens on hover" switch in the
// panel; ?lens=tune also opens the tuning panel; ?lens=0 turns it off for the tab.
// A glass bubble glides to whichever row, card or logo the pointer is over. In Chrome
// and Edge a rim ring bends what's underneath (SVG displacement backdrop filter) with
// a colour fringe; Safari and Firefox can't filter the backdrop that way.
(() => {
  const root = document.documentElement;
  const qs = new URLSearchParams(location.search).get("lens");
  let on = document.body.dataset.lens === "on", tune = false;
  try {
    if (qs === "1" || qs === "tune") sessionStorage.setItem("lens", qs);
    if (qs === "0") sessionStorage.removeItem("lens");
    const st = sessionStorage.getItem("lens");
    if (st) on = true;
    if (st === "tune") tune = true;
  } catch (e) { if (qs === "1" || qs === "tune") on = true; if (qs === "tune") tune = true; }
  if (qs === "0") on = false;
  if (!on || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  root.classList.add("lens-on");

  // ---- every adjustable setting, with the current look as defaults ----
  const DEFAULTS = {
    glide: 330,        // ms to glide to a new item
    bounce: .05,         // 0 = no overshoot … 1 = springy
    settle: 1500,       // ms without moving before the lens counts as "at rest"
    fade: 2000,         // ms for the bend and fringe to fade out at rest
    squash: 2,         // px the lens squashes along its travel while gliding
    swellX: -10,       // px the lens grows (or shrinks, if negative) sideways when it settles
    swellY: -10,       // px the lens grows (or shrinks) in height when it settles
    padX: 10,          // extra px around items, sideways
    padY: 10,          // extra px around items, in height
    round: 100,        // % roundness of the corners
    bend: 22,          // px how far the rim pulls content in (Chrome/Edge)
    rim: 4,            // px width of the bending rim (Chrome/Edge)
    magnify: 0,        // px magnification in the middle (Chrome/Edge)
    spread: 7,         // % colour split at the rim (Chrome/Edge)
    meet: 1,           // 1 = bend fades to zero at the very edge so lines meet
    inward: 0,         // 0 = edges shrink what's under them (iOS), 1 = edges stretch it
    restBend: 1,       // 1 = keep the bend on at rest (Chrome/Edge)
    fringe: 1,        // colour fringe strength while gliding
    fringeRest: .3,     // colour fringe strength at rest
    brightness: 1.18,
    saturation: 1.6,
    contrast: 1.05,
    blur: 0,           // px frost
    tint: .10,         // white tint of the glass
    edge: .35,         // brightness of the outline
    highlight: .26,    // brightness of the top shine
    shadow: .45,       // drop shadow
    imageFringe: 1,    // 1 = over a picture or brand logo the fringe takes its colours
    flatRest: 1,       // 1 = at rest the lens goes flat: no shine, colour, bend or shadow
    restEdge: .25,     // outline brightness at rest (0 = no outline)
    restFill: 0,       // soft fill at rest: above 0 lighter, below 0 darker
    // glass containers ("pads") behind the releases and the streaming logos
    relWidth: 100, relExX: 0, relExY: 0, relSwX: 0, relSwY: 0, relRow: 20, relRadius: 24, relPadX: 22, relPadY: 6, relTint: .16, relEdge: .28, relShine: .45, relShadow: .35,
    logoWidth: 100, logoExX: -30, logoExY: -30, logoSwX: 0, logoSwY: 0, logoSize: 50, logoRow: 30, logoRadius: 36, logoPadX: 10, logoPadY: 8, logoGap: 0, logoTint: .16, logoEdge: .28, logoShine: .45, logoShadow: .35,
  };
  // lens settings that can differ per section; the rest are pad settings
  const LENS_KEYS = ["glide","bounce","settle","fade","squash","swellX","swellY","padX","padY","round","bend","rim","magnify","spread","meet","inward","restBend","fringe","fringeRest","brightness","saturation","contrast","blur","tint","edge","highlight","shadow","imageFringe","flatRest","restEdge","restFill"];
  const SECTIONS = { menu: "Menu", latest: "Latest release", releases: "Releases", video: "Video list", soundcloud: "SoundCloud list", logos: "Streaming logos", contact: "Contact logos", works: "Works", gallery: "Gallery" };
  // per-section overrides of the shared lens settings
  const SECTION_DEFAULTS = {
    logos: { swellX: -20, swellY: -20, padX: 10, padY: 10, rim: 32, fringe: .8, restFill: -.5, bend: 4 },
    contact: { swellX: -20, swellY: -20, padX: 10, padY: 10, rim: 32, fringe: .8, restFill: -.5, bend: 4 },
    // iOS-style: the lens is taller than the bar and shrinks it at the edges
    menu: { rim: 16, bend: 10, padY: 7, padX: 13 },
    // list panels: the lens overhangs the panel's sides and bends its edges like the menu
    releases: { rim: 16, bend: 10, padX: 6 },
    video: { rim: 14, bend: 9, padX: 6 },
  };
  const clone = o => JSON.parse(JSON.stringify(o));
  let cfg = { ...DEFAULTS, sec: clone(SECTION_DEFAULTS) };
  if (tune) { try { const saved = JSON.parse(localStorage.getItem("lensTune") || "{}"); Object.assign(cfg, saved); cfg.sec = saved.sec || clone(SECTION_DEFAULTS); } catch (e) {} }
  const eff = name => Object.assign({}, cfg, cfg.sec[name] || {});

  const ua = navigator.userAgent;
  const canBend = /Chrome\/|Edg\//.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  if (canBend) root.classList.add("lens-bend");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("width", "0"); svg.setAttribute("height", "0");
  svg.setAttribute("aria-hidden", "true");
  svg.style.position = "absolute";
  document.body.append(svg);
  let filterCount = 0;
  const mapCache = new Map();
  const E = 20;   // px of room around the lens so the bend never samples past its layer

  // Displacement map in pixels: optional magnification in the middle, and a rim band
  // where content is sampled from further out, so it is squeezed in under the edge.
  function makeMap(w, h, r, maxBand, lc) {
    const band = Math.max(4, Math.min(Math.min(w, h) * 0.45, maxBand));
    // inward: sample from inside the lens, so edges curve in. Capped at half the rim
    // width so the picture never folds over itself.
    const dir = lc.inward ? -1 : 1;
    // "meet": the bend is zero at the edge, peaks inside the rim and eases back to zero,
    // so lines crossing the edge stay continuous. Each profile is capped so the picture
    // never folds over itself.
    const meet = !!lc.meet;
    const cap = meet ? band / Math.PI * 0.95 : band * (lc.inward ? 0.5 : 0.9);
    const R = Math.min(lc.bend, cap), M = lc.magnify;
    const key = [w, h, r, band, R, M, dir, meet, E].join("x");
    if (mapCache.has(key)) return mapCache.get(key);
    const S = 2 * (M + R) + 2;
    const c = document.createElement("canvas");
    const CW = w + 2 * E, CH = h + 2 * E;
    c.width = CW; c.height = CH;
    const g = c.getContext("2d"), img = g.createImageData(CW, CH), d = img.data;
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
      const px = x + .5 - CW / 2, py = y + .5 - CH / 2;
      const qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r);
      const sd = Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r;
      const depth = Math.max(0, -sd);
      let nx, ny;
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; nx = Math.sign(px) * qx / l; ny = Math.sign(py) * qy / l; }
      else if (qx > qy) { nx = Math.sign(px); ny = 0; } else { nx = 0; ny = Math.sign(py); }
      const mx = -px / Math.max(w / 2, 1) * M, my = -py / Math.max(h / 2, 1) * M;
      const u = depth / band;
      const t = sd > 0 || u >= 1 ? 0 : meet ? Math.sin(Math.PI * u) : Math.pow(1 - u, 2);
      const dx = mx + dir * nx * R * t, dy = my + dir * ny * R * t;
      const i = (y * CW + x) * 4;
      d[i] = 128 + dx / S * 255;
      d[i + 1] = 128 + dy / S * 255;
      d[i + 2] = 128; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const out = { url: c.toDataURL(), S, band };
    mapCache.set(key, out);
    return out;
  }

  function makeFilter() {
    const id = "lens-filter-" + (++filterCount);
    const f = document.createElementNS(NS, "filter");
    f.setAttribute("id", id);
    f.setAttribute("x", "0"); f.setAttribute("y", "0");
    f.setAttribute("width", "100%"); f.setAttribute("height", "100%");
    f.setAttribute("color-interpolation-filters", "sRGB");
    f.innerHTML = `
      <feImage result="map" x="0" y="0" preserveAspectRatio="none"/>
      <feDisplacementMap in="SourceGraphic" in2="map" xChannelSelector="R" yChannelSelector="G" result="dR"/>
      <feDisplacementMap in="SourceGraphic" in2="map" xChannelSelector="R" yChannelSelector="G" result="dG"/>
      <feDisplacementMap in="SourceGraphic" in2="map" xChannelSelector="R" yChannelSelector="G" result="dB"/>
      <feColorMatrix in="dR" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>
      <feColorMatrix in="dG" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>
      <feColorMatrix in="dB" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>
      <feBlend in="r" in2="g" mode="screen" result="rg"/>
      <feBlend in="rg" in2="b" mode="screen"/>`;
    svg.append(f);
    return { id, f };
  }
  function sizeFilter(filter, w, h, r, maxBand, c) {
    const im = filter.f.querySelector("feImage");
    const m = makeMap(w, h, r, maxBand, c);
    im.setAttribute("href", m.url);
    im.setAttribute("width", w + 2 * E); im.setAttribute("height", h + 2 * E);
    const k = c.spread / 100;
    const maps = filter.f.querySelectorAll("feDisplacementMap");
    maps[0].setAttribute("scale", m.S);
    maps[1].setAttribute("scale", m.S * (1 + k / 2));
    maps[2].setAttribute("scale", m.S * (1 + k));
    return m.band;
  }

  // colours for the fringe, read from a picture: left half, right half, bottom; made
  // bright enough to show as a glow. Same-origin images only; anything else returns null.
  const colourCache = new WeakMap();
  function pictureColours(img) {
    if (!img || !img.complete || !img.naturalWidth) return null;
    if (colourCache.has(img)) return colourCache.get(img);
    let out = null;
    try {
      const c = document.createElement("canvas"); c.width = 16; c.height = 16;
      const g = c.getContext("2d", { willReadFrequently: true });
      g.drawImage(img, 0, 0, 16, 16);
      const d = g.getImageData(0, 0, 16, 16).data;
      const avg = (x0, x1, y0, y1) => {
        let r = 0, gg = 0, b = 0, n = 0;
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * 16 + x) * 4; r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
        r /= n; gg /= n; b /= n;
        // push toward full brightness and a little more saturation
        const mx = Math.max(r, gg, b, 1), mean = (r + gg + b) / 3;
        const sat = v => mean + (v - mean) * 1.6;
        const k = 255 / Math.max(sat(r), sat(gg), sat(b), 1);
        return [sat(r), sat(gg), sat(b)].map(v => Math.max(0, Math.min(255, Math.round(v * k)))).join(" ");
      };
      out = { a: avg(0, 8, 0, 16), b: avg(8, 16, 0, 16), c: avg(0, 16, 10, 16) };
    } catch (e) { out = null; }
    colourCache.set(img, out);
    return out;
  }

  // fringe colours for a brand logo: its brand colour (Instagram: its gradient)
  const hexToRgb = h => { h = h.trim().replace("#", ""); if (h.length === 3) h = h.replace(/./g, "$&$&"); const n = parseInt(h, 16); return isNaN(n) ? null : [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  function logoColours(item) {
    const a = item.matches && item.matches("[data-brand]") ? item : item.querySelector && item.querySelector("[data-brand]");
    if (!a) return null;
    if (a.dataset.brand === "instagram") return { a: "253 89 73", b: "40 90 235", c: "214 36 159" };
    const rgb = hexToRgb(getComputedStyle(a).getPropertyValue("--brand"));
    if (!rgb) return null;
    const light = rgb.map(v => Math.round(v + (255 - v) * .35));
    return { a: rgb.join(" "), b: rgb.join(" "), c: light.join(" ") };
  }

  const lenses = [];
  function attach(name, container, itemSel, opts = {}) {
    if (!container) return;
    const basePadX = opts.padX ?? opts.pad ?? 0, basePadY = opts.padY ?? opts.pad ?? 0, radius = opts.radius || 999;
    const host = opts.host || container;   // where the lens lives (outside a scrolling list)
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    // two sibling layers: crisp glass across the middle, and a rim ring that bends
    const lens = document.createElement("div");
    lens.className = "lens";
    lens.setAttribute("aria-hidden", "true");
    lens.innerHTML = '<span class="lens-glass"></span><span class="lens-rim"></span>';
    host.append(lens);
    const rim = lens.querySelector(".lens-rim"), glass = lens.querySelector(".lens-glass");
    const filter = canBend ? makeFilter() : null;
    // the rim only bends: the crisp glass under it already gives the tint, so the rim can
    // fade in and out over it without a brightness step
    if (filter) rim.style.backdropFilter = rim.style.webkitBackdropFilter = `url(#${filter.id})`;
    let current = null, last = null, sizeKey = "", settle = 0;

    function moveTo(item, quiet) {
      const cfg = eff(name);
      const padX = basePadX + cfg.padX, padY = basePadY + cfg.padY;
      const cr = host.getBoundingClientRect(), r = item.getBoundingClientRect();
      const offY = host === container ? container.scrollTop : -host.clientTop;
      // bars (the menu) make the lens as tall as the bar plus "extra height" above and
      // below, so its rim sits over the bar's edges and the word stays untouched
      // lists that fill their panel (releases) make the lens as wide as the panel plus
      // "extra width" on each side, so it reaches over the panel's edges
      const w = opts.barWidth ? Math.round(host.offsetWidth + cfg.padX * 2) : Math.round(r.width + padX * 2);
      const h = opts.barHeight ? Math.round(container.clientHeight + cfg.padY * 2) : Math.round(r.height + padY * 2);
      const x = opts.barWidth ? -host.clientLeft - cfg.padX : r.left - cr.left + container.scrollLeft - padX;
      // bars (the menu) centre the lens on the bar itself, not on the link's text box
      const y = opts.centerY ? (container.clientHeight - h) / 2
                             : r.top - cr.top + offY - padY;
      const rad = Math.max(0, Math.min(radius, h / 2, w / 2) * cfg.round / 100);
      const key = `${w}x${h}x${rad}`;
      if (filter && key !== sizeKey) {
        sizeKey = key;
        const band = sizeFilter(filter, w, h, Math.round(rad), Math.min(opts.maxBand ?? 999, cfg.rim), cfg);
        // the rim layer reaches E px past the lens (a transparent border); its mask keeps
        // only the ring between the lens edge and the band
        rim.style.inset = -E + "px"; rim.style.borderWidth = E + "px";
        rim.style.borderRadius = (rad + E) + "px"; rim.style.padding = band + "px";
      }
      lens.style.width = w + "px"; lens.style.height = h + "px";
      lens.style.left = x + "px"; lens.style.top = y + "px";
      lens.style.borderRadius = rad + "px";
      lens.style.setProperty("--hold-x", Math.max(.5, (cfg.swellX * 2) / w + 1).toFixed(4));
      lens.style.setProperty("--hold-y", Math.max(.5, (cfg.swellY * 2) / h + 1).toFixed(4));
      // fringe colours: from the picture under the lens, else the default pink / blue / green
      const pic = cfg.imageFringe ? (pictureColours(item.tagName === "IMG" ? item : item.querySelector("img")) || logoColours(item)) : null;
      if (pic) { lens.style.setProperty("--fr-a", pic.a); lens.style.setProperty("--fr-b", pic.b); lens.style.setProperty("--fr-c", pic.c); }
      else ["--fr-a", "--fr-b", "--fr-c"].forEach(v => lens.style.removeProperty(v));
      if (quiet) return;
      if (!reduced && cfg.squash > 0 && last && current !== item) {
        const horizontal = Math.abs(x - last.x) > Math.abs(y - last.y);
        const st = Math.min(.25, cfg.squash / Math.max(1, horizontal ? w : h));
        lens.style.setProperty("--st", st.toFixed(4));
        lens.classList.remove("stretch-x", "stretch-y"); void lens.offsetWidth;
        lens.classList.add(horizontal ? "stretch-x" : "stretch-y");
      }
      last = { x, y };
      if (!reduced) {
        lens.classList.remove("held"); lens.classList.add("moving"); clearTimeout(settle);
        settle = setTimeout(() => { lens.classList.remove("moving"); lens.classList.add("held"); }, cfg.settle);
      }
      if (!lens.classList.contains("show")) {
        lens.classList.add("no-anim"); void lens.offsetWidth;
        lens.classList.remove("no-anim"); lens.classList.add("show");
      }
      current = item;
    }
    container.addEventListener("pointerover", e => {
      const item = e.target.closest(itemSel);
      if (item && container.contains(item) && item !== current) moveTo(item);
    });
    container.addEventListener("pointerleave", () => { lens.classList.remove("show", "moving", "held"); clearTimeout(settle); current = null; last = null; });
    container.addEventListener("scroll", () => { if (current) moveTo(current, true); }, { passive: true });
    lenses.push({ name, lens, refresh: () => { sizeKey = ""; if (current) moveTo(current, true); } });
  }

  function lensVars(el, cfg) {
    const v = (k, val) => el.style.setProperty(k, val);
    const b = cfg.bounce;
    v("--lens-glide", cfg.glide + "ms");
    v("--lens-ease", `cubic-bezier(.22, ${(.8 + b * .9).toFixed(2)}, ${(.24 + b * .1).toFixed(2)}, ${(1 + b * .6).toFixed(2)})`);
    v("--lens-fade", cfg.fade + "ms");
    v("--lens-bri", cfg.brightness); v("--lens-sat", cfg.saturation); v("--lens-con", cfg.contrast);
    v("--lens-blur", cfg.blur + "px");
    v("--lens-tint", cfg.tint); v("--lens-edge", cfg.edge); v("--lens-hi", cfg.highlight); v("--lens-shadow", cfg.shadow);
    v("--lens-fringe", cfg.fringe); v("--lens-fringe-rest", cfg.fringeRest);
    v("--lens-rest-edge", cfg.restEdge);
    v("--lens-rest-fill", cfg.restFill >= 0 ? `rgb(255 255 255 / ${cfg.restFill})` : `rgb(0 0 0 / ${-cfg.restFill})`);
  }
  function apply() {
    lensVars(root, cfg);
    lenses.forEach(l => { const c = eff(l.name); lensVars(l.lens, c); l.lens.classList.toggle("restbend", !!c.restBend); l.lens.classList.toggle("flat", !!c.flatRest); });
    const pads = [[document.getElementById("release-list"), "rel"], [document.querySelector("#listen .platforms"), "logo"]];
    pads.forEach(([el, k]) => {
      if (!el) return;
      const sv = (n, val) => el.style.setProperty(n, val);
      sv("--pad-radius", cfg[k + "Radius"] + "px");
      sv("--pad-w", cfg[k + "Width"] + "%");
      sv("--pad-ex", cfg[k + "ExX"] + "px"); sv("--pad-ey", cfg[k + "ExY"] + "px");
      sv("--pad-sx", cfg[k + "SwX"] + "px"); sv("--pad-sy", cfg[k + "SwY"] + "px");
      if (k === "rel") sv("--row-py", cfg.relRow + "px");
      if (k === "logo") { sv("--logo-size", cfg.logoSize + "px"); sv("--logo-py", cfg.logoRow + "px"); }
      sv("--pad-px", cfg[k + "PadX"] + "px"); sv("--pad-py", cfg[k + "PadY"] + "px");
      sv("--pad-tint", cfg[k + "Tint"]); sv("--pad-edge", cfg[k + "Edge"]);
      sv("--pad-shine", cfg[k + "Shine"]); sv("--pad-shadow", cfg[k + "Shadow"]);
      if (k === "logo") sv("--pad-gap", cfg.logoGap + "px");
    });
    mapCache.clear();
    lenses.forEach(l => l.refresh());
  }
  attach("menu", document.querySelector(".nav nav"), "a", { padX: 14, padY: 8, radius: 999, centerY: true, barHeight: true });
  attach("latest", document.querySelector(".hero-bottom"), ".latest", { pad: 6, radius: 28 });
  attach("releases", document.getElementById("release-list"), "li", { padX: 12, padY: 2, radius: 18, barWidth: true });
  attach("video", document.querySelector(".video-list"), "li", { padX: 0, padY: 0, radius: 14, barWidth: true, host: document.querySelector(".video-side") });
  attach("soundcloud", document.querySelector(".sc-list"), "li", { padX: 0, padY: 0, radius: 14, maxBand: 9 });
  attach("logos", document.querySelector("#listen .platforms"), "li", { padX: 6, padY: 4, radius: 26 });
  attach("contact", document.querySelector(".contact-links"), "li", { padX: 6, padY: 4, radius: 26 });
  attach("works", document.querySelector(".works"), ".work", { pad: 6, radius: 30 });
  document.querySelectorAll(".gallery").forEach(g => attach("gallery", g, ".shot", { pad: 4, radius: 20 }));
  apply();

  if (tune) buildPanel();

  // ---- tuning panel (only with ?lens=tune) ----
  function buildPanel() {
    const GROUPS = [
      ["Motion", [
        ["glide", "Glide time", 100, 1200, 10, "ms"],
        ["bounce", "Bounce", 0, 1, .05, ""],
        ["squash", "Squash while gliding", 0, 30, 1, "px"],
        ["settle", "Rest after", 100, 1500, 20, "ms"],
      ]],
      ["Shape", [
        ["padX", "Extra width", -12, 24, 1, "px"],
        ["padY", "Extra height", -12, 24, 1, "px"],
        ["round", "Corner roundness", 0, 100, 1, "%"],
        ["swellX", "Swell at rest, width", -20, 20, 1, "px"],
        ["swellY", "Swell at rest, height", -20, 20, 1, "px"],
      ]],
      ["Edge bend (Chrome / Edge)", [
        ["bend", "Bend strength", 0, 30, 1, "px"],
        ["rim", "Rim width", 4, 60, 1, "px"],
        ["magnify", "Magnify middle", 0, 20, 1, "px"],
        ["spread", "Colour split", 0, 30, 1, "%"],
        ["meet", "Edges meet (no step at the rim)", 0, 1, 1, ""],
        ["inward", "Stretch edges instead of shrinking", 0, 1, 1, ""],
        ["restBend", "Keep bend at rest", 0, 1, 1, ""],
        ["fade", "Fade to rest", 0, 2000, 50, "ms"],
      ]],
      ["Colour fringe", [
        ["fringe", "While gliding", 0, 1, .05, ""],
        ["fringeRest", "At rest", 0, 1, .05, ""],
        ["imageFringe", "Take colours from the picture or logo underneath", 0, 1, 1, ""],
      ]],
      ["Glass", [
        ["brightness", "Brightness", .8, 1.6, .01, "×"],
        ["saturation", "Saturation", .5, 2.5, .05, "×"],
        ["contrast", "Contrast", .8, 1.4, .01, "×"],
        ["blur", "Frost", 0, 20, .5, "px"],
        ["tint", "White tint", 0, .4, .01, ""],
        ["edge", "Outline", 0, 1, .05, ""],
        ["highlight", "Top shine", 0, .8, .02, ""],
        ["shadow", "Shadow", 0, 1, .05, ""],
        ["flatRest", "Flat at rest (no glow)", 0, 1, 1, ""],
        ["restEdge", "Outline at rest", 0, 1, .02, ""],
        ["restFill", "Fill at rest (− darker, + lighter)", -.5, .5, .01, ""],
      ]],
      ["Releases pad", [
        ["relWidth", "Width", 40, 100, 1, "%"],
        ["relExX", "Extra width", -40, 40, 1, "px"],
        ["relExY", "Extra height", -40, 40, 1, "px"],
        ["relSwX", "Swell at rest, width", -30, 30, 1, "px"],
        ["relSwY", "Swell at rest, height", -30, 30, 1, "px"],
        ["relRow", "Row height (space above and below)", 4, 40, 1, "px"],
        ["relRadius", "Corner radius", 0, 60, 1, "px"],
        ["relPadX", "Inner space, sides", 0, 60, 1, "px"],
        ["relPadY", "Inner space, top / bottom", 0, 40, 1, "px"],
        ["relTint", "White tint", 0, .4, .01, ""],
        ["relEdge", "Outline", 0, 1, .02, ""],
        ["relShine", "Top shine", 0, 1, .05, ""],
        ["relShadow", "Shadow", 0, 1, .05, ""],
      ]],
      ["Streaming logos pad", [
        ["logoWidth", "Width", 40, 100, 1, "%"],
        ["logoExX", "Extra width", -40, 40, 1, "px"],
        ["logoExY", "Extra height", -40, 40, 1, "px"],
        ["logoSwX", "Swell at rest, width", -30, 30, 1, "px"],
        ["logoSwY", "Swell at rest, height", -30, 30, 1, "px"],
        ["logoSize", "Logo size", 20, 80, 1, "px"],
        ["logoRow", "Height (space above and below logos)", 4, 50, 1, "px"],
        ["logoRadius", "Corner radius", 0, 60, 1, "px"],
        ["logoPadX", "Inner space, sides", 0, 60, 1, "px"],
        ["logoPadY", "Inner space, top / bottom", 0, 40, 1, "px"],
        ["logoGap", "Space between logos", 0, 40, 1, "px"],
        ["logoTint", "White tint", 0, .4, .01, ""],
        ["logoEdge", "Outline", 0, 1, .02, ""],
        ["logoShine", "Top shine", 0, 1, .05, ""],
        ["logoShadow", "Shadow", 0, 1, .05, ""],
      ]],
    ];
    const panel = document.createElement("aside");
    panel.className = "lens-tuner";
    panel.setAttribute("aria-label", "Lens settings");
    panel.innerHTML = `<div class="lt-head"><strong>Lens settings</strong>
        <span class="lt-hist"><button type="button" data-act="undo" aria-label="Undo" title="Undo (Ctrl+Z)">↶</button><button type="button" data-act="redo" aria-label="Redo" title="Redo (Ctrl+Shift+Z)">↷</button></span>
        <button type="button" data-act="min" aria-label="Collapse">–</button></div>
      <div class="lt-sec"><label for="lt-section">Lens for</label><select id="lt-section"><option value="all">All sections</option>${Object.entries(SECTIONS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
        <button type="button" data-act="clear" hidden>Use shared values</button></div>
      <div class="lt-body"></div>
      <div class="lt-foot"><button type="button" data-act="copy">Copy settings</button><button type="button" data-act="reset">Reset</button></div>
      <textarea class="lt-out" readonly hidden></textarea>`;
    const body = panel.querySelector(".lt-body"), select = panel.querySelector("#lt-section"), clearBtn = panel.querySelector('[data-act="clear"]');
    const fmt = (v, step, unit) => (step < 1 ? (+v).toFixed(2).replace(/0$/, "") : Math.round(v)) + unit;
    let sec = "all";
    const isLens = k => LENS_KEYS.includes(k);
    const valueOf = k => (isLens(k) && sec !== "all" ? eff(sec)[k] : cfg[k]);
    function write(k, v) {
      if (isLens(k) && sec !== "all") { (cfg.sec[sec] = cfg.sec[sec] || {})[k] = v; } else cfg[k] = v;
    }

    // undo / redo: one step per slider drag or click
    const undo = [], redo = [];
    let dragging = false;
    const snap = () => clone(cfg);
    function remember() { undo.push(snap()); if (undo.length > 200) undo.shift(); redo.length = 0; updateHist(); }
    function restore(state) { cfg = state; refresh(); save(); }
    function updateHist() {
      panel.querySelector('[data-act="undo"]').disabled = !undo.length;
      panel.querySelector('[data-act="redo"]').disabled = !redo.length;
    }

    const inputs = {};
    GROUPS.forEach(([title, rows]) => {
      const fs = document.createElement("fieldset");
      fs.innerHTML = `<legend>${title}</legend>`;
      if (isLens(rows[0][0])) fs.classList.add("lt-lens");
      rows.forEach(([k, label, min, max, step, unit]) => {
        const id = "lt-" + k;
        const row = document.createElement("label");
        row.className = "lt-row";
        row.htmlFor = id;
        if (min === 0 && max === 1 && step === 1) {
          row.innerHTML = `<span>${label}</span><input id="${id}" type="checkbox">`;
          const inp = row.querySelector("input");
          inp.addEventListener("change", () => { remember(); write(k, inp.checked ? 1 : 0); save(); refresh(); });
          inputs[k] = { row, set: v => { inp.checked = !!v; } };
        } else {
          row.innerHTML = `<span>${label}</span><output></output><input id="${id}" type="range" min="${min}" max="${max}" step="${step}">`;
          const inp = row.querySelector("input"), out = row.querySelector("output");
          const show = () => { out.textContent = fmt(inp.value, step, unit); };
          inp.addEventListener("input", () => { if (!dragging) { remember(); dragging = true; } write(k, +inp.value); show(); save(); markOverrides(); });
          inp.addEventListener("change", () => { dragging = false; });
          inputs[k] = { row, set: v => { inp.value = v; show(); } };
        }
        fs.append(row);
      });
      body.append(fs);
    });
    function markOverrides() {
      const o = sec !== "all" ? cfg.sec[sec] || {} : {};
      Object.entries(inputs).forEach(([k, r]) => r.row.classList.toggle("lt-own", k in o));
      clearBtn.hidden = sec === "all" || !Object.keys(o).length;
    }
    function refresh() { Object.keys(inputs).forEach(k => inputs[k].set(valueOf(k))); markOverrides(); updateHist(); }
    select.addEventListener("change", () => { sec = select.value; panel.classList.toggle("lt-one", sec !== "all"); refresh(); });
    refresh();

    function save() { try { localStorage.setItem("lensTune", JSON.stringify(cfg)); } catch (e) {} apply(); }
    const changed = () => {
      const o = {};
      Object.keys(DEFAULTS).forEach(k => { if (cfg[k] !== DEFAULTS[k]) o[k] = cfg[k]; });
      const secs = {};
      Object.entries(cfg.sec).forEach(([n, v]) => { if (Object.keys(v).length && JSON.stringify(v) !== JSON.stringify(SECTION_DEFAULTS[n] || {})) secs[n] = v; });
      Object.keys(SECTION_DEFAULTS).forEach(n => { if (!cfg.sec[n] || !Object.keys(cfg.sec[n]).length) secs[n] = {}; });
      if (Object.keys(secs).length) o.sections = secs;
      return o;
    };
    panel.addEventListener("click", e => {
      const btn = e.target.closest("button"); if (!btn) return;
      const act = btn.dataset.act;
      if (act === "min") { panel.classList.toggle("min"); btn.textContent = panel.classList.contains("min") ? "+" : "–"; }
      if (act === "undo" && undo.length) { redo.push(snap()); restore(undo.pop()); }
      if (act === "redo" && redo.length) { undo.push(snap()); restore(redo.pop()); }
      if (act === "clear") { remember(); delete cfg.sec[sec]; save(); refresh(); }
      if (act === "reset") { remember(); cfg = { ...DEFAULTS, sec: clone(SECTION_DEFAULTS) }; save(); refresh(); }
      if (act === "copy") {
        const text = "lens " + JSON.stringify(changed());
        const out = panel.querySelector(".lt-out");
        const done = msg => { btn.textContent = msg; setTimeout(() => { btn.textContent = "Copy settings"; }, 1800); };
        const fallback = () => { out.hidden = false; out.value = text; out.select(); done("Select and copy below"); };
        if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => done("Copied"), fallback); else fallback();
      }
    });
    document.addEventListener("keydown", e => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z") return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) && !panel.contains(document.activeElement)) return;
      e.preventDefault();
      panel.querySelector(`[data-act="${e.shiftKey ? "redo" : "undo"}"]`).click();
    });
    document.body.append(panel);
  }
})();
