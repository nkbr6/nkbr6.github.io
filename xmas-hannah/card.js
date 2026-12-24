// Christmas card for Hannah — slideshow, decorations, snow

const DECOR_STEP = 52; // px between decorations around the photo
const SLIDE_MS = 320;
const SNOWFLAKES = 120;
const EMOJIS = ["🎄", "🎁", "🍬", "⭐", "🔔", "🎀", "❄️", "✨", "⛄", "🧦", "🕯️", "🍪", "🌟", "🦌", "🎅"];
const BALL_COLORS = [
  ["#ff9a9a", "#c0392b"],
  ["#ffe9a8", "#d4af37"],
  ["#a8e6ff", "#2471a3"],
  ["#c8f7c5", "#1e8449"],
  ["#e8c8ff", "#7d3c98"],
];
const BULB_COLORS = ["#ff5a5a", "#ffd75a", "#5aff8a", "#5ac8ff", "#ff5ad2"];

const wrap = document.getElementById("framewrap");
const img = document.getElementById("photo");
const count = document.getElementById("count");
const bar = document.getElementById("bar");
const title = document.getElementById("title");
const decorBox = document.getElementById("decor");
const garland = document.getElementById("garland");
const tangerineLink = document.getElementById("tangerine-link");

/* --- decorations around the photo perimeter --- */

// Seeded random so decorations stay put between layouts.
let seed = 7;
function rnd() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}

// Point at distance d clockwise around a w x h rectangle, from top-left.
function pointAt(d, w, h) {
  if (d < w) return [d, 0];
  if (d < w + h) return [w, d - w];
  if (d < 2 * w + h) return [2 * w + h - d, h];
  return [0, 2 * (w + h) - d];
}

function layoutDecor() {
  decorBox.innerHTML = "";
  seed = 7;
  let w = img.offsetWidth;
  let h = img.offsetHeight;
  if (!w || !h) return;
  if (img.style.transform.includes("rotate")) [w, h] = [h, w];
  const ox = (wrap.offsetWidth - w) / 2;
  const oy = (wrap.offsetHeight - h) / 2;
  const n = Math.floor((2 * (w + h)) / DECOR_STEP);

  for (let i = 0; i < n; i++) {
    // flickering bulb between decorations
    const [bx, by] = pointAt(i * DECOR_STEP + DECOR_STEP / 2, w, h);
    const bulb = document.createElement("div");
    bulb.className = "bulb";
    const color = BULB_COLORS[i % BULB_COLORS.length];
    bulb.style.background = color;
    bulb.style.boxShadow = `0 0 12px 4px ${color}`;
    bulb.style.animationDelay = `${(i % 5) * 0.18}s`;
    bulb.style.left = `${ox + bx - 5}px`;
    bulb.style.top = `${oy + by - 5}px`;
    decorBox.appendChild(bulb);

    // ornament ball every third spot, emoji otherwise
    const [x, y] = pointAt(i * DECOR_STEP, w, h);
    const el = document.createElement("div");
    if (i % 3 === 2) {
      el.className = "ball";
      const [light, dark] = BALL_COLORS[Math.floor(rnd() * BALL_COLORS.length)];
      el.style.background = `radial-gradient(circle at 35% 30%, ${light}, ${dark})`;
    } else {
      el.className = "deco";
      el.textContent = EMOJIS[Math.floor(rnd() * EMOJIS.length)];
      el.style.fontSize = `${1.3 + rnd() * 0.7}rem`;
    }
    el.style.left = `${ox + x - 16}px`;
    el.style.top = `${oy + y - 16}px`;
    decorBox.appendChild(el);
  }
}

new ResizeObserver(layoutDecor).observe(wrap);
img.addEventListener("load", layoutDecor);

/* --- slideshow --- */

let photos = [];
let i = -1; // -1 = intro, photos.length = end screen
let animating = false;

const fmtDate = d =>
  new Date(d + "T12:00").toLocaleDateString("en-CA", { month: "long", day: "numeric" });

function setFrameVisible(visible) {
  img.style.display = visible ? "block" : "none";
  decorBox.style.display = visible ? "block" : "none";
  garland.style.display = visible ? "block" : "none";
  wrap.style.height = visible ? "" : "auto";
}

function show() {
  if (i < 0) {
    setFrameVisible(false);
    count.textContent = "Our 2026, in pictures. Swipe to begin.";
    bar.style.width = "0";
    return;
  }
  if (i >= photos.length) {
    setFrameVisible(false);
    title.textContent = "Love, Nikita";
    count.textContent = "Merry Christmas";
    bar.style.width = "100%";
    tangerineLink.hidden = false;
    return;
  }
  tangerineLink.hidden = true;
  title.textContent = "Merry Christmas, Hannah";
  setFrameVisible(true);
  img.src = photos[i].src;
  if (photos[i].rotate) {
    const r = wrap.getBoundingClientRect();
    img.style.width = `${r.height}px`;
    img.style.height = `${r.width}px`;
    img.style.transform = `rotate(${photos[i].rotate}deg)`;
  } else {
    img.style.width = "100%";
    img.style.height = "100%";
    img.style.transform = "";
  }
  count.textContent = `${fmtDate(photos[i].date)} · ${i + 1} / ${photos.length}`;
  bar.style.width = `${((i + 1) / photos.length) * 100}%`;
  if (i + 1 < photos.length) new Image().src = photos[i + 1].src; // preload next
}

function move(d) {
  if (animating) return;
  const n = Math.max(-1, Math.min(photos.length, i + d));
  if (n === i) return;
  if (i < 0 || i >= photos.length) {
    i = n;
    show();
    return;
  }
  animating = true;
  img.style.transform = `translateX(${-100 * d}%)`;
  setTimeout(() => {
    i = n;
    show();
    img.style.transition = "none";
    img.style.transform = `translateX(${100 * d}%)`;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        img.style.transition = "";
        img.style.transform =
          photos[i] && photos[i].rotate ? `rotate(${photos[i].rotate}deg)` : "";
        setTimeout(() => (animating = false), SLIDE_MS);
      })
    );
  }, SLIDE_MS);
}

document.addEventListener("keydown", e => {
  if (e.key === "ArrowRight") move(1);
  if (e.key === "ArrowLeft") move(-1);
  if (e.key === "End" || e.key.toLowerCase() === "e") {
    i = photos.length;
    show();
  }
  if (e.key === "Home") {
    i = -1;
    show();
  }
});

let touchX = null;
let swiped = false;
addEventListener("touchstart", e => (touchX = e.touches[0].clientX));
addEventListener("touchend", e => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  if (Math.abs(dx) > 40) {
    swiped = true;
    move(dx < 0 ? 1 : -1);
  }
  touchX = null;
});
addEventListener("click", e => {
  if (swiped) {
    swiped = false;
    return;
  }
  move(e.clientX > innerWidth / 2 ? 1 : -1);
});

/* --- envelope intro --- */
const envelope = document.getElementById("envelope");
envelope.addEventListener("click", e => {
  e.stopPropagation();
  if (envelope.classList.contains("open")) return;
  envelope.classList.add("open");
  setTimeout(() => envelope.classList.add("gone"), 1400);
  setTimeout(() => envelope.remove(), 2100);
});

fetch("photos.json")
  .then(r => r.json())
  .then(data => {
    photos = data;
    show();
  });

/* --- snow --- */

const canvas = document.getElementById("snow");
const ctx = canvas.getContext("2d");
let flakes = [];

function sizeSnow() {
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  flakes = Array.from({ length: SNOWFLAKES }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 2.5 + 0.5,
    speed: Math.random() * 0.8 + 0.3,
    opacity: Math.random() * 0.6 + 0.3,
  }));
}

function drawSnow() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#fff";
  for (const f of flakes) {
    ctx.globalAlpha = f.opacity;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, 7);
    ctx.fill();
    f.y += f.speed;
    f.x += Math.sin(f.y / 40) * 0.3;
    if (f.y > canvas.height) {
      f.y = -5;
      f.x = Math.random() * canvas.width;
    }
  }
  requestAnimationFrame(drawSnow);
}

sizeSnow();
addEventListener("resize", sizeSnow);
drawSnow();
