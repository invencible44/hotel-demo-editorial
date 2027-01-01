/**
 * Frame 05 — Canvas 2D a 60 FPS para la curvatura planetaria, estrellas sutiles
 * y arco geodésico sincronizado con el scroll en paleta estricta de 2 tonos.
 * Referencia: DESIGN.md §5 (Frame 05)
 */
export function initPlanetCanvas({ gsap, ScrollTrigger } = {}) {
  const canvas = document.querySelector('[data-planet-canvas]');
  if (!canvas || !gsap || !ScrollTrigger) return null;

  return { canvas };
}
