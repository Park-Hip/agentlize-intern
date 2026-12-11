const NARROW = "(max-width: 639px)";
const SPOT_PAD = 8;
const GAP = 16;
const MARGIN = 16;

function stickyBottom() {
  const width = document.documentElement.clientWidth;
  let bottom = 0;
  for (const element of document.querySelectorAll("[data-sticky]")) {
    const style = getComputedStyle(element);
    if (style.position !== "sticky" && style.position !== "fixed") continue;
    const rect = element.getBoundingClientRect();
    if (rect.width < width * 0.6) continue;
    bottom = Math.max(bottom, (parseFloat(style.top) || 0) + rect.height);
  }
  return bottom;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

export function createTour(steps, { navigate, onEnd, fallbackFocus }) {
  let index = -1;
  let target = null;
  let returnFocus = null;
  let frame = 0;
  let observer = null;
  const inertRoots = [];

  const layer = document.createElement("div");
  layer.className = "tour-layer";
  const spot = document.createElement("div");
  spot.className = "tour-spot";
  spot.setAttribute("aria-hidden", "true");
  const card = document.createElement("section");
  card.className = "tour-card";
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  card.setAttribute("aria-labelledby", "tour-title");
  card.innerHTML = `<div class="tour-text" aria-live="polite">
      <p class="tour-count" id="tour-count"></p>
      <h2 class="tour-title" id="tour-title"></h2>
      <p class="tour-body" id="tour-body"></p>
    </div>
    <div class="tour-progress" aria-hidden="true"></div>
    <div class="tour-actions">
      <button type="button" class="tour-skip">Bỏ qua hướng dẫn</button>
      <div class="tour-nav">
        <button type="button" class="tour-prev">Quay lại</button>
        <button type="button" class="tour-next">Tiếp</button>
      </div>
    </div>`;
  const count = card.querySelector(".tour-count");
  const title = card.querySelector(".tour-title");
  const body = card.querySelector(".tour-body");
  const progress = card.querySelector(".tour-progress");
  const prev = card.querySelector(".tour-prev");
  const next = card.querySelector(".tour-next");
  const skip = card.querySelector(".tour-skip");
  progress.innerHTML = steps.map(() => "<span></span>").join("");

  function isNarrow() {
    return window.matchMedia(NARROW).matches;
  }

  function scrollToTarget() {
    const rect = target.getBoundingClientRect();
    const top = stickyBottom() + MARGIN;
    const narrow = isNarrow();
    const bottom = window.innerHeight - (narrow ? card.offsetHeight + MARGIN : MARGIN);
    const room = bottom - top;
    const needed = narrow ? rect.height : rect.height + card.offsetHeight + GAP;
    const lead = needed < room ? (room - needed) / 2 : 0;
    const y = rect.top + window.scrollY - top - lead;
    window.scrollTo({ top: Math.max(0, y), behavior: "instant" });
  }

  function placeSpot(rect) {
    const top = Math.max(rect.top - SPOT_PAD, -SPOT_PAD);
    const bottom = Math.min(rect.bottom + SPOT_PAD, window.innerHeight + SPOT_PAD);
    spot.style.top = `${top}px`;
    spot.style.left = `${rect.left - SPOT_PAD}px`;
    spot.style.width = `${rect.width + SPOT_PAD * 2}px`;
    spot.style.height = `${Math.max(0, bottom - top)}px`;
  }

  function placeCard(rect) {
    if (isNarrow()) {
      card.classList.add("is-sheet");
      card.style.left = "";
      card.style.top = "";
      return;
    }
    card.classList.remove("is-sheet");
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const cw = card.offsetWidth;
    const ch = card.offsetHeight;
    const top = stickyBottom() + MARGIN;
    const spotTop = rect.top - SPOT_PAD;
    const spotBottom = rect.bottom + SPOT_PAD;
    const spotLeft = rect.left - SPOT_PAD;
    const spotRight = rect.right + SPOT_PAD;
    let x;
    let y;
    if (vh - spotBottom - GAP - MARGIN >= ch) {
      y = spotBottom + GAP;
      x = clamp(spotLeft, MARGIN, vw - cw - MARGIN);
    } else if (vw - spotRight - GAP - MARGIN >= cw) {
      x = spotRight + GAP;
      y = clamp(spotTop, top, vh - ch - MARGIN);
    } else if (spotTop - GAP - top >= ch) {
      y = spotTop - GAP - ch;
      x = clamp(spotLeft, MARGIN, vw - cw - MARGIN);
    } else if (spotLeft - GAP - MARGIN >= cw) {
      x = spotLeft - GAP - cw;
      y = clamp(spotTop, top, vh - ch - MARGIN);
    } else {
      x = vw - cw - MARGIN;
      y = vh - ch - MARGIN;
    }
    card.style.left = `${Math.round(x)}px`;
    card.style.top = `${Math.round(y)}px`;
  }

  function place() {
    frame = 0;
    if (index < 0) return;
    if (!target || !target.isConnected) {
      spot.hidden = true;
      placeCard({ top: window.innerHeight / 2, bottom: window.innerHeight / 2, left: 0, right: 0, width: 0, height: 0 });
      return;
    }
    spot.hidden = false;
    const rect = target.getBoundingClientRect();
    placeSpot(rect);
    placeCard(rect);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(place);
  }

  function show(i) {
    index = i;
    const step = steps[i];
    navigate(step.route);
    target = document.querySelector(step.target);
    count.textContent = `Bước ${i + 1} trên ${steps.length}`;
    title.textContent = step.title;
    body.textContent = step.body;
    progress.querySelectorAll("span").forEach((dot, n) => dot.classList.toggle("is-done", n <= i));
    prev.disabled = i === 0;
    next.textContent = i === steps.length - 1 ? "Kết thúc" : "Tiếp";
    placeCard({ top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 });
    if (target) scrollToTarget();
    place();
    observer.disconnect();
    observer.observe(document.body);
    if (target) observer.observe(target);
    if (!card.contains(document.activeElement) || document.activeElement.disabled) next.focus({ preventScroll: true });
  }

  function onKey(event) {
    if (index < 0) return;
    if (event.key === "Escape") {
      event.preventDefault();
      end();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      forward();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (index > 0) show(index - 1);
    } else if (event.key === "Tab") {
      const items = [...card.querySelectorAll("button")].filter((b) => !b.disabled);
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || !card.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !card.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  function forward() {
    if (index < steps.length - 1) show(index + 1);
    else end({ finished: true });
  }

  function start() {
    if (index >= 0) return;
    returnFocus = document.activeElement;
    for (const root of document.querySelectorAll("body > :not(.tour-layer):not(.tour-spot):not(.tour-card):not(.symbols)")) {
      if (!root.inert) {
        root.inert = true;
        inertRoots.push(root);
      }
    }
    document.body.classList.add("touring");
    document.body.append(layer, spot, card);
    observer = new ResizeObserver(schedule);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    document.addEventListener("keydown", onKey);
    spot.classList.remove("is-moving");
    show(0);
    requestAnimationFrame(() => spot.classList.add("is-moving"));
    if (document.fonts) document.fonts.ready.then(schedule);
  }

  function end({ finished = false } = {}) {
    if (index < 0) return;
    index = -1;
    target = null;
    observer.disconnect();
    observer = null;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener("resize", schedule);
    window.removeEventListener("scroll", schedule);
    document.removeEventListener("keydown", onKey);
    layer.remove();
    spot.remove();
    card.remove();
    while (inertRoots.length) inertRoots.pop().inert = false;
    document.body.classList.remove("touring");
    if (onEnd) onEnd();
    const opener = returnFocus && returnFocus.isConnected && returnFocus !== document.body ? returnFocus : null;
    const back = finished || !opener ? fallbackFocus() : opener;
    if (back) back.focus({ preventScroll: true });
  }

  next.addEventListener("click", forward);
  prev.addEventListener("click", () => {
    if (index > 0) show(index - 1);
  });
  skip.addEventListener("click", () => end());

  return { start, end, isActive: () => index >= 0 };
}
