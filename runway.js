"use strict";

const versions = {
  "00": {
    name: "Original",
    credit: "Evelyn Zhu",
    date: "Spring 2026",
    image: "assets/original.webp",
    alt: "Floating lilac layers, a cowboy hat and cloud-embroidered boots in a lavender desert",
    description: "A stand collar and diagonal frog closures meet a studded Western belt, a cascading lilac skirt and cloud-embroidered cowboy boots.",
    parent: null,
  },
  "01": {
    name: "Indigo Dust",
    credit: "Illustrative branch",
    date: "Undated concept",
    image: "assets/indigo-dust.webp",
    alt: "A sculptural indigo outfit with a fitted denim jacket and split layered skirt on a dusky dune",
    description: "Faded indigo denim gives the original wrap bodice a sharper silhouette. A split skirt keeps the movement of the lilac layers, while pale cloud embroidery links back to the original boots.",
    parent: "00",
  },
  "02": {
    name: "Salt Veil",
    credit: "Illustrative branch",
    date: "Undated concept",
    image: "assets/salt-veil.webp",
    alt: "An ivory outfit with flowing silk layers and pale Western boots above rose-colored sand",
    description: "Ivory silk softens the original silhouette. A long, windblown veil extends the layered hem, with the stand collar and diagonal closures anchoring the new shape.",
    parent: "00",
  },
};

const versionButtons = Array.from(document.querySelectorAll("[data-version]"));
const versionImage = document.querySelector("#version-image");
const versionStage = document.querySelector("#version-stage");
const turnControls = document.querySelector("#turn-controls");
const playTurn = document.querySelector("#play-turn");
const viewAngle = document.querySelector("#view-angle");
const angleLabel = document.querySelector("#angle-label");
const versionTitle = document.querySelector("#version-title");
const versionDescription = document.querySelector("#version-description");
const versionCredit = document.querySelector("#version-credit");
const versionOrigin = document.querySelector("#version-origin");
const versionDate = document.querySelector("#version-date");
const parentLink = document.querySelector("#parent-link");
const announcement = document.querySelector("#version-announcement");

const angles = [
  "front", "front three-quarter", "first side", "back three-quarter",
  "back", "other back three-quarter", "other side", "other front three-quarter",
];
const turnFrames = angles.map((_, index) => `assets/turn-${index}.webp`);
let currentVersion = "00";
let framesReady = false;
let frame = 0;
let playback = 0;
let drag = null;

function wrapFrame(index) {
  return (index % angles.length + angles.length) % angles.length;
}

function setFrame(index) {
  frame = wrapFrame(index);
  const degrees = `${frame * 45}°`;
  versionImage.src = turnFrames[frame];
  viewAngle.value = String(frame);
  viewAngle.setAttribute("aria-valuetext", `${degrees}, ${angles[frame]}`);
  angleLabel.value = degrees;
}

function stopTurn() {
  if (playback) window.clearInterval(playback);
  playback = 0;
  playTurn.textContent = "Play 360° turn";
}

function endDrag() {
  if (drag && versionStage.hasPointerCapture(drag.id)) {
    versionStage.releasePointerCapture(drag.id);
  }
  drag = null;
  versionStage.classList.remove("is-dragging");
}

function renderVersionImage() {
  const version = versions[currentVersion];
  const canTurn = currentVersion === "00" && framesReady;
  versionStage.toggleAttribute("data-turntable", canTurn);
  versionStage.toggleAttribute("data-branch", Boolean(version.parent));
  versionStage.style.setProperty("--branch-image", `url("${version.image}")`);
  turnControls.hidden = !canTurn;
  versionImage.alt = canTurn
    ? "A floating lilac garment with a cowboy hat and cloud-embroidered boots, shown from multiple angles"
    : version.alt;
  if (canTurn) {
    setFrame(0);
  } else {
    versionImage.src = version.image;
  }
}

playTurn.addEventListener("click", () => {
  if (playback) {
    stopTurn();
    return;
  }
  if (turnControls.hidden) return;
  let steps = 0;
  playTurn.textContent = "Pause turn";
  playback = window.setInterval(() => {
    setFrame(frame + 1);
    steps += 1;
    if (steps === angles.length) stopTurn();
  }, 160);
});

viewAngle.addEventListener("input", () => {
  stopTurn();
  setFrame(Number(viewAngle.value));
});

versionStage.addEventListener("pointerdown", (event) => {
  if (turnControls.hidden || drag || !event.isPrimary || event.button !== 0) return;
  stopTurn();
  drag = { id: event.pointerId, startX: event.clientX, startFrame: frame };
  versionStage.setPointerCapture(event.pointerId);
  versionStage.classList.add("is-dragging");
});

versionStage.addEventListener("pointermove", (event) => {
  if (!drag || drag.id !== event.pointerId) return;
  const pixelsPerFrame = Math.max(22, Math.min(55, versionStage.clientWidth / 10));
  const offset = Math.round((event.clientX - drag.startX) / pixelsPerFrame);
  const next = wrapFrame(drag.startFrame + offset);
  if (next !== frame) setFrame(next);
});

["pointerup", "pointercancel", "lostpointercapture"].forEach((name) => {
  versionStage.addEventListener(name, (event) => {
    if (drag?.id === event.pointerId) endDrag();
  });
});

const preload = turnFrames.map((src) => {
  const image = new Image();
  image.src = src;
  return image;
});
Promise.all(preload.map((image) => image.decode())).then(() => {
  framesReady = true;
  if (currentVersion === "00") renderVersionImage();
}).catch(() => {
  // Keep the runway still available if a turntable frame cannot be loaded.
});

function showVersion(id) {
  stopTurn();
  endDrag();
  currentVersion = id;
  const version = versions[id];
  const parent = version.parent;
  versionButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.version === id));
  });

  renderVersionImage();
  versionTitle.textContent = version.name;
  versionDescription.textContent = version.description;
  versionCredit.textContent = version.credit;
  versionDate.textContent = version.date;
  versionOrigin.hidden = Boolean(parent);
  parentLink.hidden = !parent;
  if (parent) {
    parentLink.dataset.parent = parent;
    parentLink.textContent = versions[parent].name;
  }
  announcement.textContent = `Showing ${version.name}.`;
}

versionButtons.forEach((button) => {
  button.addEventListener("click", () => showVersion(button.dataset.version));
});

parentLink.addEventListener("click", () => {
  const id = parentLink.dataset.parent;
  showVersion(id);
  versionButtons.find((button) => button.dataset.version === id).focus();
});

const navLinks = Array.from(document.querySelectorAll(".masthead nav a"));

function updateNavigation() {
  const hash = window.location.hash || "#runway";
  navLinks.forEach((link) => {
    if (link.getAttribute("href") === hash) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

window.addEventListener("hashchange", updateNavigation);
updateNavigation();

const stage = document.querySelector(".stage");
const runway = document.querySelector(".runway");
const motion = window.matchMedia("(min-width: 761px) and (pointer: fine) and (prefers-reduced-motion: no-preference)");

runway.addEventListener("pointermove", (event) => {
  if (!motion.matches) return;
  const bounds = runway.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - 0.5;
  const y = (event.clientY - bounds.top) / bounds.height - 0.5;
  stage.style.setProperty("--stage-x", `${x * -12}px`);
  stage.style.setProperty("--stage-y", `${y * -9}px`);
});

function resetStage() {
  stage.style.removeProperty("--stage-x");
  stage.style.removeProperty("--stage-y");
}

runway.addEventListener("pointerleave", resetStage);
motion.addEventListener("change", resetStage);
