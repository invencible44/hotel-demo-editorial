/**
 * Frame 01 — Animación FLIP del logotipo `hotelPrueba` desde el centro hacia el header.
 * Referencia: DESIGN.md §5 (Frame 01)
 */
export function initIntroFlip({ lenis, gsap } = {}) {
  const target = document.querySelector('[data-logo-target]');
  if (!target || !gsap) return null;

  return {
    lenis,
    target,
  };
}
