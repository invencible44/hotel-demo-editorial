import './style.css';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { initIntroFlip } from './modules/introFlip.js';
import { initHorizontalGallery } from './modules/horizontalGallery.js';
import { initPlanetCanvas } from './modules/planetCanvas.js';

gsap.registerPlugin(ScrollTrigger);

function initSmoothScroll() {
  const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });

  lenis.on('scroll', ScrollTrigger.update);

  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });

  gsap.ticker.lagSmoothing(0);

  return lenis;
}

function bootstrap() {
  const lenis = initSmoothScroll();

  initIntroFlip({ lenis, gsap });
  initHorizontalGallery({ gsap, ScrollTrigger });
  initPlanetCanvas({ gsap, ScrollTrigger });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
