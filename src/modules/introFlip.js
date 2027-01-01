/**
 * Frame 01 — Animación FLIP del logotipo `hotelPrueba` desde el centro exacto
 * del Hero (100dvh / 100svh) hacia el slot real del header en escritorio y móvil
 * tras 1.1s o al primer gesto genuino de scroll, más acoplamiento orgánico del
 * logo junto a `EXPLORAR` al salir del Hero para despejar los títulos grandes.
 *
 * Referencia: DESIGN.md §2.3 y §5 (Header Fijo y Frame 01)
 */

const HOLD_DELAY_MS = 1100;
const DESKTOP_INTRO_SCALE = 2.35;
const FONTS_TIMEOUT_MS = 400;

/**
 * Crea una función de easing cubic-bezier exacta (0..1) compatible con GSAP.
 */
function createCubicBezier(p1x, p1y, p2x, p2y) {
  const cx = 3 * p1x;
  const bx = 3 * (p2x - p1x) - cx;
  const ax = 1 - cx - bx;

  const cy = 3 * p1y;
  const by = 3 * (p2y - p1y) - cy;
  const ay = 1 - cy - by;

  const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t) => ((ay * t + by) * t + cy) * t;
  const sampleDX = (t) => (3 * ax * t + 2 * bx) * t + cx;

  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;

    let t = x;
    for (let i = 0; i < 6; i += 1) {
      const dx = sampleX(t) - x;
      if (Math.abs(dx) < 1e-5) break;
      const d = sampleDX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= dx / d;
    }

    t = Math.max(0, Math.min(1, t));
    return sampleY(t);
  };
}

export const easeCinema = createCubicBezier(0.76, 0, 0.24, 1);
export const easeSmooth = createCubicBezier(0.22, 1, 0.36, 1);

export function waitForFonts(timeoutMs = FONTS_TIMEOUT_MS) {
  if (!document.fonts?.ready) return Promise.resolve();
  return Promise.race([
    document.fonts.ready,
    new Promise((resolve) => window.setTimeout(resolve, timeoutMs)),
  ]);
}

function initHeroVideo(heroEl) {
  const video = document.querySelector('[data-hero-video]');
  if (!video) {
    return {
      revealVideo: () => {},
      destroy: () => {},
    };
  }

  // Refuerzo de silencio y reproducción automática para Safari, iOS y Chrome
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.setAttribute('muted', '');
  video.setAttribute('playsinline', '');

  let isHeroInView = true;

  const tryPlay = () => {
    if (!isHeroInView || document.hidden) return;
    video.muted = true;
    video.defaultMuted = true;
    const playPromise = video.play?.();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  };

  tryPlay();
  video.addEventListener('canplay', tryPlay, { once: true });

  // Desbloqueo silencioso en primer gesto táctil si el navegador difirió el autoplay
  const unlockOnGesture = () => {
    if (video.paused && isHeroInView) tryPlay();
  };
  window.addEventListener('pointerdown', unlockOnGesture, {
    passive: true,
    once: true,
  });
  window.addEventListener('touchstart', unlockOnGesture, {
    passive: true,
    once: true,
  });

  // Pausa fuera de pantalla o en pestaña oculta para ahorrar CPU/GPU/batería
  let observer = null;
  if (heroEl && typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isHeroInView = entry.isIntersecting;
        if (isHeroInView) {
          tryPlay();
        } else if (!video.paused) {
          video.pause();
        }
      },
      { rootMargin: '120px 0px' }
    );
    observer.observe(heroEl);
  }

  const onVisibilityChange = () => {
    if (document.hidden) {
      if (!video.paused) video.pause();
    } else if (isHeroInView) {
      tryPlay();
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  const revealVideo = (immediate = false) => {
    if (immediate) {
      video.classList.add('is-revealed-instant');
    } else {
      video.classList.add('is-revealed');
    }
  };

  return {
    video,
    revealVideo,
    destroy: () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('touchstart', unlockOnGesture);
    },
  };
}

export function initIntroFlip({ lenis, gsap, ScrollTrigger, fontsReady } = {}) {
  const heroEl = document.querySelector('[data-hero]');
  const heroVideo = initHeroVideo(heroEl);

  const introEl = document.querySelector('[data-logo-intro]');
  const targetEl = document.querySelector('[data-logo-target]');
  const rightEl = document.querySelector('[data-header-right]');
  const dividerEl = document.querySelector('[data-logo-divider]');
  const navEl = document.querySelector('[data-header-nav]');
  const heroReveals = Array.from(document.querySelectorAll('[data-hero-reveal]'));

  if (!introEl || !targetEl || !gsap) return null;

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  let isDocked = false;
  let introCompleted = false;

  // Calcula el desplazamiento horizontal exacto para agrupar `hotelPrueba` junto a `EXPLORAR`
  const getDockX = () => {
    if (!rightEl) return 0;
    const gap = window.innerWidth >= 768 ? 18 : 12;
    const baseRightEdge = targetEl.offsetLeft + targetEl.offsetWidth;
    return Math.max(0, rightEl.offsetLeft - gap - baseRightEdge);
  };

  const applyDockState = (docked, immediate = false) => {
    isDocked = docked;
    const duration = immediate || prefersReducedMotion ? 0 : 0.62;
    const targetX = docked ? getDockX() : 0;

    gsap.to(targetEl, {
      x: targetX,
      duration,
      ease: easeCinema,
      force3D: true,
      overwrite: 'auto',
    });

    if (dividerEl) {
      gsap.to(dividerEl, {
        opacity: docked ? 1 : 0,
        scaleY: docked ? 1 : 0.35,
        duration: immediate || prefersReducedMotion ? 0 : docked ? 0.45 : 0.3,
        ease: easeSmooth,
        overwrite: 'auto',
      });
    }
  };

  const syncDockOnResize = () => {
    if (!isDocked) return;
    gsap.set(targetEl, { x: getDockX(), force3D: true });
  };

  window.addEventListener('resize', syncDockOnResize, { passive: true });

  // Transición suave del logotipo izquierda <-> derecha (agrupado con EXPLORAR) al salir del Hero
  let dockTrigger = null;
  if (heroEl && ScrollTrigger) {
    dockTrigger = ScrollTrigger.create({
      trigger: heroEl,
      start: 'bottom 32%',
      onEnter: () => applyDockState(true, !introCompleted),
      onLeaveBack: () => applyDockState(false, !introCompleted),
    });
  }

  const revealUI = (immediate = false) => {
    const duration = immediate ? 0 : 0.75;
    if (navEl) {
      gsap.to(navEl, {
        opacity: 1,
        y: 0,
        duration,
        ease: easeSmooth,
        overwrite: 'auto',
      });
    }

    if (heroReveals.length > 0) {
      gsap.to(heroReveals, {
        opacity: 1,
        y: 0,
        duration: immediate ? 0 : 0.85,
        stagger: immediate ? 0 : 0.08,
        ease: easeSmooth,
        overwrite: 'auto',
      });
    }
  };

  const landImmediately = () => {
    introCompleted = true;
    targetEl.classList.remove('brand-logo--hidden');
    introEl.classList.add('is-done');
    gsap.set(introEl, { opacity: 0 });
    heroVideo.revealVideo(true);
    revealUI(true);

    if (heroEl) {
      const heroRect = heroEl.getBoundingClientRect();
      applyDockState(heroRect.bottom <= window.innerHeight * 0.32, true);
    }
  };

  // Solo omite la intro si hay prefers-reduced-motion o si la recarga ya superó el Hero
  const skipThreshold = Math.max(120, window.innerHeight * 0.35);
  if (prefersReducedMotion || window.scrollY > skipThreshold) {
    landImmediately();
    return {
      skipped: true,
      destroy: () => {
        heroVideo.destroy();
        window.removeEventListener('resize', syncDockOnResize);
        dockTrigger?.kill();
      },
    };
  }

  let hasFlown = false;
  let holdTimer = null;
  let touchStartY = null;

  const getViewportMetrics = () => {
    const vv = window.visualViewport;
    const vw = vv ? vv.width : window.innerWidth;
    const vh = vv ? vv.height : window.innerHeight;
    if (heroEl) {
      const heroRect = heroEl.getBoundingClientRect();
      if (heroRect.width > 0 && heroRect.height > 0) {
        return {
          centerX: heroRect.left + heroRect.width * 0.5,
          centerY: Math.min(heroRect.top + heroRect.height * 0.5, vh * 0.5),
          vw: Math.min(vw, heroRect.width),
        };
      }
    }
    return { centerX: vw * 0.5, centerY: vh * 0.5, vw };
  };

  const computeCenterTransform = () => {
    gsap.set(introEl, { x: 0, y: 0, scale: 1 });
    const baseRect = introEl.getBoundingClientRect();
    const { centerX, centerY, vw } = getViewportMetrics();

    const maxScale =
      baseRect.width > 0 ? (vw * 0.82) / baseRect.width : DESKTOP_INTRO_SCALE;
    const scale = Math.min(DESKTOP_INTRO_SCALE, maxScale);

    const startX = centerX - baseRect.width * 0.5;
    const startY = centerY - baseRect.height * 0.5;

    return { startX, startY, scale };
  };

  const placeAtCenter = () => {
    if (hasFlown) return;
    const { startX, startY, scale } = computeCenterTransform();
    gsap.set(introEl, {
      x: startX,
      y: startY,
      scale,
      force3D: true,
    });
  };

  const onTouchStart = (event) => {
    if (event.touches?.length) {
      touchStartY = event.touches[0].clientY;
    }
  };

  const onTouchMove = (event) => {
    if (touchStartY === null || !event.touches?.length) return;
    const deltaY = Math.abs(event.touches[0].clientY - touchStartY);
    if (deltaY > 12) {
      triggerFlight();
    }
  };

  const onWindowScroll = () => {
    // Ignora eventos sintéticos de scroll a 0px al montar la barra móvil
    if (window.scrollY > 12) {
      triggerFlight();
    }
  };

  const onLenisScroll = ({ scroll }) => {
    if (scroll > 12) {
      triggerFlight();
    }
  };

  const onScrollKey = (event) => {
    if (
      event.key === 'ArrowDown' ||
      event.key === 'PageDown' ||
      event.key === ' '
    ) {
      triggerFlight();
    }
  };

  const cleanupListeners = () => {
    if (holdTimer !== null) {
      window.clearTimeout(holdTimer);
      holdTimer = null;
    }
    window.removeEventListener('wheel', triggerFlight);
    window.removeEventListener('touchstart', onTouchStart);
    window.removeEventListener('touchmove', onTouchMove);
    window.removeEventListener('scroll', onWindowScroll);
    window.removeEventListener('keydown', onScrollKey);
    window.removeEventListener('resize', placeAtCenter);
    window.visualViewport?.removeEventListener('resize', placeAtCenter);
    if (lenis && typeof lenis.off === 'function') {
      lenis.off('scroll', onLenisScroll);
    }
  };

  const triggerFlight = () => {
    if (hasFlown) return;
    hasFlown = true;
    cleanupListeners();

    // Verifica que el slot real del header sea medible antes de calcular FLIP
    const targetRect = targetEl.getBoundingClientRect();
    if (targetRect.width === 0 || targetRect.height === 0) {
      landImmediately();
      return;
    }

    const currentScale = Number(gsap.getProperty(introEl, 'scale')) || 1;
    const introRect = introEl.getBoundingClientRect();
    const baseWidth = introRect.width / currentScale;
    const baseHeight = introRect.height / currentScale;
    const endX = targetRect.left + (targetRect.width - baseWidth) * 0.5;
    const endY = targetRect.top + (targetRect.height - baseHeight) * 0.5;

    gsap.to(introEl, {
      x: endX,
      y: endY,
      scale: 1,
      opacity: 1,
      duration: 1.05,
      ease: easeCinema,
      force3D: true,
      overwrite: 'auto',
      onStart: () => {
        gsap.delayedCall(0.45, () => revealUI(false));
      },
      onComplete: () => {
        introCompleted = true;
        targetEl.classList.remove('brand-logo--hidden');
        introEl.classList.add('is-done');
        gsap.set(introEl, { opacity: 0 });
        heroVideo.revealVideo(false);
      },
    });
  };

  const readyPromise = fontsReady || waitForFonts(FONTS_TIMEOUT_MS);

  readyPromise.then(() => {
    if (hasFlown) return;

    // Espera 1 frame de pintura para garantizar métricas exactas en móvil y escritorio
    window.requestAnimationFrame(() => {
      if (hasFlown) return;

      placeAtCenter();

      gsap.fromTo(
        introEl,
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.42,
          ease: easeSmooth,
        }
      );

      window.addEventListener('wheel', triggerFlight, {
        passive: true,
        once: true,
      });
      window.addEventListener('touchstart', onTouchStart, { passive: true });
      window.addEventListener('touchmove', onTouchMove, { passive: true });
      window.addEventListener('scroll', onWindowScroll, { passive: true });
      window.addEventListener('keydown', onScrollKey);
      window.addEventListener('resize', placeAtCenter, { passive: true });
      window.visualViewport?.addEventListener('resize', placeAtCenter, {
        passive: true,
      });

      if (lenis && typeof lenis.on === 'function') {
        lenis.on('scroll', onLenisScroll);
      }

      holdTimer = window.setTimeout(triggerFlight, HOLD_DELAY_MS);
    });
  });

  return {
    triggerFlight,
    destroy: () => {
      cleanupListeners();
      heroVideo.destroy();
      window.removeEventListener('resize', syncDockOnResize);
      dockTrigger?.kill();
    },
  };
}
