import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { initIntroFlip, waitForFonts } from './modules/introFlip.js';
import { initCloudTransition } from './modules/cloudTransition.js';
import {
  bindProgressiveImages,
  initMountainFrame,
} from './modules/mountainFrame.js';
import { initHorizontalGallery } from './modules/horizontalGallery.js';
import { initPlanetCanvas } from './modules/planetCanvas.js';
import { initBookingModal } from './modules/bookingModal.js';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

function initSmoothScroll() {
  const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    syncTouch: false,
  });

  lenis.on('scroll', ScrollTrigger.update);

  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });

  gsap.ticker.lagSmoothing(0);

  return lenis;
}

function initAnchorLinks(lenis) {
  const links = document.querySelectorAll('a[href^="#"]');
  links.forEach((link) => {
    link.addEventListener('click', (event) => {
      const targetId = link.getAttribute('href');
      if (!targetId || targetId === '#') return;

      const targetEl = document.querySelector(targetId);
      if (!targetEl) return;

      event.preventDefault();
      lenis.scrollTo(targetEl, {
        duration: 1.35,
      });
    });
  });
}

function markDocumentReady() {
  document.documentElement.classList.add('is-ready');
}

function createDebouncedRefresh(delayMs = 120) {
  let timer = null;
  return () => {
    if (timer !== null) window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      timer = null;
      ScrollTrigger.refresh();
    }, delayMs);
  };
}

function bootstrap() {
  const fontsReady = waitForFonts(400);
  const scheduleRefresh = createDebouncedRefresh(120);
  const lenis = initSmoothScroll();

  initAnchorLinks(lenis);
  bindProgressiveImages(document, scheduleRefresh);

  initIntroFlip({ lenis, gsap, ScrollTrigger, fontsReady });
  initCloudTransition({ gsap, ScrollTrigger });
  initMountainFrame({ gsap, ScrollTrigger });
  initHorizontalGallery({ gsap, ScrollTrigger });
  initPlanetCanvas({ gsap, ScrollTrigger });
  initBookingModal({ lenis });

  fontsReady.then(() => {
    markDocumentReady();
    ScrollTrigger.refresh();
  });

  // Refresco adicional cuando terminan de cargar todas las fuentes e imágenes
  if (document.fonts?.ready) {
    document.fonts.ready.then(scheduleRefresh);
  }
  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
