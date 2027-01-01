/**
 * Frame 03 — Galería horizontal acoplada (Pinned Horizontal Scroll en >= 768px;
 * carrusel nativo con scroll-snap en < 768px).
 * Referencia: DESIGN.md §5 (Frame 03)
 */
export function initHorizontalGallery({ gsap, ScrollTrigger } = {}) {
  const section = document.querySelector('[data-horizontal-gallery]');
  if (!section || !gsap || !ScrollTrigger) return null;

  return { section };
}
