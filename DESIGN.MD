# DESIGN.md — `hotelPrueba` (Web Editorial de Portafolio)

> **Propósito:** Especificación maestra de diseño, arquitectura de movimiento y desarrollo para construir la web editorial de **hotelPrueba** en Antigravity. Inspirada en la sobriedad, el ritmo pausado y la coreografía de *scroll* de referentes como *White Desert*, adaptada como pieza de portafolio.

---

## 1. Identidad del Proyecto

* **Nombre / Logotipo:** `hotelPrueba`
* **Naturaleza:** Proyecto de portafolio (web hotelera de lujo editorial con textos genéricos y arquitectura lista para recibir fotografía y video reales).
* **Dirección de arte:** Minimalismo arquitectónico estricto en **dos únicos tonos**. La interfaz desaparece detrás de los medios (video HD y fotografía); cero elementos decorativos innecesarios, cero *pop-ups* agresivos.

---

## 2. Sistema de Diseño (Design Tokens)

### 2.1 Paleta Estricta de 2 Tonos
Para mantener la pureza editorial y evitar competir con la fotografía y el video, el sitio usa exclusivamente **dos colores base**. Cualquier borde, superficie secundaria o texto atenuado se genera únicamente con opacidad (`rgba` / `color-mix`) de estos dos tonos:

| Token CSS | Valor Base | Uso principal |
|---|---|---|
| `--tone-light` | `#FAF9F6` | Fondo claro tipo papel editorial y tipografía/líneas sobre fondos oscuros |
| `--tone-dark` | `#111317` | Fondo oscuro (Hero, Planeta, Footer) y tipografía/líneas sobre fondos claros |

**Derivaciones por opacidad (sin agregar nuevos colores):**
* **Texto secundario sobre claro:** `rgba(17, 19, 23, 0.60)`
* **Líneas divisorias (`1px`) sobre claro:** `rgba(17, 19, 23, 0.14)`
* **Superficie suave sobre claro:** `rgba(17, 19, 23, 0.04)`
* **Texto secundario sobre oscuro:** `rgba(250, 249, 246, 0.60)`
* **Líneas divisorias (`1px`) sobre oscuro:** `rgba(250, 249, 246, 0.16)`

### 2.2 Tipografía
* **Display / Editorial (`--font-serif`):** `Cormorant Garamond` (pesos `300`, `400`, `500`, `600`, itálica `400`). Usada en el logotipo `hotelPrueba`, titulares y citas flotantes.
* **Cuerpo / UI (`--font-sans`):** `Inter` (pesos `300`, `400`, `500`). Usada en descripciones breves y formularios.
* **Técnica / Coordenadas (`--font-mono`):** `JetBrains Mono` (pesos `300`, `400`, `500`). Usada en coordenadas `[ 00° 00' S · 00° 00' W ]`, contadores `01 / 04` y botones minimalistas.

### 2.3 Reglas de Espaciado y Movimiento
* **Contenedor máximo:** `1440px`, márgenes laterales `20px` (móvil) / `40px` (escritorio).
* **Curva de aceleración principal (*easing*):** `cubic-bezier(0.76, 0, 0.24, 1)` para transiciones cinematográficas y `cubic-bezier(0.22, 1, 0.36, 1)` para apariciones suaves.
* **Rendimiento obligatorio (60 FPS):** Animar únicamente `transform` (`translate3d`, `scale`) y `opacity`. Nunca animar `top`, `left`, `width` o `margin`.

---

## 3. Stack Técnico Recomendado (Ligero y Estable)

* **Base:** Vite + HTML5 semántico + CSS moderno (Tailwind CSS o CSS variables) + JavaScript Vanilla (ES Modules).
* **Smooth Scroll (Inercia):** [`lenis`](https://github.com/darkroomengineering/lenis) sincronizado con el bucle de animación.
* **Coreografía de Scroll y Pin Horizontal:** [`gsap`](https://gsap.com/) + `ScrollTrigger` (sincronizado con Lenis vía `lenis.on('scroll', ScrollTrigger.update)`).
* **Canvas 2D:** Nativo (sin Three.js pesado) para la escena del planeta y la ruta geodésica en el Frame 05.

---

## 4. Estructura de Carpetas y Activos Multimedia

Deja estas rutas preparadas desde el inicio para simplemente reemplazar los archivos cuando tengas tus videos y fotos:

```text
hotel-prueba/
├── index.html
├── DESIGN.md
├── public/
│   └── media/
│       ├── hero-city.mp4           # Video HD ciudad (16:9, loop silencioso, < 8 MB)
│       ├── hero-city-poster.webp   # Fotograma inicial del video
│       ├── mountain-sky.webp       # Montaña con cielo blanco en el tercio superior (16:9)
│       ├── gallery-01a.webp        # Panorámica 16:9
│       ├── gallery-01b.webp        # Vertical 3:4
│       ├── gallery-01c.webp        # Vertical 3:4
│       ├── gallery-02a.webp        # Vertical alta 2:3
│       ├── gallery-02b.webp        # Cuadrada 1:1
│       ├── gallery-03a.webp        # Detalle 4:5
│       ├── gallery-03b.webp        # Central 3:4
│       ├── gallery-03c.webp        # Horizontal 4:3
│       └── gallery-04-wide.webp    # Cierre cinematográfico 21:9
└── src/
    ├── main.js                     # Inicialización de Lenis, GSAP y módulos
    ├── style.css                   # Tokens (2 tonos) y estilos base
    └── modules/
        ├── introFlip.js            # Animación FLIP del logo hotelPrueba
        ├── horizontalGallery.js    # Scroll horizontal anclado (solo escritorio)
        └── planetCanvas.js         # Curvatura planetaria + arco geodésico
```

---

## 5. Arquitectura Sección por Sección (6 Frames)

### Header Fijo Minimalista
* **Izquierda:** Logotipo `hotelPrueba` (inicialmente `opacity: 0` hasta que aterriza la animación FLIP).
* **Derecha:** Enlaces mínimos (`Explorar`, `Ruta`) + botón con borde `1px` (`Reservar`).
* **Contraste dinámico:** `--tone-light` sobre Hero y Planeta; `--tone-dark` sobre fondos `--tone-light`.

### Frame 01 — Intro Logo-a-Header (FLIP) + Hero Video HD de Ciudad
* **Coreografía inicial:** Al cargar, `hotelPrueba` aparece centrado en pantalla a escala `~2.35x` sobre el video en reproducción. Tras `1.1s` (o al primer gesto de scroll), vuela suavemente con cálculo FLIP hasta su posición exacta en el header superior izquierdo.
* **Composición limpia (cero bulla visual):** Sin titular central gigante. Solo el video HD de la ciudad (`autoplay muted loop playsinline`), una descripción breve en la esquina inferior izquierda (`max-width: 260px`) con línea de `1px` y coordenadas, y `DESLIZA ↓` en la esquina inferior derecha.

### Transición Atmosférica (~180vh) — Efecto Nubes + Párrafo Flotante
* Degradado continuo de `--tone-dark` a `--tone-light`.
* **3 capas de nubes/bruma** (SVG con desenfoque suave o PNG transparente en `--tone-light`) desplazándose a velocidades distintas con parallax.
* En el centro exacto aparece un único párrafo editorial genérico flotando entre la bruma y desvaneciéndose al salir.

### Frame 02 — Montaña a Pantalla Completa con Cielo Blanco Superior
* **Tercio superior:** Fondo `--tone-light` reservado para el titular y una descripción corta de 2 líneas.
* **Dos tercios inferiores:** Imagen/escena de montaña ocupando todo el ancho con parallax sutil en profundidad.

### Frame 03 — Galería Horizontal Acoplada (*Pinned Horizontal Scroll*)
* **Escritorio (`>= 768px`):** Contenedor anclado (`pin: true`) con recorrido vertical equivalente a `~400vh` que traduce el scroll vertical en desplazamiento horizontal (`translateX`) de **4 composiciones acopladas**:
  1. Panorámica `16:9` + par de verticales `3:4` escalonadas.
  2. Díptico asimétrico (vertical alta + nota editorial + cuadrada `1:1` desplazada).
  3. Trío editorial con distintas alturas y alineaciones (`4:5`, `3:4`, `4:3`).
  4. Cierre cinematográfico ultra ancho `21:9`.
* **Indicador inferior:** Contador `01 / 04` y barra de progreso lineal de `1px`.
* **Móvil (`< 768px`):** Se desactiva el `pin` y se convierte en carrusel táctil nativo con `scroll-snap-type: x mandatory`.

### Frame 04 — Proceso Minimalista (4 Pasos)
* Respiro vertical en fondo `--tone-light`.
* 4 columnas divididas por líneas de `1px` (`01 Llegada`, `02 Estancia`, `03 Ciudad & Entorno`, `04 Retorno`) con inversión exacta de los 2 tonos en `:hover` (fondo `--tone-dark`, texto `--tone-light`).

### Frame 05 — Planeta Animado Vivo + Ruta Geodésica
* Fondo `--tone-dark` con `<canvas>` a 60 FPS dibujando estrellas sutiles, curvatura planetaria con meridianos en rotación lenta y un arco luminoso en `--tone-light` que se traza progresivamente con el scroll desde `[ PUNTO DE INICIO ]` hasta `[ DESTINO ]`.
* Incluye indicador de porcentaje de ruta sincronizado con el avance del scroll.

### Frame 06 — Footer Tipo Atlas + Logo Monumental
* CTA superior (`Reserva tu próxima estancia` + botón que abre el modal de reserva).
* 4 columnas mínimas en tipografía `monospace` (Coordenadas, Ubicación, Enlaces, Portafolio).
* **Cierre:** Logotipo `hotelPrueba` en `<svg viewBox="0 0 1200 180">` en `--tone-light` ocupando el `100%` del ancho de pantalla de borde a borde sin generar scroll horizontal.

