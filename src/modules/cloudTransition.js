/**
 * Transición Atmosférica (~215svh) — Nubes orgánicas procedurales en offscreen
 * <canvas> (fBm fractal + domain warping en #FAF9F6) animadas con GPU a 60 FPS,
 * solapadas sobre el Hero sin cortes visibles, con soporte automático para
 * activos reales `/media/cloud-1..3.{webp,png}` sin errores 404.
 *
 * Referencia: DESIGN.md §5 (Header Fijo y Transición Atmosférica)
 */

const LIGHT_R = 250;
const LIGHT_G = 249;
const LIGHT_B = 246;

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Crea un generador rápido de ruido 2D determinista (value noise + fBm).
 */
function createNoise2D(seed) {
  const perm = new Uint8Array(512);
  const vals = new Float32Array(256);

  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  for (let i = 0; i < 256; i += 1) {
    perm[i] = i;
    vals[i] = rand();
  }

  for (let i = 255; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = perm[i];
    perm[i] = perm[j];
    perm[j] = tmp;
  }

  for (let i = 0; i < 256; i += 1) {
    perm[i + 256] = perm[i];
  }

  const sample = (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;

    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);

    const x0 = xi & 255;
    const y0 = yi & 255;
    const x1 = (x0 + 1) & 255;
    const y1 = (y0 + 1) & 255;

    const aa = vals[perm[perm[x0] + y0]];
    const ba = vals[perm[perm[x1] + y0]];
    const ab = vals[perm[perm[x0] + y1]];
    const bb = vals[perm[perm[x1] + y1]];

    const nx0 = aa + (ba - aa) * u;
    const nx1 = ab + (bb - ab) * u;
    return nx0 + (nx1 - nx0) * v;
  };

  const fbm = (x, y, octaves = 5) => {
    let value = 0;
    let amplitude = 0.5;
    let frequency = 1;
    let norm = 0;

    for (let o = 0; o < octaves; o += 1) {
      value += amplitude * sample(x * frequency, y * frequency);
      norm += amplitude;
      frequency *= 2.04;
      amplitude *= 0.5;
    }

    return value / norm;
  };

  return { fbm };
}

/**
 * Sintetiza una textura orgánica de banco de nubes en un <canvas> offscreen
 * usando exclusivamente #FAF9F6 con canal alfa esculpido por fBm + domain warping.
 */
function generateCloudTexture({
  seed,
  freqX,
  freqY,
  octaves,
  warpStrength,
  topStart,
  bottomFadeStart,
  densityMin,
  densityMax,
  maxAlpha,
  wispyMode = false,
}) {
  const texW = 512;
  const texH = 256;

  const noiseCanvas = document.createElement('canvas');
  noiseCanvas.width = texW;
  noiseCanvas.height = texH;
  const nCtx = noiseCanvas.getContext('2d');
  if (!nCtx) return null;

  const imgData = nCtx.createImageData(texW, texH);
  const data = imgData.data;
  const { fbm } = createNoise2D(seed);

  for (let y = 0; y < texH; y += 1) {
    const ny = y / (texH - 1);

    // Envolvente vertical: borde superior vaporoso y base suavizada sin cortes rectos
    const bottomMask = 1 - smoothstep(bottomFadeStart, 1.0, ny);

    for (let x = 0; x < texW; x += 1) {
      const nx = x / (texW - 1);

      // Atenuación suave en extremos laterales para que nunca se vea un corte vertical
      const edgeX =
        smoothstep(0.0, 0.09, nx) * (1 - smoothstep(0.91, 1.0, nx));

      const px = nx * freqX;
      const py = ny * freqY;

      // Domain warping para crear volutas y cúmulos irregulares reales
      const wx = (fbm(px + 3.1, py + 1.7, 3) - 0.5) * warpStrength;
      const wy = (fbm(px + 8.4, py + 5.2, 3) - 0.5) * warpStrength;

      const cloudNoise = fbm(px + wx, py + wy, octaves);

      // Cresta superior orgánica ondulada por ruido de baja frecuencia
      const ridgeOffset = (fbm(nx * 2.4 + seed * 0.01, 1.3, 3) - 0.5) * 0.24;
      const topMask = smoothstep(
        topStart + ridgeOffset - 0.14,
        topStart + ridgeOffset + 0.34,
        ny
      );

      let alpha;
      if (wispyMode) {
        // Jirones frontales ligeros que flotan en bandas irregulares
        const bandMask =
          smoothstep(0.08, 0.36, ny) * (1 - smoothstep(0.68, 0.98, ny));
        const wisps = smoothstep(densityMin, densityMax, cloudNoise);
        alpha = wisps * bandMask * edgeX * maxAlpha;
      } else {
        // Bancos densos de cúmulos con bordes desvanecidos
        const billow = smoothstep(densityMin, densityMax, cloudNoise);
        const bodyFill = smoothstep(topStart + 0.26, 0.78, ny) * 0.58;
        const combined = clamp01(billow * 0.88 + bodyFill);
        alpha = combined * topMask * bottomMask * edgeX * maxAlpha;
      }

      const idx = (y * texW + x) * 4;
      data[idx] = LIGHT_R;
      data[idx + 1] = LIGHT_G;
      data[idx + 2] = LIGHT_B;
      data[idx + 3] = Math.round(clamp01(alpha) * 255);
    }
  }

  nCtx.putImageData(imgData, 0, 0);

  // Suavizado final de alta calidad en canvas destino 2x para bordes sedosos
  const outCanvas = document.createElement('canvas');
  outCanvas.width = 1024;
  outCanvas.height = 512;
  const oCtx = outCanvas.getContext('2d');
  if (!oCtx) return noiseCanvas;

  oCtx.imageSmoothingEnabled = true;
  oCtx.imageSmoothingQuality = 'high';
  oCtx.drawImage(noiseCanvas, 0, 0, outCanvas.width, outCanvas.height);

  return outCanvas;
}

function applyCanvasToImg(canvas, imgEl, objectUrls) {
  if (!canvas || !imgEl) return;

  if (typeof canvas.toBlob === 'function') {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      objectUrls.push(url);
      imgEl.src = url;
    }, 'image/png');
  } else {
    imgEl.src = canvas.toDataURL('image/png');
  }
}

function hydrateCloudLayers(section, objectUrls) {
  // Inyectado por vite.config.js si existen /media/cloud-1..3.{webp,png} (cero 404s)
  const detectedAssets =
    typeof __CLOUD_MEDIA__ !== 'undefined' && __CLOUD_MEDIA__
      ? __CLOUD_MEDIA__
      : {};

  const recipes = {
    far: {
      seed: 1091,
      freqX: 2.8,
      freqY: 2.1,
      octaves: 4,
      warpStrength: 1.05,
      topStart: 0.22,
      bottomFadeStart: 0.8,
      densityMin: 0.34,
      densityMax: 0.72,
      maxAlpha: 0.68,
      wispyMode: false,
    },
    mid: {
      seed: 4817,
      freqX: 4.1,
      freqY: 2.9,
      octaves: 5,
      warpStrength: 1.45,
      topStart: 0.2,
      bottomFadeStart: 0.86,
      densityMin: 0.32,
      densityMax: 0.68,
      maxAlpha: 0.98,
      wispyMode: false,
    },
    near: {
      seed: 8371,
      freqX: 5.2,
      freqY: 3.4,
      octaves: 5,
      warpStrength: 1.65,
      topStart: 0.14,
      bottomFadeStart: 0.76,
      densityMin: 0.44,
      densityMax: 0.76,
      maxAlpha: 0.62,
      wispyMode: true,
    },
  };

  Object.entries(recipes).forEach(([key, config]) => {
    const imgEl = section.querySelector(`[data-cloud-img="${key}"]`);
    if (!imgEl) return;

    const realAssetUrl = detectedAssets[key];
    if (realAssetUrl) {
      imgEl.addEventListener(
        'error',
        () => {
          const fallbackCanvas = generateCloudTexture(config);
          applyCanvasToImg(fallbackCanvas, imgEl, objectUrls);
        },
        { once: true }
      );
      imgEl.src = realAssetUrl;
      return;
    }

    const proceduralCanvas = generateCloudTexture(config);
    applyCanvasToImg(proceduralCanvas, imgEl, objectUrls);
  });
}

export function initCloudTransition({ gsap, ScrollTrigger } = {}) {
  const section = document.querySelector('[data-cloud-transition]');
  const heroEl = document.querySelector('[data-hero]');
  const header = document.querySelector('[data-header]');
  if (!section || !gsap || !ScrollTrigger) return null;

  const farLayer = section.querySelector('[data-cloud-layer="far"]');
  const midLayer = section.querySelector('[data-cloud-layer="mid"]');
  const nearLayer = section.querySelector('[data-cloud-layer="near"]');
  const quoteEl = section.querySelector('[data-cloud-quote]');

  const objectUrls = [];
  hydrateCloudLayers(section, objectUrls);

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  const startTrigger = heroEl || section;
  const layerScrollConfig = {
    trigger: startTrigger,
    start: 'top top',
    endTrigger: section,
    end: 'bottom top',
    scrub: 1,
  };

  const ctx = gsap.context(() => {
    // Contraste dinámico del Header fijo:
    // pasa de --tone-light (sobre Hero) a --tone-dark cuando la nube blanca cubre la parte superior
    if (header) {
      ScrollTrigger.create({
        trigger: section,
        start: 'top+=34% top',
        onEnter: () => header.classList.add('site-header--on-light'),
        onLeaveBack: () => header.classList.remove('site-header--on-light'),
      });
    }

    if (prefersReducedMotion) return;

    // 1. Capa trasera: bruma amplia que asciende despacio cubriendo progresivamente el Hero
    if (farLayer) {
      const farTl = gsap.timeline({ scrollTrigger: { ...layerScrollConfig } });

      farTl
        .fromTo(
          farLayer,
          { yPercent: 28, xPercent: -2, scale: 1.0, opacity: 0.08 },
          {
            yPercent: -4,
            xPercent: 1,
            scale: 1.04,
            opacity: 0.84,
            duration: 0.52,
            ease: 'none',
            force3D: true,
          }
        )
        .to(farLayer, {
          yPercent: -26,
          xPercent: 3,
          scale: 1.07,
          opacity: 0.35,
          duration: 0.48,
          ease: 'none',
          force3D: true,
        });
    }

    // 2. Capa media: bancos densos con deriva izquierda y expansión (scale 1 -> 1.12)
    if (midLayer) {
      const midTl = gsap.timeline({ scrollTrigger: { ...layerScrollConfig } });

      midTl
        .fromTo(
          midLayer,
          { yPercent: 42, xPercent: 3, scale: 1.0, opacity: 0 },
          {
            yPercent: -4,
            xPercent: -2,
            scale: 1.07,
            opacity: 1,
            duration: 0.52,
            ease: 'none',
            force3D: true,
          }
        )
        .to(midLayer, {
          yPercent: -36,
          xPercent: -6,
          scale: 1.12,
          opacity: 0.82,
          duration: 0.48,
          ease: 'none',
          force3D: true,
        });
    }

    // 3. Capa frontal: jirones más nítidos y rápidos desplazándose a la derecha frente a la cámara
    if (nearLayer) {
      const nearTl = gsap.timeline({ scrollTrigger: { ...layerScrollConfig } });

      nearTl
        .fromTo(
          nearLayer,
          { yPercent: 58, xPercent: -5, scale: 1.02, opacity: 0 },
          {
            yPercent: -8,
            xPercent: 2,
            scale: 1.1,
            opacity: 0.88,
            duration: 0.54,
            ease: 'none',
            force3D: true,
          }
        )
        .to(nearLayer, {
          yPercent: -56,
          xPercent: 7,
          scale: 1.16,
          opacity: 0,
          duration: 0.46,
          ease: 'none',
          force3D: true,
        });
    }

    // Párrafo editorial centrado (sticky 100svh entre capa media y frontal):
    // emerge cuando las nubes cubren la pantalla en #FAF9F6 y se desvanece antes de Frame 02
    if (quoteEl) {
      const quoteTl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top+=24% top',
          end: 'bottom-=6% bottom',
          scrub: 1,
        },
      });

      quoteTl
        .fromTo(
          quoteEl,
          { opacity: 0, y: 30, scale: 0.985 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.34,
            ease: 'power2.out',
            force3D: true,
          }
        )
        .to(quoteEl, {
          opacity: 1,
          y: -4,
          duration: 0.32,
          ease: 'none',
          force3D: true,
        })
        .to(quoteEl, {
          opacity: 0,
          y: -28,
          scale: 1.01,
          duration: 0.34,
          ease: 'power2.in',
          force3D: true,
        });
    }
  }, section);

  return {
    destroy: () => {
      ctx.revert();
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
    },
  };
}
