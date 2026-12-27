// Section titles: each scrolls up into the menu bar, docks beside the logo (shifted
// right of it and scaled to fit the bar) and stays there until its section ends.
(() => {
  const nav = document.querySelector(".nav");
  const brand = nav && nav.querySelector(".brand");
  const heads = [...document.querySelectorAll(".band-head")];
  if (!brand || !heads.length) return;
  document.documentElement.classList.add("js-dock");
  let items = [];

  function measure() {
    const navH = nav.offsetHeight;
    const brandRight = brand.getBoundingClientRect().right + 20;
    items = heads.map(h => {
      const band = h.closest(".band"), box = h.parentElement;
      const pad = parseFloat(getComputedStyle(band).paddingTop) || 0;
      const boxLeft = box.getBoundingClientRect().left + (parseFloat(getComputedStyle(box).paddingLeft) || 0);
      const scale = Math.min(.6, (navH * .5) / h.offsetHeight);   // about half the bar's height
      h.style.setProperty("--dock-s", scale.toFixed(3));
      h.style.setProperty("--dock-x", Math.max(0, brandRight - boxLeft) + "px");
      h.style.setProperty("--dock-top", ((navH - h.offsetHeight * scale) / 2).toFixed(1) + "px");
      return { h, band, box, pad, navH };
    });
    update();
  }
  function update() {
    let any = false;
    for (const it of items) {
      const b = it.band.getBoundingClientRect(), box = it.box.getBoundingClientRect();
      // dock as the title's own place reaches the bar; undock once its section has gone by
      const on = b.top + it.pad <= it.navH + 8 && box.bottom > it.navH;
      it.h.classList.toggle("docked", on);
      if (on) any = true;
    }
    nav.classList.toggle("docked", any);
  }
  let raf = 0;
  window.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); }); }, { passive: true });
  window.addEventListener("resize", measure);
  window.addEventListener("load", measure);
  document.fonts && document.fonts.ready.then(measure);
  measure();
})();
