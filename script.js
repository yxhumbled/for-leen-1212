"use strict";

document.title = copy.title;
document.querySelector("[data-meta]").content = copy.description;
document.querySelectorAll("[data-copy]").forEach(element => {
  element.textContent = copy[element.dataset.copy];
});
document.querySelectorAll("[data-label]").forEach(element => {
  element.setAttribute("aria-label", copy[element.dataset.label]);
});

const letterStyles = {
  0: "greeting",
  2: "favorite",
  3: "compact",
  6: "compact",
  7: "compact",
  9: "compact",
  12: "compact",
  14: "compact",
  15: "compact",
};
const letterLines = copy.letter.map((text, index) => {
  const line = document.createElement(index === 0 ? "h2" : "p");
  line.className = "letter-line";
  if (index === 0) line.id = "letter-heading";
  if (letterStyles[index]) line.classList.add(letterStyles[index]);
  if (index === copy.letter.length - 1) line.classList.add("signature");
  line.textContent = text;
  return line;
});
document.querySelector("#letter-lines").append(...letterLines);

const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
if ("IntersectionObserver" in window && !motion.matches) {
  document.documentElement.classList.add("drawing");
  const reveal = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove("pending");
      entry.target.classList.add("drawn");
      observer.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px -7% 0px", threshold: .04 });

  for (const line of letterLines) {
    if (line.getBoundingClientRect().top > window.innerHeight * .93) {
      line.classList.add("pending");
      reveal.observe(line);
    }
  }
  // Give the cover one painted frame before its pen strokes draw in.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    document.querySelectorAll("[data-draw]").forEach(element => reveal.observe(element));
  }));
  motion.addEventListener("change", () => {
    if (!motion.matches) return;
    reveal.disconnect();
    document.documentElement.classList.remove("drawing");
    letterLines.forEach(line => line.classList.remove("pending"));
  });
}

const envelope = document.querySelector(".envelope");
const envelopeButton = document.querySelector(".envelope-button");
const envelopeCard = document.querySelector("#envelope-card");
const envelopeHint = document.querySelector(".envelope-hint");
const envelopeNext = document.querySelector(".envelope-next");
envelopeButton.addEventListener("click", () => {
  const open = envelope.classList.toggle("is-open");
  const action = open ? copy.envelopeClose : copy.envelopeOpen;
  envelopeButton.setAttribute("aria-expanded", String(open));
  envelopeButton.setAttribute("aria-label", action);
  envelopeCard.setAttribute("aria-hidden", String(!open));
  envelopeHint.textContent = action;
  if (open) envelopeNext.hidden = false;
});

const playField = document.querySelector(".play-field");
const playButton = document.querySelector(".play-button");
const particles = document.querySelector(".particles");
const svgNamespace = "http://www.w3.org/2000/svg";
const particleShapes = ["#heart", "#star", "#spark"];

// Map viewport coordinates back onto a slightly rotated piece of paper.
function pointOnPaper(element, paper, clientX, clientY) {
  const bounds = element.getBoundingClientRect();
  const rotation = new DOMMatrixReadOnly(getComputedStyle(paper).transform);
  const x = clientX - (bounds.left + bounds.width / 2);
  const y = clientY - (bounds.top + bounds.height / 2);
  return {
    x: element.clientWidth / 2 + rotation.a * x + rotation.b * y,
    y: element.clientHeight / 2 - rotation.b * x + rotation.a * y,
  };
}

playButton.addEventListener("click", event => {
  const point = event.detail
    ? pointOnPaper(playField, playField, event.clientX, event.clientY)
    : { x: playField.clientWidth / 2, y: playField.clientHeight / 2 };
  const burst = document.createDocumentFragment();

  for (let index = 0; index < 4; index += 1) {
    const particle = document.createElementNS(svgNamespace, "svg");
    const shape = document.createElementNS(svgNamespace, "use");
    const size = 20 + Math.random() * 25;
    const spread = (index - 1.5) * 15;
    const x = Math.max(size / 2, Math.min(point.x + spread, playField.clientWidth - size / 2));
    const y = Math.max(size / 2, Math.min(point.y, playField.clientHeight - size / 2));
    particle.setAttribute("class", "ink particle");
    particle.setAttribute("viewBox", "0 0 64 64");
    particle.style.left = x + "px";
    particle.style.top = y + "px";
    particle.style.width = size + "px";
    particle.style.setProperty("--drift", (spread * 2.3 + Math.random() * 12) + "px");
    particle.style.setProperty("--rise", (54 + Math.random() * 66) + "px");
    particle.style.setProperty("--spin", (spread + Math.random() * 24) + "deg");
    shape.setAttribute("href", particleShapes[Math.floor(Math.random() * particleShapes.length)]);
    particle.append(shape);
    particle.addEventListener("animationend", () => particle.remove(), { once: true });
    burst.append(particle);
  }
  while (particles.childElementCount >= 36) particles.firstElementChild.remove();
  particles.append(burst);
});

const board = document.querySelector("#sticker-board");
const wallPaper = document.querySelector(".wall-paper");
const reset = document.querySelector(".wall-reset");
const storageKey = "leen-scrapbook-stickers";
const stickerLayout = [
  // Mobile center, wide center, maximum width in rem, and tilt in degrees.
  [26, 12, 18, 16, 9.6, -3],
  [73, 17, 54, 13, 9.5, 3],
  [29, 32, 80, 26, 8.4, 2],
  [76, 37, 32, 41, 6, -3],
  [30, 53, 62, 45, 11.8, -2],
  [73, 57, 26, 66, 12.5, 3],
  [27, 73, 84, 64, 7.8, -2],
  [69, 79, 54, 81, 12.3, 2],
  [34, 91, 18, 88, 6.9, -3],
];

let saved = [];
try {
  const previous = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(previous)) saved = previous;
} catch {
  // Some browsers disable storage for local files.
}

const stickers = copy.stickers.map((text, index) => {
  const [mobileX, mobileY, wideX, wideY, width, angle] = stickerLayout[index];
  const sticker = document.createElement("button");
  sticker.type = "button";
  sticker.className = "sticker";
  sticker.textContent = text;
  sticker.setAttribute("aria-describedby", "keyboard-hint");
  sticker.style.setProperty("--mobile-x", mobileX + "%");
  sticker.style.setProperty("--mobile-y", mobileY + "%");
  sticker.style.setProperty("--wide-x", wideX + "%");
  sticker.style.setProperty("--wide-y", wideY + "%");
  sticker.style.setProperty("--sticker-width", width + "rem");
  sticker.style.setProperty("--angle", angle + "deg");
  return sticker;
});
board.append(...stickers);

let drag;
let topLayer = 1;
const arrowSteps = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

function setStickerPosition(sticker, x, y) {
  const bounds = sticker.getBoundingClientRect();
  const marginX = bounds.width / 2 + 6;
  const marginY = bounds.height / 2 + 6;
  const safeX = Math.max(marginX, Math.min(x, board.clientWidth - marginX));
  const safeY = Math.max(marginY, Math.min(y, board.clientHeight - marginY));
  sticker.style.left = (safeX / board.clientWidth * 100) + "%";
  sticker.style.top = (safeY / board.clientHeight * 100) + "%";
}

function savePositions() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(stickers.map(sticker => [
      parseFloat(sticker.style.left) / 100,
      parseFloat(sticker.style.top) / 100,
    ])));
  } catch {
    // A drop still stays put for the current visit.
  }
}

stickers.forEach((sticker, index) => {
  const position = saved[index];
  if (Array.isArray(position) && position.length === 2 && position.every(Number.isFinite)) {
    setStickerPosition(sticker, position[0] * board.clientWidth, position[1] * board.clientHeight);
  }

  sticker.addEventListener("pointerdown", event => {
    if (event.button !== 0 || drag) return;
    const point = pointOnPaper(board, wallPaper, event.clientX, event.clientY);
    drag = { sticker, id: event.pointerId, x: point.x - sticker.offsetLeft, y: point.y - sticker.offsetTop };
    sticker.style.zIndex = ++topLayer;
    sticker.setPointerCapture(event.pointerId);
    sticker.classList.add("grabbed");
  });
  sticker.addEventListener("pointermove", event => {
    if (drag?.sticker !== sticker || drag.id !== event.pointerId) return;
    const point = pointOnPaper(board, wallPaper, event.clientX, event.clientY);
    setStickerPosition(sticker, point.x - drag.x, point.y - drag.y);
  });
  sticker.addEventListener("lostpointercapture", () => {
    if (drag?.sticker !== sticker) return;
    sticker.classList.remove("grabbed");
    drag = undefined;
    savePositions();
  });
  sticker.addEventListener("keydown", event => {
    const direction = arrowSteps[event.key];
    if (!direction) return;
    event.preventDefault();
    sticker.style.zIndex = ++topLayer;
    const step = event.shiftKey ? 27 : 10;
    setStickerPosition(sticker, sticker.offsetLeft + direction[0] * step, sticker.offsetTop + direction[1] * step);
    savePositions();
  });
});

if ("ResizeObserver" in window) {
  new ResizeObserver(() => {
    for (const sticker of stickers) {
      if (!sticker.style.left) continue;
      const x = parseFloat(sticker.style.left) / 100 * board.clientWidth;
      const y = parseFloat(sticker.style.top) / 100 * board.clientHeight;
      setStickerPosition(sticker, x, y);
    }
  }).observe(board);
}

reset.addEventListener("click", () => {
  for (const sticker of stickers) {
    sticker.style.removeProperty("left");
    sticker.style.removeProperty("top");
    sticker.style.removeProperty("z-index");
  }
  topLayer = 1;
  savePositions();
});
