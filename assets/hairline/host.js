/* Mounts one Hairline figure (assets/hairline/mixer.js) into #mixer, the way the
   package's own mount does, and lets it walk its tour on its own until a pointer
   arrives. Hairline: github.com/lucasmarkes/hairline (MIT). */
window.hairline = (figure) => {
  const stage = document.getElementById("mixer");
  if (!stage || !window.HL) return;
  HL.inject(document);
  stage.setAttribute("data-hairline", figure.name);
  stage.setAttribute("role", "img");
  const svg = HL.mk("svg", { viewBox: "0 0 400 320", "aria-hidden": "true" }, stage);
  const out = document.createElement("span");
  out.className = "figure-read";
  out.setAttribute("aria-hidden", "true");
  stage.appendChild(out);
  const read = { set textContent(t) { out.textContent = t == null ? "" : String(t); }, get textContent() { return out.textContent; } };
  figure.mount({ stage, svg, read }, figure.range[1]);
  if (!out.textContent) read.textContent = "rest";
  if (!HL.reducedMotion()) HL.tour(stage, figure.tour || HL.LAP);
};
