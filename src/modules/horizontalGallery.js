/**
 * Frame 03 — Galería Horizontal Acoplada (Pin vertical -> desplazamiento horizontal)
 * Activa en TODOS los tamaños de pantalla (escritorio y móvil) mediante GSAP
 * ScrollTrigger sincronizado con Lenis:
 * - Contenedor anclado (`pin: true`) de `100svh` sin saltos de barra móvil.
 * - Desplazamiento horizontal dinámico `-(track.scrollWidth - window.innerWidth)`
 *   usando únicamente `transform` (`translate3d` / `force3D: true`).
 * - Recorrido vertical adaptado a pulgar en móvil (`* 0.85`, `scrub: 0.5`) y
 *   a escritorio (`* 1`, `scrub: 0.8`), con `anticipatePin: 1` e
 *   `invalidateOnRefresh: true`.
 * - Contador `01 / 04`, etiqueta y barra lineal de `1px` actualizados desde
 *   `onUpdate(self)` usando `self.progress`.
 *
 * Referencia: DESIGN.md §5 (Frame 03)
 */

function formatIndex(index) {
  return String(index + 1).padStart(2, '0');
}

export function initHorizontalGallery({ gsap, ScrollTrigger } = {}) {
  const section = document.querySelector('[data-horizontal-gallery]');
  if (!section || !gsap || !ScrollTrigger) return null;

  const pinEl = section.querySelector('[data-gallery-pin]');
  const trackEl = section.querySelector('[data-gallery-track]');
  const slides = Array.from(section.querySelectorAll('[data-gallery-slide]'));
  const currentEl = section.querySelector('[data-gallery-current]');
  const totalEl = section.querySelector('[data-gallery-total]');
  const progressEl = section.querySelector('[data-gallery-progress]');
  const labelEl = section.querySelector('[data-gallery-label]');

  if (!pinEl || !trackEl || slides.length === 0) return null;

  const totalSlides = slides.length;
  if (totalEl) totalEl.textContent = formatIndex(totalSlides - 1);

  let lastActiveIndex = -1;

  const getScrollDistance = () =>
    Math.max(0, trackEl.scrollWidth - window.innerWidth);

  const getVerticalTravel = () => {
    const distance = getScrollDistance();
    const factor = window.innerWidth < 768 ? 0.85 : 1;
    return Math.max(1, Math.round(distance * factor));
  };

  const setActiveSlide = (activeIndex) => {
    const safeIndex = Math.max(0, Math.min(totalSlides - 1, activeIndex));
    if (safeIndex === lastActiveIndex) return;

    lastActiveIndex = safeIndex;
    if (currentEl) currentEl.textContent = formatIndex(safeIndex);
    if (labelEl) {
      labelEl.textContent =
        slides[safeIndex]?.dataset.slideLabel ?? `${formatIndex(safeIndex)}`;
    }
  };

  const setProgressBar = (progress) => {
    if (!progressEl) return;
    const clamped = Math.max(0, Math.min(1, progress));
    const minScale = 1 / totalSlides;
    const scaleX = minScale + clamped * (1 - minScale);
    progressEl.style.transform = `scaleX(${scaleX.toFixed(4)})`;
  };

  const resolveActiveIndex = (progress, currentOffsetX) => {
    if (progress <= 0.01) return 0;
    if (progress >= 0.98) return totalSlides - 1;

    const viewCenter = currentOffsetX + window.innerWidth * 0.5;
    let closestIndex = 0;
    let minDistance = Infinity;

    slides.forEach((slide, index) => {
      const slideCenter = slide.offsetLeft + slide.offsetWidth * 0.5;
      const distance = Math.abs(slideCenter - viewCenter);
      if (distance < minDistance) {
        minDistance = distance;
        closestIndex = index;
      }
    });

    return closestIndex;
  };

  const updateHud = (progress) => {
    const clamped = Math.max(0, Math.min(1, progress));
    const offsetX = clamped * getScrollDistance();
    setProgressBar(clamped);
    setActiveSlide(resolveActiveIndex(clamped, offsetX));
  };

  updateHud(0);

  const isMobileAtInit = window.innerWidth < 768;

  const ctx = gsap.context(() => {
    gsap.to(trackEl, {
      x: () => -getScrollDistance(),
      ease: 'none',
      force3D: true,
      scrollTrigger: {
        trigger: section,
        pin: pinEl,
        start: 'top top',
        end: () => `+=${getVerticalTravel()}`,
        scrub: isMobileAtInit ? 0.5 : 0.8,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          updateHud(self.progress);
        },
      },
    });
  }, section);

  const onOrientationChange = () => {
    window.setTimeout(() => ScrollTrigger.refresh(), 120);
  };
  window.addEventListener('orientationchange', onOrientationChange, {
    passive: true,
  });

  return {
    section,
    destroy: () => {
      window.removeEventListener('orientationchange', onOrientationChange);
      ctx.revert();
    },
  };
}
