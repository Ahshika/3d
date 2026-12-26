"use strict";
// Decorative motion only; the page reads the same without this file.

(() => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  function splitTitle() {
    const title = document.querySelector("h1");
    title.setAttribute("aria-label", title.textContent);
    let order = 0;
    const wrap = (text) => text.split(" ").filter(Boolean).map((word) => {
      const letters = [...word].map((char) => `<i style-order="${order++}">${char}</i>`).join("");
      return `<span class="word" aria-hidden="true">${letters}</span>`;
    }).join(" ");
    const accent = title.querySelector("em");
    const first = title.firstChild.textContent;
    title.innerHTML = `${wrap(first)} <em>${wrap(accent.textContent)}</em>`;
    title.querySelectorAll("i").forEach((letter) => {
      letter.style.animationDelay = `${0.25 + Number(letter.getAttribute("style-order")) * 0.035}s`;
    });
  }

  // Cards lean toward the pointer in 3D and catch a light where it is.
  function tilt(selector, strength) {
    document.querySelectorAll(selector).forEach((card) => {
      card.classList.add("tilt");
      card.addEventListener("pointermove", (event) => {
        const box = card.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width;
        const y = (event.clientY - box.top) / box.height;
        card.style.transform = `perspective(900px) rotateX(${(0.5 - y) * strength}deg) rotateY(${(x - 0.5) * strength}deg) scale(1.02)`;
        card.style.setProperty("--x", `${x * 100}%`);
        card.style.setProperty("--y", `${y * 100}%`);
      });
      card.addEventListener("pointerleave", () => { card.style.transform = ""; });
    });
  }

  function scrollEffects() {
    const bar = document.getElementById("progress");
    const headings = document.querySelectorAll("main h2");
    let waiting = false;
    const paint = () => {
      waiting = false;
      const room = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${room ? window.scrollY / room : 0})`;
      for (const heading of headings) {
        const from = heading.getBoundingClientRect().top / window.innerHeight;
        heading.style.setProperty("--slide", `${Math.max(0, Math.min(1, from)) * -Math.min(60, heading.offsetLeft)}px`);
      }
    };
    window.addEventListener("scroll", () => {
      if (!waiting) requestAnimationFrame(paint);
      waiting = true;
    }, { passive: true });
    paint();
  }

  splitTitle();
  tilt(".screen, .cv a", 9);
  scrollEffects();
})();
