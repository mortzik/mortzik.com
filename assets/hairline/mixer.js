/**
 * Mixer: a desk of eight channel strips, each a fader in its slot and two
 * knobs behind it. The pointer is projected onto the desk's top, which never
 * moves: its x picks the nearest channel, its y is where that fader is pulled
 * to, and the neighbours follow by distance, each on its own spring. At rest
 * the faders hold a mix, uneven, with the loudest cap lit. The slider is the
 * reach, in channels.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, seg, unproj, spring, stepS,
  flatDot, mk, place, pointer, put, register, disposer, solid, lerp,
} = HL;

const N = 8, GAP = 15, TRAVEL = 66, Y0 = 6, CW = 10, CD = 6, CH = 8, PB = 6;
const REST = [0.42, 0.66, 0.5, 0.78, 0.58, 0.34, 0.62, 0.47];
const X = (i) => 10 + i * GAP;                         // channel centre on the desk
const Y = (pos) => Y0 + (1 - pos) * TRAVEL;            // fader up = far end of its slot

/** Share of the pull at u reaches from the chosen channel: 1 → .3 at half → .08 beyond. */
const falloff = (u) => (u <= 0 ? 1 : u <= 0.5 ? 1 - u * 1.4 : u <= 1 ? 0.3 - (u - 0.5) * 0.44 : 0.08);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  const W = X(N - 1) + 10;
  fit(C, [[-4, -24, -PB], [W, -24, -PB], [W, Y0 + TRAVEL + 8, -PB], [-4, Y0 + TRAVEL + 8, -PB], [0, 0, CH + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  let R = value, over = null;

  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-4, -24, W, Y0 + TRAVEL + 8, 8, 2);
  put(solid(g), prism(P, front, pr, pi, -PB, 0));

  // the slots and the knobs lie on the desk; a slot is a dim line with a dot at each end
  const marks = mk("g", {}, g);
  for (let i = 0; i < N; i++) {
    mk("path", { d: seg(P(X(i), Y0, 0), P(X(i), Y0 + TRAVEL, 0)), class: "lo nf" }, marks);
  }
  const knobs = mk("g", {}, g);
  for (let i = 0; i < N; i++) for (const [ky, kh] of [[-17, 3.2], [-8, 2.4]]) {
    const [kr, ki] = rings(X(i) - 3, ky - 3, X(i) + 3, ky + 3, 3, 0.8);
    put(solid(knobs), prism(P, front, kr, ki, 0, kh));
  }

  // a meter dot at the near end of each slot, lit by how far up its fader is
  const leds = [];
  for (let i = 0; i < N; i++) {
    const d = flatDot(marks, C, 0.7, "dot off");
    place(d, P(X(i), Y0 + TRAVEL + 4, 0));
    leds.push(d);
  }

  const capLayer = mk("g", {}, g);
  const caps = REST.map((r, i) => ({ i, r, sp: spring(r, { eps: 0.002 }), el: solid(capLayer), drawn: NaN, lit: null }));
  const loud = caps.reduce((a, b) => (b.r > a.r ? b : a));
  let chosen = loud;

  function drawCap(c) {
    const pos = c.sp.x;
    if (pos !== c.drawn) {
      c.drawn = pos;
      const y = Y(pos);
      const [ring, inner] = rings(X(c.i) - CW / 2, y - CD / 2, X(c.i) + CW / 2, y + CD / 2, 1.6, 0.8);
      put(c.el, prism(P, front, ring, inner, 0, CH));
      const lit = pos > 0.7 ? "dot m" : "dot off";
      if (lit !== c.lit) { c.lit = lit; leds[c.i].setAttribute("class", lit); }
    }
    c.el.sil.classList.toggle("hi", c === chosen);
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const c of caps) { if (stepS(c.sp, dt)) m = true; drawCap(c); }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    if (!over) {
      caps.forEach((c) => { c.sp.t = c.r; });
      chosen = loud;
      read.textContent = "rest";
    } else {
      const a = clamp(Math.round((over[0] - 10) / GAP), 0, N - 1);
      const pull = clamp(1 - (over[1] - Y0) / TRAVEL, 0.06, 0.96);
      caps.forEach((c) => { c.sp.t = lerp(c.r, pull, falloff(Math.abs(c.i - a) / R)); });
      chosen = caps[a];
      read.textContent = `ch ${a + 1}  ${Math.round(pull * 100)}`;
    }
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { over = unproj(C, p[0], p[1], 0); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { R = v; if (over) retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "mixer",
  means: "A desk of eight faders: the one under the pointer follows it, and its neighbours lean after.",
  rules: [1, 3, 5, 9],
  range: [1.2, 2.8, 4.5],
  tour: [[150, 120], [240, 190], [290, 130], null],
  mount,
});
