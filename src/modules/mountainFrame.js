/**
 * Frame 02 — Montaña a pantalla completa con cielo --tone-light en el tercio
 * superior y parallax sutil en profundidad sobre los dos tercios inferiores.
 *
 * Referencia: DESIGN.md §5 (Frame 02)
 */

export function bindProgressiveImages(root = document, onAssetSettled = null) {
  const images = root.querySelectorAll('[data-progressive-img]');

  images.forEach((img) => {
    const onLoad = () => {
      img.hidden = false;
      img.classList.add('is-loaded');
      onAssetSettled?.();
    };

    const onError = () => {
      img.classList.remove('is-loaded');
      img.hidden = true;
    };

    if (img.complete) {
      if (img.naturalWidth > 0) {
        onLoad();
      } else {
        onError();
      }
      return;
    }

    img.addEventListener('load', onLoad, { once: true });
    img.addEventListener('error', onError, { once: true });
  });
}

export function initMountainFrame({ gsap, ScrollTrigger } = {}) {
  const section = document.querySelector('[data-mountain-frame]');
  if (!section || !gsap || !ScrollTrigger) return null;

  const parallaxEl = section.querySelector('[data-mountain-parallax]');
  const headerEl = section.querySelector('[data-mountain-reveal]');

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  if (prefersReducedMotion) return { section };

  const ctx = gsap.context(() => {
    // Aparición serena del bloque tipográfico sobre el cielo claro
    if (headerEl) {
      gsap.fromTo(
        headerEl,
        { opacity: 0, y: 24 },
        {
          opacity: 1,
          y: 0,
          duration: 0.95,
          ease: 'power3.out',
          force3D: true,
          scrollTrigger: {
            trigger: section,
            start: 'top 78%',
            once: true,
          },
        }
      );
    }

    // Parallax sutil en profundidad (solo transform: translate3d + scale)
    if (parallaxEl) {
      gsap.fromTo(
        parallaxEl,
        { yPercent: -5, scale: 1.04 },
        {
          yPercent: 7,
          scale: 1,
          ease: 'none',
          force3D: true,
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.6,
          },
        }
      );
    }
  }, section);

  return {
    section,
    destroy: () => ctx.revert(),
  };
}
