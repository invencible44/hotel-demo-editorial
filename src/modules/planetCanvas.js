/**
 * Frame 05 — Planeta Animado Vivo + Ruta Geodésica (Canvas 2D a 60 FPS)
 *
 * Dibuja estrictamente en la paleta de 2 tonos (#111317 y #FAF9F6 + opacidades):
 * - Estrellas sutiles con centelleo mínimo.
 * - Curvatura planetaria 3D proyectada ortográficamente con meridianos y paralelos
 *   en rotación continua.
 * - Arco luminoso geodésico trazado progresivamente con el scroll desde
 *   [ PUNTO DE INICIO ] hasta [ DESTINO ], más porcentaje sincronizado.
 * - Restaura el contraste claro del header fijo al entrar en fondo --tone-dark.
 *
 * Referencia: DESIGN.md §5 (Header Fijo y Frame 05)
 */

const TONE_DARK = '#111317';
const LIGHT_RGB = '250, 249, 246';

function createStarfield(count = 110) {
  // Generador determinista simple para evitar saltos entre redimensionados
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      nx: rand(),
      ny: rand() * 0.72,
      radius: 0.55 + rand() * 1.15,
      baseAlpha: 0.14 + rand() * 0.36,
      speed: 0.4 + rand() * 1.2,
      phase: rand() * Math.PI * 2,
    });
  }
  return stars;
}

function evalCubicBezier(t, p0, p1, p2, p3) {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;

  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

export function initPlanetCanvas({ gsap, ScrollTrigger } = {}) {
  const section = document.querySelector('[data-planet-section]');
  const canvas = document.querySelector('[data-planet-canvas]');
  const header = document.querySelector('[data-header]');
  const percentEl = document.querySelector('[data-planet-percent]');
  const barFillEl = document.querySelector('[data-planet-progress-bar]');

  if (!section || !canvas || !gsap || !ScrollTrigger) return null;

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return null;

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  const stars = createStarfield(115);

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rotation = 0.25;
  let routeProgress = prefersReducedMotion ? 1 : 0;
  let targetProgress = routeProgress;
  let isVisible = false;
  let rafId = null;
  let lastTime = 0;

  const updateHud = (progress) => {
    const clamped = Math.max(0, Math.min(1, progress));
    if (percentEl) {
      const pct = Math.round(clamped * 100);
      percentEl.textContent = `${String(pct).padStart(2, '0')}%`;
    }
    if (barFillEl) {
      barFillEl.style.transform = `scaleX(${clamped.toFixed(4)})`;
    }
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, Math.floor(rect.width));
    height = Math.max(1, Math.floor(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const projectSpherePoint = (lat, lon, cx, cy, R, tiltX) => {
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    const sinLon = Math.sin(lon);
    const cosLon = Math.cos(lon);

    const x3 = R * cosLat * sinLon;
    const y3 = R * sinLat;
    const z3 = R * cosLat * cosLon;

    const cosT = Math.cos(tiltX);
    const sinT = Math.sin(tiltX);

    const yRot = y3 * cosT - z3 * sinT;
    const zRot = y3 * sinT + z3 * cosT;

    return {
      x: cx + x3,
      y: cy - yRot,
      z: zRot,
    };
  };

  const drawScene = (nowMs) => {
    const tSec = nowMs * 0.001;

    // 1. Fondo base --tone-dark
    ctx.fillStyle = TONE_DARK;
    ctx.fillRect(0, 0, width, height);

    // Geometría planetaria proporcional al viewport
    const cx = width * 0.5;
    const R = Math.max(width * 0.68, height * 0.78);
    const horizonY = height * 0.67;
    const cy = horizonY + R;
    const tiltX = 0.34;

    // 2. Campo estelar sutil (solo --tone-light con opacidad)
    for (let i = 0; i < stars.length; i += 1) {
      const s = stars[i];
      const sx = s.nx * width;
      const sy = s.ny * height;
      const dx = sx - cx;
      const dy = sy - cy;
      if (dx * dx + dy * dy < (R + 18) * (R + 18)) continue;

      const twinkle = prefersReducedMotion
        ? 1
        : 0.72 + 0.28 * Math.sin(tSec * s.speed + s.phase);
      ctx.fillStyle = `rgba(${LIGHT_RGB}, ${(s.baseAlpha * twinkle).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Halo atmosférico suave sobre el limbo planetario
    const atmoGrad = ctx.createRadialGradient(
      cx,
      cy,
      R * 0.96,
      cx,
      cy,
      R + Math.min(115, height * 0.16)
    );
    atmoGrad.addColorStop(0, `rgba(${LIGHT_RGB}, 0.13)`);
    atmoGrad.addColorStop(0.28, `rgba(${LIGHT_RGB}, 0.05)`);
    atmoGrad.addColorStop(1, `rgba(${LIGHT_RGB}, 0)`);

    ctx.fillStyle = atmoGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, R + Math.min(115, height * 0.16), Math.PI, Math.PI * 2);
    ctx.fill();

    // 4. Cuerpo del planeta + recorte para meridianos y paralelos en rotación
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = TONE_DARK;
    ctx.fill();
    ctx.clip();

    // Iluminación rasante en el borde superior de la esfera
    const limbGrad = ctx.createRadialGradient(
      cx,
      horizonY + R * 0.12,
      R * 0.08,
      cx,
      cy,
      R
    );
    limbGrad.addColorStop(0, `rgba(${LIGHT_RGB}, 0.045)`);
    limbGrad.addColorStop(0.85, `rgba(${LIGHT_RGB}, 0.015)`);
    limbGrad.addColorStop(1, `rgba(${LIGHT_RGB}, 0.1)`);
    ctx.fillStyle = limbGrad;
    ctx.fillRect(0, horizonY - 8, width, height - horizonY + 16);

    // Meridianos rotando lentamente
    const meridianCount = 16;
    ctx.lineWidth = 1;
    for (let m = 0; m < meridianCount; m += 1) {
      const lon = rotation + (m / meridianCount) * Math.PI * 2;
      ctx.beginPath();
      let drawing = false;
      let maxVisibility = 0;

      for (let step = 0; step <= 48; step += 1) {
        const lat = -Math.PI * 0.12 + (step / 48) * (Math.PI * 0.62);
        const p = projectSpherePoint(lat, lon, cx, cy, R, tiltX);

        if (p.z > 0 && p.y <= height + 20) {
          maxVisibility = Math.max(maxVisibility, p.z / R);
          if (!drawing) {
            ctx.moveTo(p.x, p.y);
            drawing = true;
          } else {
            ctx.lineTo(p.x, p.y);
          }
        } else {
          drawing = false;
        }
      }

      if (maxVisibility > 0.02) {
        const alpha = 0.04 + maxVisibility * 0.11;
        ctx.strokeStyle = `rgba(${LIGHT_RGB}, ${alpha.toFixed(3)})`;
        ctx.stroke();
      }
    }

    // Paralelos sutiles
    const latitudes = [0.28, 0.52, 0.76, 1.0, 1.24];
    for (let l = 0; l < latitudes.length; l += 1) {
      const lat = latitudes[l];
      ctx.beginPath();
      let drawing = false;

      for (let step = 0; step <= 64; step += 1) {
        const lon = -Math.PI + (step / 64) * Math.PI * 2;
        const p = projectSpherePoint(lat, lon, cx, cy, R, tiltX);

        if (p.z > 0 && p.y <= height + 20) {
          if (!drawing) {
            ctx.moveTo(p.x, p.y);
            drawing = true;
          } else {
            ctx.lineTo(p.x, p.y);
          }
        } else {
          drawing = false;
        }
      }

      ctx.strokeStyle = `rgba(${LIGHT_RGB}, 0.09)`;
      ctx.stroke();
    }

    ctx.restore();

    // 5. Línea nítida de curvatura planetaria
    ctx.beginPath();
    ctx.arc(cx, cy, R, Math.PI * 1.12, Math.PI * 1.88);
    ctx.strokeStyle = `rgba(${LIGHT_RGB}, 0.42)`;
    ctx.lineWidth = 1;
    ctx.stroke();

    // 6. Arco Geodésico sincronizado con el scroll ([ PUNTO DE INICIO ] -> [ DESTINO ])
    const spanAngle = Math.min(0.42, (width * 0.36) / R);
    const startAngle = -Math.PI * 0.5 - spanAngle;
    const endAngle = -Math.PI * 0.5 + spanAngle;

    const p0 = {
      x: cx + Math.cos(startAngle) * R,
      y: cy + Math.sin(startAngle) * R,
    };
    const p3 = {
      x: cx + Math.cos(endAngle) * R,
      y: cy + Math.sin(endAngle) * R,
    };

    const lift = Math.min(height * 0.25, Math.max(115, width * 0.16));
    const p1 = {
      x: p0.x + (p3.x - p0.x) * 0.28,
      y: Math.min(p0.y, p3.y) - lift,
    };
    const p2 = {
      x: p0.x + (p3.x - p0.x) * 0.72,
      y: Math.min(p0.y, p3.y) - lift,
    };

    // Guía punteada completa de la ruta
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = `rgba(${LIGHT_RGB}, 0.18)`;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // Arco luminoso trazado hasta routeProgress
    const segments = 96;
    const activeSteps = Math.max(0, Math.floor(routeProgress * segments));

    if (routeProgress > 0.002) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      for (let i = 1; i <= activeSteps; i += 1) {
        const pt = evalCubicBezier(i / segments, p0, p1, p2, p3);
        ctx.lineTo(pt.x, pt.y);
      }
      const tip = evalCubicBezier(routeProgress, p0, p1, p2, p3);
      ctx.lineTo(tip.x, tip.y);

      ctx.strokeStyle = `rgba(${LIGHT_RGB}, 0.96)`;
      ctx.lineWidth = 1.65;
      ctx.shadowColor = `rgba(${LIGHT_RGB}, 0.55)`;
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.restore();

      // Destello activo en la punta del trazado
      const pulse = prefersReducedMotion ? 1 : 0.75 + 0.25 * Math.sin(tSec * 3.4);
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 7.5 + pulse * 3.5, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${LIGHT_RGB}, ${(0.28 * pulse).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${LIGHT_RGB}, 1)`;
      ctx.fill();
    }

    // Nodos de inicio y destino sobre la curvatura planetaria
    const drawNode = (pt, label, active) => {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = active
        ? `rgba(${LIGHT_RGB}, 1)`
        : `rgba(${LIGHT_RGB}, 0.32)`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 9, 0, Math.PI * 2);
      ctx.strokeStyle = active
        ? `rgba(${LIGHT_RGB}, 0.45)`
        : `rgba(${LIGHT_RGB}, 0.16)`;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = '400 10px "JetBrains Mono", monospace';
      ctx.fillStyle = active
        ? `rgba(${LIGHT_RGB}, 0.88)`
        : `rgba(${LIGHT_RGB}, 0.45)`;
      ctx.textAlign = 'center';
      ctx.fillText(label, pt.x, pt.y + 24);
    };

    drawNode(p0, '[ PUNTO DE INICIO ]', routeProgress >= 0.01);
    drawNode(p3, '[ DESTINO ]', routeProgress >= 0.97);
  };

  const renderFrame = (nowMs) => {
    if (!isVisible) {
      rafId = null;
      return;
    }

    const dt = lastTime ? Math.min(0.05, (nowMs - lastTime) * 0.001) : 0.016;
    lastTime = nowMs;

    if (!prefersReducedMotion) {
      rotation += dt * 0.055;
      // Suavizado ligero del avance geodésico para 60 FPS sin saltos
      routeProgress += (targetProgress - routeProgress) * Math.min(1, dt * 10);
    } else {
      routeProgress = 1;
    }

    drawScene(nowMs);
    rafId = window.requestAnimationFrame(renderFrame);
  };

  const startLoop = () => {
    if (isVisible) return;
    isVisible = true;
    lastTime = 0;
    if (rafId === null) {
      rafId = window.requestAnimationFrame(renderFrame);
    }
  };

  const stopLoop = () => {
    isVisible = false;
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  resize();
  updateHud(routeProgress);
  drawScene(performance.now());
  document.fonts?.ready?.then(() => drawScene(performance.now()));

  window.addEventListener('resize', resize, { passive: true });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          startLoop();
        } else {
          stopLoop();
        }
      });
    },
    { rootMargin: '120px 0px' }
  );
  observer.observe(section);

  const stContext = gsap.context(() => {
    // Restaura contraste claro del header fijo al entrar en Planeta / Footer (--tone-dark)
    if (header) {
      ScrollTrigger.create({
        trigger: section,
        start: 'top 64px',
        onEnter: () => header.classList.remove('site-header--on-light'),
        onLeaveBack: () => header.classList.add('site-header--on-light'),
      });
    }

    // Progreso de la ruta geodésica sincronizado con el scroll a través de Frame 05
    ScrollTrigger.create({
      trigger: section,
      start: 'top 25%',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        targetProgress = prefersReducedMotion ? 1 : self.progress;
        updateHud(targetProgress);
      },
    });
  }, section);

  return {
    canvas,
    destroy: () => {
      stopLoop();
      observer.disconnect();
      window.removeEventListener('resize', resize);
      stContext.revert();
    },
  };
}
