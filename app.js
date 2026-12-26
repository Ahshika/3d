"use strict";

const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const byId = (id) => document.getElementById(id);
let isStopped = false; // set by the "Pause background" button
const play = (video) => { if (!isStopped) video.play().catch(() => {}); }; // autoplay can be refused; the poster stays

function setupStars() {
  const canvas = byId("stars");
  const context = canvas.getContext("2d");
  const stars = Array.from({ length: 170 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random() }));
  const draw = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    for (const star of stars) {
      // nearer stars are bigger and move faster while scrolling
      const y = (star.y * canvas.height - window.scrollY * star.z * 0.4) % canvas.height;
      context.fillStyle = `rgba(190, 215, 255, ${0.25 + star.z * 0.6})`;
      context.fillRect(star.x * canvas.width, (y + canvas.height) % canvas.height, star.z * 2, star.z * 2);
    }
  };
  window.addEventListener("resize", draw);
  if (!calm) window.addEventListener("scroll", () => requestAnimationFrame(draw), { passive: true });
  draw();
}

function setupHero() {
  // the live 3D scene when WebGL works, otherwise the film behind it
  const video = window.heroScene || byId("hero-video");
  const button = byId("motion");
  const show = () => {
    button.textContent = video.paused ? "Play background" : "Pause background";
    button.setAttribute("aria-pressed", String(video.paused));
  };
  const start = () => Promise.resolve(video.play()).catch(() => {}).then(show);
  button.addEventListener("click", () => {
    const resume = video.paused;
    // the button stills everything that moves: hero, portal, preview films, reel and ticker
    isStopped = !resume;
    document.documentElement.classList.toggle("stopped", isStopped);
    if (window.portalScene) window.portalScene[resume ? "play" : "pause"]();
    document.querySelectorAll(".preview, .reel.front video").forEach((clip) => (resume && !calm ? play(clip) : clip.pause()));
    if (resume) start();
    else { video.pause(); show(); }
  });
  if (!calm) start();
  show();
}

function setupRing() {
  const ring = document.querySelector(".ring");
  const stage = document.querySelector(".stage");
  const reels = [...ring.children];
  const step = 360 / reels.length;
  let turn = 0;
  let visible = false;
  let dragStart = null;

  const render = () => {
    const front = ((turn % reels.length) + reels.length) % reels.length;
    const half = Math.floor(reels.length / 2);
    const width = reels[0].offsetWidth;
    reels.forEach((item, index) => {
      // shortest way round from the front card: -2, -1, 0, 1, 2
      const offset = ((index - front + reels.length + half) % reels.length) - half;
      const far = Math.abs(offset);
      const shift = offset * width * 0.72 + Math.sign(offset) * width * 0.16;
      item.style.transform = `translateX(${shift}px) translateZ(${-far * 170}px) rotateY(${-Math.sign(offset) * 38}deg)`;
      item.style.zIndex = String(reels.length - far);
      const isFront = index === front;
      item.classList.toggle("front", isFront);
      item.querySelector("button").tabIndex = isFront ? 0 : -1;
      const video = item.querySelector("video");
      if (isFront && visible && !calm) play(video);
      else video.pause();
    });
    byId("reel-title").textContent = reels[front].dataset.title;
    byId("reel-text").textContent = reels[front].dataset.text;
  };
  const move = (by) => { turn += by; render(); };

  byId("prev").addEventListener("click", () => move(-1));
  byId("next").addEventListener("click", () => move(1));
  stage.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") move(-1);
    if (event.key === "ArrowRight") move(1);
  });
  stage.addEventListener("pointerdown", (event) => { dragStart = event.clientX; });
  window.addEventListener("pointerup", (event) => {
    if (dragStart !== null && Math.abs(event.clientX - dragStart) > 40) move(event.clientX < dragStart ? 1 : -1);
    dragStart = null;
  });
  window.addEventListener("resize", render);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; render(); }).observe(stage);
  render();
}

// Each block gets its own way in; it leaves again when scrolled away, then replays.
const SCROLL_EFFECTS = {
  "main h2": "blur",
  ".ticker": "fade",
  ".stage": "zoom",
  ".controls": "up",
  ".film .screen": "from-left",
  ".film .notes": "from-right",
  ".portal-stage": "zoom",
  ".cv a": "flip",
  "footer": "up",
};

function revealOnScroll() {
  if (calm) return;
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      // two thresholds: show once a slice is in view, hide only when fully gone, so edges do not flicker
      if (entry.intersectionRatio >= 0.12) entry.target.classList.add("shown");
      else if (!entry.isIntersecting) entry.target.classList.remove("shown");
    }
  }, { threshold: [0, 0.12] });
  for (const [selector, effect] of Object.entries(SCROLL_EFFECTS)) {
    document.querySelectorAll(selector).forEach((element) => {
      element.classList.add("fx", effect);
      observer.observe(element);
    });
  }
}

function setupScrolling() {
  revealOnScroll();
  const previews = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting && !calm) play(entry.target);
      else entry.target.pause();
    }
  }, { threshold: 0.6 });
  document.querySelectorAll(".preview").forEach((video) => previews.observe(video));
}

function setupCinema() {
  const dialog = byId("cinema");
  const screen = byId("cinema-video");
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-video]");
    if (!button) return;
    document.querySelectorAll("video").forEach((video) => video.pause());
    byId("cinema-title").textContent = button.dataset.title;
    screen.src = button.dataset.video;
    dialog.showModal();
    play(screen);
  });
  byId("close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    screen.pause();
    screen.removeAttribute("src");
    screen.load();
  });
}

document.documentElement.classList.add("js");
setupStars();
setupHero();
setupRing();
setupScrolling();
setupCinema();
