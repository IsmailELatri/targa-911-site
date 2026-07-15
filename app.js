/* ============================================================
   911 TARGA 4S — moteur de scroll cinématique
   Lenis (inertie) + sections épinglées pilotées par progression
   ============================================================ */
(function () {
  "use strict";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- Lenis smooth scroll ---------- */
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
  }

  /* ---------- Nav ---------- */
  const nav = document.getElementById("nav");

  /* ---------- Sections épinglées : progression 0 → 1 ---------- */
  // progress = clamp(-rect.top / (rect.height - innerH), 0, 1)  (cf. moteur scrub)
  const pins = Array.from(document.querySelectorAll("[data-pin]")).map((el) => ({
    el,
    progress: 0,
  }));

  const heroMedia = document.querySelector("[data-hero-media]");
  const designMedia = document.querySelector("[data-design-media]");
  const motTarga = document.querySelector("[data-traversee-mot]");
  const carTarga = document.querySelector("[data-traversee-car]");

  /* Lignes de texte à fenêtres [in,out] de progression */
  const windowsByPin = new Map();
  pins.forEach((p) => {
    const lines = Array.from(p.el.querySelectorAll(".copy-line")).map((line) => {
      const [a, b] = (line.dataset.window || "0,1").split(",").map(Number);
      return { line, a, b };
    });
    if (lines.length) windowsByPin.set(p.el, lines);
  });

  /* Parallax simples (toit, côte) */
  const parallaxEls = Array.from(document.querySelectorAll("[data-parallax]"));

  function update() {
    const innerH = window.innerHeight;
    const y = window.scrollY;

    /* nav */
    nav.classList.toggle("is-scrolled", y > 40);

    if (reduced) return;

    /* pins */
    for (const p of pins) {
      const rect = p.el.getBoundingClientRect();
      if (rect.bottom < -innerH || rect.top > innerH * 2) continue; // hors champ
      p.progress = clamp(-rect.top / (rect.height - innerH), 0, 1);
      const t = p.progress;

      if (p.el.id === "hero" && heroMedia) {
        const s = 1.12 - 0.12 * t;
        heroMedia.style.transform = `scale(${s}) translateY(${t * -4}%)`;
      }

      if (p.el.id === "design" && designMedia) {
        const s = 0.92 + 0.1 * t;
        designMedia.style.transform = `scale(${s}) translateY(${(1 - t) * 4}%)`;
      }

      if (p.el.id === "traversee" && carTarga && motTarga) {
        /* la voiture traverse de droite à gauche (sens de lecture du profil) */
        const x = 100 - t * 200; /* 100vw → -100vw */
        carTarga.style.transform = `translate(${x}vw, -96%)`;
        /* le mot défile en sens inverse, plus lentement (parallax) */
        motTarga.style.transform = `translate(${-30 + t * 18}vw, -58%)`;
      }

      /* fenêtres de texte */
      const lines = windowsByPin.get(p.el);
      if (lines) {
        for (const { line, a, b } of lines) {
          const span = b - a;
          const local = clamp((t - a) / span, 0, 1);
          /* fondu entrée (0→0.25) plateau, sortie (0.75→1) */
          let o = 1;
          if (local <= 0 || local >= 1) o = 0;
          else if (local < 0.25) o = local / 0.25;
          else if (local > 0.75) o = (1 - local) / 0.25;
          line.style.opacity = o.toFixed(3);
          line.style.transform = `translateY(${(1 - Math.min(local / 0.25, 1)) * 24}px)`;
        }
      }
    }

    /* parallax */
    for (const el of parallaxEls) {
      const rect = el.parentElement.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerH) continue;
      const f = Number(el.dataset.parallax) || 0.15;
      const center = rect.top + rect.height / 2 - innerH / 2;
      el.style.transform = `translateY(${(-center * f).toFixed(1)}px)`;
    }
  }

  /* ---------- Boucle rAF (pilotée par Lenis si présent) ---------- */
  function raf(time) {
    if (lenis) lenis.raf(time);
    update();
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);

  /* ---------- Ancres via Lenis ---------- */
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const target = document.querySelector(a.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.4 });
      else target.scrollIntoView({ behavior: "smooth" });
    });
  });

  /* ---------- Reveals (IntersectionObserver) ---------- */
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        }
      });
    },
    { threshold: 0.25 }
  );
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  /* ---------- Compteurs ---------- */
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const ioCount = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        ioCount.unobserve(en.target);
        const el = en.target;
        const target = parseFloat(el.dataset.count);
        const dec = parseInt(el.dataset.decimals || "0", 10);
        const dur = 1600;
        const t0 = performance.now();
        (function tick(now) {
          const t = clamp((now - t0) / dur, 0, 1);
          el.textContent = (target * ease(t)).toFixed(dec).replace(".", ",");
          if (t < 1) requestAnimationFrame(tick);
        })(t0);
      });
    },
    { threshold: 0.6 }
  );
  document.querySelectorAll("[data-count]").forEach((el) => ioCount.observe(el));

  /* premier rendu */
  update();
})();
