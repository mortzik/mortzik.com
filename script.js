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

// Liquid lens (test mode: add ?lens=1 to the address, or set lens_effect in the panel).
// A glass bubble glides to whichever row or logo the pointer is over. In Chrome and
// Edge it magnifies and bends what is underneath with an SVG displacement filter and
// a colour fringe; Safari and Firefox cannot filter the backdrop that way, so there it
// keeps the frost, rim and fringe without the bend.
(() => {
  const root = document.documentElement;
  const qs = new URLSearchParams(location.search).get("lens");
  let on = document.body.dataset.lens === "on";
  try {
    if (qs === "1") sessionStorage.setItem("lens", "1");
    if (qs === "0") sessionStorage.removeItem("lens");
    if (sessionStorage.getItem("lens") === "1") on = true;
  } catch (e) { if (qs === "1") on = true; }
  if (qs === "0") on = false;
  if (!on || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  root.classList.add("lens-on");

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

  // Displacement map, in pixels: a gentle magnification across the middle and a
  // stronger inward bend in a narrow band at the rounded rim (like a glass bead).
  // Returns the map and the filter scale that encodes those pixel shifts.
  function makeMap(w, h, r, maxBand = 26) {
    const key = `${w}x${h}x${r}x${maxBand}`;
    if (mapCache.has(key)) return mapCache.get(key);
    const m0 = Math.min(w, h);
    const band = Math.max(8, Math.min(m0 * 0.38, maxBand)); // width of the rim where content is squeezed
    const R = Math.min(band * 0.55, 12);        // how far beyond the lens the rim reaches, px
    const M = 0;                                 // no magnification in the middle
    const S = 2 * (M + R) + 2;                  // feDisplacementMap scale
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const px = x + .5 - w / 2, py = y + .5 - h / 2;
      const qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r);
      const sd = Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r;
      const depth = Math.max(0, -sd);
      // outward normal of the rounded rectangle at this point
      let nx, ny;
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; nx = Math.sign(px) * qx / l; ny = Math.sign(py) * qy / l; }
      else if (qx > qy) { nx = Math.sign(px); ny = 0; } else { nx = 0; ny = Math.sign(py); }
      // interior: magnify (sample closer to the centre)
      const mx = -px / Math.max(w / 2, 1) * M, my = -py / Math.max(h / 2, 1) * M;
      // rim: sample outward, so content near the edge is squeezed in rather than warped
      const t = Math.pow(Math.max(0, 1 - depth / band), 2);
      const dx = mx + nx * R * t, dy = my + ny * R * t;
      const i = (y * w + x) * 4;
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
  function sizeFilter(filter, w, h, r, maxBand) {
    const im = filter.f.querySelector("feImage");
    const m = makeMap(w, h, r, maxBand);
    im.setAttribute("href", m.url);
    im.setAttribute("width", w); im.setAttribute("height", h);
    const maps = filter.f.querySelectorAll("feDisplacementMap");
    maps[0].setAttribute("scale", m.S * 1.00);  // red
    maps[1].setAttribute("scale", m.S * 1.035); // green
    maps[2].setAttribute("scale", m.S * 1.07);  // blue: the spread shows as a fringe at the rim
    return m.band;
  }

  // A lens for one list: it glides between the items inside the container.
  function attach(container, itemSel, opts = {}) {
    if (!container) return;
    const padX = opts.padX ?? opts.pad ?? 0, padY = opts.padY ?? opts.pad ?? 0, radius = opts.radius || 999;
    if (getComputedStyle(container).position === "static") container.style.position = "relative";
    // The lens is a frame holding two sibling layers: crisp glass across the middle and,
    // in Chrome/Edge, a ring at the rim that bends what's underneath. Only the rim is
    // filtered, so text in the middle stays sharp and the rim bend can stay on at rest.
    const lens = document.createElement("div");
    lens.className = "lens";
    lens.setAttribute("aria-hidden", "true");
    lens.style.borderRadius = radius + "px";
    lens.innerHTML = '<span class="lens-glass"></span><span class="lens-rim"></span>';
    container.append(lens);
    const rim = lens.querySelector(".lens-rim"), glass = lens.querySelector(".lens-glass");
    const filter = canBend ? makeFilter() : null;
    if (filter) rim.style.backdropFilter = rim.style.webkitBackdropFilter = `url(#${filter.id}) saturate(160%) brightness(1.18) contrast(1.05)`;
    let current = null, lastX = null, sizeKey = "", settle = 0;

    function moveTo(item) {
      const cr = container.getBoundingClientRect(), r = item.getBoundingClientRect();
      const w = Math.round(r.width + padX * 2), h = Math.round(r.height + padY * 2);
      const x = r.left - cr.left + container.scrollLeft - padX;
      const y = r.top - cr.top + container.scrollTop - padY;
      const rad = Math.min(radius, h / 2, w / 2);
      if (filter && `${w}x${h}` !== sizeKey) { sizeKey = `${w}x${h}`; const band = sizeFilter(filter, w, h, Math.round(rad), opts.maxBand) + "px"; rim.style.padding = band; glass.style.padding = band; }
      lens.style.width = w + "px"; lens.style.height = h + "px";
      lens.style.left = x + "px"; lens.style.top = y + "px";
      lens.style.borderRadius = rad + "px";
      lens.style.setProperty("--hold-x", (Math.min(8, w * .04) / w).toFixed(4));
      lens.style.setProperty("--hold-y", (Math.min(12, h * .16) / h).toFixed(4));
      // stretch along the direction of travel, then settle
      if (!reduced && lastX !== null && current !== item) {
        const dx = x - lastX, dy = y - parseFloat(lens.dataset.y || y);
        const horizontal = Math.abs(dx) > Math.abs(dy);
        // squash by a few pixels whatever the item size, so wide rows don't jump
        const st = Math.min(.1, 10 / Math.max(1, horizontal ? w : h));
        lens.style.setProperty("--st", st.toFixed(4));
        lens.classList.remove("stretch-x", "stretch-y"); void lens.offsetWidth;
        lens.classList.add(horizontal ? "stretch-x" : "stretch-y");
      }
      lastX = x; lens.dataset.y = y;
      // while gliding the colour fringe is strong; once settled the lens swells a little
      // past the item (like holding a finger on it) and the fringe fades to a soft edge
      if (!reduced) { lens.classList.remove("held"); lens.classList.add("moving"); clearTimeout(settle);
        settle = setTimeout(() => { lens.classList.remove("moving"); lens.classList.add("held"); }, 460); }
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
    container.addEventListener("pointerleave", () => { lens.classList.remove("show", "moving", "held"); clearTimeout(settle); current = null; lastX = null; });
    container.addEventListener("scroll", () => { if (current) moveTo(current); }, { passive: true });
  }

  attach(document.querySelector(".nav nav"), "a", { padX: 14, padY: 8, radius: 999 });
  attach(document.querySelector(".hero-bottom"), ".latest", { pad: 6, radius: 28 });
  attach(document.getElementById("release-list"), "li", { padX: 12, padY: 2, radius: 18 });
  attach(document.querySelector(".video-list"), "li", { padX: 0, padY: 0, radius: 14, maxBand: 9 });
  attach(document.querySelector(".sc-list"), "li", { padX: 0, padY: 0, radius: 14, maxBand: 9 });
  document.querySelectorAll(".platforms").forEach(ul => attach(ul, "li", { padX: ul.classList.contains("contact-links") ? 20 : 6, padY: 4, radius: 26 }));
  attach(document.querySelector(".works"), ".work", { pad: 6, radius: 30 });
  document.querySelectorAll(".gallery").forEach(g => attach(g, ".shot", { pad: 4, radius: 20 }));
})();
